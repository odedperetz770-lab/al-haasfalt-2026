/**
 * THE ODEON // Automated Prediction Freeze Engine
 * ===================================================
 * Freezes Chance predictions 30 minutes prior to every draw:
 * - 09:00 draw freezes at 08:30
 * - 11:00 draw freezes at 10:30
 * - 13:00 draw freezes at 12:30
 * - 15:00 draw freezes at 14:30
 * - 17:00 draw freezes at 16:30
 * - 19:00 draw freezes at 18:30
 * - Closing Draw (e.g. 21:00 on weekdays) freezes at 19:00 (Official Pilot, marked separately)
 *
 * Immutability & Anti-Retroactivity Rules:
 * 1. Never overwrites existing frozen records.
 * 2. Rejects retroactive freezing for past or completed draws.
 * 3. Signs with cryptographic SHA-256 and Israel timestamp.
 * 4. Logs any feed lag, missing draws, or freeze events to feed_audit_log.json.
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import '../public/odeon/predictionEngine.js';

const LATEST_DRAWS_PATH = path.resolve('public/odeon/data/latest-draws.json');
const FROZEN_PREDICTIONS_PATH = path.resolve('public/odeon/data/frozen_predictions.json');
const FROZEN_PREDICTIONS_MIRROR = path.resolve('public/data/frozen_predictions.json');
const REAL_HISTORY_PATH = path.resolve('public/odeon/data/real_history.json');
const AUDIT_LOG_PATH = path.resolve('public/odeon/data/feed_audit_log.json');
const AUDIT_LOG_MIRROR = path.resolve('public/data/feed_audit_log.json');

const SUIT_SYMBOLS = {
  clubs: '♣',
  diamonds: '♦',
  hearts: '♥',
  spades: '♠'
};
const SUIT_NAMES = {
  clubs: 'תלתן',
  diamonds: 'יהלום',
  hearts: 'לב',
  spades: 'עלה'
};

/**
 * Gets current Israel time parts: { dateStr: 'DD/MM/YYYY', timeStr: 'HH:MM', minutes: number, iso: string }
 */
export function getIsraelTime(simulatedDate = null, simulatedTime = null) {
  if (simulatedDate && simulatedTime) {
    const [d, m, y] = simulatedDate.split('/').map(Number);
    const [hh, mm] = simulatedTime.split(':').map(Number);
    const dateObj = new Date(Date.UTC(y, m - 1, d, hh - 2, mm)); // approximate UTC for IL
    return {
      dateStr: simulatedDate,
      timeStr: simulatedTime,
      minutes: hh * 60 + mm,
      iso: dateObj.toISOString(),
      isSimulated: true
    };
  }

  const now = new Date();
  const ilDateFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jerusalem',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });

  const parts = ilDateFormatter.formatToParts(now);
  const findPart = type => (parts.find(p => p.type === type) || {}).value || '';
  const day = findPart('day');
  const month = findPart('month');
  const year = findPart('year');
  const hour = findPart('hour');
  const minute = findPart('minute');

  const dateStr = `${day}/${month}/${year}`;
  const timeStr = `${hour}:${minute}`;
  const totalMins = parseInt(hour, 10) * 60 + parseInt(minute, 10);

  return {
    dateStr,
    timeStr,
    minutes: totalMins,
    iso: now.toISOString(),
    isSimulated: false
  };
}

export function logAudit(eventType, status, message, details = {}) {
  const entry = {
    timestamp: new Date().toISOString(),
    event_type: eventType,
    status,
    message,
    details
  };

  [AUDIT_LOG_PATH, AUDIT_LOG_MIRROR].forEach(logPath => {
    try {
      fs.mkdirSync(path.dirname(logPath), { recursive: true });
      let logs = [];
      if (fs.existsSync(logPath)) {
        try {
          logs = JSON.parse(fs.readFileSync(logPath, 'utf8'));
        } catch {
          logs = [];
        }
      }
      if (!Array.isArray(logs)) logs = [];
      logs.push(entry);
      logs = logs.slice(-300);
      fs.writeFileSync(logPath, JSON.stringify(logs, null, 2), 'utf8');
    } catch (e) {
      console.warn(`⚠️ [Audit Log Error] ${logPath}:`, e.message);
    }
  });
}

function timeToMinutes(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return 0;
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function normalizeDrawId(id) {
  return String(id || '').replace(/[^0-9]/g, '');
}

/**
 * Loads current feed and frozen predictions
 */
export function loadData() {
  if (!fs.existsSync(LATEST_DRAWS_PATH)) {
    throw new Error(`Missing ${LATEST_DRAWS_PATH}`);
  }
  const feed = JSON.parse(fs.readFileSync(LATEST_DRAWS_PATH, 'utf8'));

  let frozenList = [];
  if (fs.existsSync(FROZEN_PREDICTIONS_PATH)) {
    try {
      frozenList = JSON.parse(fs.readFileSync(FROZEN_PREDICTIONS_PATH, 'utf8'));
    } catch {
      frozenList = [];
    }
  }
  if (!Array.isArray(frozenList)) frozenList = [];

  let historyData = [];
  if (fs.existsSync(REAL_HISTORY_PATH)) {
    try {
      historyData = JSON.parse(fs.readFileSync(REAL_HISTORY_PATH, 'utf8'));
    } catch {
      historyData = [];
    }
  }

  return { feed, frozenList, historyData };
}

/**
 * Generates an immutable frozen prediction record for a specific slot
 */
export function generateFrozenRecord(slot, feed, historyData, ilTime, isOfficialPilot = false) {
  const { calculatePrediction, SUITS } = globalThis.OdeonPredictionEngine;

  const todaySchedule = feed.today_schedule || [];
  const slotIdx = (slot.slot_index || 1) - 1;

  // Draws completed earlier today
  const completedPriorDraws = todaySchedule
    .slice(0, slotIdx)
    .filter(s => Array.isArray(s.cards) && s.cards.length === 4)
    .map(s => s.cards);

  const analysis = calculatePrediction({
    todayDraws: completedPriorDraws,
    historyData
  });

  const suits = analysis.suitsData.map(item => {
    return {
      suit: item.name,
      symbol: item.symbol,
      top1: item.top1.card,
      top2: item.top2.card,
      prob1: item.top1.probPct + '%',
      prob2: item.top2.probPct + '%',
      gap: (item.gap >= 0 ? '+' : '') + item.gapPct + '%',
      confidence: item.confidenceScore
    };
  });

  const record = {
    drawId: slot.draw_num || `#${slot.draw_id}`,
    date: slot.date || feed.active_date,
    targetTime: slot.time,
    frozenAt: ilTime.iso,
    cutoffTime: isOfficialPilot ? (feed.cutoff_time || '19:00') : (slot.cutoff_time || slot.time),
    dayType: feed.day_type || 'WEEKDAY',
    'weekly-sample': isOfficialPilot,
    weekly_sample: isOfficialPilot,
    official_pilot: isOfficialPilot,
    freeze_source: 'AUTOMATED_CRON',
    frozen_by: 'אוטומט (GitHub Actions)',
    suits: suits,
    ticket5Ils: suits.map(s => s.symbol + s.top1).join(' '),
    splitCandidateSuit: (SUITS && SUITS[analysis.splitCandidateSuitIdx]) ? SUITS[analysis.splitCandidateSuitIdx].name : 'יהלום',
    result: null,
    hitsTop1: null,
    hitsTop2: null,
    status: 'FROZEN_PENDING_DRAW'
  };

  // Cryptographic signature
  const canonicalStr = JSON.stringify({
    drawId: record.drawId,
    date: record.date,
    targetTime: record.targetTime,
    cutoffTime: record.cutoffTime,
    suits: record.suits,
    frozenAt: record.frozenAt
  });
  record.sha256Hash = crypto.createHash('sha256').update(canonicalStr).digest('hex');

  return record;
}

/**
 * Reconciles resolved draws against existing frozen predictions
 */
export function reconcileWithResults(frozenList, feed) {
  let changed = false;
  const allKnownDraws = new Map();

  // From today's schedule
  (feed.today_schedule || []).forEach(slot => {
    if (Array.isArray(slot.cards) && slot.cards.length === 4) {
      allKnownDraws.set(normalizeDrawId(slot.draw_id), slot.cards);
    }
  });

  // From today's completed draws
  (feed.today_draws || []).forEach(d => {
    if (Array.isArray(d.cards) && d.cards.length === 4) {
      allKnownDraws.set(normalizeDrawId(d.draw_id), d.cards);
    }
  });

  // From days_history
  (feed.days_history || []).forEach(day => {
    (day.draws || []).forEach(d => {
      if (Array.isArray(d.cards) && d.cards.length === 4) {
        allKnownDraws.set(normalizeDrawId(d.draw_id), d.cards);
      }
    });
  });

  frozenList.forEach(rec => {
    const normId = normalizeDrawId(rec.drawId);
    if (!rec.result && allKnownDraws.has(normId)) {
      const actualCards = allKnownDraws.get(normId);
      rec.result = actualCards;
      let top1Hits = 0;
      let top2Hits = 0;
      rec.suits.forEach((s, idx) => {
        const actualCard = actualCards[idx];
        if (actualCard === s.top1) top1Hits++;
        if (actualCard === s.top1 || actualCard === s.top2) top2Hits++;
      });
      rec.hitsTop1 = top1Hits;
      rec.hitsTop2 = top2Hits;
      rec.status = 'RESOLVED';
      changed = true;
      logAudit(
        'FROZEN_PREDICTION_RESOLVED',
        'OK',
        `הגרלה ${rec.drawId} יושבה מול תוצאות האמת: [${actualCards.join(', ')}]. פגיעות Top-1: ${top1Hits}/4, Top-2: ${top2Hits}/4`,
        { drawId: rec.drawId, actualCards, top1Hits, top2Hits }
      );
    }
  });

  return changed;
}

/**
 * Fetches live results from /odeon/api/live-results (Single Source of Truth)
 * and merges them into the local feed object in-memory (and optionally updates latest-draws.json).
 */
export async function fetchLiveResultsAndMerge(feed) {
  const apiUrl = process.env.ODEON_LIVE_API || 'https://al-haasfalt.com/odeon/api/live-results';
  try {
    const sep = apiUrl.includes('?') ? '&' : '?';
    const res = await fetch(`${apiUrl}${sep}t=${Date.now()}`, {
      headers: { 'User-Agent': 'THE-ODEON-AutoFreeze/12.0', 'Cache-Control': 'no-cache' },
      signal: AbortSignal.timeout(10000)
    });
    if (!res.ok) return feed;
    const live = await res.json();
    if (!live || !Array.isArray(live.draws) || live.draws.length === 0) return feed;

    const liveById = new Map();
    live.draws.forEach(d => {
      if (d && d.draw_id && Array.isArray(d.cards) && d.cards.length === 4) {
        liveById.set(normalizeDrawId(d.draw_id), d);
      }
    });

    if (Array.isArray(feed.today_schedule)) {
      feed.today_schedule.forEach(slot => {
        const match = liveById.get(normalizeDrawId(slot.draw_id));
        if (match) {
          slot.cards = match.cards;
          slot.status = 'COMPLETED';
          slot.date = match.date || slot.date;
        }
      });
    }

    const existingIds = new Set((feed.today_draws || []).map(d => normalizeDrawId(d.draw_id)));
    live.draws.forEach(d => {
      if (d.date === feed.active_date && !existingIds.has(normalizeDrawId(d.draw_id))) {
        feed.today_draws = feed.today_draws || [];
        feed.today_draws.push(d);
      }
    });

    if (live.latest && live.latest.draw_id) {
      feed.latest_draw = live.latest;
      feed.next_target_draw = live.next_target_draw || (live.latest.draw_id + 1);
    }
    feed.live_api_synced_at = live.fetched_at || new Date().toISOString();
  } catch (e) {
    console.warn(`⚠️ [Auto Freeze] Live API fetch fallback to local feed:`, e.message);
  }
  return feed;
}

/**
 * Main execution: processes upcoming draws, freezes those within window
 */
export function runAutoFreeze({ simulateDate = null, simulateTime = null, dryRun = false, forceSlot = null, liveFeed = null } = {}) {
  const ilTime = getIsraelTime(simulateDate, simulateTime);
  const loaded = loadData();
  const feed = liveFeed || loaded.feed;
  const { frozenList, historyData } = loaded;

  console.log(`⏱️ [Auto Freeze] Israel Time: ${ilTime.dateStr} ${ilTime.timeStr} (${ilTime.minutes}m)${ilTime.isSimulated ? ' [SIMULATED]' : ''}`);

  // Check feed health and freshness
  if (feed.last_updated) {
    const updatedMs = new Date(feed.last_updated).getTime();
    const diffMins = (Date.now() - updatedMs) / (60 * 1000);
    if (!ilTime.isSimulated && diffMins > 30 && ilTime.minutes >= 510 && ilTime.minutes <= 1300) {
      logAudit(
        'FEED_STALE_ALERT',
        'WARNING',
        `הפיד לא עודכן ב-${Math.round(diffMins)} הדקות האחרונות במהלך שעות הפעילות.`,
        { last_updated: feed.last_updated, diffMins }
      );
    }
  }

  // First reconcile any resolved results
  let modified = reconcileWithResults(frozenList, feed);

  const todaySchedule = feed.today_schedule || [];
  const totalSlots = todaySchedule.length;
  const newlyFrozen = [];

  for (let idx = 0; idx < totalSlots; idx++) {
    const slot = todaySchedule[idx];
    const isClosingSlot = (idx === totalSlots - 1);
    const normId = normalizeDrawId(slot.draw_id);

    // If already frozen -> immutable skip
    if (frozenList.some(r => normalizeDrawId(r.drawId) === normId)) {
      continue;
    }

    // Anti-retroactivity rule 1: If draw is already completed or has known cards, DO NOT FREEZE!
    if (slot.status === 'COMPLETED' || (Array.isArray(slot.cards) && slot.cards.length === 4)) {
      continue;
    }

    const drawMins = timeToMinutes(slot.time);

    // Anti-retroactivity rule 2: If current time is at or past draw time on the active date, draw is in past!
    if (ilTime.dateStr === (slot.date || feed.active_date) && ilTime.minutes >= drawMins && !forceSlot) {
      continue;
    }

    // Freeze window evaluation:
    // - Closing pilot draw: freezes at day cutoff (e.g. 19:00 on weekday) up until draw time (21:00)
    // - Regular draws: freeze at drawTime - 30 minutes (e.g. 08:30 for 09:00) up until draw time
    let freezeTriggerMins;
    if (isClosingSlot) {
      // Closing 21:00 weekday draw freezes once 19:00 pilot window opens (19:00..21:00); otherwise 30m pre-draw
      const pilotMins = slot.time === '21:00' ? 19 * 60 : drawMins - 30;
      freezeTriggerMins = Math.min(drawMins - 30, pilotMins);
    } else {
      freezeTriggerMins = drawMins - 30;
    }

    const isInFreezeWindow = forceSlot === normId || (
      ilTime.dateStr === (slot.date || feed.active_date) &&
      ilTime.minutes >= freezeTriggerMins &&
      ilTime.minutes < drawMins
    );

    if (isInFreezeWindow) {
      const record = generateFrozenRecord(slot, feed, historyData, ilTime, isClosingSlot);
      newlyFrozen.push(record);
      frozenList.push(record);
      modified = true;

      const logMsg = isClosingSlot
        ? `🔒 [פיילוט רשמי] חיזוי להגרלת סגירה ${record.drawId} (${slot.time}) הוקפא ונחתם בסף ${record.cutoffTime} (שעון ישראל). חתימה: ${record.sha256Hash.slice(0, 16)}...`
        : `🔒 חיזוי להגרלה ${record.drawId} (${slot.time}) הוקפא אוטומטית 30 דקות מראש (שעון ישראל). חתימה: ${record.sha256Hash.slice(0, 16)}...`;

      console.log(logMsg);
      logAudit('PREDICTION_AUTO_FROZEN', 'OK', logMsg, {
        drawId: record.drawId,
        date: record.date,
        targetTime: record.targetTime,
        official_pilot: isClosingSlot,
        sha256Hash: record.sha256Hash
      });
    }
  }

  if (modified && !dryRun) {
    [FROZEN_PREDICTIONS_PATH, FROZEN_PREDICTIONS_MIRROR].forEach(outPath => {
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, JSON.stringify(frozenList, null, 2), 'utf8');
    });
    console.log(`💾 נשמרו ${frozenList.length} רשומות ביומן ההקפאות (${newlyFrozen.length} חדשות).`);
  } else if (dryRun) {
    console.log(`ℹ️ [Dry Run] לא נשמרו שינויים. ${newlyFrozen.length} הגרלות אותרו להקפאה.`);
  } else {
    console.log(`ℹ️ לא נדרשה הקפאה חדשה כרגע.`);
  }

  return {
    success: true,
    newlyFrozen,
    totalFrozen: frozenList.length,
    modified
  };
}

// CLI Execution Support
if (process.argv[1] && process.argv[1].endsWith('auto_freeze_draws.mjs')) {
  const args = process.argv.slice(2);
  let simulateDate = null;
  let simulateTime = null;
  let dryRun = false;
  let forceSlot = null;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--simulate-date' && args[i + 1]) simulateDate = args[++i];
    if (args[i] === '--simulate-time' && args[i + 1]) simulateTime = args[++i];
    if (args[i] === '--dry-run') dryRun = true;
    if (args[i] === '--force-slot' && args[i + 1]) forceSlot = args[++i];
  }

  (async () => {
    try {
      const { feed } = loadData();
      const liveFeed = (!simulateDate && !simulateTime) ? await fetchLiveResultsAndMerge(feed) : feed;
      runAutoFreeze({ simulateDate, simulateTime, dryRun, forceSlot, liveFeed });
    } catch (err) {
      console.error('❌ [Auto Freeze Fatal Error]:', err);
      logAudit('AUTO_FREEZE_FATAL_ERROR', 'ERROR', err.message, { stack: err.stack });
      process.exit(1);
    }
  })();
}
