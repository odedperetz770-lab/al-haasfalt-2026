/**
 * Operational inboxes (Oded's decision, 18.11.2026 21:11, confirmed for upload 21:16):
 * request and system alerts go to Oded only; verified payments and invoice problems
 * go to Oded and Shelly. There is no mailbox behind ASPHALT_SYSTEM_EMAIL, so it is on
 * no recipient list (the constant stays exported; customer delivery and the sender
 * address are not affected). Sent one by one so a bounce does not block the others.
 *
 * Working inbox for Shelly is Gmail. The @google.com spelling is not a
 * deliverable mailbox — it is not on this list.
 */
export const ASPHALT_SYSTEM_EMAIL = "asphalt@al-haasfalt.com";
export const ODED_OPS_EMAIL = "odedperetz770@gmail.com";
export const SHELLY_GMAIL = "shelly770a@gmail.com";

export const OPS_ALERT_RECIPIENTS: readonly string[] = [ODED_OPS_EMAIL];

/** Verified payments and invoice problems: Oded plus Shelly. */
export const OPS_PAYMENT_RECIPIENTS: readonly string[] = [...OPS_ALERT_RECIPIENTS, SHELLY_GMAIL];

export const SHELLY_INVOICE_RECIPIENTS: readonly string[] = [SHELLY_GMAIL];

/** Registered business behind the "על האספלט" brand (name being updated at the tax authority). */
export const BUSINESS_LEGAL_NAME = "אספלט שטח ואוטומציה";
export const BUSINESS_ID = "058438144";
/** Empty placeholders pending owner confirmation (Step 6): stay hidden until filled. */
export const BUSINESS_ADDRESS_PENDING = "";
export const BUSINESS_PUBLIC_EMAIL_PENDING = "";
export const BUSINESS_JURISDICTION_DISTRICT_PENDING = "";
export const BUSINESS_FOOTER_TEXT = `על האספלט · ${BUSINESS_LEGAL_NAME} · ע.מ ${BUSINESS_ID} · al-haasfalt.com`;
/** Site footer (Oded, 27.11.2026): no dealer number on every page; it stays in the terms and in emails/documents. */
export const BUSINESS_SITE_FOOTER_TEXT = `על האספלט · ${BUSINESS_LEGAL_NAME} · al-haasfalt.com`;

/**
 * Adds the business line to an email once (every email we send carries it).
 * Customer emails also get the personal-area and refund-policy links.
 */
export function withBusinessFooter(html: string, to = ""): string {
  if (html.includes(`ע.מ ${BUSINESS_ID}`)) return html;
  const isOps = (OPS_PAYMENT_RECIPIENTS as readonly string[]).includes(to.toLowerCase());
  const links = isOps
    ? ""
    : `<a href="${PUBLIC_SITE_ORIGIN}/account/" style="color:#2563eb">האזור האישי</a> · <a href="${PUBLIC_SITE_ORIGIN}/refund-policy/" style="color:#2563eb">לא מרוצים? מדיניות החזרים</a> · <a href="${PUBLIC_SITE_ORIGIN}/contact/" style="color:#2563eb">יצירת קשר</a><br>`;
  const line = `<p dir="rtl" style="margin:18px 0 0;padding-top:10px;border-top:1px solid #e2e8f0;font-family:Arial,sans-serif;font-size:11px;color:#64748b;text-align:center">${links}${BUSINESS_FOOTER_TEXT}</p>`;
  return /<\/body>/i.test(html) ? html.replace(/<\/body>/i, `${line}</body>`) : html + line;
}

/** Branded From: never a generic PayPal/Apple Pay sender. */
export const BRANDED_FROM_DEFAULT = "על האספלט <noreply@al-haasfalt.com>";

export const PUBLIC_SITE_ORIGIN = "https://al-haasfalt.com";

export function crmRequestUrl(origin: string, serviceRequestId: string): string {
  return `${origin.replace(/\/$/, "")}/admin/requests/${serviceRequestId}`;
}

export function adminFileUrl(origin: string, fileId: string): string {
  return `${origin.replace(/\/$/, "")}/admin/files/${fileId}`;
}
