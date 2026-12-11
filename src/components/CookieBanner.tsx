export interface CookieBannerProps {
  onAccept?: () => void;
  onDismiss?: () => void;
}

export function CookieBanner({ onAccept, onDismiss }: CookieBannerProps) {
  return (
    <div
      id="cookie-consent-banner"
      className="fixed inset-x-0 bottom-0 z-[70] border-t border-slate-200 bg-white text-slate-900 shadow-2xl p-3"
      dir="rtl"
      role="region"
      aria-label="הודעת עוגיות ופרטיות"
    >
      <div className="mx-auto flex max-w-6xl flex-row items-center justify-between gap-3">
        <p className="min-w-0 text-xs sm:text-sm text-slate-800">
          האתר משתמש בעוגיות (Cookies) ובאחסון מקומי (LocalStorage) לצורך תפעול תקין, שמירת טיוטות וניתוח סטטיסטי. למידע נוסף:{" "}
          <a href="/terms/" className="font-bold text-blue-800 underline">תקנון ותנאי שימוש</a>{" "}ו-
          <a href="/privacy/" className="font-bold text-blue-800 underline">מדיניות פרטיות</a>.
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onAccept}
            className="min-h-[44px] rounded-xl bg-[#1F5FBF] px-4 text-sm font-black text-white cursor-pointer"
          >
            אני מסכים/ה
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm font-bold text-slate-700 cursor-pointer"
          >
            רק חיוניות
          </button>
        </div>
      </div>
    </div>
  );
}

export default CookieBanner;
