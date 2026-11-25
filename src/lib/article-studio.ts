/**
 * Article studio (X3 stage 6, item 4): admin-only, three steps. 1) outline, 2) article from the (edited) outline,
 * 3) image prompt (text only). Nothing is stored or published. Prompts and tolerant parsers; the Worker calls the model.
 */
import { ARTICLE_NICHES } from "./documents-articles";

export interface StudioInput {
  topic: string;
  niche: string;
  audience: string;
}
export interface StudioOutline {
  title: string;
  sections: Array<{ heading: string; points: string[] }>;
}
export interface StudioArticle {
  title: string;
  intro: string;
  sections: Array<{ heading: string; body: string }>;
  metaDescription: string;
}

const clip = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

export function sanitizeStudioInput(raw: Record<string, unknown>): { input: StudioInput; missing: string[] } {
  const nicheValue = clip(raw.niche, 40);
  const niche = ARTICLE_NICHES.find((n) => n.value === nicheValue)?.label ?? clip(raw.niche, 80);
  const input = { topic: clip(raw.topic, 300), niche, audience: clip(raw.audience, 300) };
  const missing: string[] = [];
  if (!input.topic) missing.push("נושא");
  if (!input.niche) missing.push("תחום");
  return { input, missing };
}

export const BLOG_POST_LEGAL_DISCLAIMER =
  "הבהרה: התוכן המופע במאמר זה מיועד להעשרה ולמידע כללי בלבד, ואינו מהווה ייעוץ משפטי או חוות דעת מקצועית.";

const RULES = `Write in natural, correct Hebrew in general, educational, and informational terms only. Never invent facts, statistics, prices, dates, quotes or legal claims. Do not provide legal advice or professional legal opinions. No contact details, no links. Return JSON only, no commentary.`;

export function outlinePrompt(i: StudioInput): { system: string; prompt: string } {
  return {
    system: `You are an experienced Hebrew content strategist. Plan the outline of a blog article in general, educational, and informational terms step by step, then return only the final outline. ${RULES}
Format: {"title": string, "sections": [{"heading": string, "points": [string]}]} with 3-6 sections and 2-4 short points each.`,
    prompt: [`Topic: ${i.topic}`, `Business field: ${i.niche}`, i.audience ? `Target readers: ${i.audience}` : ""].filter(Boolean).join("\n"),
  };
}

export function articleFromOutlinePrompt(outline: StudioOutline): { system: string; prompt: string } {
  return {
    system: `You are an experienced Hebrew content writer. Frame all discussions strictly in general, educational, and informational terms. Write the full article that follows the given outline exactly: same order, one section per heading, covering its points. ${RULES}
Format: {"title": string, "intro": string, "sections": [{"heading": string, "body": string}], "metaDescription": string} where metaDescription is at most 155 characters.`,
    prompt: JSON.stringify(outline),
  };
}

/** English prompt for an image model: no people, no text, warm palette. */
export function imagePromptFrom(a: Pick<StudioArticle, "title" | "intro">): string {
  const subject = (a.title || a.intro || "a small business").replace(/\s+/g, " ").slice(0, 160);
  return `A calm, realistic still-life photograph that visually suggests the theme "${subject}". No people, no faces, no text, no letters, no logos. Warm cream and soft brown tones with terracotta and olive accents, natural window light, clean uncluttered composition, wide format.`;
}

/** Reads a JSON object from a reply, tolerating code fences and surrounding text. */
export function parseJsonObject(raw: string): Record<string, unknown> {
  let t = String(raw ?? "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "");
  const a = t.indexOf("{");
  const b = t.lastIndexOf("}");
  if (a < 0 || b <= a) throw new Error("no JSON object in the reply");
  t = t.slice(a, b + 1);
  return JSON.parse(t) as Record<string, unknown>;
}

export function parseOutline(raw: string): StudioOutline {
  const d = parseJsonObject(raw);
  const sections = (Array.isArray(d.sections) ? d.sections : [])
    .map((s) => s as Record<string, unknown>)
    .map((s) => ({ heading: clip(s.heading, 200), points: (Array.isArray(s.points) ? s.points : []).map((p) => clip(p, 300)).filter(Boolean).slice(0, 8) }))
    .filter((s) => s.heading)
    .slice(0, 12);
  const title = clip(d.title, 200);
  if (!title || !sections.length) throw new Error("outline is missing the title or the sections");
  return { title, sections };
}

export function parseStudioArticle(raw: string): StudioArticle {
  const d = parseJsonObject(raw);
  const sections = (Array.isArray(d.sections) ? d.sections : [])
    .map((s) => s as Record<string, unknown>)
    .map((s) => ({ heading: clip(s.heading, 200), body: clip(s.body, 6000) }))
    .filter((s) => s.heading || s.body)
    .slice(0, 12);
  const title = clip(d.title, 200);
  if (!title || !sections.length) throw new Error("article is missing the title or the body");
  if (sections.length > 0) {
    const last = sections[sections.length - 1];
    if (!last.body.includes("הבהרה: התוכן המופע במאמר זה מיועד להעשרה")) {
      last.body = `${last.body.trim()}\n\n${BLOG_POST_LEGAL_DISCLAIMER}`;
    }
  }
  return { title, intro: clip(d.intro, 3000), sections, metaDescription: clip(d.metaDescription, 170) };
}

/** An outline coming back from the editable form: same shape, clipped, at least a title and one section. */
export function sanitizeOutline(raw: unknown): StudioOutline | null {
  try {
    return parseOutline(JSON.stringify(raw));
  } catch {
    return null;
  }
}

/** DOC_AI_FIXTURE replies (local QA only). */
export function outlineFixture(i: StudioInput): string {
  return JSON.stringify({
    title: `(בדיקה מקומית) ${i.topic}`,
    sections: [
      { heading: "למה זה חשוב", points: ["נקודה ראשונה", "נקודה שנייה"] },
      { heading: "איך מתחילים", points: ["צעד ראשון", "צעד שני"] },
      { heading: "לסיכום", points: ["שורה תחתונה"] },
    ],
  });
}

export function articleFixtureFromOutline(o: StudioOutline): string {
  return JSON.stringify({
    title: o.title,
    intro: "(בדיקה מקומית) פתיח לדוגמה.",
    sections: o.sections.map((s) => ({ heading: s.heading, body: `(בדיקה מקומית) ${s.points.join(". ")}.` })),
    metaDescription: `(בדיקה) ${o.title}`.slice(0, 155),
  });
}
