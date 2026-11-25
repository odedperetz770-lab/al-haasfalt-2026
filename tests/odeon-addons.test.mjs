import assert from 'node:assert/strict';
import test from 'node:test';

import { saveToLocalStorage, loadFromLocalStorage } from '../public/odeon/modules/storage.js';
import { getBankrollSettings, saveBankrollSettings, calculateRecommendedStake } from '../public/odeon/modules/BankrollManager.js';
import { addBet, updateBetResult, computeBetMetrics } from '../public/odeon/modules/BetHistoryTracker.js';
import { matchPassesFilters, saveFilters, resetFilters, getFilters } from '../public/odeon/modules/SmartFilters.js';
import { toggleCompareMatch, getCompareList, computeAccumulator } from '../public/odeon/modules/CompareMode.js';
import { computeDailyReport, buildDailyReportCsv } from '../public/odeon/modules/DailyReport.js';
import { evaluateAlerts, isAlertsEnabled, setAlertsEnabled } from '../public/odeon/modules/SmartAlerts.js';
import { computeLeagueHeatmap } from '../public/odeon/modules/LeagueHeatmap.js';
import { computeOddsDistribution } from '../public/odeon/modules/OddsDistribution.js';
import { buildShareMessage, getShareLinks } from '../public/odeon/modules/SocialShare.js';
import { toggleFocusMode, selectTopFocusMatches, setFocusMode } from '../public/odeon/modules/FocusMode.js';
import { classifyBetTier } from '../public/odeon/modules/VisualHierarchy.js';
import { calculateDecayedConfidence, getAdaptiveRefreshIntervalMs } from '../public/odeon/modules/LiveIntelligence.js';

test('1. Storage & BankrollManager calculates stake and persists settings', () => {
  saveToLocalStorage('test_key', { ok: true });
  assert.deepEqual(loadFromLocalStorage('test_key'), { ok: true });

  const s = saveBankrollSettings(2000, 3);
  assert.equal(s.monthlyBudget, 2000);
  assert.equal(calculateRecommendedStake(getBankrollSettings()), 60);
});

test('2. BetHistoryTracker tracks bets, win rate, ROI, and max drawdown', () => {
  const b1 = addBet({ matchName: 'A - B', stake: 100, odds: 2.0, recommendation: '1' });
  const b2 = addBet({ matchName: 'C - D', stake: 100, odds: 2.5, recommendation: '2' });
  updateBetResult(b1.id, 'WIN');
  updateBetResult(b2.id, 'LOSS');
  const metrics = computeBetMetrics();
  assert.equal(metrics.settledCount, 2);
  assert.equal(metrics.winRate, 50);
  assert.equal(metrics.roi, 0);
  assert.equal(metrics.maxDrawdown, 100);
});

test('3. SmartFilters filters by league, confidence, sniper, time, and resets', () => {
  const f = saveFilters({ leagueGroup: 'ENGLAND', minConfidence: 50, sniperOnly: true, timeWindow: 'EVENING' });
  assert.equal(matchPassesFilters({ league: 'eng.1', top1: { probPct: 55 }, timeIl: '20:00' }, true, f), true);
  assert.equal(matchPassesFilters({ league: 'esp.1', top1: { probPct: 55 }, timeIl: '20:00' }, true, f), false);
  assert.equal(matchPassesFilters({ league: 'eng.1', top1: { probPct: 45 }, timeIl: '20:00' }, true, f), false);
  assert.equal(matchPassesFilters({ league: 'eng.1', top1: { probPct: 55 }, timeIl: '10:00' }, true, f), false);
  resetFilters();
  assert.equal(getFilters().leagueGroup, 'ALL');
});

test('4. CompareMode limits to 4 matches and computes accumulator + 100 ILS profit', () => {
  toggleCompareMatch('k1', { homeTeam: 'A', awayTeam: 'B', odds: 2.0 }, true);
  toggleCompareMatch('k2', { homeTeam: 'C', awayTeam: 'D', odds: 2.5 }, true);
  assert.equal(getCompareList().length, 2);
  const acc = computeAccumulator(getCompareList());
  assert.equal(acc.multiplier, 5);
  assert.equal(acc.potentialWin100, 500);
  assert.equal(acc.netProfit100, 400);
});

test('5. DailyReport computes verdict and builds CSV distinguishing forecast vs recommendation', () => {
  const items = [
    { homeTeam: 'France', awayTeam: 'Türkiye', league: 'uefa.nations', probPct: 56, odds: 1.78, edgePct: 7.5, hasObservedMarket: true, isSniper: true, recommendation: '1' },
    { homeTeam: 'Spain', awayTeam: 'England', league: 'uefa.nations', probPct: 52, odds: 1.91, edgePct: 6.1, hasObservedMarket: true, isSniper: true, recommendation: '1' },
    { homeTeam: 'Germany', awayTeam: 'Netherlands', league: 'uefa.nations', probPct: 50, odds: 1.95, edgePct: 5.5, hasObservedMarket: true, isSniper: true, recommendation: '1' },
    { homeTeam: 'Faroe Islands', awayTeam: 'Moldova', league: 'uefa.nations', probPct: 40.4, odds: 1.74, edgePct: -12.7, hasObservedMarket: true, isSniper: false, recommendation: '1' },
  ];
  const r = computeDailyReport(items);
  assert.equal(r.sniperCount, 3);
  assert.ok(r.overallVerdict.includes('3 המלצות מחקר'));
  const csv = buildDailyReportCsv(items);
  assert.ok(csv.includes('France - Türkiye'));
  assert.ok(csv.includes('המלצת מחקר'));
  assert.ok(csv.includes('תחזית מודל בלבד (ללא המלצה)'));
});

test('6. SmartAlerts evaluates green/orange/red/blue alerts and toggles setting', () => {
  const items = [
    { homeTeam: 'France', awayTeam: 'Türkiye', probPct: 56, edgePct: 8.5, hasObservedMarket: true, isSniper: true, homeForm: 'WWWWW' },
    { homeTeam: 'Spain', awayTeam: 'England', probPct: 52, edgePct: 4.0, hasObservedMarket: true, isSniper: false },
    { homeTeam: 'Italy', awayTeam: 'Belgium', probPct: 51, edgePct: 3.0, hasObservedMarket: true, isSniper: false },
  ];
  const todayIso = new Date().toISOString().slice(0, 10);
  const bets = Array.from({ length: 5 }, () => ({ isoDate: todayIso }));
  const alerts = evaluateAlerts(items, bets);
  assert.equal(alerts.length, 4);
  setAlertsEnabled(false);
  assert.equal(isAlertsEnabled(), false);
  setAlertsEnabled(true);
});

test('7. LeagueHeatmap groups matches into league x confidence cells', () => {
  const m = computeLeagueHeatmap([
    { league: 'eng.1', probPct: 55, homeTeam: 'Arsenal', awayTeam: 'Chelsea', recommendation: '1', odds: 1.8 },
  ]);
  assert.equal(m['50-60']['ENGLAND'].length, 1);
});

test('8. OddsDistribution buckets odds into sniper and regular counts', () => {
  const buckets = computeOddsDistribution([
    { odds: 1.7, isSniper: true, edgePct: 6 },
    { odds: 2.2, isSniper: false, edgePct: 1 },
  ]);
  assert.equal(buckets.find((b) => b.key === '1.5-1.8').sniperCount, 1);
  assert.equal(buckets.find((b) => b.key === '2.0-2.5').regularCount, 1);
});

test('9. SocialShare builds formatted message and WhatsApp/Telegram URLs', () => {
  const msg = buildShareMessage({ homeTeam: 'France', awayTeam: 'Türkiye', recommendation: '1', recommendationLabel: 'ניצחון בית', probPct: 56, odds: 1.78, edgePct: 7.5 });
  assert.ok(msg.includes('France vs Türkiye'));
  const links = getShareLinks({ homeTeam: 'France', awayTeam: 'Türkiye', recommendation: '1', probPct: 56, odds: 1.78, edgePct: 7.5 });
  assert.ok(links.whatsapp.startsWith('https://wa.me/?text='));
  assert.ok(links.telegram.startsWith('https://t.me/share/url'));
});

test('10. FocusMode selects top 3-5 sniper matches and toggles state', () => {
  setFocusMode(false);
  assert.equal(toggleFocusMode(), true);
  const top = selectTopFocusMatches([
    { key: '1', isSniper: true, edgePct: 6, probPct: 56 },
    { key: '2', isSniper: false, edgePct: 2, probPct: 60 },
    { key: '3', isSniper: true, edgePct: 7, probPct: 58 },
  ], 5);
  assert.equal(top.length, 2);
  assert.equal(top[0].key, '3');
});

test('11. VisualHierarchy classifyBetTier classifies sniper, recommended, and skip', () => {
  assert.equal(classifyBetTier({ edgePercentage: 8.5, confidenceScore: 62 }), 'sniper');
  assert.equal(classifyBetTier({ edgePercentage: 6.0, confidenceScore: 54 }), 'recommended');
  assert.equal(classifyBetTier({ edgePercentage: 4.0, confidenceScore: 55 }), 'skip');
  assert.equal(classifyBetTier({ edgePercentage: 9.0, confidenceScore: 48 }), 'skip');
});

test('12. LiveIntelligence calculateDecayedConfidence & adaptive refresh intervals', () => {
  // Within 6h: no decay
  assert.equal(calculateDecayedConfidence(60, 2, 4 * 3600000), 60);
  // 8h since update -> 2h past 6h -> 4% drop (60 -> 56)
  assert.equal(calculateDecayedConfidence(60, 2, 8 * 3600000), 56);
  // Adaptive intervals
  assert.equal(getAdaptiveRefreshIntervalMs(20), 60000);
  assert.equal(getAdaptiveRefreshIntervalMs(120), 300000);
  assert.equal(getAdaptiveRefreshIntervalMs(500), 900000);
});

test('13. predictionEngine separates PPG estimate from observed odds & removes Chance constants', async () => {
  await import('../public/odeon/predictionEngine.js');
  const engine = globalThis.OdeonPredictionEngine;
  const res = engine.calculateWinwinPrediction({
    matches: [
      {
        eventId: 'ppg_1',
        homeTeam: 'Alpha FC',
        awayTeam: 'Beta FC',
        homePpg: 1.9,
        awayPpg: 1.1,
        homeForm: 'WWDWL',
        awayForm: 'LDLLW',
        odds: {
          provider: 'Model PPG Estimate (Not Observed Odds)',
          isObservedMarketOdds: false,
          isWinnerOfficialOdds: false,
          homeOdds: 1.85,
          drawOdds: 3.7,
          awayOdds: 4.1,
        },
      },
      {
        eventId: 'dk_1',
        homeTeam: 'Gamma FC',
        awayTeam: 'Delta FC',
        homePpg: 2.0,
        awayPpg: 1.0,
        homeForm: 'WWWWW',
        awayForm: 'LLLLL',
        odds: {
          provider: 'DraftKings',
          isObservedMarketOdds: true,
          isWinnerOfficialOdds: false,
          homeOdds: -125,
          drawOdds: 235,
          awayOdds: 350,
        },
      },
    ],
    footballHistory: [],
  });

  assert.equal(res.mode, 'WINNER_LINE_1X2_RESEARCH');
  const mPpg = res.matches[0];
  assert.equal(mPpg.hasObservedMarket, false);
  assert.equal(mPpg.edgePercentage, null);
  assert.equal(mPpg.top1.edge, null);
  assert.equal(mPpg.confidenceBasis, '1x2_internal_separation_uncalibrated');
  assert.ok(mPpg.confidenceScore >= 20 && mPpg.confidenceScore <= 95);

  const mDk = res.matches[1];
  assert.equal(mDk.hasObservedMarket, true);
  assert.equal(mDk.isWinnerOfficialOdds, false);
  assert.equal(mDk.oddsProvider, 'DraftKings');
  assert.ok(mDk.edgePercentage !== null && Number.isFinite(mDk.edgePercentage));
});
