/** Emails of the website flow. One short template; every client email has one next step and one button. */
import { STAGES } from "../../data/site-order.ts";
import { isPrepaid, amountOf } from "./payments.ts";
import type { OrderRow } from "./db.ts";

export type ClientMail =
  | "order" | "paid1" | "materials_in" | "sketch" | "notes_in" | "pay2" | "paid2" | "full" | "pay3" | "paid3" | "live" | "remind" | "hold" | "stopped";

export const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
export const projectUrl = (origin: string, o: Pick<OrderRow, "token">) => `${origin}/services/business-website/project/#${o.token}`;
const nis = (n: number) => `${n.toLocaleString("en-US")} ₪`;

const page = (title: string, paragraphs: string[], button: string, url: string, ref: string) => `<!doctype html><html lang="he" dir="rtl"><body style="margin:0;background:#e4e3de;font-family:Arial,sans-serif;color:#222120">
<div style="max-width:560px;margin:0 auto;padding:32px 24px;background:#ffffff">
<p style="margin:0 0 24px;font-weight:bold">על האספלט</p>
<h1 style="margin:0 0 16px;font-size:26px;line-height:1.2">${title}</h1>
${paragraphs.filter(Boolean).map((p) => `<p style="margin:0 0 14px;font-size:16px;line-height:1.6">${p}</p>`).join("\n")}
<p style="margin:26px 0"><a href="${esc(url)}" style="display:inline-block;padding:14px 26px;background:#3f4a28;color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px">${button}</a></p>
<p style="margin:0;font-size:13px;color:#54524c;line-height:1.5">הקישור אישי, ומי שיש לו אותו רואה את הפרויקט. לא מעבירים אותו הלאה. מספר הזמנה: ${ref}</p>
</div></body></html>`;

export function clientMail(kind: ClientMail, o: OrderRow, origin: string, opts: { paymentsOpen: boolean }): { subject: string; html: string } {
  const url = projectUrl(origin, o);
  const hi = `שלום ${esc(o.name)},`;
  const note = o.note ? [`<strong>הערה מאיתנו:</strong> ${esc(o.note).replace(/\n/g, "<br>")}`] : [];
  const payLine = (pulse: number) =>
    opts.paymentsOpen
      ? `התשלום הבא הוא ${nis(amountOf(o, pulse))}. אפשר לשלם מדף הפרויקט.`
      : `התשלום הבא הוא ${nis(amountOf(o, pulse))}. התשלום המקוון ייפתח בקרוב, ונשלח קישור ברגע שהוא מוכן. לא צריך לעשות כלום עד אז.`;
  const full = isPrepaid(o);
  const T: Record<ClientMail, [string, string[], string]> = {
    order: ["ההזמנה נשמרה", [hi, `שמרנו את התשובות ואת הסגנון שבחרת.`, payLine(0)], "לדף הפרויקט"],
    paid1: [full ? "התשלום התקבל" : "התשלום הראשון התקבל", [hi, "נתקשר אליך לשיחת היכרות קצרה, כדי לתאם מה יהיה באתר לפני שמתחילים.", "עכשיו צריך את החומרים שלך: תמונות, לוגו אם יש, ואישור לטקסטים. אפשר מהטלפון, ואפשר לעצור ולהמשיך אחר כך.", "הסקיצה תהיה מוכנה עד שבועיים מהרגע שהחומרים אצלנו."], "להעלאת החומרים"],
    materials_in: ["קיבלנו את החומרים", [hi, "מתחילים לעבוד על הסקיצה. היא תגיע אליך במייל תוך שבועיים לכל היותר."], "לדף הפרויקט"],
    sketch: ["הסקיצה מוכנה", [hi, "אפשר לגלול בה וללחוץ, בטלפון ובמחשב.", ...note, full ? "יש הערות? כותבים אותן בדף הפרויקט, ואנחנו מתקנים. הכול טוב? מאשרים, ואנחנו בונים. אין עוד תשלום." : "יש הערות? כותבים אותן בדף הפרויקט, ואנחנו מתקנים. הכול טוב? מאשרים וממשיכים לתשלום השני.", full ? "לא רוצה להמשיך? אפשר לעצור כאן, ולקבל בחזרה את החלק של השלבים שעוד לא התחילו." : "לא רוצה להמשיך? אפשר לעצור כאן, בלי שום תשלום נוסף."], "לצפייה בסקיצה"],
    notes_in: ["קיבלנו את ההערות", [hi, "אנחנו מתקנים, ונשלח מייל כשהגרסה החדשה מוכנה."], "לדף הפרויקט"],
    pay2: ["אישרת את הסקיצה", [hi, payLine(1), "אחרי התשלום אנחנו רושמים את הכתובת על שמך ובונים את האתר המלא."], "לדף הפרויקט"],
    paid2: [full ? "אישרת את הסקיצה" : "התשלום השני התקבל", [hi, "אנחנו בונים את האתר המלא ורושמים את הכתובת. נשלח מייל כשהוא מוכן לבדיקה שלך."], "לדף הפרויקט"],
    full: ["האתר המלא מוכן לבדיקה שלך", [hi, "עוברים עליו לפני שהוא עולה לאוויר: טקסטים, טלפון, שעות ותמונות.", ...note, "יש תיקונים? כותבים בדף הפרויקט. הכול נכון? מאשרים."], "לבדיקת האתר"],
    pay3: ["האתר אושר", [hi, payLine(2), "מיד אחרי התשלום האתר עולה לאוויר."], "לדף הפרויקט"],
    paid3: [full ? "האתר אושר" : "התשלום האחרון התקבל", [hi, "אנחנו מעלים את האתר לאוויר ונשלח מייל כשהוא פעיל."], "לדף הפרויקט"],
    live: ["האתר שלך באוויר", [hi, ...(o.live_url ? [`הכתובת: <a href="${esc(o.live_url)}">${esc(o.live_url)}</a>`] : []), "הדומיין והאחסון כלולים לשנתיים. 4 עדכונים קטנים בשנה כלולים במחיר, ובמידה סבירה תמיד נשמח לעזור.", "תודה שבחרת בנו."], "לדף הפרויקט"],
    remind: ["הפרויקט מחכה לך", [hi, `השלב הנוכחי: ${STAGES[o.stage].title}.`, "כל מה שכבר מילאת שמור. ממשיכים מאותה נקודה.", "לא רלוונטי יותר? אפשר לעצור בדף הפרויקט, ולא נשלח עוד תזכורות."], "להמשיך"],
    hold: ["הפרויקט בהמתנה", [hi, "עברו שלושה שבועות, וזו התזכורת האחרונה. אין חיוב. כשיתאים לך, פשוט נכנסים לקישור וממשיכים.", o.stage === "pay1" ? "הזמנה שלא שולמה נשמרת אצלנו 12 חודשים, ואז נמחקת." : "שום דבר לא נמחק."], "לחזור לפרויקט"],
    stopped: ["הפרויקט נעצר", [hi, "עצרנו את העבודה, ולא יהיה שום תשלום נוסף.", o.refund_due ? `${full ? "חלק מהשלבים ששילמת עליהם מראש עוד לא התחילו" : "העבודה על השלב האחרון ששילמת עליו עוד לא התחילה"}, לכן מגיע לך החזר של ${nis(o.refund_due)}, בתוך 14 ימים, לאמצעי התשלום המקורי.` : "", "הקבצים ששלחת יימחקו אצלנו בתוך 90 יום."], "לדף הפרויקט"],
  };
  const [title, body, button] = T[kind];
  return { subject: `${title} | אתר לעסק`, html: page(title, body, button, url, o.id) };
}

export function odedMail(title: string, o: OrderRow, lines: string[], origin: string): { subject: string; html: string } {
  return { subject: `[אתרים] ${title}: ${o.name}`, html: page(esc(title), [`${esc(o.name)}, ${o.id}`, ...lines.map((l) => esc(l).replace(/\n/g, "<br>"))], "לניהול ההזמנה", `${origin}/admin/site-orders?id=${o.id}`, o.id) };
}
