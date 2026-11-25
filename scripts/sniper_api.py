#!/usr/bin/env python3
"""
ODEON SNIPER - Module 4: FastAPI REST Service
============================================
Exposes high-performance endpoints for:
  - GET  /api/sniper/health            : Healthcheck and tensor status
  - GET  /api/sniper/predict-today     : Synced prediction for Draw #8 with top twin days and tickets
  - POST /api/sniper/predict-custom    : Custom (7, 4) matrix prediction
  - GET  /api/sniper/backtest-summary  : Precomputed Walk-Forward and Grid Search results
  - POST /api/sniper/run-backtest      : Custom backtest run
"""

import os
import sys
import json
from typing import List, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# Ensure scripts dir is on sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from sniper_data_loader import (
    CARDS, CARD_TO_IDX, IDX_TO_CARD,
    SUITS_MAP, get_or_create_processed_days, sync_today_draws
)
from sniper_engine import ChanceSniper1And2, SUIT_FULL_NAMES
from sniper_backtester import SniperBacktester, generate_and_save_report

app = FastAPI(
    title="THE ODEON SNIPER API (5/10 NIS)",
    description="Engine for Draw #8 Prediction, Dominance Scoring, and Walk-Forward Backtesting",
    version="1.0.0"
)

# Enable CORS for all local and production origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Singleton Sniper Engine instance
_engine: Optional[ChanceSniper1And2] = None


def get_engine() -> ChanceSniper1And2:
    global _engine
    if _engine is None:
        tensor = get_or_create_processed_days()
        _engine = ChanceSniper1And2(history_tensor=tensor, top_k_days=100, train_xgb=True)
    return _engine


# ------------------------------------------------------------------
# Request / Response Models
# ------------------------------------------------------------------
class CustomMatrixRequest(BaseModel):
    matrix: List[List[int]] = Field(
        ...,
        description="7x4 matrix of card indices (0..7) for 7 draws across 4 suits [Spades, Hearts, Diamonds, Clubs]"
    )


class BacktestRequest(BaseModel):
    test_days: int = Field(default=200, ge=30, le=1000)
    min_dominance_threshold: float = Field(default=7.0, ge=0.0, le=25.0)


# ------------------------------------------------------------------
# Endpoints
# ------------------------------------------------------------------
@app.get("/")
@app.get("/api/sniper/health")
def health():
    engine = get_engine()
    return {
        "status": "ONLINE",
        "service": "THE ODEON SNIPER Engine v1.0",
        "historical_days_loaded": engine.N_days,
        "suits_order": ["עלה ♠ (0)", "לב ♥ (1)", "יהלום ♦ (2)", "תלתן ♣ (3)"],
        "cards": CARDS,
        "xgboost_ready": engine.xgb_trained
    }


@app.get("/api/sniper/predict-today")
def predict_today():
    try:
        today_mat, today_meta = sync_today_draws()
        engine = get_engine()
        prediction = engine.predict_draw_8(today_mat)
        
        return {
            "date": today_meta["date"],
            "draws_synced_count": today_meta["num_draws_found"],
            "input_draws_details": today_meta["draw_details"],
            "prediction": prediction
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/sniper/predict-custom")
def predict_custom(req: CustomMatrixRequest):
    try:
        mat = req.matrix
        if len(mat) != 7 or any(len(row) != 4 for row in mat):
            raise HTTPException(status_code=400, detail="Matrix must be exactly 7 rows by 4 columns.")
        
        for r_idx, row in enumerate(mat):
            for c_idx, val in enumerate(row):
                if val < 0 or val > 7:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Card index at row {r_idx}, col {c_idx} must be between 0 and 7. Got {val}."
                    )
        
        engine = get_engine()
        prediction = engine.predict_draw_8(mat)
        return {
            "status": "SUCCESS",
            "prediction": prediction
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/sniper/backtest-summary")
def get_backtest_summary():
    report_path = os.path.join("public", "odeon", "data", "sniper_backtest_report.json")
    if os.path.exists(report_path):
        try:
            with open(report_path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass

    # If report file doesn't exist yet, generate on the fly
    report = generate_and_save_report(test_days=200)
    return report


@app.post("/api/sniper/run-backtest")
def run_backtest_custom(req: BacktestRequest):
    try:
        backtester = SniperBacktester()
        results = backtester.run_walk_forward(
            test_days=req.test_days,
            min_dominance_threshold=req.min_dominance_threshold
        )
        return {
            "status": "SUCCESS",
            "results": results
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    print("Starting ODEON SNIPER FastAPI server on http://localhost:8008 ...")
    uvicorn.run("sniper_api:app", host="0.0.0.0", port=8008, reload=False)

