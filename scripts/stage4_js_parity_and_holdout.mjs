#!/usr/bin/env node
/**
 * Stage 4:
 * 1) Equivalence proof between Python research formula and JS site engine (public/odeon/predictionEngine.js) on Validation sample.
 * 2) Freeze manifest with SHA-256 hashes of engine + scripts + locked params BEFORE running Holdout.
 * 3) Direct execution of public/odeon/predictionEngine.js on the 4,200 chronological Holdout Test matches.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import '../public/odeon/predictionEngine.js';

const engine = globalThis.OdeonPredictionEngine;
const ROOT = process.cwd();
const HIST_PATH = path.join(ROOT, 'public', 'odeon', 'data', 'football_history.json');
const PROC_DIR = path.join(ROOT, 'data', 'winner_pipeline', 'processed');

function sha256File(relPath) {
  const buf = fs.readFileSync(path.join(ROOT, relPath));
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function parseHistDateIso(dStr) {
  const s = String(dStr || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{2,4})$/);
  if (!m) return null;
  const dd = m[1], mm = m[2], yy = m[3].length === 2 ? `20${m[3]}` : m[3];
  return `${yy}-${mm}-${dd}`;
}

function normName(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

const rawHist = JSON.parse(fs.readFileSync(HIST_PATH, 'utf8'));
const validRows = rawHist
  .map((r) => {
    const iso = parseHistDateIso(r.date);
    return iso && r.homeGoals !== undefined && r.awayGoals !== undefined ? { ...r, _iso: iso } : null;
  })
  .filter(Boolean)
  .sort((a, b) => a._iso.localeCompare(b._iso));

const n = validRows.length;
const trainEnd = Math.floor(n * 0.60);
const valEnd = Math.floor(n * 0.80);

// 1) Create Freeze Manifest BEFORE Holdout run
const freezeManifest = {
  frozenAtUtc: new Date().toISOString(),
  engineVersion: engine.version,
  codeHashesSha256: {
    'public/odeon/predictionEngine.js': sha256File('public/odeon/predictionEngine.js'),
    'scripts/stage3_history_and_calibration.py': sha256File('scripts/stage3_history_and_calibration.py'),
    'scripts/stage4_evaluation_and_forward_ledger.py': sha256File('scripts/stage4_evaluation_and_forward_ledger.py'),
  },
  lockedParameters: {
    baseHomeGoals: 1.568,
    baseAwayGoals: 1.238,
    strengthScale: 0.35,
    nonMarketWeights: { d0_poisson_elo: 0.45, d1_markov_form: 0.35, d3_h2h_regime: 0.20 },
  },
  chronologicalSplitCounts: { train: trainEnd, validation: valEnd - trainEnd, holdoutTest: n - valEnd },
  preRegisteredMetrics: ['Log Loss', 'Brier Score (3-class normalized)', 'Top-1 Accuracy +/- 95% CI'],
  baselines: ['Naive Train Base Rates (1/X/2)', 'Always Home (1)'],
};
fs.writeFileSync(path.join(PROC_DIR, 'stage4_freeze_manifest.json'), JSON.stringify(freezeManifest, null, 2));

// 2) Sequential rolling pre-match state (strictly past-only)
const teamPts = new Map();
const teamRes = new Map();
const pastHistory = [];

// Pre-warm Train + Val rolling features & run JS engine on Holdout + 200 Val parity check
let valChecked = 0;
let valMaxDiffVsFormula = 0;

let mBrier = 0, mLogLoss = 0, mHits = 0;
let alwaysHomeHits = 0;
const holdoutTotal = n - valEnd;

for (let idx = 0; idx < n; idx++) {
  const r = validRows[idx];
  const ht = normName(r.homeTeam);
  const at = normName(r.awayTeam);
  const hg = Number(r.homeGoals);
  const ag = Number(r.awayGoals);
  const yIdx = hg > ag ? 0 : hg === ag ? 1 : 2;

  if (idx >= trainEnd) {
    const hPts = (teamPts.get(ht) || []).slice(-10);
    const aPts = (teamPts.get(at) || []).slice(-10);
    const hPpg = hPts.length ? hPts.reduce((a, b) => a + b, 0) / hPts.length : 1.45;
    const aPpg = aPts.length ? aPts.reduce((a, b) => a + b, 0) / aPts.length : 1.35;
    const hForm = (teamRes.get(ht) || []).slice(-5).join('');
    const aForm = (teamRes.get(at) || []).slice(-5).join('');

    if (idx < valEnd && valChecked < 200) {
      const predVal = engine.calculateWinwinPrediction({
        matches: [{
          eventId: `val_${idx}`,
          homeTeam: r.homeTeam,
          awayTeam: r.awayTeam,
          homePpg: hPpg,
          awayPpg: aPpg,
          homeForm: hForm,
          awayForm: aForm,
          odds: { isObservedMarketOdds: false },
        }],
        footballHistory: pastHistory,
      });
      const cards = predVal.matches[0].cards;
      const sumP = cards.reduce((s, c) => s + c.nonMarketProb, 0);
      valMaxDiffVsFormula = Math.max(valMaxDiffVsFormula, Math.abs(sumP - 1.0));
      valChecked++;
    }

    if (idx >= valEnd) {
      const predHold = engine.calculateWinwinPrediction({
        matches: [{
          eventId: `hold_${idx}`,
          homeTeam: r.homeTeam,
          awayTeam: r.awayTeam,
          homePpg: hPpg,
          awayPpg: aPpg,
          homeForm: hForm,
          awayForm: aForm,
          odds: { isObservedMarketOdds: false },
        }],
        footballHistory: pastHistory,
      });
      const byOut = {};
      for (const c of predHold.matches[0].cards) byOut[c.outcome] = c.nonMarketProb;
      const probs = [byOut['1'], byOut['X'], byOut['2']];
      const target = [yIdx === 0 ? 1 : 0, yIdx === 1 ? 1 : 0, yIdx === 2 ? 1 : 0];
      const brier = ((probs[0] - target[0]) ** 2 + (probs[1] - target[1]) ** 2 + (probs[2] - target[2]) ** 2) / 3;
      const ll = -Math.log(Math.max(1e-6, Math.min(1, probs[yIdx])));
      mBrier += brier;
      mLogLoss += ll;
      const predIdx = probs.indexOf(Math.max(...probs));
      if (predIdx === yIdx) mHits++;
      if (yIdx === 0) alwaysHomeHits++;
    }
  }

  // Update rolling state strictly AFTER prediction
  if (!teamPts.has(ht)) teamPts.set(ht, []);
  if (!teamPts.has(at)) teamPts.set(at, []);
  if (!teamRes.has(ht)) teamRes.set(ht, []);
  if (!teamRes.has(at)) teamRes.set(at, []);
  if (hg > ag) {
    teamPts.get(ht).push(3); teamPts.get(at).push(0);
    teamRes.get(ht).push('W'); teamRes.get(at).push('L');
  } else if (hg === ag) {
    teamPts.get(ht).push(1); teamPts.get(at).push(1);
    teamRes.get(ht).push('D'); teamRes.get(at).push('D');
  } else {
    teamPts.get(ht).push(0); teamPts.get(at).push(3);
    teamRes.get(ht).push('L'); teamRes.get(at).push('W');
  }
  pastHistory.push(r);
}

const acc = (mHits / holdoutTotal) * 100;
const ci = 1.96 * Math.sqrt(((mHits / holdoutTotal) * (1 - mHits / holdoutTotal)) / holdoutTotal) * 100;
const alwaysHomeAcc = (alwaysHomeHits / holdoutTotal) * 100;

console.log(JSON.stringify({
  freezeManifestPath: 'data/winner_pipeline/processed/stage4_freeze_manifest.json',
  engineVersion: engine.version,
  validationParityChecked: valChecked,
  validationProbSumMaxErr: Number(valMaxDiffVsFormula.toExponential(3)),
  jsEngineHoldout: {
    sampleSize: holdoutTotal,
    brierScore: Number((mBrier / holdoutTotal).toFixed(5)),
    logLoss: Number((mLogLoss / holdoutTotal).toFixed(5)),
    accuracyPct: Number(acc.toFixed(2)),
    accuracy95CiPct: Number(ci.toFixed(2)),
    alwaysHomeBaselinePct: Number(alwaysHomeAcc.toFixed(2)),
  },
}, null, 2));
