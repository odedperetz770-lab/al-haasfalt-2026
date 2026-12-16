// Real, grounded document Q&A for "לפני שחותמים" (before-you-sign) - the
// NotebookLM-style tool Oded asked for, built directly since NotebookLM
// itself has no public API to integrate. Grounds every answer in the
// client's own actual uploaded documents (already extracted to
// before_sign_documents.extracted_text at upload time), never in Gemini's
// general legal knowledge - the opposite risk profile of the GoReady
// citation gap found the same night: the "source" here is exactly what
// the client gave us, so there's no verbatim-accuracy risk from scraping
// an external legal database.

import { generateText, type GenerateEnv } from "./ai-generate";
import { getKnowledgeBrief } from "./knowledge-bases/packs";

const MAX_CONTEXT_CHARS = 60_000; // several documents' worth of real contract text

export interface GroundedDocument {
  filename: string;
  text: string;
}

export interface GroundedAnswer {
  answer: string;
  /** True if Gemini indicated the documents don't contain enough to answer. */
  insufficientContext: boolean;
}

export async function askQuestionAboutDocuments(
  ai: GenerateEnv,
  documents: GroundedDocument[],
  question: string,
): Promise<GroundedAnswer> {
  const usableDocs = documents.filter((d) => d.text && d.text.trim().length > 0);
  if (usableDocs.length === 0) {
    return { answer: "לא נמצא טקסט ניתן לקריאה במסמכים שהועלו (ייתכן וזו סריקה/תמונה) - לא ניתן לענות על סמך המסמכים.", insufficientContext: true };
  }

  let context = "";
  for (const doc of usableDocs) {
    const remaining = MAX_CONTEXT_CHARS - context.length;
    if (remaining <= 0) break;
    context += `\n\n=== מסמך: ${doc.filename} ===\n${doc.text.slice(0, remaining)}`;
  }

  const prompt = `אתה עוזר לעודד פרץ, שבודק מסמכי העסקה עבור לקוחות בשירות "לפני שחותמים". ענה על השאלה הבאה אך ורק על סמך תוכן המסמכים המצורפים למטה - אסור לך להסתמך על ידע כללי או להמציא פרטים שאינם כתובים במפורש במסמכים.

אם המסמכים אינם מכילים מידע מספיק לענות על השאלה, אמור זאת במפורש ואל תנחש.

רשימת נושאים לחיפוש במסמכים בלבד (אם לא כתוב — ציין שחסר):
${getKnowledgeBrief("before-you-sign")}

המסמכים שהועלו על ידי הלקוח:${context}

השאלה: ${question}

השב בקצרה ובתמציתיות בעברית פשוטה (עד 4 משפטים או עד 3 נקודות קצרות).

החזר אך ורק JSON תקין בפורמט: { "answer": string, "insufficientContext": boolean }`;

  const { text } = await generateText(ai, "document_qa", { prompt, json: true, maxTokens: 16000 });
  return JSON.parse(text) as GroundedAnswer;
}
