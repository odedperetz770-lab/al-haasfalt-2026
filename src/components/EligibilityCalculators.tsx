import { priceLabel } from "../config/prices.ts";
import {
  calculateFlightCompensation,
  calculateTechnicianCompensation,
  calculateNoticePeriodDays,
} from "../lib/eligibility-engine.ts";

type FC<P = {}> = (props: P) => any;
declare function useState<T>(initialState: T): [T, (newState: T) => void];

export interface EligibilityCalculatorsProps {
  className?: string;
  defaultTab?: "flight" | "notice" | "technician";
}

export const EligibilityCalculators: FC<EligibilityCalculatorsProps> = ({
  className = "",
  defaultTab = "flight",
}) => {
  const [activeTab, setActiveTab] = useState<"flight" | "notice" | "technician">(defaultTab);

  // Flight states
  const [flightDistance, setFlightDistance] = useState<number>(3200);
  const [flightDelayHours, setFlightDelayHours] = useState<number>(9);
  const flightResult = calculateFlightCompensation(flightDistance, flightDelayHours);

  // Notice Period states
  const [noticeSalaryKind, setNoticeSalaryKind] = useState<"salary" | "wage">("salary");
  const [noticeTenureMonths, setNoticeTenureMonths] = useState<number>(14);
  const noticeResult = calculateNoticePeriodDays(noticeSalaryKind, noticeTenureMonths);

  // Technician states
  const [techDelayHours, setTechDelayHours] = useState<number>(3);
  const techResult = calculateTechnicianCompensation(techDelayHours);

  return (
    <div
      className={`eligibility-calculators-card w-full max-w-4xl mx-auto rounded-3xl bg-white border-2 border-slate-200 shadow-md p-5 sm:p-8 text-right my-8 ${className}`}
      dir="rtl"
    >
      <div className="mb-6 border-b border-slate-100 pb-4">
        <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-amber-50 text-amber-900 border border-amber-200">
            מחשבוני זכאות סטטוטוריים
          </span>
          <span className="text-xs text-slate-500 font-semibold">
            חישוב מיידי ללא הוכחת נזק
          </span>
        </div>
        <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          בדקו כמה כסף מגיע לכם לפי החוק
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">
          החוק הישראלי קובע פיצויים כספיים קבועים בעילות צרכניות ודיני עבודה. הזינו את הפרטים לקבלת סכום הפיצוי הסטטוטורי והפקת מכתב דרישה מנומק.
        </p>
      </div>

      {/* Tabs */}
      <div data-hscroll-rail className="flex items-center gap-2 border-b border-slate-200 mb-6 overflow-x-auto pb-3">
        <button
          type="button"
          className={`py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer shrink-0 ${
            activeTab === "flight"
              ? "bg-amber-600 text-white shadow-xs"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
          onClick={() => setActiveTab("flight")}
        >
          ✈️ פיצוי ביטול / עיכוב טיסה
        </button>

        <button
          type="button"
          className={`py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer shrink-0 ${
            activeTab === "notice"
              ? "bg-amber-600 text-white shadow-xs"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
          onClick={() => setActiveTab("notice")}
        >
          📅 מחשבון הודעה מוקדמת כחוק
        </button>

        <button
          type="button"
          className={`py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer shrink-0 ${
            activeTab === "technician"
              ? "bg-amber-600 text-white shadow-xs"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
          onClick={() => setActiveTab("technician")}
        >
          ⏱️ פיצוי איחור טכנאי (עד 1,000 ₪)
        </button>
      </div>

      {/* Tab 1: Flight */}
      {activeTab === "flight" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                יעד / מרחק טיסה בק״מ
              </label>
              <select
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                value={flightDistance}
              >
                <option value={1500}>עד 2,000 ק״מ (למשל: יוון, קפריסין, בולגריה)</option>
                <option value={3200}>2,000 עד 4,500 ק״מ (למשל: איטליה, צרפת, גרמניה, בריטניה)</option>
                <option value={5500}>מעל 4,500 ק״מ (למשל: ארה״ב, קנדה, המזרח הרחוק)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                משך העיכוב בהגעה (שעות)
              </label>
              <input
                type="number"
                min={0}
                max={48}
                value={flightDelayHours}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between flex-wrap gap-4">
            <div>
              <span className="text-xs font-bold text-amber-900 block mb-1">
                {flightResult.statutoryTier}
              </span>
              <div className="text-2xl sm:text-3xl font-black text-slate-900">
                {flightResult.eligible ? `${flightResult.amountIls.toLocaleString("he-IL")} ₪ לנוסע` : "אין זכאות לפיצוי כספי"}
              </div>
              <p className="text-xs text-slate-600 mt-1 max-w-lg">
                {flightResult.explanation}
              </p>
            </div>

            <a
              href={flightResult.targetUrl}
              className="py-3 px-6 rounded-xl bg-slate-900 hover:bg-amber-800 text-white font-black text-xs sm:text-sm shadow-sm transition-all no-underline text-center"
            >
              הפק מכתב דרישה מוכן ב-{priceLabel("flight_compensation")} ←
            </a>
          </div>
        </div>
      )}

      {/* Tab 2: Notice Period */}
      {activeTab === "notice" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                סוג שכר עבודה
              </label>
              <select
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                value={noticeSalaryKind}
              >
                <option value="salary">משכורת חודשית (סעיף 3)</option>
                <option value="wage">שכר שעתי / יומי (סעיף 4)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ותק בעבודה (חודשים מלאים)
              </label>
              <input
                type="number"
                min={1}
                max={480}
                value={noticeTenureMonths}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between flex-wrap gap-4">
            <div>
              <span className="text-xs font-bold text-amber-900 block mb-1">
                {noticeResult.rule}
              </span>
              <div className="text-2xl sm:text-3xl font-black text-slate-900">
                {noticeResult.isMonth ? "חודש ימים (30 יום)" : `${noticeResult.days} ימים`}
              </div>
              <p className="text-xs text-slate-600 mt-1">
                תקופת ההודעה המוקדמת הסטטוטורית המחייבת את הצדדים בדין.
              </p>
            </div>

            <a
              href={noticeResult.targetUrl}
              className="py-3 px-6 rounded-xl bg-slate-900 hover:bg-amber-800 text-white font-black text-xs sm:text-sm shadow-sm transition-all no-underline text-center"
            >
              הפק מכתב התפטרות כחוק ב-{priceLabel("labor_resignation_standard")} ←
            </a>
          </div>
        </div>
      )}

      {/* Tab 3: Technician */}
      {activeTab === "technician" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                משך האיחור מעבר לטווח שתואם (שעות)
              </label>
              <input
                type="number"
                min={0}
                max={12}
                value={techDelayHours}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between flex-wrap gap-4">
            <div>
              <span className="text-xs font-bold text-amber-900 block mb-1">
                {techResult.statutoryClause}
              </span>
              <div className="text-2xl sm:text-3xl font-black text-slate-900">
                {techResult.eligible ? `${techResult.amountIls.toLocaleString("he-IL")} ₪` : "אין זכאות לפיצוי כספי"}
              </div>
              <p className="text-xs text-slate-600 mt-1 max-w-lg">
                {techResult.explanation}
              </p>
            </div>

            <a
              href={techResult.targetUrl}
              className="py-3 px-6 rounded-xl bg-slate-900 hover:bg-amber-800 text-white font-black text-xs sm:text-sm shadow-sm transition-all no-underline text-center"
            >
              הפק מכתב דרישה לספק ←
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

export default EligibilityCalculators;
