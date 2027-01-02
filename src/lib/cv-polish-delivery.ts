/**
 * Automatic deliverable builder for cv_polish (and cv_executive):
 * converts intake + AI rewrite suggestion into a structured CvData model
 * ready for Word (.docx) via cvToDocx and PDF via renderCvHtml + cvHtmlToPdf.
 */
import type { CvData, CvEducation, CvKeyAchievement, CvWork } from "./cv-model";
import type { CvPolishAiSuggestion } from "./cv-polish-ai-draft";
import type { WorkHistoryEntry } from "./cv-intake-fields";

export interface CvPolishBuildInput {
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  track: string;
  payload: Record<string, any>;
  extractedText: string;
  aiSuggestion: CvPolishAiSuggestion;
  atsMatched?: string[];
}

function splitBullets(raw: string): string[] {
  return raw
    .split(/\r?\n|;/)
    .map((s) => s.replace(/^[-•*▪▫►]+\s*/, "").replace(/^\d+[.)]\s+/, "").trim())
    .filter(Boolean);
}

const YEAR_RANGE_RE = /((?:19|20)\d{2})\s*[-–]\s*((?:19|20)\d{2}|היום|כיום|present|current|now|حتى الآن|الآن)/i;
const SINGLE_YEAR_RE = /\b((?:19|20)\d{2})\b/;
const EDUCATION_LINE_RE = /(תואר|השכלה|אוניברסיט|מכלל|תיכון|בגרות|הנדסאי|טכנאי|קורס|הכשרה|תעודה|B\.?A\b|B\.?Sc\b|M\.?B\.?A\b|M\.?A\b|Ph\.?D\b|לימודי|university|college|bachelor|master|diploma|degree|جامعة|كلية|بكالوريوس|ماجستير|دبلوم|تخرج)/i;
const DEGREE_PART_RE = /(תואר|B\.?A\b|B\.?Sc\b|M\.?B\.?A\b|M\.?A\b|Ph\.?D\b|הנדסאי|טכנאי|בגרות|קורס|הכשרה|תעודה|דיפלומה|diploma|degree|bachelor|master|بكالوريوس|ماجستير|دبلوم|شهادة)/i;
const INSTITUTION_PART_RE = /(אוניברסיט|מכלל|מכון|טכניון|תיכון|בית\s*ספר|ביה"ס|אורט|עמל|הפתוחה|university|college|institute|school|academy|جامعة|كلية|معهد|مدرسة)/i;
const EDUCATION_HEADING_RE = /^(?:השכלה(?:\s+(?:אקדמית|מקצועית|ותעודות|והכשרות))?|לימודים|education|academic\s+background|التعليم(?:\s+والشهادات)?|المؤهلات\s+العلمية)\s*:?$/i;
const LANGUAGES_HEADING_RE = /^(?:שפות(?:\s+וכישורים)?|כישורים\s+ושפות|languages?(?:\s*(?:&|and)\s*skills)?|skills\s*(?:&|and)\s*languages?|اللغات(?:\s+والمهارات)?|المهارات\s+واللغات)\s*:?$/i;
const COMBINED_SKILLS_LANG_RE = /^(?:כישורים\s+ושפות|שפות\s+וכישורים|skills\s*(?:&|and)\s*languages?|المهارات\s+واللغات|اللغات\s+والمهارات)\s*:/i;
const EXTRAS_HEADING_RE = /^(?:פרטים\s+נוספים|מידע\s+נוסף|שונות|additional\s+details|additional\s+information|other|معلومات\s+إضافية|تفاصيل\s+إضافية)\s*:?$/i;
const SECTION_HEADING_RE = /^(?:ניסיון\s+תעסוקתי|ניסיון\s+מקצועי|היסטוריה\s+תעסוקתית|work\s+experience|professional\s+experience|experience|כישורים|מיומנויות|skills|שירות\s+צבאי(?:\s*\/\s*לאומי)?|תקציר(?:\s+מקצועי)?|אודות|פרופיל|summary|profile|الخبرة\s+العملية|المهارات|الملخص\s+المهني)\s*:?$/i;
const KNOWN_LANGUAGE_RE = /^(עברית|אנגלית|ערבית|רוסית|צרפתית|ספרדית|גרמנית|איטלקית|פורטוגזית|hebrew|english|arabic|russian|french|spanish|german|العربية|الإنجليزية|العبرية|الروسية|الفرنسية|الإسبانية)(?=$|[\s:().,;—–-])/i;
const CONJ_LANG_SPLIT_RE = /(?:\s+(?:ו|and\s+)|\s+)(?=(?:עברית|אנגלית|ערבית|רוסית|צרפתית|ספרדית|גרמנית|איטלקית|פורטוגזית|hebrew|english|arabic|russian|french|spanish|german|العربية|الإنجليزية|العبرية|الروسية|الفرنسية|الإسبانية)(?:$|[\s:().,;—–-]))/gi;

function normalizeYearRange(rawStart?: string, rawEnd?: string): { startDate?: string; endDate?: string } {
  const s = rawStart?.trim() || undefined;
  const eRaw = rawEnd?.trim() || undefined;
  const e = eRaw && !/^(היום|כיום|present)$/i.test(eRaw) ? eRaw : undefined;
  if (s && e && /^\d{4}$/.test(s) && /^\d{4}$/.test(e) && Number(s) > Number(e)) {
    return { startDate: e, endDate: s };
  }
  return { startDate: s, endDate: e };
}

function parseEducationLine(line: string): CvEducation | null {
  if (EDUCATION_HEADING_RE.test(line)) return null;
  const ym = line.match(YEAR_RANGE_RE);
  let startDate: string | undefined;
  let endDate: string | undefined;
  let cleaned = line;

  if (ym) {
    const norm = normalizeYearRange(ym[1], ym[2]);
    startDate = norm.startDate;
    endDate = norm.endDate;
    cleaned = line.replace(YEAR_RANGE_RE, "");
  } else {
    const sy = line.match(SINGLE_YEAR_RE);
    if (sy) {
      endDate = sy[1];
      cleaned = line.replace(SINGLE_YEAR_RE, "");
    }
  }

  cleaned = cleaned
    .replace(/\(\s*\)/g, "")
    .replace(/^[\s|·—,:()-]+|[\s|·—,:()-]+$/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  if (!cleaned || EDUCATION_HEADING_RE.test(cleaned)) return null;

  const parts = cleaned
    .split(/\s*(?:[|·—,]|\s+[-–]\s+)\s*/)
    .map((s) => s.trim())
    .filter(Boolean);

  let studyType: string | undefined;
  let institution = "";

  if (parts.length >= 2) {
    const firstIsInst = INSTITUTION_PART_RE.test(parts[0]) && !DEGREE_PART_RE.test(parts[0]);
    const secondIsDeg = DEGREE_PART_RE.test(parts[1]) && !INSTITUTION_PART_RE.test(parts[1]);
    if (firstIsInst || secondIsDeg) {
      institution = parts[0];
      studyType = parts.slice(1).join(" · ");
    } else {
      studyType = parts[0];
      institution = parts.slice(1).join(" · ");
    }
  } else if (DEGREE_PART_RE.test(cleaned) && !INSTITUTION_PART_RE.test(cleaned)) {
    studyType = cleaned;
  } else {
    institution = cleaned;
  }

  return { institution, studyType, startDate, endDate };
}

function parseLanguagesText(raw: string, onlyKnown = false): Array<{ language: string; fluency: string }> {
  const cleaned = raw
    .replace(/^(?:כישורים\s+ושפות|שפות\s+וכישורים|שפות|languages?(?:\s*(?:&|and)\s*skills)?|skills\s*(?:&|and)\s*languages?)\s*:?\s*/i, "")
    .replace(/^[-•*▪▫►]+\s*/, "")
    .trim();
  if (!cleaned) return [];
  const items = cleaned
    .replace(CONJ_LANG_SPLIT_RE, ", ")
    .split(/[|·,;\n]/)
    .map((s) => s.replace(/^[-•*▪▫►]+\s*/, "").trim())
    .filter(Boolean);
  const out: Array<{ language: string; fluency: string }> = [];
  for (const item of items) {
    if (LANGUAGES_HEADING_RE.test(item)) continue;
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
    if (onlyKnown && !KNOWN_LANGUAGE_RE.test(language)) continue;
    if (language && !out.some((x) => x.language === language)) {
      out.push({ language, fluency });
    }
  }
  return out;
}

interface ExtractedFileContent {
  work: CvWork[];
  education: CvEducation[];
  languages: Array<{ language: string; fluency: string }>;
  unparsedSourceLines: string[];
}

function extractContentFromText(extractedText: string, aiBullets: string[], defaultLocation?: string): ExtractedFileContent {
  const lines = extractedText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 2);
  if (lines.length === 0) return { work: [], education: [], languages: [], unparsedSourceLines: [] };

  const parsedWork: CvWork[] = [];
  const parsedEdu: CvEducation[] = [];
  const parsedLanguages: Array<{ language: string; fluency: string }> = [];
  const unparsedSourceLines: string[] = [];
  let current: CvWork | null = null;
  let section: "general" | "education" | "languages" | "skills_languages" | "extras" = "general";

  const pushLanguages = (items: Array<{ language: string; fluency: string }>) => {
    for (const item of items) {
      if (!parsedLanguages.some((x) => x.language === item.language)) {
        parsedLanguages.push(item);
      }
    }
  };

  for (const line of lines) {
    if (EDUCATION_HEADING_RE.test(line)) {
      if (current) { parsedWork.push(current); current = null; }
      section = "education";
      continue;
    }
    if (EXTRAS_HEADING_RE.test(line)) {
      if (current) { parsedWork.push(current); current = null; }
      section = "extras";
      continue;
    }
    if (LANGUAGES_HEADING_RE.test(line)) {
      if (current) { parsedWork.push(current); current = null; }
      section = /כישורים|skills/i.test(line) ? "skills_languages" : "languages";
      continue;
    }
    if (SECTION_HEADING_RE.test(line)) {
      if (current) { parsedWork.push(current); current = null; }
      section = "general";
      continue;
    }

    if (/^(?:שפות|languages?)\s*:/i.test(line)) {
      if (current) { parsedWork.push(current); current = null; }
      pushLanguages(parseLanguagesText(line));
      continue;
    }

    if (COMBINED_SKILLS_LANG_RE.test(line)) {
      if (current) { parsedWork.push(current); current = null; }
      pushLanguages(parseLanguagesText(line, true));
      continue;
    }

    const ym = line.match(YEAR_RANGE_RE);
    const hasSep = /[|·—]/.test(line);

    if (section === "skills_languages") {
      const langs = parseLanguagesText(line, true);
      if (langs.length > 0) {
        pushLanguages(langs);
      } else {
        unparsedSourceLines.push(line);
      }
      continue;
    }

    if (section === "extras") {
      unparsedSourceLines.push(line);
      continue;
    }

    if (section === "languages" || (!ym && KNOWN_LANGUAGE_RE.test(line) && line.length <= 80)) {
      pushLanguages(parseLanguagesText(line, section !== "languages"));
      continue;
    }

    if (section === "education" || EDUCATION_LINE_RE.test(line)) {
      if (current) {
        parsedWork.push(current);
        current = null;
      }
      const edu = parseEducationLine(line);
      if (edu) parsedEdu.push(edu);
      continue;
    }

    if (ym && (hasSep || line.length <= 120)) {
      if (current) parsedWork.push(current);
      const norm = normalizeYearRange(ym[1], ym[2]);
      const cleaned = line.replace(YEAR_RANGE_RE, "").replace(/^[\s|·—-]+|[\s|·—-]+$/g, "").trim();
      const parts = cleaned.split(/\s*[|·—]\s*/).map((s) => s.trim()).filter(Boolean);
      current = {
        position: parts[0] || cleaned || line,
        name: parts[1] || "",
        location: defaultLocation || undefined,
        startDate: norm.startDate ?? ym[1],
        endDate: norm.endDate,
        highlights: [],
      };
    } else if (current) {
      const cleanBullet = line.replace(/^[-•*▪▫►]+\s*/, "").replace(/^\d+[.)]\s+/, "").trim();
      if (cleanBullet) {
        current.highlights.push(cleanBullet);
      }
    } else {
      unparsedSourceLines.push(line);
    }
  }
  if (current) parsedWork.push(current);

  if (parsedWork.length > 0 && parsedWork[0].highlights.length === 0 && aiBullets.length > 0) {
    parsedWork[0].highlights = [...aiBullets];
  }

  return {
    work: parsedWork,
    education: parsedEdu,
    languages: parsedLanguages,
    unparsedSourceLines,
  };
}

function buildWorkEntries(
  p: Record<string, any>,
  extracted: ExtractedFileContent,
  aiBullets: string[],
  defaultLocation?: string,
): CvWork[] {
  // 1. Prefer structured workHistoryJson from collectWorkHistory (supports all 12 roles)
  if (typeof p.workHistoryJson === "string" && p.workHistoryJson.trim()) {
    try {
      const rows = JSON.parse(p.workHistoryJson) as WorkHistoryEntry[];
      if (Array.isArray(rows) && rows.length > 0) {
        return rows.slice(0, 12).map((row, idx) => {
          const roleBullets = splitBullets(row.achievements ?? "");
          const mergedHighlights =
            roleBullets.length > 0
              ? roleBullets
              : idx === 0
                ? [...aiBullets]
                : [];
          const employer = [row.workplace, row.company].filter(Boolean).join(" · ") || "מעסיק";
          return {
            name: employer,
            position: row.roleTitle || row.workplace || "תפקיד",
            location: defaultLocation || undefined,
            startDate: row.fromYear || "",
            endDate: row.toYear && !/היום|כיום|present/i.test(row.toYear) ? row.toYear : undefined,
            summary: row.roleDescription || undefined,
            highlights: mergedHighlights,
          };
        });
      }
    } catch {
      // fall through
    }
  }

  // 2. Fallback to workHistoryText if provided directly
  const raw = String(p.workHistoryText ?? "").trim();
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length > 0) {
    return lines.slice(0, 12).map((line, i) => {
      const parts = line.split(/\s*[|·—]\s*/).map((s) => s.trim()).filter(Boolean);
      const yearMatch = line.match(YEAR_RANGE_RE);
      return {
        name: parts[1] || "",
        position: parts[0] || line,
        location: defaultLocation || undefined,
        startDate: yearMatch?.[1] ?? "",
        endDate: yearMatch?.[2] && !/היום|כיום|present/i.test(yearMatch[2]) ? yearMatch[2] : undefined,
        highlights: i === 0 ? [...aiBullets] : [],
      };
    });
  }

  // 3. Parsed work entries from uploaded file extractedText
  if (extracted.work.length > 0) return extracted.work;

  // 4. Unparsed extractedText: do not invent a job title/employer; keep under clearly marked source entry
  if (extracted.unparsedSourceLines.length > 0) {
    return [
      {
        name: "",
        position: "תוכן מקור מהקובץ שהועלה (ללא פירוק אוטומטי למשרות)",
        location: defaultLocation || undefined,
        startDate: "",
        highlights: extracted.unparsedSourceLines,
      },
    ];
  }

  return [
    {
      name: "",
      position: String(p.desiredRole ?? "").trim() || "ניסיון תעסוקתי",
      location: defaultLocation || undefined,
      startDate: "",
      highlights: [...aiBullets],
    },
  ];
}

/** Deterministic local QA fixture when DOC_AI_FIXTURE=1 and no API key is configured. */
export function mockCvPolishSuggestion(args: {
  desiredRole?: string;
  workArea?: string;
  experience?: string;
  standoutQualities?: string;
  underratedAchievements?: string;
  cvText?: string;
  docLang?: "he" | "en" | "ar" | "bi";
}): CvPolishAiSuggestion {
  const lang = args.docLang ?? "he";
  const roleFallback = lang === "en" ? "Sales / Management Role" : lang === "ar" ? "وظيفة مبيعات / إدارة" : "תפקיד ניהולי / מכירות";
  const role = args.desiredRole?.trim() || roleFallback;
  const rawArea = args.workArea?.trim() || "";
  const exp = args.experience?.trim() || "";

  let summary: string;
  let skillsKeywords: string[];
  if (lang === "en") {
    const areaEn = rawArea ? ` in ${rawArea}` : "";
    const expEn = exp ? ` with ${exp}` : "";
    summary = `Experienced ${role} candidate${areaEn}${expEn}, grounded strictly in the submitted CV and intake details (local QA simulation).`;
    skillsKeywords = [role, rawArea || "Account Management", "Business Communication"].filter(Boolean);
  } else if (lang === "ar") {
    const areaAr = rawArea ? ` في ${rawArea}` : "";
    const expAr = exp ? ` بخبرة ${exp}` : "";
    summary = `مرشح ذو خبرة لوظيفة ${role}${areaAr}${expAr}، استناداً إلى السيرة الذاتية والبيانات المقدمة في النموذج (محاكاة محلية).`;
    skillsKeywords = [role, rawArea || "إدارة العملاء", "التواصل المهني"].filter(Boolean);
  } else {
    const area = rawArea ? (rawArea.startsWith("אזור") ? ` ב${rawArea}` : ` באזור ${rawArea}`) : "";
    const expHe = exp ? ` עם ${exp}` : "";
    summary = `מועמד מנוסה לתפקיד ${role}${area}${expHe}. מבוסס על קורות החיים והנתונים שנמסרו בטופס (גרסת בדיקה מקומית מדומה).`;
    skillsKeywords = [role, rawArea || "ניהול לקוחות", "תקשורת עסקית"].filter(Boolean);
  }

  const bullets: string[] = [];
  for (const src of [args.standoutQualities, args.underratedAchievements, args.cvText]) {
    if (!src) continue;
    for (const line of src.split(/\r?\n/)) {
      const clean = line.replace(/^[-•*▪▫►]+\s*/, "").replace(/^\d+[.)]\s+/, "").trim();
      if (clean.length >= 6 && bullets.length < 5 && !bullets.includes(clean)) {
        bullets.push(clean);
      }
    }
  }
  if (bullets.length === 0) {
    bullets.push(
      lang === "en"
        ? `Relevant experience for ${role} based on submitted details`
        : lang === "ar"
          ? `خبرة عملية ذات صلة لوظيفة ${role} وفق البيانات المقدمة`
          : `ניסיון רלוונטי לתפקיד ${role} בהתאם לפרטים שנמסרו`,
    );
  }

  return {
    summary,
    actionBullets: bullets,
    skillsKeywords,
  };
}

export function buildCvDataFromPolish(input: CvPolishBuildInput): CvData {
  const p = input.payload ?? {};
  const rawLang = String(p.cv_lang ?? p.lang ?? p.documentLang ?? "he").trim().toLowerCase();
  const docLang: "he" | "en" | "ar" = rawLang === "en" ? "en" : rawLang === "ar" ? "ar" : "he";

  const desiredRole = String(p.desiredRole ?? "").trim();
  const workArea = String(p.workArea ?? "").trim();
  const cityOrArea = String(p.cvCity ?? "").trim() || workArea;

  const defaultTrackLabels: Record<"he" | "en" | "ar", Record<"executive" | "general" | "field", string>> = {
    he: { executive: "ניהול בכיר", general: "קורות חיים מקצועיים", field: "מכירות שטח B2B" },
    en: { executive: "Executive Leadership", general: "Professional Resume", field: "Field Sales B2B" },
    ar: { executive: "إدارة تنفيذية", general: "سيرة ذاتية مهنية", field: "مبيعات ميدانية B2B" },
  };
  const trackKey = input.track === "executive" ? "executive" : input.track === "general" ? "general" : "field";
  const label = desiredRole || defaultTrackLabels[docLang][trackKey];

  const extracted = extractContentFromText(input.extractedText ?? "", input.aiSuggestion.actionBullets ?? [], cityOrArea);

  const education: CvEducation[] = [];
  if (p.educationDegree || p.educationInstitution || p.educationYears) {
    const rawYears = String(p.educationYears ?? "").trim();
    const ym = rawYears.match(YEAR_RANGE_RE);
    const norm = ym ? normalizeYearRange(ym[1], ym[2]) : {};
    education.push({
      institution: String(p.educationInstitution ?? "").trim() || (extracted.education[0]?.institution ?? ""),
      studyType: p.educationDegree ? String(p.educationDegree).trim() : (extracted.education[0]?.studyType ?? undefined),
      startDate: ym ? norm.startDate : undefined,
      endDate: ym ? norm.endDate : (rawYears || undefined),
    });
  } else if (extracted.education.length > 0) {
    education.push(...extracted.education);
  }

  const formLanguages = parseLanguagesText(String(p.languages ?? ""));
  const languages = formLanguages.length > 0 ? formLanguages : extracted.languages;

  const metricLabels: Record<"he" | "en" | "ar", { pnl: string; team: string; targets: string; agreements: string; exp: string; portfolio: string; newAccounts: string; srcNote: string }> = {
    he: { pnl: "מחזור שנתי מנוהל", team: "גודל צוות מנוהל", targets: "עמידה ביעדים", agreements: "הסכמי סחר", exp: "ותק", portfolio: "תיק לקוחות", newAccounts: "פתיחת נקודות חודשית", srcNote: "מידע מקור מהקובץ" },
    en: { pnl: "Annual Revenue Managed", team: "Team Size Managed", targets: "Target Achievement", agreements: "Commercial Agreements", exp: "Experience", portfolio: "Client Portfolio", newAccounts: "Monthly New Accounts", srcNote: "Source note" },
    ar: { pnl: "الإيرادات السنوية المُدارة", team: "حجم الفريق المُدار", targets: "تحقيق الأهداف", agreements: "الاتفاقيات التجارية", exp: "الخبرة", portfolio: "محفظة العملاء", newAccounts: "نقاط جديدة شهرياً", srcNote: "معلومة من الملف" },
  };
  const ml = metricLabels[docLang];

  const keyAchievements: CvKeyAchievement[] = [];
  if (p.annualRevenueManaged) keyAchievements.push({ id: "pnl", value: String(p.annualRevenueManaged).trim(), label: ml.pnl });
  if (p.teamSizeManaged) keyAchievements.push({ id: "team", value: String(p.teamSizeManaged).trim(), label: ml.team });
  if (p.targetAchievementPct) keyAchievements.push({ id: "targets", value: String(p.targetAchievementPct).trim(), label: ml.targets });
  if (p.tradeAgreementsExp) keyAchievements.push({ id: "agreements", value: String(p.tradeAgreementsExp).trim(), label: ml.agreements });

  const skills = Array.from(
    new Set([
      ...(input.aiSuggestion.skillsKeywords ?? []),
      ...(input.atsMatched ?? []),
    ].map((s) => s.trim()).filter(Boolean)),
  ).slice(0, 12);

  const serviceParts = [p.militaryService, p.militaryDetail].map((s) => String(s ?? "").trim()).filter(Boolean);
  const service = serviceParts.length > 0 && !/לא רלוונטי|לא שירת|פטור/.test(serviceParts[0]) ? serviceParts.join(" · ") : undefined;

  const work = buildWorkEntries(p, extracted, input.aiSuggestion.actionBullets ?? [], cityOrArea);

  const extras: string[] = [];
  if (p.experience) extras.push(`${ml.exp}: ${String(p.experience).trim()}`);
  if (p.portfolioSize) extras.push(`${ml.portfolio}: ${String(p.portfolioSize).trim()}`);
  if (p.newAccountsMonthly) extras.push(`${ml.newAccounts}: ${String(p.newAccountsMonthly).trim()}`);
  // Preserve unparsed lines from uploaded file when work entries were also parsed, so no content is lost
  if (extracted.work.length > 0 && extracted.unparsedSourceLines.length > 0) {
    for (const line of extracted.unparsedSourceLines) {
      extras.push(`${ml.srcNote}: ${line}`);
    }
  }

  const hasRoleHighlights = work.some((w) => w.highlights.length > 0);
  const distinctAchievements = hasRoleHighlights ? [] : (input.aiSuggestion.actionBullets ?? []);

  return {
    lang: docLang,
    basics: {
      name: input.contactName.trim(),
      label,
      email: input.contactEmail.trim() || undefined,
      phone: input.contactPhone.trim() || undefined,
      location: cityOrArea || undefined,
      summary: input.aiSuggestion.summary,
    },
    work,
    education,
    skills,
    languages: languages.length > 0 ? languages : undefined,
    service,
    extras: extras.length > 0 ? extras : undefined,
    achievements: distinctAchievements.length > 0 ? distinctAchievements : undefined,
    keyAchievements: keyAchievements.length >= 2 ? keyAchievements : undefined,
  };
}

/**
 * The rewritten CV (every job) with what the customer set in the order form on top: contact details, the requested
 * role as the headline, the city and the measured achievements strip.
 */
export function applyOrderFormToPolishedCv(polished: CvData, input: Omit<CvPolishBuildInput, "aiSuggestion" | "extractedText">): CvData {
  const form = buildCvDataFromPolish({
    ...input,
    extractedText: "",
    aiSuggestion: { summary: polished.basics.summary, actionBullets: [], skillsKeywords: [] },
  });
  const extras = [...(form.extras ?? []), ...(polished.extras ?? [])];
  return {
    ...polished,
    basics: {
      ...polished.basics,
      name: form.basics.name || polished.basics.name,
      label: String(input.payload?.desiredRole ?? "").trim() || polished.basics.label || form.basics.label,
      email: form.basics.email,
      phone: form.basics.phone,
      location: form.basics.location || polished.basics.location,
    },
    education: polished.education.length ? polished.education : form.education,
    languages: form.languages ?? polished.languages,
    service: form.service ?? polished.service,
    extras: extras.length ? [...new Set(extras)] : undefined,
    keyAchievements: form.keyAchievements,
    // The strip already shows the numbers; the list is for a CV without it.
    achievements: form.keyAchievements ? undefined : polished.achievements,
  };
}

const FIXTURE_TERM_MAP: Array<[RegExp, { en: string; ar: string }]> = [
  [/מועמד מנוסה לתפקיד (.+?)\. מבוסס על קורות החיים והנתונים שנמסרו בטופס \(גרסת בדיקה מקומית מדומה\)\./g, { en: "Experienced $1 candidate, grounded strictly in the submitted CV and intake details (local QA simulation).", ar: "مرشح ذو خبرة لوظيفة $1، استناداً إلى السيرة الذاتية والبيانات المقدمة في النموذج (محاكاة محلية)." }],
  [/מנהל מכירות שטח/g, { en: "Field Sales Manager", ar: "مدير مبيعات ميدانية" }],
  [/מנהל מכירות/g, { en: "Sales Manager", ar: "مدير مبيعات" }],
  [/סוכן מכירות/g, { en: "Sales Representative", ar: "مندوب مبيعات" }],
  [/מכירות שטח/g, { en: "Field Sales", ar: "مبيعات ميدانية" }],
  [/אלפא הפצה/g, { en: "Alpha Distribution", ar: "ألفا للتوزيع" }],
  [/תואר ראשון במנהל עסקים/g, { en: "B.A. in Business Administration", ar: "بكالوريوس في إدارة الأعمال" }],
  [/מוסד הדגמה לבדיקה/g, { en: "Demo Academic Institute", ar: "معهد تجريبي للدراسة" }],
  [/ניהול (\d+) לקוחות ו-(\d+%) גידול במכירות\.?/g, { en: "Managed $1 accounts and achieved $2 sales growth.", ar: "إدارة $1 عميلاً وتحقيق نمو بنسبة $2 في المبيعات." }],
  [/ניהול (\d+) לקוחות/g, { en: "Managed $1 clients", ar: "إدارة $1 عميلاً" }],
  [/גידול במכירות/g, { en: "sales growth", ar: "نمو في المبيعات" }],
  [/הגדלת מכירות ב-/g, { en: "Sales growth of ", ar: "زيادة المبيعات بنسبة " }],
  [/ניהול לקוחות במרכז/g, { en: "Account management in Central region", ar: "إدارة العملاء في منطقة المركز" }],
  [/ניהול משא ומתן/g, { en: "Negotiation", ar: "التفاوض" }],
  [/ניהול לקוחות/g, { en: "Account Management", ar: "إدارة العملاء" }],
  [/תקשורת עסקית/g, { en: "Business Communication", ar: "التواصل المهني" }],
  [/רישיון נהיגה B/g, { en: "Driver License B", ar: "رخصة قيادة B" }],
  [/נסיעות בכל הארץ/g, { en: "Nationwide travel", ar: "تنقل في جميع أنحاء البلاد" }],
  [/מידע מקור מהקובץ:/g, { en: "Source note:", ar: "معلومة من الملف:" }],
  [/עברית/g, { en: "Hebrew", ar: "العبرية" }],
  [/אנגלית/g, { en: "English", ar: "الإنجليزية" }],
  [/ערבית/g, { en: "Arabic", ar: "العربية" }],
  [/שפת אם/g, { en: "Native", ar: "لغة أم" }],
  [/טובה מאוד/g, { en: "Very Good", ar: "جيد جداً" }],
  [/טובה/g, { en: "Good", ar: "جيد" }],
  [/דניאל כהן/g, { en: "Daniel Cohen", ar: "دانيال كوهين" }],
];

function applyFixtureTerms(text: string, targetLang: "en" | "ar"): string {
  let out = text;
  for (const [re, rep] of FIXTURE_TERM_MAP) {
    out = out.replace(re, rep[targetLang]);
  }
  return out;
}

/**
 * Deterministic local translation fallback for QA/fixture runs when no live AI key is configured.
 * Preserves all dates, numbers, emails, phone numbers, and structure while rendering real target-language text.
 */
export function mockTranslateCvDataForFixture(cv: CvData, targetLang: "en" | "ar"): CvData {
  const tr = (s?: string) => (s ? applyFixtureTerms(s, targetLang) : s);
  return {
    lang: targetLang,
    basics: {
      ...cv.basics,
      name: tr(cv.basics.name) || cv.basics.name,
      label: tr(cv.basics.label) || cv.basics.label,
      location: tr(cv.basics.location),
      summary: tr(cv.basics.summary) || cv.basics.summary,
    },
    work: cv.work.map((w) => ({
      ...w,
      name: tr(w.name) || w.name,
      position: tr(w.position) || w.position,
      location: tr(w.location),
      summary: tr(w.summary),
      highlights: w.highlights.map((h) => applyFixtureTerms(h, targetLang)),
    })),
    education: cv.education.map((e) => ({
      ...e,
      institution: tr(e.institution) || e.institution,
      studyType: tr(e.studyType),
      area: tr(e.area),
    })),
    skills: cv.skills.map((s) => applyFixtureTerms(s, targetLang)),
    languages: cv.languages?.map((l) => ({
      language: applyFixtureTerms(l.language, targetLang),
      fluency: applyFixtureTerms(l.fluency, targetLang),
    })),
    service: tr(cv.service),
    extras: cv.extras?.map((x) => applyFixtureTerms(x, targetLang)),
    achievements: cv.achievements?.map((a) => applyFixtureTerms(a, targetLang)),
    keyAchievements: cv.keyAchievements?.map((k) => ({
      ...k,
      label: applyFixtureTerms(k.label, targetLang),
    })),
  };
}

export interface CvLanguageIntegrityResult {
  ok: boolean;
  errors: string[];
}

const HEBREW_CHAR_RE = /[\u0590-\u05FF]/;
const ARABIC_CHAR_RE = /[\u0600-\u06FF]/;
const LATIN_CHAR_RE = /[A-Za-z]/;

/**
 * Explicit allowlist of universal professional acronyms / license grades permitted inside Hebrew/Arabic CV text.
 * Does NOT allow full English sentences or role/skill phrases.
 */
const ALLOWED_TECH_TERMS_RE = /\b(?:CRM|B2B|B2C|B2G|ERP|SAP|KPI|KPIs|ROI|SLA|ATS|SQL|BI|Excel|Word|PowerPoint|Office|Outlook|HTML|CSS|PDF|DOCX|MBA|BA|MA|PhD|VIP|HR|IT|QA|UX|UI|SEO|PPC|SaaS|P&L|Waze|LinkedIn)\b/gi;

/**
 * Established software / product names permitted inside translated prose when used in target-language context.
 * Does NOT include generic English nouns, verbs, prepositions, or job titles.
 */
const KNOWN_PRODUCT_NAMES_RE = /\b(?:Salesforce|HubSpot|Priority|Monday|Oracle|Jira|Confluence|Notion|Tableau|PowerBI|NetSuite|Zendesk|Shopify|Magento|WordPress|AutoCAD|SolidWorks|Figma|Slack|Zoom|Dynamics|AWS|Azure|GCP|GitHub|Docker|Kubernetes|Python|JavaScript|TypeScript|React|Angular)\b/gi;

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const URL_RE = /(?:https?:\/\/|www\.)\S+/gi;

/**
 * Common English words/titles that must NEVER be exempted via source proper-name extraction
 * even if the original CV text was written in English.
 */
const NEVER_EXEMPT_ENGLISH_WORDS = new Set([
  "the", "and", "for", "with", "from", "into", "over", "under", "across", "in", "on", "at", "by", "to", "of",
  "field", "sales", "manager", "director", "engineer", "developer", "representative", "coordinator",
  "specialist", "analyst", "administrator", "administration", "business", "commercial", "negotiation",
  "territory", "expansion", "account", "accounts", "management", "experience", "education", "skills",
  "summary", "responsible", "managed", "achieved", "year", "annual", "revenue", "growth", "company", "ltd",
]);

export interface CvLanguageIntegrityContext {
  sourceCv?: CvData;
  sourceText?: string;
}

function collectSourceProperTokens(ctx?: CvLanguageIntegrityContext): Set<string> {
  const tokens = new Set<string>();
  if (!ctx) return tokens;
  const addTokensFrom = (raw: string | undefined, requireProperCase: boolean) => {
    if (!raw) return;
    const cleaned = raw.replace(EMAIL_RE, " ").replace(URL_RE, " ");
    const matches = cleaned.match(requireProperCase ? /\b[A-Z][A-Za-z0-9]{1,}\b/g : /\b[A-Za-z]{2,}\b/g) ?? [];
    for (const m of matches) {
      const low = m.toLowerCase();
      if (!NEVER_EXEMPT_ENGLISH_WORDS.has(low)) {
        tokens.add(low);
      }
    }
  };
  if (ctx.sourceCv) {
    addTokensFrom(ctx.sourceCv.basics.name, false);
    for (const w of ctx.sourceCv.work) addTokensFrom(w.name, false);
    for (const e of ctx.sourceCv.education) addTokensFrom(e.institution, false);
  }
  if (ctx.sourceText) {
    // Only extract Capitalized proper/product tokens from raw source text (e.g. "Salesforce", "Acme")
    addTokensFrom(ctx.sourceText, true);
  }
  return tokens;
}

function extractDisallowedLatinWords(
  text: string,
  opts?: { allowProducts?: boolean; sourceProperTokens?: Set<string>; hasTargetContext?: boolean },
): string[] {
  let withoutAllowed = text
    .replace(EMAIL_RE, " ")
    .replace(URL_RE, " ")
    .replace(ALLOWED_TECH_TERMS_RE, " ");
  if (opts?.allowProducts) {
    withoutAllowed = withoutAllowed.replace(KNOWN_PRODUCT_NAMES_RE, " ");
  }
  withoutAllowed = withoutAllowed.replace(/\b[A-Za-z]{1}\b/g, " "); // single-letter grades like driver's license "B" / "C"
  const rawMatches = withoutAllowed.match(/[A-Za-z]{2,}/g) ?? [];
  if (opts?.hasTargetContext && opts.sourceProperTokens && opts.sourceProperTokens.size > 0) {
    return rawMatches.filter((w) => !opts.sourceProperTokens!.has(w.toLowerCase()));
  }
  return rawMatches;
}

function isPureAllowedTechPhrase(text: string): boolean {
  const stripped = text
    .replace(EMAIL_RE, "")
    .replace(URL_RE, "")
    .replace(ALLOWED_TECH_TERMS_RE, "")
    .replace(KNOWN_PRODUCT_NAMES_RE, "")
    .replace(/[\d\s.,;:()\/&+\-–—%]+/g, "")
    .trim();
  return stripped.length === 0;
}

function countTargetWords(text: string, expected: "he" | "ar"): number {
  const re = expected === "ar" ? /[\u0600-\u06FF]{2,}/g : /[\u0590-\u05FF]{2,}/g;
  return (text.match(re) ?? []).length;
}

function checkSingleCvLanguage(
  cv: CvData,
  expected: "he" | "en" | "ar",
  prefix = "",
  sourceProperTokens?: Set<string>,
): string[] {
  const errors: string[] = [];
  if (cv.lang !== expected) {
    errors.push(`${prefix}lang expected "${expected}", got "${cv.lang}"`);
  }

  // Name fields (person, employer, educational institution) allow brand/proper-noun Latin names (<= 4 words),
  // while still blocking cross-script leakage (e.g., Hebrew inside Arabic/English).
  const properNameFields: Array<[string, string | undefined]> = [
    ["basics.name", cv.basics.name],
    ...cv.work.map((w, i) => [`work[${i}].name`, w.name] as [string, string | undefined]),
    ...cv.education.map((e, i) => [`education[${i}].institution`, e.institution] as [string, string | undefined]),
  ];
  for (const [name, val] of properNameFields) {
    const s = (val ?? "").trim();
    if (!s) continue;
    if (expected === "en") {
      if (HEBREW_CHAR_RE.test(s)) errors.push(`${prefix}${name} contains untranslated Hebrew`);
      if (ARABIC_CHAR_RE.test(s)) errors.push(`${prefix}${name} contains unexpected Arabic`);
    } else if (expected === "ar") {
      if (HEBREW_CHAR_RE.test(s)) errors.push(`${prefix}${name} contains untranslated Hebrew`);
      if (extractDisallowedLatinWords(s).length > 4) errors.push(`${prefix}${name} contains full English phrase`);
    } else if (expected === "he") {
      if (ARABIC_CHAR_RE.test(s)) errors.push(`${prefix}${name} contains unexpected Arabic`);
      if (extractDisallowedLatinWords(s).length > 4) errors.push(`${prefix}${name} contains full English phrase`);
    }
  }

  // Content fields (every section: role label, summary, job positions/locations/descriptions/highlights, education degrees, skills, languages, extras, achievements)
  const contentFields: Array<{ name: string; val: string | undefined; requireTargetScript: boolean; allowContextNames: boolean }> = [
    { name: "basics.label", val: cv.basics.label, requireTargetScript: true, allowContextNames: false },
    { name: "basics.summary", val: cv.basics.summary, requireTargetScript: true, allowContextNames: true },
    { name: "basics.location", val: cv.basics.location, requireTargetScript: false, allowContextNames: false },
    { name: "service", val: cv.service, requireTargetScript: false, allowContextNames: false },
  ];
  cv.work.forEach((w, i) => {
    contentFields.push({ name: `work[${i}].position`, val: w.position, requireTargetScript: true, allowContextNames: false });
    contentFields.push({ name: `work[${i}].location`, val: w.location, requireTargetScript: true, allowContextNames: false });
    contentFields.push({ name: `work[${i}].summary`, val: w.summary, requireTargetScript: true, allowContextNames: true });
    w.highlights.forEach((h, j) => contentFields.push({ name: `work[${i}].highlights[${j}]`, val: h, requireTargetScript: true, allowContextNames: true }));
  });
  cv.education.forEach((e, i) => {
    contentFields.push({ name: `education[${i}].studyType`, val: e.studyType, requireTargetScript: true, allowContextNames: false });
    contentFields.push({ name: `education[${i}].area`, val: e.area, requireTargetScript: true, allowContextNames: false });
  });
  cv.skills.forEach((s, i) => contentFields.push({ name: `skills[${i}]`, val: s, requireTargetScript: true, allowContextNames: false }));
  cv.languages?.forEach((l, i) => {
    contentFields.push({ name: `languages[${i}].language`, val: l.language, requireTargetScript: true, allowContextNames: false });
    contentFields.push({ name: `languages[${i}].fluency`, val: l.fluency, requireTargetScript: true, allowContextNames: false });
  });
  cv.extras?.forEach((x, i) => contentFields.push({ name: `extras[${i}]`, val: x, requireTargetScript: true, allowContextNames: true }));
  cv.achievements?.forEach((a, i) => contentFields.push({ name: `achievements[${i}]`, val: a, requireTargetScript: true, allowContextNames: true }));
  cv.keyAchievements?.forEach((k, i) => contentFields.push({ name: `keyAchievements[${i}].label`, val: k.label, requireTargetScript: true, allowContextNames: true }));

  for (const { name, val, requireTargetScript, allowContextNames } of contentFields) {
    const s = (val ?? "").trim();
    if (!s) continue;
    if (expected === "en") {
      if (HEBREW_CHAR_RE.test(s)) errors.push(`${prefix}${name} contains untranslated Hebrew`);
      if (ARABIC_CHAR_RE.test(s)) errors.push(`${prefix}${name} contains unexpected Arabic`);
      if (requireTargetScript && !LATIN_CHAR_RE.test(s)) {
        errors.push(`${prefix}${name} lacks English content`);
      }
    } else if (expected === "ar") {
      if (HEBREW_CHAR_RE.test(s)) errors.push(`${prefix}${name} contains untranslated Hebrew`);
      const hasTargetContext = allowContextNames && countTargetWords(s, "ar") >= 2;
      const badLatin = extractDisallowedLatinWords(s, {
        allowProducts: hasTargetContext || name.startsWith("skills["),
        sourceProperTokens,
        hasTargetContext,
      });
      if (badLatin.length > 0) {
        errors.push(`${prefix}${name} contains non-Arabic English words (${badLatin.slice(0, 3).join(", ")})`);
      }
      if (requireTargetScript && !isPureAllowedTechPhrase(s) && !ARABIC_CHAR_RE.test(s)) {
        errors.push(`${prefix}${name} lacks Arabic content`);
      }
    } else if (expected === "he") {
      if (ARABIC_CHAR_RE.test(s)) errors.push(`${prefix}${name} contains unexpected Arabic`);
      const hasTargetContext = allowContextNames && countTargetWords(s, "he") >= 2;
      const badLatin = extractDisallowedLatinWords(s, {
        allowProducts: hasTargetContext || name.startsWith("skills["),
        sourceProperTokens,
        hasTargetContext,
      });
      if (badLatin.length > 0) {
        errors.push(`${prefix}${name} contains non-Hebrew English words (${badLatin.slice(0, 3).join(", ")})`);
      }
      if (requireTargetScript && !isPureAllowedTechPhrase(s) && !HEBREW_CHAR_RE.test(s)) {
        errors.push(`${prefix}${name} lacks Hebrew content`);
      }
    }
  }

  return errors;
}

/**
 * Verifies every content area of the generated CV matches the requested document language.
 * Used to fail loudly (never silently deliver wrong-language or partial-bilingual output).
 */
export function verifyCvLanguageIntegrity(
  cv: CvData,
  requestedLang: "he" | "en" | "ar" | "bi",
  context?: CvLanguageIntegrityContext,
): CvLanguageIntegrityResult {
  const sourceProperTokens = collectSourceProperTokens(context);
  if (requestedLang === "bi") {
    const errors = checkSingleCvLanguage(cv, "he", "he.", sourceProperTokens);
    if (!cv.bilingualPartner) {
      errors.push("bilingualPartner missing");
    } else {
      errors.push(...checkSingleCvLanguage(cv.bilingualPartner, "en", "en.", sourceProperTokens));
    }
    return { ok: errors.length === 0, errors };
  }
  const errors = checkSingleCvLanguage(cv, requestedLang, "", sourceProperTokens);
  return { ok: errors.length === 0, errors };
}
