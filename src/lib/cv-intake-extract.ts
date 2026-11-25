import { parseCvContactFields } from "./cv-parse-fields";

export interface ExtractedWorkplace {
  workplace: string;
  roleTitle: string;
  fromYear: string;
  toYear: string;
  roleDescription: string;
  achievements: string;
}

export interface ExtractedEducation {
  degree: string;
  institution: string;
  years: string;
}

export interface ExtractedLanguage {
  language: string;
  fluency: string;
}

export interface CvIntakeExtractionResult {
  readable: boolean;
  name?: string;
  phone?: string;
  email?: string;
  work: ExtractedWorkplace[];
  education: ExtractedEducation | null;
  languages: ExtractedLanguage[];
  foundSummary: string[];
  missingSummary: string[];
}

const YEAR_RANGE_RE = /((?:19|20)\d{2})\s*[-–]\s*((?:19|20)\d{2}|היום|כיום|present|current|now|حتى الآن|الآن)/i;
const SINGLE_YEAR_RE = /\b((?:19|20)\d{2})\b/;
const EDU_HEADING_RE = /^(?:השכלה(?:\s+(?:אקדמית|מקצועית|ותעודות|והכשרות))?|לימודים|education|academic\s+background|التعليم(?:\s+والشهادات)?|المؤهلات\s+العلمية)\s*:?$/i;
const EDU_LINE_RE = /(תואר|אוניברסיט|מכלל|תיכון|בגרות|הנדסאי|טכנאי|קורס|הכשרה|תעודה|B\.?A\b|B\.?Sc\b|M\.?B\.?A\b|M\.?A\b|Ph\.?D\b|לימודי|university|college|bachelor|master|diploma|degree|جامعة|كلية|بكالوريوس|ماجستير|دبلوم|تخرج)/i;
const DEGREE_RE = /(תואר|B\.?A\b|B\.?Sc\b|M\.?B\.?A\b|M\.?A\b|Ph\.?D\b|הנדסאי|טכנאי|בגרות|קורס|הכשרה|תעודה|דיפלומה|diploma|degree|bachelor|master|بكالوريوس|ماجستير|دبلوم|شهادة)/i;
const INST_RE = /(אוניברסיט|מכלל|מכון|טכניון|תיכון|בית\s*ספר|ביה"ס|אורט|עמל|הפתוחה|university|college|institute|school|academy|جامعة|كلية|معهد|مدرسة)/i;
const LANG_HEADING_RE = /^(?:שפות(?:\s+וכישורים)?|כישורים\s+ושפות|languages?(?:\s*(?:&|and)\s*skills)?|skills\s*(?:&|and)\s*languages?|اللغات(?:\s+والمهارات)?|المهارات\s+واللغات)\s*:?$/i;
const EXTRAS_HEADING_RE = /^(?:פרטים\s+נוספים|מידע\s+נוסף|שונות|additional\s+details|additional\s+information|other|معلومات\s+إضافية|تفاصيل\s+إضافية)\s*:?$/i;
const COMBINED_LANG_RE = /^(?:כישורים\s+ושפות|שפות\s+וכישורים|skills\s*(?:&|and)\s*languages?|المهارات\s+واللغات|اللغات\s+والمهارات)\s*:/i;
const SECTION_HEADING_RE = /^(?:ניסיון\s+תעסוקתי|ניסיון\s+מקצועי|היסטוריה\s+תעסוקתית|work\s+experience|professional\s+experience|experience|כישורים|מיומנויות|skills|שירות\s+צבאי(?:\s*\/\s*לאומי)?|תקציר(?:\s+מקצועי)?|אודות|פרופיל|summary|profile|الخبرة\s+العملية|المهارات|الملخص\s+المهني)\s*:?$/i;
const KNOWN_LANG_RE = /^(עברית|אנגלית|ערבית|רוסית|צרפתית|ספרדית|גרמנית|איטלקית|פורטוגזית|hebrew|english|arabic|russian|french|spanish|german|العربية|الإنجليزية|العبرية|الروسية|الفرنسية|الإسبانية)(?=$|[\s:().,;—–-])/i;
const CONJ_LANG_SPLIT_RE = /(?:\s+(?:ו|and\s+)|\s+)(?=(?:עברית|אנגלית|ערבית|רוסית|צרפתית|ספרדית|גרמנית|איטלקית|פורטוגזית|hebrew|english|arabic|russian|french|spanish|german|العربية|الإنجليزية|العبرية|الروسية|الفرنسية|الإسبانية)(?:$|[\s:().,;—–-]))/gi;

function parseLangItems(raw: string, onlyKnown = false): ExtractedLanguage[] {
  const cleaned = raw
    .replace(/^(?:כישורים\s+ושפות|שפות\s+וכישורים|שפות|languages?(?:\s*(?:&|and)\s*skills)?|skills\s*(?:&|and)\s*languages?)\s*:?\s*/i, "")
    .replace(/^[-•*▪▫►]+\s*/, "")
    .trim();
  if (!cleaned) return [];
  const out: ExtractedLanguage[] = [];
  for (const item of cleaned.replace(CONJ_LANG_SPLIT_RE, ", ").split(/[|·,;\n]/).map((s) => s.replace(/^[-•*▪▫►]+\s*/, "").trim()).filter(Boolean)) {
    if (LANG_HEADING_RE.test(item)) continue;
    let language = "";
    let fluency = "";
    const parenMatch = item.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
    const baramatMatch = item.match(/^(.+?)\s+(?:ברמת|ברמה)\s+(.+)$/);
    const sepMatch = item.match(/^([^:—–-]+?)\s*[:—–-]\s*(.+)$/);
    if (parenMatch) {
      language = parenMatch[1].trim();
      fluency = parenMatch[2].trim();
    } else if (baramatMatch) {
      language = baramatMatch[1].trim();
      fluency = baramatMatch[2].trim();
    } else if (sepMatch) {
      language = sepMatch[1].trim();
      fluency = sepMatch[2].trim();
    } else {
      language = item.trim();
    }
    if (onlyKnown && !KNOWN_LANG_RE.test(language)) continue;
    if (language && !out.some((x) => x.language === language)) out.push({ language, fluency });
  }
  return out;
}

export function extractCvIntakeFields(rawText: string): CvIntakeExtractionResult {
  const text = String(rawText ?? "").trim();
  if (text.length < 25) {
    return {
      readable: false,
      work: [],
      education: null,
      languages: [],
      foundSummary: [],
      missingSummary: ["לא זוהה טקסט קריא בקובץ (ייתכן שמדובר בקובץ סרוק/תמונה)."],
    };
  }

  const contacts = parseCvContactFields(text);
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length >= 2);
  const work: ExtractedWorkplace[] = [];
  let education: ExtractedEducation | null = null;
  const languages: ExtractedLanguage[] = [];
  let current: ExtractedWorkplace | null = null;
  let section: "general" | "education" | "languages" | "skills_languages" | "extras" = "general";

  const pushLangs = (items: ExtractedLanguage[]) => {
    for (const item of items) {
      if (!languages.some((x) => x.language === item.language)) languages.push(item);
    }
  };

  for (const line of lines) {
    if (EDU_HEADING_RE.test(line)) {
      if (current) { work.push(current); current = null; }
      section = "education";
      continue;
    }
    if (EXTRAS_HEADING_RE.test(line)) {
      if (current) { work.push(current); current = null; }
      section = "extras";
      continue;
    }
    if (LANG_HEADING_RE.test(line)) {
      if (current) { work.push(current); current = null; }
      section = /כישורים|skills/i.test(line) ? "skills_languages" : "languages";
      continue;
    }
    if (SECTION_HEADING_RE.test(line)) {
      if (current) { work.push(current); current = null; }
      section = "general";
      continue;
    }
    if (/^(?:שפות|languages?)\s*:/i.test(line)) {
      if (current) { work.push(current); current = null; }
      pushLangs(parseLangItems(line));
      continue;
    }
    if (COMBINED_LANG_RE.test(line)) {
      if (current) { work.push(current); current = null; }
      pushLangs(parseLangItems(line, true));
      continue;
    }

    const ym = line.match(YEAR_RANGE_RE);
    if (section === "skills_languages") {
      const langs = parseLangItems(line, true);
      if (langs.length > 0) pushLangs(langs);
      continue;
    }
    if (section === "extras") {
      continue;
    }
    if (section === "languages" || (!ym && KNOWN_LANG_RE.test(line) && line.length <= 80)) {
      pushLangs(parseLangItems(line, section !== "languages"));
      continue;
    }

    if (section === "education" || EDU_LINE_RE.test(line)) {
      if (current) { work.push(current); current = null; }
      if (!education) {
        let years = "";
        let cleaned = line;
        if (ym) {
          const y1 = ym[1];
          const y2 = ym[2];
          years = /^\d{4}$/.test(y1) && /^\d{4}$/.test(y2) && Number(y1) > Number(y2) ? `${y2}-${y1}` : `${y1}-${y2}`;
          cleaned = line.replace(YEAR_RANGE_RE, "");
        } else {
          const sy = line.match(SINGLE_YEAR_RE);
          if (sy) { years = sy[1]; cleaned = line.replace(SINGLE_YEAR_RE, ""); }
        }
        cleaned = cleaned.replace(/\(\s*\)/g, "").replace(/^[\s|·—,:()-]+|[\s|·—,:()-]+$/g, "").trim();
        const parts = cleaned.split(/\s*(?:[|·—,]|\s+[-–]\s+)\s*/).map((s) => s.trim()).filter(Boolean);
        let degree = "";
        let institution = "";
        if (parts.length >= 2) {
          const firstIsInst = INST_RE.test(parts[0]) && !DEGREE_RE.test(parts[0]);
          const secondIsDeg = DEGREE_RE.test(parts[1]) && !INST_RE.test(parts[1]);
          if (firstIsInst || secondIsDeg) {
            institution = parts[0];
            degree = parts.slice(1).join(" · ");
          } else {
            degree = parts[0];
            institution = parts.slice(1).join(" · ");
          }
        } else if (DEGREE_RE.test(cleaned) && !INST_RE.test(cleaned)) {
          degree = cleaned;
        } else {
          institution = cleaned;
        }
        if (degree || institution || years) education = { degree, institution, years };
      }
      continue;
    }

    const hasSep = /[|·—,]|\s+[-–]\s+/.test(line);
    if (ym && (hasSep || line.length <= 120)) {
      if (current) work.push(current);
      const y1 = ym[1];
      const y2 = ym[2];
      const swap = /^\d{4}$/.test(y1) && /^\d{4}$/.test(y2) && Number(y1) > Number(y2);
      const fromYear = swap ? y2 : y1;
      const toYear = swap ? y1 : y2;
      const cleaned = line.replace(YEAR_RANGE_RE, "").replace(/^[\s|·—,:()-]+|[\s|·—,:()-]+$/g, "").trim();
      const parts = cleaned.split(/\s*(?:[|·—,]|\s+[-–]\s+)\s*/).map((s) => s.trim()).filter(Boolean);
      const COMPANY_HINT_RE = /(?:בע"מ|בע״מ|\bltd\.?\b|\binc\.?\b|\bcorp\.?\b|חברת\s|קבוצת\s|רשת\s|מפעל\s|בנק\s|עיריית\s|משרד\s|שיווק\s|הפצה|תעשיות|شركة\s|مجموعة\s|مؤسسة\s)/i;
      let roleTitle = "";
      let workplace = "";
      if (parts.length >= 2) {
        const p0IsCompany = COMPANY_HINT_RE.test(parts[0]) && !COMPANY_HINT_RE.test(parts[1]);
        if (p0IsCompany) {
          workplace = parts[0];
          roleTitle = parts[1];
        } else {
          roleTitle = parts[0];
          workplace = parts[1];
        }
      } else if (parts.length === 1) {
        // Never duplicate the same string into both employer and roleTitle.
        if (COMPANY_HINT_RE.test(parts[0])) {
          workplace = parts[0];
        } else {
          roleTitle = parts[0];
        }
      }
      current = {
        roleTitle,
        workplace,
        fromYear,
        toYear,
        roleDescription: "",
        achievements: "",
      };
    } else if (current) {
      const cleanBullet = line.replace(/^[-•*▪▫►]+\s*/, "").replace(/^\d+[.)]\s+/, "").trim();
      if (cleanBullet) {
        if (/[%₪$]|\d{2,}|גידול|יעד|לקוחות|נקודות/.test(cleanBullet)) {
          current.achievements = current.achievements ? `${current.achievements}\n${cleanBullet}` : cleanBullet;
        } else {
          current.roleDescription = current.roleDescription ? `${current.roleDescription}\n${cleanBullet}` : cleanBullet;
        }
      }
    }
  }
  if (current) work.push(current);

  const foundSummary: string[] = [];
  const missingSummary: string[] = [];
  if (contacts.name) foundSummary.push("שם"); else missingSummary.push("שם מלא");
  if (contacts.phone) foundSummary.push("טלפון"); else missingSummary.push("טלפון");
  if (contacts.email) foundSummary.push("אימייל"); else missingSummary.push("אימייל");
  if (work.length > 0) foundSummary.push(`${work.length} מקומות עבודה`); else missingSummary.push("ניסיון תעסוקתי");
  if (education) foundSummary.push("השכלה"); else missingSummary.push("השכלה");
  if (languages.length > 0) foundSummary.push(`${languages.length} שפות`); else missingSummary.push("שפות");

  return {
    readable: true,
    name: contacts.name,
    phone: contacts.phone,
    email: contacts.email,
    work,
    education,
    languages,
    foundSummary,
    missingSummary,
  };
}
