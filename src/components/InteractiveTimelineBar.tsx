type FC<P = {}> = (props: P) => any;

export interface TimelineBarProps {
  currentStage?: 1 | 2 | 3;
  className?: string;
}

export const InteractiveTimelineBar: FC<TimelineBarProps> = ({
  currentStage = 1,
  className = "",
}) => {
  const stages = [
    {
      step: 1,
      title: "שלב 1: פנייה מקדימה בכתב",
      subtitle: "מכתב התראה / דרישה (7–14 ימים)",
      desc: "העמדת הצד השני על הפגם ומתן הזדמנות לתיקון או פשרה.",
      icon: "✉️",
      link: "/services/demand-letters",
    },
    {
      step: 2,
      title: "שלב 2: סדר וריכוז ראיות",
      subtitle: "נספחים ממוספרים בשירות מגיעים מוכנים",
      desc: "ארגון כרונולוגי של תכתובות, קבלות, תמונות והקלטות.",
      icon: "📁",
      link: "/services/goready",
    },
    {
      step: 3,
      title: "שלב 3: הגשת כתב טענות",
      subtitle: "הגשה עצמאית בנט המשפט",
      desc: "כתב תביעה או כתב הגנה עובדתי המוגש אונליין לבית המשפט.",
      icon: "🏛️",
      link: "/services/small-claim-filing/",
    },
  ];

  return (
    <div
      className={`interactive-timeline-bar w-full bg-white border border-slate-200 rounded-3xl p-5 sm:p-7 shadow-xs my-6 ${className}`}
      dir="rtl"
    >
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse"></span>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            מפת הדרך של ההליך המשפטי
          </span>
        </div>
        <span className="text-xs font-semibold text-amber-900 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
          שלב {currentStage} מתוך 3: {stages[currentStage - 1]?.title}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 relative">
        {stages.map((stage) => {
          const isActive = stage.step === currentStage;
          const isPast = stage.step < currentStage;

          return (
            <div
              key={stage.step}
              className={`timeline-step-card relative p-4 rounded-2xl border-2 transition-all flex flex-col justify-between ${
                isActive
                  ? "border-amber-600 bg-amber-50/60 shadow-sm"
                  : isPast
                  ? "border-emerald-300 bg-emerald-50/30"
                  : "border-slate-200 bg-slate-50/50 opacity-80"
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-2xl">{stage.icon}</span>
                  <span
                    className={`text-[11px] font-black px-2 py-0.5 rounded-full ${
                      isActive
                        ? "bg-amber-600 text-white"
                        : isPast
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {isPast ? "✓ הושלם" : isActive ? "נוכחי" : `שלב ${stage.step}`}
                  </span>
                </div>
                <h4 className="font-black text-slate-900 text-sm sm:text-base mb-1">
                  {stage.title}
                </h4>
                <p className="text-xs font-bold text-amber-900 mb-1">
                  {stage.subtitle}
                </p>
                <p className="text-xs text-slate-600 leading-relaxed font-normal">
                  {stage.desc}
                </p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-200/60 flex items-center justify-between text-[11px] font-bold text-amber-800">
                <a href={stage.link} className="hover:underline">
                  למידע על השלב ←
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default InteractiveTimelineBar;
