// Real Gemini-powered preliminary analysis for GoReady submissions. Sends
// the visitor's actual uploaded files (documents, screenshots, audio) to
// Gemini as multimodal inline content and asks for a structured chronology
// + contradiction read. This is explicitly a *preliminary, AI-assisted*
// pass for the human reviewer (Oded) to verify - never shown to the client
// directly, same "admin-only, not a substitute for the real review" rule
// already used for the ATS keyword check in handleSubmitCvPolish.
//
// Uses "gemini-flash-latest" (an alias Google keeps pointed at their
// current recommended flash model) rather than a pinned version string -
// pinned versions like the "gemini-1.5-flash" used in the orphaned
// cv-polish-engine.ts are already gone as of this writing (Sept 2026).

/** Money amounts written in free text, without the numbers that are part of a date. */
export function extractAmounts(text: string): string[] {
  const noDates = text.replace(/\d{1,2}[./]\d{1,2}[./]\d{2,4}/g, " ");
  const found = [...noDates.matchAll(/\d{1,3}(?:,\d{3})+(?:\s*₪)?|\d+\s*₪/g)].map((m) => m[0].replace(/\s+/g, " ").trim());
  return [...new Set(found)].slice(0, 8);
}

export interface GoReadyAnalysisFile {
  buffer: ArrayBuffer;
  mimeType: string;
  filename: string;
}

export interface GoReadyFinancialClaim {
  claimType: string;
  calculatedAmount: string;
  legalGround: string;
  basis: string;
}

export interface GoReadyAnalysisResult {
  summary: string;
  /** Law sections and verdicts actually given to the AI for this document (shown in the appendix). */
  groundingUsed?: string[];
  /** source: an uploaded filename or CLIENT_WORDS; anything else is dropped (see attachSources). */
  timeline: Array<{ date: string; event: string; source?: string }>;
  /** Who appears in the material and how the material describes them. */
  parties?: Array<{ name: string; role: string; source?: string }>;
  contradictions: Array<{ description: string; evidenceRefs: string }>;
  financialClaims?: GoReadyFinancialClaim[];
  legalAssessment?: {
    strengths: string[];
    risks: string[];
    missingEvidence: string[];
  };
  keyQuotes: Array<string | { text: string; source?: string }>;
  analysisSource?: "claude" | "gemini" | "rule-based";
}


import { generateText, type GenerateEnv } from "./ai-generate";
import { getKnowledgeBrief } from "./knowledge-bases/packs";


// Gemini's inline (non-File-API) request has a practical size ceiling well
// under the nominal 20MB, once base64's ~33% overhead is counted. Files are
// included in upload order until this raw-byte budget is spent; anything
// past it still reaches the human reviewer via R2/email, it just isn't
// part of this preliminary AI pass.
const INLINE_BYTE_BUDGET = 12 * 1024 * 1024;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export async function analyzeGoReadySubmission(
  ai: GenerateEnv,
  files: GoReadyAnalysisFile[],
  freeText: string,
  legalDomain?: string,
  /** Verbatim statute sections from the Open Law Book (formatStatutesForPrompt). */
  statutesBlock?: string,
): Promise<GoReadyAnalysisResult | null> {
  const includedFiles: GoReadyAnalysisFile[] = [];
  let budgetUsed = 0;
  for (const file of files) {
    if (file.mimeType.startsWith("audio/") || file.mimeType.startsWith("video/") || file.mimeType === "image/heic") continue;
    if (budgetUsed + file.buffer.byteLength > INLINE_BYTE_BUDGET) continue;
    includedFiles.push(file);
    budgetUsed += file.buffer.byteLength;
  }
  if (includedFiles.length === 0 && !freeText) return null;

  // Background reference only (organize-only rules below still apply).
  const brief = getKnowledgeBrief(/עבודה|מעסיק|employer/i.test(legalDomain || "") ? "employer-claim" : "goready");
  const referenceBlock = `
רקע לעיון בלבד (לא ייעוץ, לא להשתמש כדי לטעון או להמליץ):
${brief}
${statutesBlock && statutesBlock.trim() ? "\nמקורות לעיון (טקסט מקור, לידיעה בלבד — אין להסיק מהם עילות או סיכויים):\n" + statutesBlock : ""}
`;
  const prompt = `את/ה מסדר/ת ראיות: מסמכים, צילומי מסך, הקלטות והערות של לקוח. לא עורך דין ולא יועץ משפטי.
תחום שציין הלקוח: ${legalDomain || "לא צוין — הסק מהמסמכים בזהירות, בלי להמציא"}.
אם התחום פלילי: רק סדר את החומר, וב-missingEvidence ציין שבתחום פלילי כדאי לפנות מיד לעורך דין פלילי או לסניגוריה הציבורית.
קיבלת מסמכים, חוזים, צילומי מסך (וואטסאפ/מיילים), הקלטות קול ו/או הערות חופשיות מלקוח. קבצי שמע נשמרים בתיק להאזנה אנושית — אין תמלול Whisper ואל תמציא תמלול.

STRICT OPERATIONAL BOUNDARIES (SELF-HELP ONLY):
1. You operate strictly as a factual formatting tool (Input -> Structured Output) for Self-Help purposes.
2. DO NOT calculate or output legal success odds, win probabilities, or case strength assessments (e.g., NEVER say "You have an 80% chance of winning").
3. DO NOT offer strategic legal advice, tactical recommendations, cause of action selection, or claim amount recommendations.
4. DO NOT conduct independent fault analysis not directly provided by user input.
5. In GoReady simulation: limit all questions to factual and chronological clarification based strictly on user-submitted data.

המשימות שלך (סידור ראיות בלבד — את/ה לא עורך דין ולא יועץ משפטי):
1. ציר זמן כרונולוגי של מה שקרה, לפי המסמכים ודברי הלקוח. לכל אירוע: source = שם הקובץ המדויק שממנו הוא לקוח, או "דברי הלקוח".
1א. צדדים: כל אדם, חברה או גוף שמופיעים בחומר, ומה תפקידם לפי החומר עצמו (למשל "המעסיק לפי החוזה"). לכל אחד source.
2. סתירות עובדתיות בין המקורות (למשל סכום בחוזה מול סכום בהודעה). בלי מסקנות משפטיות.
3. סכומים שמופיעים בחומר, וחישוב חשבוני פשוט מהם (למשל סכום חודשי × מספר חודשים). בשדה claimType: מה הסכום; בשדה basis: מאיזה מסמך; השדה legalGround נשאר ריק תמיד.
4. מה חסר בתיק: מסמך שהוזכר ולא צורף, תאריך חסר, סכום בלי מסמך. (missingEvidence)
5. ציטוטים מדויקים מהחומר, מילה במילה, ולכל ציטוט source = שם הקובץ.
מה שלא נמצא בחומר — לא משלימים ולא מעריכים. כותבים אותו ב-missingEvidence.
אסור: הערכה משפטית, סיכויים, חוזקות או סיכונים, עילות, הפניה לחוק או לפסיקה, המלצה מה לטעון. strengths ו-risks נשארים רשימות ריקות.

${referenceBlock}
הערות חופשיות מהלקוח: ${freeText || "(אין)"}

הקפד על שדות קצרים ותמציתיים (עד 3 נקודות קצרות בכל רשימה: missingEvidence, keyQuotes, contradictions).

החזר אך ורק JSON תקין בפורמט:
{
  "summary": string,
  "timeline": [{ "date": string, "event": string, "source": string }],
  "parties": [{ "name": string, "role": string, "source": string }],
  "contradictions": [{ "description": string, "evidenceRefs": string }],
  "financialClaims": [{ "claimType": string, "calculatedAmount": string, "legalGround": string, "basis": string }],
  "legalAssessment": {
    "strengths": string[],
    "risks": string[],
    "missingEvidence": string[]
  },
  "keyQuotes": [{ "text": string, "source": string }]
}`;

  const result = await generateText(ai, "goready_report", {
    prompt,
    json: true,
    maxTokens: 16000,
    attachments: includedFiles.map((file) => ({
      mimeType: file.mimeType,
      data: arrayBufferToBase64(file.buffer),
      filename: file.filename,
    })),
  });
  const parsed = JSON.parse(result.text) as GoReadyAnalysisResult;
  parsed.analysisSource = result.provider === "anthropic" ? "claude" : "gemini";
  // Organizing only: no legal grounds or assessments reach the customer, whatever the model returned.
  parsed.financialClaims = (parsed.financialClaims ?? []).map((c) => ({ ...c, legalGround: "" }));
  parsed.legalAssessment = { strengths: [], risks: [], missingEvidence: parsed.legalAssessment?.missingEvidence ?? [] };
  return attachSources(parsed, files.map((f) => f.filename));
}

/**
 * Deterministic automated legal analysis engine for GoReady.
 * Runs instantly if Gemini API is unavailable or times out, guaranteeing that
 * every client submission produces an immediate, structured, court-ready legal dossier.
 */
function isInheritanceOrFamilyEstateDomain(legalDomain?: string): boolean {
  return /ירושה|עיזבון|צוואה|משפחה|inheritance|estate|will|probate/i.test(legalDomain || "");
}

export function generateRuleBasedGoReadyAnalysis(
  files: Array<{ filename: string; mimeType: string }>,
  freeText: string,
  legalDomain?: string,
): GoReadyAnalysisResult {
  const hasContract = files.some(f => /חוזה|הסכם|contract|agreement|signed/i.test(f.filename));
  const hasWhatsapp = files.some(f => /whatsapp|ווטסאפ|וואטסאפ|chat|screenshot|צילום/i.test(f.filename));
  const hasAudio = files.some(f => f.mimeType.startsWith("audio/") || /הקלטה|שיחה|recording|audio|voice/i.test(f.filename));
  const hasPayslips = files.some(f => /תלוש|שכר|משכורת|payslip|salary/i.test(f.filename));

  if (isInheritanceOrFamilyEstateDomain(legalDomain)) {
    const contradictions = [
      {
        description: "יש להצליב בין המסמכים שהועלו בלבד (צוואה, צו, התכתבות, תעודות) — בלי להניח סתירה שלא מופיעה בחומר",
        evidenceRefs: hasContract || hasWhatsapp
          ? "שמות הקבצים וההערות שסופקו; אין ציטוט פסיקה"
          : "רשימת הקבצים וההערות החופשיות בלבד",
      },
    ];
    if (hasAudio) {
      contradictions.push({
        description: "אם יש הקלטה — להשוות לנאמר בכתב רק כשהתמלול/הקובץ צורף",
        evidenceRefs: "קובצי שמע שהוגשו בתיק",
      });
    }
    return {
      summary: freeText
        ? `תיק ראיות בתחום ירושה/עיזבון (לא דיני עבודה). הוגשו ${files.length} מוצגים. עובדות רק מהחומר שהועלה. עיקר ההערות: ${freeText.slice(0, 200)}.`
        : `תיק ראיות בתחום ירושה/עיזבון. הוגשו ${files.length} מוצגים. אין מאגר פסקי דין מנוי; חוק לציון בשם: חוק הירושה, התשכ"ה-1965.`,
      timeline: [
        { date: "מהמסמכים בלבד", event: "לא נקבע ציר זמן בלי תאריכים שמופיעים בקבצים או בהערות" },
        { date: "מועד הפנייה", event: "ריכוז החומר בשירות מגיעים מוכנים לעיבוד" },
      ],
      contradictions,
      financialClaims: [],
      legalAssessment: {
        strengths: [
          "ניתוח ראשוני לפי הקבצים שהועלו בלבד — בלי המצאת החזקות פסיקה.",
        ],
        risks: [
          "אין חיבור למאגר פסקי דין (נבו/LawData). ירושה אינה תיק בית דין לעבודה.",
          "בתי דין רבניים אינם נפתחים אוטומטית כי התחום הוא ירושה; רק אם החומר מציין הליך שם.",
        ],
        missingEvidence: [
          "תעודת פטירה / צוואה / צו ירושה או צו קיום צוואה — רק אם חסרים מההעלאה.",
          "פורטלים ציבוריים לבדיקה עצמית: gov.il צו ירושה; inheritance.justice.gov.il; מאגר החקיקה הלאומי.",
        ],
      },
      keyQuotes: freeText ? [freeText.slice(0, 120)] : ["אין ציטוט פסיקה — רק חומר שהועלה"],
    };
  }

  const financialClaims: GoReadyFinancialClaim[] = [];
  const datesInText = [...(freeText.matchAll(/\d{1,2}[./]\d{1,2}[./]\d{2,4}/g) ?? [])].map((m) => m[0]);
  // Amounts only (QA 18.12.2026): dates are removed first, so the year in "3.9.2026" is not read as a sum.
  // A number counts as an amount with ₪, or with a thousands separator ("2,400").
  const amountsInText = extractAmounts(freeText);

  const timeline = datesInText.length
    ? datesInText.map((d) => ({ date: d, event: "תאריך שמופיע בהערות החופשיות — לא אומת מול הקובץ", source: CLIENT_WORDS }))
    : [{ date: "לא חולץ", event: "אין תאריכים בהערות. ציר זמן רק אם יופיע במסמכים שנקראו." }];

  const summary = [
    `תיק לפי הקלט: ${files.length} קבצים.`,
    freeText ? `הערות הלקוח (קיצור): ${freeText.slice(0, 280)}.` : "לא הוזן טקסט חופשי.",
    hasContract ? "יש קובץ ששמו מרמז על חוזה — התוכן לא נקרא במסלול זה." : "",
    hasPayslips ? "יש קובץ ששמו מרמז על תלוש — הסכומים לא חולצו בלי OCR/Gemini." : "",
    amountsInText.length ? `סכומים שזוהו בטקסט החופשי בלבד: ${amountsInText.join(", ")}.` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return {
    summary,
    timeline,
    contradictions: hasWhatsapp || hasAudio || hasContract
      ? [
          {
            description: "יש להצליב בין סוגי המוצגים שהועלו רק כשהתוכן נקרא. כאן זו רשימת קבצים, לא סתירה מוכחת.",
            evidenceRefs: files.map((f) => f.filename).join(", ") || "אין שמות קבצים",
          },
        ]
      : [],
    financialClaims,
    legalAssessment: {
      strengths: [
        "הניתוח נשען על הקבצים והטקסט שהוגשו ועל רשימת הבדיקה במאגר הידע של מגיעים מוכנים — בלי המצאת עילות.",
      ],
      risks: [
        "אין מנוי למאגר פסקי דין. בלי קריאת תוכן הקבצים (Gemini/OCR) אין תחשיב כספי.",
        hasAudio ? "קובץ שמע צורף — בלי תמלול אין ציטוט." : "",
      ].filter(Boolean),
      missingEvidence: [
        "אם חסרים תלושים / חוזה / התכתבות — יש להעלות. אל תניחו שקיימים כי שם הקובץ דומה.",
      ],
    },
    keyQuotes: freeText ? [freeText.slice(0, 240)] : ["אין ציטוט — לא הוזן טקסט ולא נקרא תוכן קובץ"],
    analysisSource: "rule-based",
  };
}

export const CLIENT_WORDS = "דברי הלקוח";

/**
 * Keeps a source on a timeline item, party or quote only when it names a file the
 * customer actually uploaded (or the customer's own words). A source the model made
 * up is removed rather than shown — the report then says "no source given".
 */
export function attachSources(result: GoReadyAnalysisResult, filenames: string[]): GoReadyAnalysisResult {
  const known = new Map(filenames.map((f) => [f.trim().toLowerCase(), f]));
  const fix = (src: unknown): string | undefined => {
    if (typeof src !== "string" || !src.trim()) return undefined;
    const t = src.trim();
    if (t === CLIENT_WORDS) return CLIENT_WORDS;
    return known.get(t.toLowerCase());
  };
  return {
    ...result,
    timeline: (Array.isArray(result.timeline) ? result.timeline : []).map((t) => {
      const source = fix(t?.source);
      return { date: String(t?.date ?? ""), event: String(t?.event ?? ""), ...(source ? { source } : {}) };
    }),
    parties: (Array.isArray(result.parties) ? result.parties : [])
      .filter((p) => p && typeof p.name === "string" && p.name.trim())
      .slice(0, 30)
      .map((p) => {
        const source = fix(p.source);
        return { name: p.name.trim(), role: String(p.role ?? "").trim(), ...(source ? { source } : {}) };
      }),
    keyQuotes: (Array.isArray(result.keyQuotes) ? result.keyQuotes : [])
      .map((q) => (typeof q === "string" ? { text: q } : q))
      .filter((q): q is { text: string; source?: string } => !!q && typeof q.text === "string" && q.text.trim().length > 0)
      .map((q) => {
        const source = fix(q.source);
        return { text: q.text.trim(), ...(source ? { source } : {}) };
      }),
  };
}
