import React from 'react';
import { Lock, CheckCircle2, Sparkles, Activity, Clock } from 'lucide-react';

const SUITS = [
  { id: 'clubs', name: 'תלתן', symbol: '♣', color: 'text-emerald-400' },
  { id: 'diamonds', name: 'יהלום', symbol: '♦', color: 'text-amber-400' },
  { id: 'hearts', name: 'לב', symbol: '♥', color: 'text-rose-500' },
  { id: 'spades', name: 'עלה', symbol: '♠', color: 'text-slate-100' }
];

export default function LivePredictionAuditPanel({ auditData }) {
  if (!auditData || auditData.status === 'PENDING_ACTUAL') {
    return (
      <div className="bg-[#151C28] border border-amber-500/40 rounded-2xl p-4 text-center shadow-xl">
        <div className="flex items-center justify-center gap-2 text-amber-400 font-bold text-sm mb-1">
          <Lock className="w-4 h-4" />
          <span>התחזית להגרלה #7 (21:00) ננעלה בהצלחה!</span>
        </div>
        <p className="text-xs text-slate-400">
          ממתין לסיום ההגרלה ולמשיכת נתוני האמת ב-21:05 על ידי סקריפט ה-Cascade...
        </p>
      </div>
    );
  }

  const {
    drawNumber = "#53864",
    lockTimestamp = "20:50:00",
    actualTimestamp = "21:05:12",
    lockedPrediction = ['9', 'K', '9', 'J'],
    backupPrediction = ['9', 'K', 'J', 'J'],
    actualResult = ['9', 'K', 'J', 'J'],
    splitSuitKey = 'לב ♥',
    drawLogLoss = 1.82,
    systemMode = "Mode 1 (KARMA Booster Active)"
  } = auditData;

  return (
    <div dir="rtl" className="bg-[#151C28] border border-slate-800 rounded-2xl p-4 lg:p-5 shadow-2xl space-y-4">
      {/* כותרת הרכיב + חותמת זמן נעילה */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-white flex items-center gap-2">
              <span>אימות תוצאת אמת מול חיזוי ננעל</span>
              <span className="text-xs font-mono bg-slate-800 text-amber-300 px-2 py-0.5 rounded border border-slate-700">
                הגרלה {drawNumber}
              </span>
            </h3>
            <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-0.5 font-mono">
              <span className="flex items-center gap-1">
                <Lock className="w-3 h-3 text-emerald-400" />
                ננעל ב: {lockTimestamp}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3 text-slate-400" />
                תוצאת אמת נקלטה: {actualTimestamp}
              </span>
            </div>
          </div>
        </div>

        {/* סטטוס מודל ומדד Log Loss */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-bold bg-emerald-950/80 text-emerald-400 border border-emerald-500/40 px-2.5 py-1 rounded-lg">
            Log Loss: {drawLogLoss}
          </span>
          <span className="text-xs font-semibold bg-slate-900 text-slate-300 border border-slate-800 px-2.5 py-1 rounded-lg">
            {systemMode}
          </span>
        </div>
      </div>

      {/* גריד 4 הסדרות - השוואה קומפקטית */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {SUITS.map((suit, idx) => {
          const predictedTop1 = lockedPrediction[idx];
          const predictedTop2 = backupPrediction[idx];
          const actualCard = actualResult[idx];
          const isSplitSuit = suit.name === splitSuitKey || suit.id === splitSuitKey || splitSuitKey.includes(suit.name);
          const isTop1Hit = actualCard === predictedTop1;
          const isTop2Hit = actualCard === predictedTop2;

          return (
            <div
              key={suit.id}
              className={`p-3 rounded-xl border flex flex-col justify-between transition ${
                isTop1Hit
                  ? 'bg-emerald-950/30 border-emerald-500/60 shadow-md shadow-emerald-500/10'
                  : isTop2Hit
                  ? 'bg-amber-950/30 border-amber-500/60 shadow-md shadow-amber-500/10'
                  : 'bg-slate-900/80 border-slate-800'
              }`}
            >
              {/* סמל ושם הסדרה */}
              <div className="flex items-center justify-between text-xs mb-2">
                <span className={`font-bold flex items-center gap-1 ${suit.color}`}>
                  <span className="text-base">{suit.symbol}</span>
                  <span>{suit.name}</span>
                </span>
                {/* תגית תוצאה */}
                {isTop1Hit ? (
                  <span className="text-[10px] font-bold bg-emerald-500 text-slate-950 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                    <CheckCircle2 className="w-3 h-3" />
                    Top-1
                  </span>
                ) : isTop2Hit ? (
                  <span className="text-[10px] font-bold bg-amber-500 text-slate-950 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                    <Sparkles className="w-3 h-3" />
                    Top-2
                  </span>
                ) : (
                  <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">
                    פספוס
                  </span>
                )}
              </div>

              {/* השוואה ויזואלית: חיזוי מול אמת */}
              <div className="grid grid-cols-2 gap-1.5 text-center my-1">
                <div className="bg-slate-950/80 p-1.5 rounded-lg border border-slate-800">
                  <span className="block text-[9px] text-slate-400">ננעל מראש</span>
                  <span className="font-mono font-black text-sm text-white">{predictedTop1}</span>
                  {isSplitSuit && (
                    <span className="block text-[8px] text-amber-300 font-mono">
                      (גיבוי: {predictedTop2})
                    </span>
                  )}
                </div>
                <div className={`p-1.5 rounded-lg border ${
                  isTop1Hit
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                    : isTop2Hit
                    ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                    : 'bg-slate-950/80 border-slate-800 text-slate-300'
                }`}>
                  <span className="block text-[9px] text-slate-400">תוצאת אמת</span>
                  <span className="font-mono font-black text-sm">{actualCard}</span>
                </div>
              </div>

              {isSplitSuit && (
                <div className="mt-1.5 text-[9.5px] text-amber-300 bg-amber-500/10 p-1 rounded text-center border border-amber-500/20">
                  ⚡ סדרה מפוצלת בטופס 10 ₪
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* סיכום פגיעה בטפסים */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-slate-400">תוצאת טפסים:</span>
          <span className="font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded">
            טופס א' (5 ₪): {lockedPrediction.join(' | ')}
          </span>
          <span className="font-bold text-amber-400 bg-amber-950/60 border border-amber-500/30 px-2 py-0.5 rounded">
            טופס ב' (5 ₪ גיבוי): {backupPrediction.join(' | ')}
          </span>
        </div>
        <span className="text-[11px] text-slate-400 font-mono">
          ✓ 100% שקיפות נתונים
        </span>
      </div>
    </div>
  );
}

