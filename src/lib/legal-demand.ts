// The three demand-letter services (הרעת תנאים / השבת פיקדון / ביטול עסקה).
//
// Each one takes the client's own facts plus their uploaded evidence and
// produces a print-ready demand letter with the exhibits numbered as נספחים.
// The letter is a DRAFT the client sends themselves - it is not legal advice
// and it never cites a specific statute section, because nothing here is
// grounded in verified statute text (see the GoReady legal-grounding gap).
// Wording therefore stays factual: what happened, what is demanded, by when.

import { PRICES } from "../config/prices";
import { LEGAL_DISCLAIMER_PARAGRAPHS, LEGAL_DISCLAIMER_TITLE } from "./legal-disclaimer";
import { LEGAL_SHIELD_FOOTER_NOTICE } from "../content/disclaimers";

export const LEGAL_DEMAND_KINDS = ["worsened_terms", "deposit_recovery", "deal_cancellation"] as const;
export type LegalDemandKind = (typeof LEGAL_DEMAND_KINDS)[number];

export interface LegalDemandService {
  kind: LegalDemandKind;
  /** service_requests.service_type and service_prices.service_id */
  serviceType: string;
  slug: string;
  labelHe: string;
  amountIls: number;
  /** One factual line describing the deliverable. Not marketing copy. */
  deliverableHe: string;
  /** Subject line of the produced letter. */
  letterSubjectHe: string;
  /** Who the letter is addressed to, by default. */
  addresseeHintHe: string;
}

export const LEGAL_DEMAND_SERVICES: Record<LegalDemandKind, LegalDemandService> = {
  worsened_terms: {
    kind: "worsened_terms",
    serviceType: "worsened_terms",
    slug: "worsened-terms",
    labelHe: "הרעת תנאים",
    amountIls: PRICES.worsened_terms,
    deliverableHe: "מכתב דרישה מוכן לשליחה למעסיק בגין שינוי חד-צדדי בתנאי העבודה, עם הראיות שהעליתם מצורפות כנספחים ממוספרים.",
    letterSubjectHe: "דרישה להשבת תנאי העבודה שהורעו באופן חד-צדדי",
    addresseeHintHe: "המעסיק",
  },
  deposit_recovery: {
    kind: "deposit_recovery",
    serviceType: "deposit_recovery",
    slug: "deposit-recovery",
    labelHe: "השבת פיקדון",
    amountIls: PRICES.deposit_recovery,
    deliverableHe: "מכתב דרישה מוכן לשליחה להשבת פיקדון שלא הוחזר, עם הראיות שהעליתם מצורפות כנספחים ממוספרים.",
    letterSubjectHe: "דרישה להשבת פיקדון",
    addresseeHintHe: "מחזיק הפיקדון",
  },
  deal_cancellation: {
    kind: "deal_cancellation",
    serviceType: "deal_cancellation",
    slug: "deal-cancellation",
    labelHe: "ביטול עסקה",
    amountIls: PRICES.deal_cancellation,
    deliverableHe: "מכתב ביטול עסקה ודרישת החזר כספי מוכן לשליחה לעוסק, עם הראיות שהעליתם מצורפות כנספחים ממוספרים.",
    letterSubjectHe: "הודעת ביטול עסקה ודרישת החזר כספי",
    addresseeHintHe: "העוסק / בית העסק",
  },
};

export function isLegalDemandKind(value: string): value is LegalDemandKind {
  return (LEGAL_DEMAND_KINDS as readonly string[]).includes(value);
}

export function legalDemandServiceBySlug(slug: string): LegalDemandService | null {
  return Object.values(LEGAL_DEMAND_SERVICES).find((s) => s.slug === slug) ?? null;
}

export interface LegalDemandFacts {
  /** The person sending the letter. */
  senderName: string;
  senderCity?: string;
  senderIdSuffix?: string;
  /** The other side. */
  addresseeName: string;
  addresseeAddress?: string;
  /** What is being demanded, in shekels, when the client stated an amount. */
  amountIls?: number;
  /** When the triggering event happened (free text as the client typed it). */
  eventDate?: string;
  /** The client's own account of what happened. Never rewritten here. */
  clientAccount: string;
  /** Days given to comply before escalation. */
  responseDays: number;
}

export interface LegalDemandExhibit {
  /** 1-based number as it appears in the letter (נספח 1, נספח 2 ...). */
  number: number;
  originalFilename: string;
  mimeType: string;
  /** Client's own one-line description, when supplied. */
  noteHe?: string;
}

export interface LegalDemandLetter {
  subject: string;
  /** Paragraphs in order. Plain text - the renderer escapes and wraps them. */
  paragraphs: string[];
  exhibits: LegalDemandExhibit[];
  closing: string;
}

const DEFAULT_RESPONSE_DAYS = 14;

/** Human date for the letter head. Israel-local, no time component. */
function letterDateHe(now = new Date()): string {
  return now.toLocaleDateString("he-IL", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jerusalem" });
}

function amountPhrase(amountIls?: number): string {
  return amountIls && amountIls > 0 ? `${amountIls.toLocaleString("he-IL")} ₪` : "";
}

/**
 * Builds the letter from the client's own facts. Deterministic and offline:
 * no model call, so the same inputs always produce the same letter and nothing
 * is invented beyond the fixed scaffolding sentences.
 */
export function buildLegalDemandLetter(
  kind: LegalDemandKind,
  facts: LegalDemandFacts,
  exhibits: LegalDemandExhibit[],
  now = new Date(),
): LegalDemandLetter {
  const service = LEGAL_DEMAND_SERVICES[kind];
  const days = facts.responseDays > 0 ? facts.responseDays : DEFAULT_RESPONSE_DAYS;
  const amount = amountPhrase(facts.amountIls);
  const when = facts.eventDate?.trim();

  const opening: string[] = [
    `תאריך: ${letterDateHe(now)}`,
    `לכבוד: ${facts.addresseeName}${facts.addresseeAddress ? `, ${facts.addresseeAddress}` : ""}`,
    `מאת: ${facts.senderName}${facts.senderCity ? `, ${facts.senderCity}` : ""}`,
  ];

  const body: string[] = [];
  if (kind === "worsened_terms") {
    body.push(
      `אני פונה אליכם בעניין שינוי חד-צדדי בתנאי העבודה שלי${when ? `, שנכנס לתוקף ב-${when}` : ""}, שלא הוסכם עליי ולא ניתנה לי הסכמה מראש.`,
    );
    body.push(`להלן תיאור העובדות כפי שהן:\n${facts.clientAccount.trim()}`);
    body.push(
      `אני דורש/ת להשיב את תנאי העבודה למצבם קודם לשינוי${amount ? `, ולשלם לי את ההפרש שנצבר עד כה בסך ${amount}` : ""}, בתוך ${days} ימים ממועד מכתב זה.`,
    );
  } else if (kind === "deposit_recovery") {
    body.push(
      `אני פונה אליכם בדרישה להשבת פיקדון שהופקד בידיכם${when ? ` ב-${when}` : ""} ולא הושב לי עד היום.`,
    );
    body.push(`להלן תיאור העובדות כפי שהן:\n${facts.clientAccount.trim()}`);
    body.push(
      `אני דורש/ת את השבת הפיקדון${amount ? ` בסך ${amount}` : ""} במלואו, בתוך ${days} ימים ממועד מכתב זה.`,
    );
  } else {
    body.push(
      `אני מודיע/ה בזאת על ביטול העסקה שנערכה ביני ובינכם${when ? ` ב-${when}` : ""}, ודורש/ת החזר כספי מלא.`,
    );
    body.push(`להלן תיאור העובדות כפי שהן:\n${facts.clientAccount.trim()}`);
    body.push(
      `אני דורש/ת החזר${amount ? ` בסך ${amount}` : " של הסכום ששולם"} בתוך ${days} ימים ממועד מכתב זה, וכן הפסקת כל חיוב עתידי בגין עסקה זו.`,
    );
  }

  if (exhibits.length > 0) {
    body.push(
      `לתמיכה בדרישה מצורפים ${exhibits.length === 1 ? "נספח" : `${exhibits.length} נספחים`} המסומנים להלן, המהווים חלק בלתי נפרד ממכתב זה.`,
    );
  }
  body.push(
    `ככל שלא אקבל מענה עניני בתוך ${days} ימים, אשקול את המשך הטיפול בעניין, לרבות פנייה לערכאות המתאימות. אין באמור משום ויתור על זכות כלשהי.`,
  );

  return {
    subject: `הנדון: ${service.letterSubjectHe}`,
    paragraphs: [...opening, "", ...body],
    exhibits,
    closing: `בכבוד רב,\n${facts.senderName}`,
  };
}

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function exhibitKindHe(mimeType: string): string {
  if (mimeType.startsWith("image/")) return "צילום";
  if (mimeType.startsWith("audio/")) return "הקלטה";
  if (mimeType === "application/pdf") return "מסמך PDF";
  return "מסמך";
}

/**
 * Print-ready letter page.
 *
 * "PDF" is produced by the browser's own print-to-PDF from this page rather
 * than by a PDF writer library: generating Hebrew RTL text in a Worker with
 * pdf-lib has no bidi shaping and comes out reversed, so a print stylesheet is
 * the honest way to get a correct Hebrew document. Matches how the driver-shield
 * letter and the small-claims reports are already delivered.
 */
export function renderLegalDemandLetterHtml(args: {
  service: LegalDemandService;
  letter: LegalDemandLetter;
  caseNumber: string;
}): string {
  const { service, letter, caseNumber } = args;
  const paragraphs = letter.paragraphs
    .map((p) => (p === "" ? `<div class="spacer"></div>` : `<p>${esc(p).replace(/\n/g, "<br>")}</p>`))
    .join("\n");
  const exhibitRows = letter.exhibits
    .map(
      (x) => `<tr>
        <td class="num">נספח ${x.number}</td>
        <td>${esc(exhibitKindHe(x.mimeType))}</td>
        <td>${esc(x.originalFilename)}</td>
        <td>${esc(x.noteHe ?? "")}</td>
      </tr>`,
    )
    .join("\n");

  return `<!doctype html>
<html dir="rtl" lang="he">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(service.labelHe)} — מכתב דרישה | על האספלט</title>
<style>
  :root { color-scheme: light; }
  body { font-family: "Heebo", Arial, sans-serif; color: #10192b; background: #eef1f5; margin: 0; padding: 24px 16px; line-height: 1.75; }
  .sheet { background: #fff; max-width: 780px; margin: 0 auto; padding: 48px 56px; box-shadow: 0 10px 30px rgba(16,25,43,0.12); }
  .brand { font-size: 12px; letter-spacing: 0.14em; font-weight: 800; color: #4a8db7; text-transform: uppercase; }
  h1 { font-size: 20px; margin: 18px 0 4px; }
  .case { font-size: 12px; color: #667; margin-bottom: 28px; }
  p { margin: 0 0 12px; }
  .spacer { height: 14px; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 14px; }
  th, td { border: 1px solid #d7dde6; padding: 7px 10px; text-align: right; vertical-align: top; }
  th { background: #f4f6f9; font-weight: 800; }
  td.num { white-space: nowrap; font-weight: 800; }
  h2 { font-size: 15px; margin: 30px 0 6px; }
  .closing { margin-top: 34px; white-space: pre-line; font-weight: 700; }
  .disclaimer { margin-top: 36px; padding-top: 14px; border-top: 1px solid #d7dde6; font-size: 12px; color: #5a6475; }
  .actions { max-width: 780px; margin: 0 auto 16px; text-align: center; }
  .actions button { font: inherit; font-weight: 800; background: #f4a236; color: #1a2a4a; border: 0; border-radius: 8px; padding: 10px 18px; cursor: pointer; }
  @media print {
    body { background: #fff; padding: 0; }
    .sheet { box-shadow: none; max-width: none; padding: 0; }
    .actions { display: none; }
    @page { margin: 18mm; }
  }
</style>
</head>
<body>
  <div class="actions"><button type="button" onclick="window.print()">הדפסה / שמירה כ-PDF</button></div>
  <div class="sheet">
    <div class="brand">על האספלט · ${esc(service.labelHe)}</div>
    <h1>${esc(letter.subject)}</h1>
    <div class="case">מספר תיק: ${esc(caseNumber)}</div>
    ${paragraphs}
    ${
      letter.exhibits.length > 0
        ? `<h2>רשימת נספחים</h2>
    <table>
      <thead><tr><th>סימון</th><th>סוג</th><th>שם הקובץ</th><th>הערת המבקש/ת</th></tr></thead>
      <tbody>${exhibitRows}</tbody>
    </table>`
        : ""
    }
    <div class="closing">${esc(letter.closing)}</div>
    <div class="disclaimer">
      <strong>${esc(LEGAL_DISCLAIMER_TITLE)}:</strong> ${LEGAL_DISCLAIMER_PARAGRAPHS.map((p) => esc(p)).join(" ")}
      <div style="margin-top: 8px; font-weight: bold; border-top: 1px dashed #d7dde6; padding-top: 6px;">${esc(LEGAL_SHIELD_FOOTER_NOTICE)}</div>
    </div>
  </div>
</body>
</html>`;
}
