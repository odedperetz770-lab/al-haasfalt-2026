/**
 * What the customer is told right after paying: when it arrives, and that there is nothing to wait for (Oded, 28.12.2026).
 * Only services that are written AND sent without a person in the middle. A document that waits for Oded's approval
 * gets null here, so no hour is promised for it. The cron rests on Shabbat, so an order from then goes out afterwards.
 */
import { isShabbatInIsrael } from "./shabbat.ts";

type Lang = "he" | "en" | "ar";
type Kind = "report" | "cv" | "cvDraft";

const KIND: Record<string, Kind> = {
  right_timing: "report",
  cv_polish: "cv",
  cv_executive: "cv",
  cv_custom: "cvDraft",
  cv_custom_bilingual: "cvDraft",
};

const WHAT: Record<Lang, Record<Kind, string>> = {
  he: { report: "הדוח יישלח אליך למייל", cv: "קורות החיים יישלחו אליך למייל", cvDraft: "קורות החיים יישלחו אליך למייל לאישור" },
  en: { report: "Your report will be emailed to you", cv: "Your CV will be emailed to you", cvDraft: "Your CV will be emailed to you for approval" },
  ar: { report: "سيصلك التقرير بالبريد الإلكتروني", cv: "ستصلك السيرة الذاتية بالبريد الإلكتروني", cvDraft: "ستصلك السيرة الذاتية بالبريد الإلكتروني للموافقة" },
};
const WHEN: Record<Lang, [weekday: string, shabbat: string]> = {
  he: ["בשעה-שעתיים הקרובות", "אחרי צאת השבת, עד יום ראשון בבוקר"],
  en: ["within the next hour or two", "after Shabbat ends, by Sunday morning"],
  ar: ["خلال ساعة إلى ساعتين", "بعد انتهاء يوم السبت، حتى صباح الأحد"],
};
const REST: Record<Lang, string> = {
  he: "אין צורך להישאר בעמוד. אם המייל לא מופיע, כדאי לבדוק גם בספאם.",
  en: "You do not need to stay on this page. If you do not see the email, check your spam folder too.",
  ar: "لا حاجة للبقاء في هذه الصفحة. إذا لم يظهر البريد، تحقق أيضًا من مجلد الرسائل غير المرغوب فيها.",
};

/** The crossroads report is written in two to three minutes, and Gmail files it under "עדכונים" (Oded, 28.12.2026). */
const REPORT_SOON = "הדוח יגיע למייל תוך כמה דקות. לא מוצאים? חפשו בלשונית עדכונים או בספאם, או היכנסו לאזור האישי.";

const REPORT_SOON_OTHER: Partial<Record<Lang, string>> = { en: "within a few minutes", ar: "خلال بضع دقائق" };

/** "קורות החיים יישלחו אליך למייל בשעה-שעתיים הקרובות.", or null when no hour can be promised. */
export function deliveryTime(serviceType: string, now = new Date(), lang: Lang = "he"): string | null {
  const kind = Object.hasOwn(KIND, serviceType) ? KIND[serviceType] : null;
  if (kind === "report" && lang === "he" && !isShabbatInIsrael(now)) return REPORT_SOON;
  const soon = kind === "report" && !isShabbatInIsrael(now) ? REPORT_SOON_OTHER[lang] : undefined;
  return kind ? `${WHAT[lang][kind]} ${soon ?? WHEN[lang][isShabbatInIsrael(now) ? 1 : 0]}.` : null;
}

/** The same, for a page the customer is looking at. */
export function deliveryPromise(serviceType: string, now = new Date(), lang: Lang = "he"): string | null {
  const time = deliveryTime(serviceType, now, lang);
  return time && (time === REPORT_SOON ? `${time} אין צורך להישאר בעמוד.` : `${time} ${REST[lang]}`);
}
