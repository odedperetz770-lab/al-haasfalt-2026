/**
 * Small Claims & Defensive Legal Engine (Dual Claim / Defense Processor)
 *
 * Implements:
 * 1. Dual role handling: Plaintiff (כתב תביעה) and Defendant (כתב הגנה / מענה למכתב התראה / דחיית דרישת חוב).
 * 2. Statutory jurisdiction ceiling validation (SMALL_CLAIMS_CEILING_ILS, see ../small-claims-ceiling).
 * 3. Self-authoring (section 20 of the Bar Association Law): only the customer's own words
 *    are placed in the document — no added denials, accusations or requests for costs.
 *    Where the customer wrote nothing, a bracketed "write here in your words" line is left.
 * 4. Mandatory Statutory Self-Help Watermark on every generated document.
 */

import { SMALL_CLAIMS_CEILING_ILS } from "../small-claims-ceiling";

export type SmallClaimRole = "plaintiff" | "defendant";
export type ThreatType = "small_claim" | "demand_letter" | "collection_notice";

export const SMALL_CLAIMS_STATUTORY_CAP_ILS = SMALL_CLAIMS_CEILING_ILS;

export const MANDATORY_SELF_HELP_FOOTER =
  "מסמך זה הופק אוטומטית באמצעות מערכת טכנולוגית (Self-Help) באתר 'על האספלט'. המסמך מהווה טיוטה להמחשה בלבד, אינו בגדר ייעוץ משפטי, והאחריות על הגשתו ודיוקו חלה על המשתמש בלבד.";

/** Title of the facts section; the free preview finds the section by it. */
const FACTS_HEADING = "מה קרה";

export interface PartyDetails {
  name: string;
  id_number?: string;
  address: string;
  phone?: string;
  email?: string;
}

export interface AllegationDenial {
  clause_num: number | string;
  plaintiff_allegation?: string;
  denial_reason: string;
}

export interface DualClaimProcessInput {
  role: SmallClaimRole;
  threat_type?: ThreatType;
  court_city?: string;
  plaintiff: PartyDetails;
  defendant: PartyDetails;
  claim_amount_ils?: number;
  claim_topics?: string[];
  factual_chronology?: Array<{ date?: string; event: string; doc_ref?: string }>;
  allegations_denial?: AllegationDenial[];
  threat_document_text?: string;
  defense_narrative?: string;
  requested_remedies?: string[];
  annexes?: Array<{ title: string; filename?: string }>;
}

export interface DualClaimProcessOutput {
  ok: boolean;
  role: SmallClaimRole;
  threat_type?: ThreatType;
  document_title: string;
  court_name_he: string;
  claim_amount_ils: number;
  parties: {
    plaintiff: PartyDetails;
    defendant: PartyDetails;
  };
  structured_sections: {
    heading: string;
    items: string[];
  }[];
  document_html: string;
  statutory_watermark: string;
  validation_errors?: string[];
}

export function processSmallClaimOrDefense(
  input: DualClaimProcessInput
): DualClaimProcessOutput {
  const errors: string[] = [];

  const isDefendant = input.role === "defendant";
  const threatType = input.threat_type || (isDefendant ? "small_claim" : undefined);

  // 1. Validate Statutory Cap for claims and small claim defenses
  const amount = Number(input.claim_amount_ils) || 0;
  if (!isDefendant && amount > SMALL_CLAIMS_STATUTORY_CAP_ILS) {
    errors.push(
      `סכום התביעה (${amount.toLocaleString("he-IL")} ₪) עולה על תקרת הסמכות הסטטוטורית של בית המשפט לתביעות קטנות (${SMALL_CLAIMS_STATUTORY_CAP_ILS.toLocaleString("he-IL")} ₪). תביעה מעל סכום זה יש להגיש לבית משפט השלום.`
    );
  }

  if (!input.plaintiff?.name || !input.plaintiff?.address) {
    errors.push("פרטי התובע / השולח חסרים (שם מלא וכתובת הינם שדות חובה).");
  }

  if (!input.defendant?.name || !input.defendant?.address) {
    errors.push("פרטי הנתבע / הנמען חסרים (שם מלא וכתובת הינם שדות חובה).");
  }

  if (errors.length > 0) {
    return {
      ok: false,
      role: input.role,
      threat_type: threatType,
      document_title: isDefendant ? "כתב הגנה / מכתב תגובה (שגוי)" : "כתב תביעה (שגוי)",
      court_name_he: `בית המשפט לתביעות קטנות ב${input.court_city || "ישראל"}`,
      claim_amount_ils: amount,
      parties: { plaintiff: input.plaintiff, defendant: input.defendant },
      structured_sections: [],
      document_html: "",
      statutory_watermark: MANDATORY_SELF_HELP_FOOTER,
      validation_errors: errors,
    };
  }

  const courtName = threatType === "demand_letter" || threatType === "collection_notice"
    ? "מענה רשמי למכתב התראה"
    : `בית המשפט לתביעות קטנות ב${input.court_city || "תל אביב - יפו"}`;

  let docTitle = "כתב תביעה";
  if (isDefendant) {
    if (threatType === "demand_letter") {
      docTitle = "מכתב תגובה ודחיית דרישת תשלום";
    } else if (threatType === "collection_notice") {
      docTitle = "מענה והכחשת חוב להתראת גבייה";
    } else {
      docTitle = "כתב הגנה בתביעה קטנה";
    }
  }

  // Build Structured Sections
  const sections: Array<{ heading: string; items: string[] }> = [];

  // Section 1: Parties Overview
  sections.push({
    heading: "הצדדים להליך",
    items: [
      `${isDefendant ? "הצד הפונה/התובע" : "התובע"}: ${input.plaintiff.name}, ת.ז/ח.פ: <bdi>${input.plaintiff.id_number || "לא צוין"}</bdi>, כתובת: ${input.plaintiff.address}, טלפון: <bdi>${input.plaintiff.phone || "-"}</bdi>`,
      `${isDefendant ? "הנתבע/המשיב" : "הנתבע"}: ${input.defendant.name}, ת.ז/ח.פ: <bdi>${input.defendant.id_number || "לא צוין"}</bdi>, כתובת: ${input.defendant.address}, טלפון: <bdi>${input.defendant.phone || "-"}</bdi>`,
    ],
  });

  // Helper: format YYYY-MM-DD into Israeli DD.MM.YYYY
  const fmtIlDate = (raw?: string): string => {
    const s = String(raw || "").trim();
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? `${m[3]}.${m[2]}.${m[1]}` : s;
  };
  const fmtExhibitRef = (raw?: string): string => {
    const s = String(raw || "").trim().replace(/^נספח\s*[:：]\s*/, "");
    if (!s) return "";
    return /^נספח(?:\s|$)/.test(s) ? ` (${s})` : ` (נספח ${s})`;
  };

  // Section 2: Local Jurisdiction (Claimant in court claim)
  const isCourtClaim = !isDefendant && threatType !== "demand_letter" && threatType !== "collection_notice";
  if (isCourtClaim) {
    const courtCity = input.court_city || "תל אביב - יפו";
    sections.push({
      heading: "סמכות מקומית",
      items: [
        `לבית משפט נכבד זה (${courtCity}) הסמכות המקומית לדון בתביעה לפי תקנה 2 לתקנות שיפוט בתביעות קטנות (סדרי דין), התשל״ז-1976 — על פי מען הנתבע / מקום ביצוע העסקה או האירוע.`,
      ],
    });
  }

  // Section 3: Chronology / Factual Grounding
  const exhibitRows: Array<{ ref: string; date: string; desc: string }> = [];
  const factsList = (input.factual_chronology || []).map((item) => {
    const ilDate = fmtIlDate(item.date);
    const refTag = fmtExhibitRef(item.doc_ref);
    if (item.doc_ref && item.doc_ref.trim()) {
      const cleanRef = item.doc_ref.trim().replace(/^נספח\s*[:：]\s*/, "");
      exhibitRows.push({
        ref: /^נספח(?:\s|$)/.test(cleanRef) ? cleanRef : `נספח ${cleanRef}`,
        date: ilDate || "—",
        desc: item.event,
      });
    }
    return `${ilDate ? `${ilDate} — ` : ""}${item.event}${refTag}`;
  });
  if (input.defense_narrative && input.defense_narrative.trim()) {
    factsList.push(input.defense_narrative.trim());
  }

  sections.push({
    heading: isDefendant ? `${FACTS_HEADING}, לפי הגרסה שלי` : FACTS_HEADING,
    items: factsList.length > 0 ? factsList : ["[כאן כותבים במילים שלכם מה קרה, לפי סדר הזמנים]"],
  });

  // Section 4 (defense): the customer's own answer to each paragraph of the claim — nothing added.
  if (isDefendant) {
    const answers = (input.allegations_denial ?? [])
      .filter((d) => d.denial_reason && d.denial_reason.trim())
      .map((d) => `לגבי סעיף ${d.clause_num} בכתב התביעה: ${d.denial_reason.trim()}`);
    sections.push({
      heading: "התשובה שלי לטענות שבכתב התביעה",
      items: answers.length ? answers : ["[כאן כותבים במילים שלכם את התשובה לכל סעיף בכתב התביעה]"],
    });
  }

  // Section 5: what the customer asks for — only what they wrote + standard statutory linkage & court fee line.
  const remedies: string[] = [];
  if (!isDefendant && amount > 0) {
    remedies.push(
      `חיוב הנתבע בתשלום סך של ${amount.toLocaleString("he-IL")} ₪, בתוספת הפרשי הצמדה וריבית כחוק מיום הגשת התביעה ועד למועד התשלום המלא בפועל.`,
    );
    remedies.push("החזר אגרת בית משפט והוצאות משפט כפי שייקבע בית המשפט הנכבד.");
  }
  (input.requested_remedies ?? []).map((r) => r.trim()).filter(Boolean).forEach((r) => remedies.push(r));
  if (remedies.length > 0) {
    sections.push({
      heading: isDefendant ? "מה אני מבקש/ת" : "מה אני מבקש/ת מבית המשפט",
      items: remedies,
    });
  } else if (!isDefendant) {
    sections.push({
      heading: "מה אני מבקש/ת מבית המשפט",
      items: ["[כאן כותבים במילים שלכם מה אתם מבקשים]"],
    });
  }

  // Number sections in the order they appear. Fixed numbers drifted: a claim went 1, 2, 4 and a
  // defense had two sections numbered 3.
  sections.forEach((sec, i) => {
    sec.heading = `${i + 1}. ${sec.heading}`;
  });

  // Build Court-Ready HTML
  const sectionsHtml = sections
    .map(
      (sec) => `
    <div style="margin-bottom: 22px;">
      <h3 style="font-size: 13pt; font-weight: bold; color: #1e293b; border-bottom: 1.5px solid #cbd5e1; padding-bottom: 4px; margin-bottom: 10px;">${sec.heading}</h3>
      <ol style="margin: 0; padding-right: 20px; line-height: 1.7; font-size: 11pt; color: #0f172a;">
        ${sec.items.map((it) => `<li style="margin-bottom: 8px;">${it}</li>`).join("")}
      </ol>
    </div>
  `
    )
    .join("");

  const documentHtml = `
<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="utf-8"/>
  <title>${docTitle} - ${courtName}</title>
  <style>
    @page {
      size: A4;
      margin: 20mm 15mm 20mm 15mm;
      @bottom-center {
        content: "${MANDATORY_SELF_HELP_FOOTER}";
        font-size: 7.5pt;
        color: #64748b;
        font-family: sans-serif;
      }
    }
    body {
      font-family: 'David', 'Frank Ruehl', 'Times New Roman', serif;
      font-size: 11pt;
      line-height: 1.6;
      color: #0f172a;
      direction: rtl;
      margin: 0;
      padding: 24px;
    }
    .watermark-banner {
      border: 1.5px dashed #d97706;
      background: #fef3c7;
      color: #78350f;
      padding: 8px 12px;
      text-align: center;
      font-size: 9pt;
      font-weight: bold;
      border-radius: 6px;
      margin-bottom: 20px;
      font-family: sans-serif;
    }
    .court-header {
      text-align: center;
      margin-bottom: 25px;
    }
    .court-header .court-title {
      font-size: 16pt;
      font-weight: bold;
      margin: 0 0 6px 0;
    }
    .parties-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 25px;
      font-size: 11pt;
    }
    .parties-table td {
      padding: 6px 10px;
      vertical-align: top;
    }
    .footer-watermark {
      margin-top: 30px;
      padding: 10px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      font-size: 8pt;
      color: #475569;
      font-family: sans-serif;
      text-align: center;
      line-height: 1.4;
    }
  </style>
</head>
<body>
  <div class="watermark-banner">
    ⚠️ ${MANDATORY_SELF_HELP_FOOTER}
  </div>

  <div class="court-header">
    <p class="court-title">${threatType === "demand_letter" || threatType === "collection_notice" ? docTitle : `ב${courtName}`}</p>
    <div style="font-size: 14pt; font-weight: bold; text-decoration: underline; margin-top: 10px;">${docTitle}</div>
    ${amount > 0 ? `<div style="font-size: 10pt; color: #475569; margin-top: 4px;">סכום: ${amount.toLocaleString("he-IL")} ₪</div>` : ""}
  </div>

  <table class="parties-table">
    <tr>
      <td style="width: 50%;">
        <strong>${isDefendant ? "הצד הפונה / התובע:" : "התובע:"}</strong><br/>
        ${input.plaintiff.name}<br/>
        ${input.plaintiff.address}<br/>
        ${input.plaintiff.phone ? `טל: ${input.plaintiff.phone}` : ""}
      </td>
      <td style="width: 50%; text-align: left;">
        <strong>${isDefendant ? "הנתבע / המשיב:" : "הנתבע:"}</strong><br/>
        ${input.defendant.name}<br/>
        ${input.defendant.address}<br/>
        ${input.defendant.phone ? `טל: ${input.defendant.phone}` : ""}
      </td>
    </tr>
  </table>

  ${sectionsHtml}

  ${
    isCourtClaim
      ? `<div style="margin: 22px 0; padding: 12px 14px; border: 1px solid #cbd5e1; border-radius: 6px; background: #f8fafc; font-size: 10.5pt;">
    <strong>הצהרה לפי סעיף 60(ב) לחוק בתי המשפט [נוסח משולב], התשמ״ד-1984:</strong>
    אני מצהיר/ה כי הגשתי / לא הגשתי (מוחקים את המיותר) בשנה האחרונה יותר מחמש תביעות קטנות בבית משפט זה.
  </div>`
      : ""
  }

  ${
    exhibitRows.length > 0
      ? `<div style="margin: 22px 0;">
    <h3 style="font-size: 12pt; font-weight: bold; color: #1e293b; border-bottom: 1.5px solid #cbd5e1; padding-bottom: 4px; margin-bottom: 8px;">רשימת נספחים</h3>
    <table style="width: 100%; border-collapse: collapse; font-size: 10pt;">
      <thead>
        <tr style="background: #f1f5f9;">
          <th style="border: 1px solid #cbd5e1; padding: 6px 8px; text-align: right;">סימון</th>
          <th style="border: 1px solid #cbd5e1; padding: 6px 8px; text-align: right;">תאריך</th>
          <th style="border: 1px solid #cbd5e1; padding: 6px 8px; text-align: right;">תיאור המסמך / האירוע</th>
        </tr>
      </thead>
      <tbody>
        ${exhibitRows
          .map(
            (r) =>
              `<tr><td style="border: 1px solid #cbd5e1; padding: 6px 8px; font-weight: bold;">${r.ref}</td><td style="border: 1px solid #cbd5e1; padding: 6px 8px;">${r.date}</td><td style="border: 1px solid #cbd5e1; padding: 6px 8px;">${r.desc}</td></tr>`,
          )
          .join("")}
      </tbody>
    </table>
  </div>`
      : ""
  }

  <div style="margin-top: 36px; display: flex; justify-content: space-between; align-items: flex-end;">
    <div>תאריך: ${(() => { const d = new Date(); return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`; })()}</div>
    <div style="border-top: 1px solid #000; width: 180px; text-align: center; padding-top: 4px;">
      חתימת ${isDefendant ? "הנתבע" : "התובע"}
    </div>
  </div>

  <div class="footer-watermark">
    ${MANDATORY_SELF_HELP_FOOTER}
  </div>
</body>
</html>
`.trim();

  return {
    ok: true,
    role: input.role,
    threat_type: threatType,
    document_title: docTitle,
    court_name_he: courtName,
    claim_amount_ils: amount,
    parties: { plaintiff: input.plaintiff, defendant: input.defendant },
    structured_sections: sections,
    document_html: documentHtml,
    statutory_watermark: MANDATORY_SELF_HELP_FOOTER,
  };
}

/** Shown at the end of the free preview and on the live sheet. */
export const PARTIAL_PREVIEW_LOCK_TEXT = "זו תצוגה חלקית. המסמך המלא, ההדפסה וההורדה נפתחים אחרי התשלום.";
export const PARTIAL_PREVIEW_WATERMARK = "תצוגה חלקית — לא להגשה";
/** Share of the facts text shown before payment. */
export const PARTIAL_PREVIEW_FACTS_SHARE = 0.35;

function escHtml(v: string): string {
  return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** First part of a text, cut on a word boundary, followed by an ellipsis. */
export function cutOnWordBoundary(text: string, share: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const target = Math.max(1, Math.floor(clean.length * share));
  let cut = clean.lastIndexOf(" ", target);
  if (cut <= 0) cut = clean.indexOf(" ", target);
  if (cut <= 0) cut = Math.min(clean.length, target);
  return clean.slice(0, cut).trim() + "…";
}

/**
 * What the public (pre-payment) endpoint returns: header, parties and only the beginning of the
 * facts. No remaining facts, no requested remedies, no signature, no exhibits; the full document
 * is produced only after payment. `structured_sections` keeps the titles with empty bodies.
 */
export function buildPartialSmallClaimPreview(input: DualClaimProcessInput, full: DualClaimProcessOutput) {
  // By title, not by position: a section added before the facts (28.12.2026) emptied the free preview.
  const factsSection = full.structured_sections.find((sec) => sec.heading.includes(FACTS_HEADING));
  const factsText = (factsSection?.items ?? []).join(" ");
  const factsHead = escHtml(cutOnWordBoundary(factsText, PARTIAL_PREVIEW_FACTS_SHARE));
  const isDefendant = input.role === "defendant";
  const amount = full.claim_amount_ils;
  const docTitle = escHtml(full.document_title);
  const courtName = escHtml(full.court_name_he);
  const headLine =
    full.threat_type === "demand_letter" || full.threat_type === "collection_notice" ? docTitle : `ב${courtName}`;
  const amountLine =
    amount > 0
      ? `<div style="font-size: 10pt; margin-top: 4px;">סכום: ${amount.toLocaleString("he-IL")} ₪</div>`
      : "";
  const p = input.plaintiff;
  const d = input.defendant;
  const html = `
<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="utf-8"/>
  <title>${docTitle} - ${PARTIAL_PREVIEW_WATERMARK}</title>
  <style>
    .sc-partial-doc { font-family: "David", "Frank Ruehl", "Times New Roman", serif; font-size: 11pt; line-height: 1.6; color: #2E2118; direction: rtl; margin: 0; padding: 24px; position: relative; overflow: hidden; }
    .sc-partial-doc .court-header { text-align: center; margin-bottom: 25px; }
    .sc-partial-doc .court-header .court-title { font-size: 16pt; font-weight: bold; margin: 0 0 6px 0; }
    .sc-partial-doc .parties-table { width: 100%; border-collapse: collapse; margin-bottom: 25px; font-size: 11pt; }
    .sc-partial-doc .parties-table td { padding: 6px 10px; vertical-align: top; }
    .sc-partial-doc .partial-watermark { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; font-size: 40pt; font-weight: bold; color: rgba(46, 33, 24, 0.12); transform: rotate(-30deg); white-space: nowrap; font-family: sans-serif; }
    .sc-partial-doc .partial-lock { margin-top: 24px; padding: 14px; border: 1.5px dashed #B5533C; border-radius: 8px; background: #FFFBF4; text-align: center; font-weight: bold; font-family: sans-serif; }
  </style>
</head>
<body>
<div class="sc-partial-doc">
  <div class="partial-watermark" aria-hidden="true">${PARTIAL_PREVIEW_WATERMARK}</div>
  <div class="court-header">
    <p class="court-title">${headLine}</p>
    <div style="font-size: 14pt; font-weight: bold; margin-top: 10px;">${docTitle}</div>
    ${amountLine}
  </div>
  <table class="parties-table">
    <tr>
      <td style="width: 50%;"><strong>${isDefendant ? "הצד הפונה / התובע:" : "התובע:"}</strong><br/>${escHtml(p.name)}<br/>${escHtml(p.address)}</td>
      <td style="width: 50%; text-align: left;"><strong>${isDefendant ? "הנתבע / המשיב:" : "הנתבע:"}</strong><br/>${escHtml(d.name)}<br/>${escHtml(d.address)}</td>
    </tr>
  </table>
  <div style="margin-bottom: 22px;">
    <h3 style="font-size: 13pt; font-weight: bold; border-bottom: 1.5px solid #cbd5e1; padding-bottom: 4px; margin-bottom: 10px;">${escHtml(factsSection?.heading ?? "")}</h3>
    <p style="margin: 0; line-height: 1.7;">${factsHead}</p>
  </div>
  <div class="partial-lock">${PARTIAL_PREVIEW_LOCK_TEXT}</div>
</div>
</body>
</html>`.trim();

  return {
    ok: true as const,
    partial: true as const,
    role: full.role,
    threat_type: full.threat_type,
    document_title: full.document_title,
    court_name_he: full.court_name_he,
    claim_amount_ils: full.claim_amount_ils,
    parties: full.parties,
    structured_sections: full.structured_sections.map((sec) => ({ heading: sec.heading, items: [] as string[] })),
    document_html: html,
    statutory_watermark: full.statutory_watermark,
  };
}

/**
 * Worker Endpoint Handler: POST /api/services/small-claim/process
 */
export async function handleSmallClaimProcessEndpoint(
  request: Request,
  env?: any
): Promise<Response> {
  try {
    const body = (await request.json().catch(() => ({}))) as DualClaimProcessInput;

    if (!body || !body.role) {
      return Response.json(
        { ok: false, error: "Missing required parameter: role ('plaintiff' | 'defendant')" },
        { status: 400 }
      );
    }

    // No AI here: this runs before payment, and the document holds only the customer's words.
    const result = processSmallClaimOrDefense(body);

    if (!result.ok) {
      return Response.json(
        { ok: false, errors: result.validation_errors },
        { status: 422 }
      );
    }

    // Pre-payment: only a partial preview leaves the server. The full text is built again after payment.
    return Response.json(buildPartialSmallClaimPreview(body, result), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "X-Statutory-Cap-Ils": String(SMALL_CLAIMS_STATUTORY_CAP_ILS),
      },
    });
  } catch (err: any) {
    console.error("[SmallClaimProcessEndpoint] Error:", err);
    return Response.json(
      { ok: false, error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
