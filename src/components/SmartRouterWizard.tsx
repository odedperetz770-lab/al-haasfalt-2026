import { resolveSmartRouterTarget } from "../lib/eligibility-engine.ts";

type FC<P = {}> = (props: P) => any;
declare function useState<T>(initialState: T): [T, (newState: T) => void];

export interface SmartRouterWizardProps {
  className?: string;
  id?: string;
}

export type CategoryChoice = "traffic" | "labor" | "defense" | "consumer";
export type CounterpartyChoice = "private" | "employer" | "corporate" | "authority";
export type StatusChoice = "initial" | "lawsuit" | "hearing";

export const SmartRouterWizard: FC<SmartRouterWizardProps> = ({
  className = "",
  id = "smart-router-wizard-root",
}) => {
  const [step, setStep] = useState<number>(1);
  const [category, setCategory] = useState<CategoryChoice>("defense");
  const [counterparty, setCounterparty] = useState<CounterpartyChoice>("corporate");
  const [status, setStatus] = useState<StatusChoice>("lawsuit");

  const target = resolveSmartRouterTarget(category, counterparty, status);

  return (
    <div
      id={id}
      className={`smart-router-diagnostic w-full max-w-4xl mx-auto rounded-3xl bg-white border-2 border-[#B9A48E]/70 shadow-lg p-5 sm:p-8 text-right ${className}`}
      dir="rtl"
    >
      {/* Header */}
      <div className="mb-6 border-b border-slate-100 pb-4">
        <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-amber-50 text-amber-900 border border-amber-200">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
            נתב אבחון חכם (3 שלבים)
          </span>
          <span className="text-xs text-slate-500 font-medium">
            שלב {step} מתוך 3
          </span>
        </div>
        <h3 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight">
          לא בטוחים באיזה כלי לבחור? עוזר לבחור את השירות המתאים למקרה שלכם
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 mt-1 font-normal">
          מענה על 3 שאלות קצרות ללא צורך בידע משפטי יציג לכם את המסלול המתאים בדיוק למצבכם. מערכת טכנולוגית אוטומטית לשימוש עצמי (Self-Help) — כלי עריכת טקסט ללא הפעלת שיקול דעת משפטי.
        </p>
      </div>

      {/* Step 1: מה קרה? */}
      {step === 1 && (
        <div className="router-step space-y-4">
          <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
            שלב 1: מה קרה? (בחר את הנושא המרכזי)
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <button
              type="button"
              className={`p-4 sm:p-5 rounded-2xl border-2 text-right transition-all cursor-pointer flex items-start gap-3.5 ${
                category === "traffic" ? "border-amber-600 bg-amber-50/50 shadow-xs" : "border-slate-200 bg-white hover:border-slate-300"
              }`}
              onClick={() => {
                setCategory("traffic");
                setStep(2);
              }}
            >
              <span className="text-2xl">🚗</span>
              <div>
                <strong className="block text-sm sm:text-base font-black text-slate-900">
                  קיבלתי דוח (תנועה / חניה)
                </strong>
                <p className="text-xs text-slate-500 mt-0.5">
                  קנס מהמשטרה או מהעירייה, מצלמת מהירות או דוח חניה עירוני.
                </p>
              </div>
            </button>

            <button
              type="button"
              className={`p-4 sm:p-5 rounded-2xl border-2 text-right transition-all cursor-pointer flex items-start gap-3.5 ${
                category === "labor" ? "border-amber-600 bg-amber-50/50 shadow-xs" : "border-slate-200 bg-white hover:border-slate-300"
              }`}
              onClick={() => {
                setCategory("labor");
                setStep(2);
              }}
            >
              <span className="text-2xl">💼</span>
              <div>
                <strong className="block text-sm sm:text-base font-black text-slate-900">
                  פגעו בזכויותיי בעבודה (דיני עבודה)
                </strong>
                <p className="text-xs text-slate-500 mt-0.5">
                  אי הפרשה לפנסיה, הלנת שכר, הרעת תנאים, התפטרות או שימוע.
                </p>
              </div>
            </button>

            <button
              type="button"
              className={`p-4 sm:p-5 rounded-2xl border-2 text-right transition-all cursor-pointer flex items-start gap-3.5 ${
                category === "defense" ? "border-amber-600 bg-amber-50/50 shadow-xs" : "border-slate-200 bg-white hover:border-slate-300"
              }`}
              onClick={() => {
                setCategory("defense");
                setStep(2);
              }}
            >
              <span className="text-2xl">🛡️</span>
              <div>
                <strong className="block text-sm sm:text-base font-black text-slate-900">
                  תבעו אותי / חברת ביטוח קיזזה לי
                </strong>
                <p className="text-xs text-slate-500 mt-0.5">
                  קיבלתי כתב תביעה (שלום או תביעות קטנות) או מכתב דרישה לתשלום.
                </p>
              </div>
            </button>

            <button
              type="button"
              className={`p-4 sm:p-5 rounded-2xl border-2 text-right transition-all cursor-pointer flex items-start gap-3.5 ${
                category === "consumer" ? "border-amber-600 bg-amber-50/50 shadow-xs" : "border-slate-200 bg-white hover:border-slate-300"
              }`}
              onClick={() => {
                setCategory("consumer");
                setStep(2);
              }}
            >
              <span className="text-2xl">⚖️</span>
              <div>
                <strong className="block text-sm sm:text-base font-black text-slate-900">
                  לא מחזירים לי כסף / מוצר פגום / שכירות
                </strong>
                <p className="text-xs text-slate-500 mt-0.5">
                  ביטול טיסה, איחור טכנאי, פיקדון שכירות או חוב שלא שולם.
                </p>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Step 2: מי הצד השני? */}
      {step === 2 && (
        <div className="router-step space-y-4">
          <div className="flex items-center justify-between">
            <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
              שלב 2: מי הצד השני מולו אתה מתנהל?
            </span>
            <button
              type="button"
              className="text-xs text-amber-800 font-bold hover:underline"
              onClick={() => setStep(1)}
            >
              ← חזרה לשלב הקודם
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <button
              type="button"
              className={`p-4 sm:p-5 rounded-2xl border-2 text-right transition-all cursor-pointer flex items-start gap-3.5 ${
                counterparty === "private" ? "border-amber-600 bg-amber-50/50 shadow-xs" : "border-slate-200 bg-white hover:border-slate-300"
              }`}
              onClick={() => {
                setCounterparty("private");
                setStep(3);
              }}
            >
              <span className="text-2xl">👤</span>
              <div>
                <strong className="block text-sm sm:text-base font-black text-slate-900">
                  אדם פרטי
                </strong>
                <p className="text-xs text-slate-500 mt-0.5">
                  שכן, משכיר דירה, נהג אחר, שותף או קונה פרטי.
                </p>
              </div>
            </button>

            <button
              type="button"
              className={`p-4 sm:p-5 rounded-2xl border-2 text-right transition-all cursor-pointer flex items-start gap-3.5 ${
                counterparty === "employer" ? "border-amber-600 bg-amber-50/50 shadow-xs" : "border-slate-200 bg-white hover:border-slate-300"
              }`}
              onClick={() => {
                setCounterparty("employer");
                setStep(3);
              }}
            >
              <span className="text-2xl">🏢</span>
              <div>
                <strong className="block text-sm sm:text-base font-black text-slate-900">
                  מעסיק / חברה מעסיקה
                </strong>
                <p className="text-xs text-slate-500 mt-0.5">
                  מקום העבודה הנוכחי או הקודם שלך.
                </p>
              </div>
            </button>

            <button
              type="button"
              className={`p-4 sm:p-5 rounded-2xl border-2 text-right transition-all cursor-pointer flex items-start gap-3.5 ${
                counterparty === "corporate" ? "border-amber-600 bg-amber-50/50 shadow-xs" : "border-slate-200 bg-white hover:border-slate-300"
              }`}
              onClick={() => {
                setCounterparty("corporate");
                setStep(3);
              }}
            >
              <span className="text-2xl">🏬</span>
              <div>
                <strong className="block text-sm sm:text-base font-black text-slate-900">
                  חברת ביטוח / תאגיד מסחרי
                </strong>
                <p className="text-xs text-slate-500 mt-0.5">
                  חברת ביטוח (שיבוב), ספק תקשורת, חברת תעופה או רשת קמעונאית.
                </p>
              </div>
            </button>

            <button
              type="button"
              className={`p-4 sm:p-5 rounded-2xl border-2 text-right transition-all cursor-pointer flex items-start gap-3.5 ${
                counterparty === "authority" ? "border-amber-600 bg-amber-50/50 shadow-xs" : "border-slate-200 bg-white hover:border-slate-300"
              }`}
              onClick={() => {
                setCounterparty("authority");
                setStep(3);
              }}
            >
              <span className="text-2xl">🏛️</span>
              <div>
                <strong className="block text-sm sm:text-base font-black text-slate-900">
                  משטרה / עירייה / רשות מקומית
                </strong>
                <p className="text-xs text-slate-500 mt-0.5">
                  משטרת ישראל, עירייה או גוף שלטוני רשמי.
                </p>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Step 3: מה הסטטוס שלך? */}
      {step === 3 && (
        <div className="router-step space-y-4">
          <div className="flex items-center justify-between">
            <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
              שלב 3: מה הסטטוס הנוכחי של ההליך?
            </span>
            <button
              type="button"
              className="text-xs text-amber-800 font-bold hover:underline"
              onClick={() => setStep(2)}
            >
              ← חזרה לשלב הקודם
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <button
              type="button"
              className={`p-4 sm:p-5 rounded-2xl border-2 text-right transition-all cursor-pointer flex flex-col justify-between ${
                status === "initial" ? "border-amber-600 bg-amber-50/50 shadow-xs" : "border-slate-200 bg-white hover:border-slate-300"
              }`}
              onClick={() => setStatus("initial")}
            >
              <div>
                <span className="text-2xl mb-2 block">✉️</span>
                <strong className="block text-sm sm:text-base font-black text-slate-900 mb-1">
                  פנייה ראשונית
                </strong>
                <p className="text-xs text-slate-500">
                  מכתב התראה/דרישה לפני תביעה, או מענה למכתב התראה שקיבלתי.
                </p>
              </div>
              <span className="text-[11px] font-bold text-amber-800 mt-3">טרום משפטי</span>
            </button>

            <button
              type="button"
              className={`p-4 sm:p-5 rounded-2xl border-2 text-right transition-all cursor-pointer flex flex-col justify-between ${
                status === "lawsuit" ? "border-amber-600 bg-amber-50/50 shadow-xs" : "border-slate-200 bg-white hover:border-slate-300"
              }`}
              onClick={() => setStatus("lawsuit")}
            >
              <div>
                <span className="text-2xl mb-2 block">⚖️</span>
                <strong className="block text-sm sm:text-base font-black text-slate-900 mb-1">
                  קיבלתי / מגיש כתב תביעה
                </strong>
                <p className="text-xs text-slate-500">
                  נפתח תיק בבית משפט (שלום או תביעות קטנות) ויש להגיש כתב טענות.
                </p>
              </div>
              <span className="text-[11px] font-bold text-amber-800 mt-3">פתיחת הליך</span>
            </button>

            <button
              type="button"
              className={`p-4 sm:p-5 rounded-2xl border-2 text-right transition-all cursor-pointer flex flex-col justify-between ${
                status === "hearing" ? "border-amber-600 bg-amber-50/50 shadow-xs" : "border-slate-200 bg-white hover:border-slate-300"
              }`}
              onClick={() => setStatus("hearing")}
            >
              <div>
                <span className="text-2xl mb-2 block">📅</span>
                <strong className="block text-sm sm:text-base font-black text-slate-900 mb-1">
                  מתכונן ליום הדיון (מגיעים מוכנים)
                </strong>
                <p className="text-xs text-slate-500">
                  כבר יש תאריך לדיון בפני שופט ורוצים לסדר ראיות ולהתכונן לחקירה.
                </p>
              </div>
              <span className="text-[11px] font-bold text-amber-800 mt-3">הכנה לדיון</span>
            </button>
          </div>

          {/* Automatic Routing Target Box */}
          <div className="mt-6 p-5 sm:p-6 rounded-2xl bg-amber-50 border-2 border-amber-300 text-slate-900">
            <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
              <span className="text-xs font-black uppercase text-amber-900 tracking-wider">
                🎯 השירות המדויק שנמצא עבורך:
              </span>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white border border-amber-200 text-amber-900">
                זמן מילוי משוער: 3–5 דקות
              </span>
            </div>
            <h4 className="text-lg sm:text-xl font-black text-slate-900 mb-2">
              {target.label}
            </h4>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed mb-4">
              {target.explanation}
            </p>
            <a
              href={target.route}
              className="inline-flex items-center justify-center gap-2 w-full sm:w-auto py-3 px-6 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black text-sm shadow-md transition-all no-underline"
            >
              <span>מעבר מיידי לכלי הנבחר</span>
              <span>←</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

export default SmartRouterWizard;
