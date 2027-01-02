/**
 * The AI step of the job-tailored CV (runs only after payment, on Claude via
 * generateText "cv_rewrite"). Three calls at most:
 *   1. structure: the customer's CV text → CvData (same language, nothing added)
 *   2. tailor:    CvData + job ad → CvData reordered/reworded toward the job
 *   3. english:   tailored CvData → professional English CvData (bilingual orders)
 * Every reply is validated into a clean CvData, and after tailoring any line
 * that carries a fact not found in the original is removed (stripInventions).
 */
import type { CvData, CvLang, CvWork, CvEducation } from "./cv-model";
import { checkNoInvention, type InventionIssue } from "./cv-job-match";
import { ISRAELI_CV_RULES_EN, ISRAELI_CV_RULES_HE, scrubIsraeliCv } from "./cv-israeli-rules";

const RULES_HE = `כללי ברזל:
- אסור להמציא: ניסיון, מעסיקים, תפקידים, תארים, כלים, תאריכים, מספרים, אחוזים או הישגים שלא מופיעים במקור.
- מותר: לסדר מחדש, לנסח מחדש בקצרה ובבהירות, להדגיש, ולהשתמש במונח מהמודעה רק כשהוא מתאר נכון משהו שקיים במקור.
- אם חסר מידע — משאירים חסר. לא מנחשים.
- כל שורה קצרה (עד כ-20 מילים). בלי סופרלטיבים ריקים.
${ISRAELI_CV_RULES_HE}`;

export const CV_JSON_SCHEMA = `{"lang":"he|en|ar","basics":{"name":"","label":"","email":"","phone":"","location":"","url":"","summary":""},
"work":[{"name":"","position":"","location":"","startDate":"YYYY-MM","endDate":"YYYY-MM or empty for current","highlights":[""]}],
"education":[{"institution":"","studyType":"","area":"","startDate":"","endDate":""}],
"skills":[""],"tools":[""],"languages":[{"language":"","fluency":""}],"achievements":[""],"service":"","extras":[""]}`;

export function structurePrompt(cvText: string): { system: string; prompt: string } {
  return {
    system: `אתה עורך קורות חיים. אתה מחזיר JSON בלבד לפי הסכמה. ${RULES_HE}`,
    prompt: `המר את קורות החיים הבאים למבנה JSON לפי הסכמה. שמור על שפת המקור. אל תוסיף שום דבר שלא כתוב.
סכמה: ${CV_JSON_SCHEMA}
"highlights": כל מה שכתוב על התפקיד, עד 8 שורות. אל תוותר על עובדה או על מספר.
"achievements": עד 4 הישגים מספריים שכבר כתובים במקור, כלשונם בקיצור. אם אין — רשימה ריקה.
"service": שירות צבאי או לאומי כפי שכתוב במקור, שורה אחת (חיל/תפקיד/שנים). אם לא כתוב — ריק.
"extras": רישיון נהיגה, רכב זמין, אזור פעילות ופרטים קצרים דומים כפי שכתובים במקור. אם אין — רשימה ריקה.
תאריכים: YYYY-MM אם יש חודש, אחרת YYYY. תפקיד נוכחי: endDate ריק.

קורות החיים:
<<<
${cvText.slice(0, 40000)}
>>>`,
  };
}

export function tailorPrompt(cv: CvData, jobAd: string, notes: string, targetRole = ""): { system: string; prompt: string } {
  if (!jobAd.trim()) {
    // Built from scratch, no specific ad: a clean professional CV for the role the customer named.
    return {
      system: `אתה עורך קורות חיים. אתה מחזיר JSON בלבד לפי אותה סכמה. ${RULES_HE}`,
      prompt: `נסח את קורות החיים בצורה מקצועית לתפקיד: ${targetRole.slice(0, 120) || "התפקיד שהלקוח מחפש"}.
- כותרת (label) ותקציר (summary) קצרים שמציגים את הניסיון הרלוונטי לתפקיד, מתוך מה שקיים בלבד.
- נסח מחדש את ה-highlights של כל תפקיד בפעלים חזקים, 3 עד 5 נקודות בשני התפקידים האחרונים ו-1 עד 3 בקודמים (פחות אם אין עובדות). סדר את הרלוונטיים ראשונים. אסור להוסיף עובדות.
- אל תשנה מעסיקים, תפקידים, תאריכים והשכלה.
${notes ? `תשובות ותיקונים של הלקוח (מותר להשתמש בעובדות שכתובות כאן):\n${notes.slice(0, 3000)}\n` : ""}
קורות החיים (JSON):
${JSON.stringify(cv)}`,
    };
  }
  return {
    system: `אתה מתאים קורות חיים למשרה מסוימת. אתה מחזיר JSON בלבד לפי אותה סכמה. ${RULES_HE}`,
    prompt: `התאם את קורות החיים אך ורק למשרה המתוארת במודעה להלן (תפקיד, תחום, אזור, סוג תפקיד, תגיות ומה חשוב לדעת):
- כותרת (label) ותקציר (summary) שמדגישים ניסיון שכבר מופיע בקורות החיים המקוריים ורלוונטי למשרה הספציפית הזו.
- נסח מחדש את ה-highlights של כל תפקיד, 3 עד 5 נקודות בשני התפקידים האחרונים ו-1 עד 3 בקודמים (פחות אם אין עובדות), וסדר אותם כך שהניסיון הרלוונטי ביותר למשרה (לפי התפקיד, התחום, האזור והתגיות) מופיע ראשון. מותר לנסח בקצרה ובבהירות, אסור להמציא ניסיון, תארים, מספרים, חברות או מיומנויות שלא היו במקור.
- skills ו-tools: הדגש קודם מיומנויות וכלים שמופיעים במשרה וגם נמצאים במקור. אם דרישה של המשרה אינה מופיעה במקור — אל תוסיף אותה.
- אם קורות החיים המקוריים שייכים לתחום שונה מהמשרה או חלשים מול הדרישות — שמור עליהם כנים ואל תאנוס התאמה דמיונית.
- אל תשנה מעסיקים, תפקידים קודמים, תאריכים והשכלה.
${notes ? `תשובות ותיקונים של הלקוח (מותר להשתמש בעובדות שכתובות כאן):\n${notes.slice(0, 3000)}\n` : ""}
פרטי המשרה / המודעה:
<<<
${jobAd.slice(0, 12000)}
>>>
קורות החיים (JSON):
${JSON.stringify(cv)}`,
  };
}

export function englishPrompt(cv: CvData): { system: string; prompt: string } {
  return {
    system: `You are a professional CV editor for the Israeli and international job market. Return JSON only, same schema. Never add facts.\n${ISRAELI_CV_RULES_EN}`,
    prompt: `Rewrite this CV in professional English (not a literal translation): strong action verbs, standard industry terms, concise bullets.
Keep every fact exactly: employers (official English name or transliteration), titles, dates, numbers, degrees, tools. Do not add anything.
Set "lang":"en". Dates stay YYYY-MM. Return the same JSON schema.
${JSON.stringify(cv)}`,
  };
}

export function arabicPrompt(cv: CvData): { system: string; prompt: string } {
  return {
    system: `You are a professional CV editor for the Arab-Israeli and Gulf job market. Return JSON only, same schema. Never add facts.\n${ISRAELI_CV_RULES_EN}`,
    prompt: `Rewrite this CV in professional Modern Standard Arabic (not a literal translation): clear business Arabic, standard industry terms, concise bullets.
Keep every fact exactly: employers (transliterate names to Arabic, keep the Latin name in brackets if it is a known brand), titles, dates, numbers, degrees, tools. Do not add anything.
Numbers stay as Western digits (0-9). Set "lang":"ar". Dates stay YYYY-MM. Return the same JSON schema.
${JSON.stringify(cv)}`,
  };
}

const str = (v: unknown, max = 300) => (typeof v === "string" ? v.replace(/[\u0000-\u001f]+/g, " ").replace(/ {2,}/g, " ").trim().slice(0, max) : "");
const strList = (v: unknown, maxItems: number, maxLen = 200) =>
  Array.isArray(v) ? v.map((x) => str(x, maxLen)).filter(Boolean).slice(0, maxItems) : [];
const date = (v: unknown) => {
  const s = str(v, 10);
  return /^\d{4}(-\d{2})?$/.test(s) ? s : "";
};

/** Turns a model reply (already JSON-parsed) into a safe CvData, or null when it is unusable. */
export function toCvData(raw: unknown, lang: CvLang): CvData | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, any>;
  const b = (r.basics ?? {}) as Record<string, unknown>;
  const work: CvWork[] = (Array.isArray(r.work) ? r.work : []).slice(0, 12).map((w: Record<string, unknown>) => ({
    name: str(w?.name, 120),
    position: str(w?.position, 120),
    location: str(w?.location, 80) || undefined,
    startDate: date(w?.startDate),
    endDate: date(w?.endDate) || undefined,
    highlights: strList(w?.highlights, 8, 220),
  })).filter((w: CvWork) => w.name || w.position);
  const education: CvEducation[] = (Array.isArray(r.education) ? r.education : []).slice(0, 6).map((e: Record<string, unknown>) => ({
    institution: str(e?.institution, 120),
    studyType: str(e?.studyType, 80) || undefined,
    area: str(e?.area, 120) || undefined,
    startDate: date(e?.startDate) || undefined,
    endDate: date(e?.endDate) || undefined,
  })).filter((e: CvEducation) => e.institution);
  const name = str(b.name, 80);
  const summary = str(b.summary, 900);
  if (!name && !summary && !work.length) return null;
  // Israeli CV rules (cv-israeli-rules.ts): whatever the source or the model wrote, age, family
  // status, ID, street address, military profile and "did not serve" never reach the delivered CV.
  return scrubIsraeliCv({
    lang,
    basics: {
      name,
      label: str(b.label, 120),
      email: str(b.email, 120) || undefined,
      phone: str(b.phone, 30) || undefined,
      location: str(b.location, 80) || undefined,
      url: str(b.url, 120) || undefined,
      summary,
    },
    work,
    education,
    skills: strList(r.skills, 14, 60),
    tools: strList(r.tools, 12, 40),
    languages: (Array.isArray(r.languages) ? r.languages : []).slice(0, 6)
      .map((l: Record<string, unknown>) => ({ language: str(l?.language, 40), fluency: str(l?.fluency, 40) }))
      .filter((l: { language: string }) => l.language),
    achievements: strList(r.achievements, 4, 120),
    service: str(r.service, 160) || undefined,
    extras: strList(r.extras, 6, 100),
  }).cv;
}

/**
 * The original job behind each rewritten job. Same start year, and when several jobs started that year (or have no
 * date at all) the employer and the title decide; each original is used once. Matching by year alone gave two jobs
 * of the same year the same employer (1.1.2027).
 */
function matchJobs(original: CvWork[], rewritten: CvWork[]): Array<CvWork | undefined> {
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const free = new Set(original);
  const out: Array<CvWork | undefined> = rewritten.map(() => undefined);
  const tests: Array<(o: CvWork, w: CvWork) => boolean> = [
    (o, w) => same(o.name, w.name) && same(o.position, w.position),
    (o, w) => same(o.name, w.name),
    (o, w) => same(o.position, w.position),
    () => true,
  ];
  for (const test of tests) {
    rewritten.forEach((w, i) => {
      if (out[i]) return;
      const o = [...free].find((x) => x.startDate.slice(0, 4) === w.startDate.slice(0, 4) && test(x, w));
      if (o) { out[i] = o; free.delete(o); }
    });
  }
  return out;
}

/**
 * Keeps the person's identity and history from the original (name, contacts,
 * employers, titles, dates, education) whatever the model returned, then drops
 * every line that still carries an invented number or tool.
 */
export function stripInventions(original: CvData, tailored: CvData, notes = ""): { cv: CvData; removed: string[]; issues: InventionIssue[] } {
  const cv: CvData = structuredClone(tailored);
  // Contact details always come from the original (or the customer's form), never from the model.
  cv.basics = { ...cv.basics, name: original.basics.name, email: original.basics.email, phone: original.basics.phone, url: original.basics.url };
  if (cv.lang === original.lang) {
    cv.education = structuredClone(original.education);
    const twins = matchJobs(original.work, cv.work);
    cv.work = cv.work.filter((w, i) => {
      const o = twins[i];
      if (!o) return false;
      w.name = o.name; w.position = o.position; w.startDate = o.startDate; w.endDate = o.endDate;
      return true;
    });
  }
  const issues = checkNoInvention(original, cv, notes);
  const removed: string[] = [];
  if (!issues.length) return { cv, removed, issues };
  const esc = (v: string) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const bad = (line: string) =>
    issues.some((i) =>
      i.kind === "number" ? new RegExp(`(?<![\\d.,])${esc(i.value)}(?![\\d])`).test(line.replace(/,(?=\d{3})/g, ""))
      : i.kind === "tool" ? line.toLowerCase().includes(i.value.toLowerCase())
      : false);
  const keep = (lines: string[]) => lines.filter((l) => (bad(l) ? (removed.push(l), false) : true));
  cv.achievements = keep(cv.achievements ?? []);
  cv.skills = keep(cv.skills);
  cv.tools = keep(cv.tools ?? []);
  for (const w of cv.work) w.highlights = keep(w.highlights);
  // A summary sentence with an invented fact is dropped sentence by sentence.
  const sentences = cv.basics.summary.split(/(?<=[.!?])\s+/);
  cv.basics.summary = keep(sentences).join(" ");
  return { cv, removed, issues: checkNoInvention(original, cv, notes) };
}
