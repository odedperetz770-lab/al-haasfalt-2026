declare function useState<T>(initialState: T): [T, (newState: T) => void];

export const PRE_PAYMENT_WAIVER_TEXT =
  "ידוע לי כי הטיוטה מופקת באופן אוטומטי באמצעות בינה מלאכותית (AI) על בסיס העובדות שהזנתי בלבד, ועלולה לכלול אי-דיוקים. המערכת אינה מעניקה ייעוץ משפטי, והאחריות המלאה לאימות העובדות, המועדים והתאמת המסמך חלה עליי בלבד.";

export const DIGITAL_PRODUCT_EXEMPTION_NOTICE =
  "מסמך דיגיטלי שמופק עבורכם הוא מידע כהגדרתו בחוק המחשבים, ולכן זכות הביטול הכללית בעסקת מכר מרחוק אינה חלה עליו (סעיף 14ג(ד)(3) לחוק הגנת הצרכן). עם זאת, לפי מדיניות הביטולים של האתר אפשר לבקש החזר מלא בתוך 14 יום מהרכישה.";

export interface PrePaymentWaiverProps {
  id?: string;
  name?: string;
  required?: boolean;
  defaultChecked?: boolean;
  onAcknowledgeChange?: (acknowledged: boolean) => void;
  showCheckoutButton?: boolean;
  checkoutLabel?: string;
  onCheckout?: () => void;
}

export function PrePaymentWaiver({
  id = "pre-payment-waiver",
  name = "prePaymentWaiver",
  required = true,
  defaultChecked = false,
  onAcknowledgeChange,
  showCheckoutButton = false,
  checkoutLabel = "המשך לתשלום מאובטח",
  onCheckout,
}: PrePaymentWaiverProps) {
  const [checked, setChecked] = useState<boolean>(defaultChecked);

  const handleToggle = (next: boolean) => {
    setChecked(next);
    if (onAcknowledgeChange) {
      onAcknowledgeChange(next);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-amber-300 bg-amber-50/80 p-4 text-right" dir="rtl">
      <label htmlFor={id} className="flex items-start gap-2.5 text-sm text-slate-800 cursor-pointer min-h-[44px]">
        <input
          type="checkbox"
          id={id}
          name={name}
          required={required}
          checked={checked}
          onChange={(e: any) => handleToggle(Boolean(e?.target?.checked))}
          data-self-help-ack-check
          className="mt-1 h-4 w-4 shrink-0 rounded border-gray-300 accent-[#1A52A6] focus-visible:ring-2 focus-visible:ring-[#1A52A6] focus-visible:ring-offset-2"
        />
        <span className="leading-relaxed font-medium">
          {PRE_PAYMENT_WAIVER_TEXT}
        </span>
      </label>

      <p className="text-[11px] text-slate-600 pr-6 leading-normal">
        {DIGITAL_PRODUCT_EXEMPTION_NOTICE}
      </p>

      {showCheckoutButton && (
        <button
          type="button"
          disabled={!checked}
          aria-disabled={!checked}
          onClick={() => {
            if (checked && onCheckout) onCheckout();
          }}
          className={`w-full rounded-xl px-6 py-3.5 text-base font-black transition-all focus-visible:ring-2 focus-visible:ring-[#1A52A6] focus-visible:ring-offset-2 ${
            checked
              ? "bg-amber-400 hover:bg-amber-500 text-slate-950 cursor-pointer shadow-sm"
              : "bg-slate-200 text-slate-500 opacity-50 cursor-not-allowed pointer-events-none"
          }`}
        >
          {checkoutLabel}
        </button>
      )}
    </div>
  );
}

export default PrePaymentWaiver;
