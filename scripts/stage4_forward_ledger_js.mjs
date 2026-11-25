#!/usr/bin/env node
/**
 * Stage 4/5 Forward Ledger Recorder using the ACTUAL tested JS site engine (public/odeon/predictionEngine.js v12.1).
 * Writes to data/winner_pipeline/processed/forward_ledger_js_v12_1.jsonl (append-only)
 * while leaving the 54 original Python records in forward_ledger.jsonl completely untouched.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import '../public/odeon/predictionEngine.js';

const engine = globalThis.OdeonPredictionEngine;
const ROOT = process.cwd();
const PROC_DIR = path.join(ROOT, 'data', 'winner_pipeline', 'processed');
const MATCHES_PATH = path.join(PROC_DIR, 'matches.json');
const LEDGER_JS_PATH = path.join(PROC_DIR, 'forward_ledger_js_v12_1.jsonl');

const matches = JSON.parse(fs.readFileSync(MATCHES_PATH, 'utf8'));
const existingIds = new Set();
if (fs.existsSync(LEDGER_JS_PATH)) {
  for (const line of fs.readFileSync(LEDGER_JS_PATH, 'utf8').split('\n')) {
    if (line.trim()) existingIds.add(JSON.parse(line).matchId);
  }
}

const now = new Date();
let recorded = 0, skippedExisting = 0, skippedStarted = 0;

for (const m of matches) {
  const mid = m.matchId;
  if (!mid) continue;
  if (existingIds.has(mid)) { skippedExisting++; continue; }
  if (m.state !== 'pre' || m.completed) { skippedStarted++; continue; }
  const evDt = new Date(m.eventTimeUtc);
  if (Number.isNaN(evDt.getTime()) || evDt <= now) { skippedStarted++; continue; }

  const pred = engine.calculateWinwinPrediction({
    matches: [m],
    footballHistory: [],
  });
  const pm = pred.matches[0];
  const byOut = {};
  for (const c of pm.cards) byOut[c.outcome] = Number(c.nonMarketProb.toFixed(4));

  const rec = {
    ledgerId: crypto.createHash('sha1').update(`js12.1:${mid}:${now.toISOString()}`).digest('hex').slice(0, 16),
    matchId: mid,
    market: '1X2 (90m)',
    modelVersion: `js-${engine.version}-site-engine`,
    isSimulationOnly: true,
    isPrematchVerified: true,
    timeProofNote: 'Local timestamp only (not external Time-Stamping Authority).',
    frozenAtUtc: now.toISOString(),
    eventTimeUtc: m.eventTimeUtc,
    homeTeam: m.homeTeam,
    awayTeam: m.awayTeam,
    predictedOutcome: pm.top1.outcome,
    nonMarketProbs1X2: byOut,
    oddsReference: {
      provider: m.odds?.provider || null,
      oddsCollectedAtUtc: m.collectedAt,
      isObservedMarketOdds: Boolean(m.odds?.isObservedMarketOdds),
      isWinnerOfficialOdds: false,
    },
  };
  fs.appendFileSync(LEDGER_JS_PATH, JSON.stringify(rec) + '\n', 'utf8');
  existingIds.add(mid);
  recorded++;
}

console.log(JSON.stringify({ ledgerPath: 'data/winner_pipeline/processed/forward_ledger_js_v12_1.jsonl', recorded, skippedExisting, skippedStarted }));
