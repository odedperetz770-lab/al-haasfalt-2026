/**
 * Per-service knowledge packs. These are injected into Gemini prompts and
 * listed by GET /api/system/sources-status?service=…
 *
 * Rules: named public statutes and operational checklists only. Do not invent
 * case holdings, client facts, or “257 municipalities” row data that is not
 * in D1. Ping URLs are real public endpoints used for LED health, not a
 * claim that we scraped the full corpus.
 */

import catalogCounts from "../../data/database_counts.json";
import { sourceContextBlock } from "./source-context";

/** Open Supreme Court dataset imported into D1 (case_law); see scripts/import_case_law.py. */
export const SUPREME_COURT_VERDICTS_DATASET = "https://huggingface.co/datasets/LevMuchnik/SupremeCourtOfIsrael";
import {
  DATA_GOV_BYLAWS,
  KNESSET_ADMIN_TRAFFIC_OFFENSES_PDF,
  KNESSET_INSPECTORS_PDF,
  KOL_ZCHUT_TRAFFIC_FINE_APPEAL,
  MUNICIPAL_ENFORCEMENT_BRIEF,
  TAU_ISRAELI_LAW_DATABASES,
  WIKISOURCE_MUNICIPALITIES_ORDINANCE,
  WIKISOURCE_TRAFFIC_ORDINANCE,
} from "../knowledge-packs/municipal-enforcement";
import {
  CAMPUS_IL_CV_COURSE,
  CAMPUS_IL_CV_COURSE_OPENEDX,
  CBS_OCCUPATION_CLASSIFICATION,
  CV_WRITING_BRIEF,
  MOD_CV_WRITING,
} from "../knowledge-packs/cv-writing";
import {
  EMPLOYMENT_CONTRACT_BRIEF,
  KOL_ZCHUT_NOTICE_TO_EMPLOYEE,
  KOL_ZCHUT_PERSONAL_CONTRACT,
  WIKISOURCE_MINIMUM_WAGE_LAW,
  WIKISOURCE_NOTICE_TO_EMPLOYEE_LAW,
} from "../knowledge-packs/employment-contract";
import {
  GOV_POLICE_COMPLAINT_REQUEST,
  GOV_TRAFFIC_ACCIDENT_NOTICE,
  GOV_TRAFFIC_TICKET_APPEAL,
  KOL_ZCHUT_POLICE_COMPLAINT,
  POLICE_CHANNELS_BRIEF,
} from "../knowledge-packs/police-channels";
import {
  formatSmallClaimsCeilingIls,
  SMALL_CLAIMS_CEILING_AS_OF_YEAR,
  SMALL_CLAIMS_CEILING_SOURCE_URL,
} from "../small-claims-ceiling";
import {
  ADVANCE_NOTICE_BRIEF,
  KOL_ZCHUT_ADVANCE_NOTICE,
  WIKISOURCE_ADVANCE_NOTICE_LAW,
} from "../knowledge-packs/advance-notice-law";
import { LABOR_LAW_BENCHMARKS } from "../knowledge-packs/labor-law";
import { EVIDENCE_STANDARDS_BENCHMARKS } from "../knowledge-packs/evidence-standards";
import { SALES_TAXONOMY_BENCHMARKS } from "../knowledge-packs/sales-taxonomy";
import {
  CIVIL_TORT_LAW_BRIEF,
  WIKISOURCE_LIMITATIONS_LAW,
  WIKISOURCE_TORTS_ORDINANCE,
} from "../knowledge-packs/civil-tort-law";
import {
  GOV_FILE_SMALL_CLAIM,
  GOV_STATEMENT_OF_DEFENSE_SMALL_CLAIMS,
  NET_HAMISHPAT_SMALL_CLAIMS,
  SMALL_CLAIMS_FILING_PROMPT_BRIEF,
  STATEMENT_OF_DEFENSE_PROMPT_BRIEF,
  WIKISOURCE_SMALL_CLAIMS_PROCEDURE_REGULATIONS,
} from "../knowledge-packs/small-claims-law";

export type ServiceKnowledgeId =
  | "driver-shield"
  | "right-timing"
  | "before-you-sign"
  | "goready"
  | "employer-claim"
  | "database"
  | "match"
  | "cv-polish"
  | "candidate-screening"
  | "contract-generation"
  | "small-claim-filing"
  | "statement-of-defense"
  | "site-chrome";

export interface KnowledgeSource {
  id: string;
  source_name: string;
  source_url: string;
  /** ping = HTTP check; d1 = local_businesses; local = in-app engine, always up. */
  health?: "ping" | "d1" | "local";
}

export interface ServiceKnowledgePack {
  service: ServiceKnowledgeId;
  /** Shown on that service page only — names what is actually wired there. */
  pageIntro: string;
  /** Green LED — only when something we actually hold is up (D1 / local engine). */
  ledConnected: string;
  /** Yellow LED — public sites answered ping; that is not a commercial subscription. */
  ledConnecting: string;
  /** Red LED when even ping/D1 failed. */
  ledFallback: string;
  sources: KnowledgeSource[];
  /** Compact brief injected into the service AI prompt. */
  promptBrief: string;
}

const KNESSET_LAW = "https://knesset.gov.il/Odata/ParliamentInfo.svc/";
const DATA_GOV = "https://data.gov.il/api/3/action/package_search?q=%D7%AA%D7%A2%D7%91%D7%95%D7%A8%D7%94";
const KOL_ZCHUT_WORK = "https://www.kolzchut.org.il/he/%D7%96%D7%9B%D7%95%D7%99%D7%95%D7%AA_%D7%A2%D7%95%D7%91%D7%93%D7%99%D7%9D";
const KOL_ZCHUT_ESTATE = "https://www.kolzchut.org.il/he/%D7%9E%D7%99%D7%9E%D7%95%D7%A9_%D7%A2%D7%96%D7%91%D7%95%D7%9F_%D7%A9%D7%9C_%D7%90%D7%93%D7%9D_%D7%A9%D7%A0%D7%A4%D7%98%D7%A8";
const KOL_ZCHUT_FAMILY_COURT = "https://www.kolzchut.org.il/he/%D7%91%D7%99%D7%AA_%D7%94%D7%9E%D7%A9%D7%A4%D7%98_%D7%9C%D7%A2%D7%A0%D7%99%D7%99%D7%A0%D7%99_%D7%9E%D7%A9%D7%A4%D7%97%D7%94";
const GOV_INHERITANCE_ORDER = "https://www.gov.il/he/service/inheritance_order";
const INHERITANCE_REGISTRAR = "https://inheritance.justice.gov.il/";
/** Verified live 2026-09-11: Legal Aid Dept (Ministry of Justice) family/personal-status eligibility page. */
const KOL_ZCHUT_LEGAL_AID_FAMILY =
  "https://www.kolzchut.org.il/he/%D7%A1%D7%99%D7%95%D7%A2_%D7%9E%D7%A9%D7%A4%D7%98%D7%99_%D7%9E%D7%98%D7%A2%D7%9D_%D7%9E%D7%A9%D7%A8%D7%93_%D7%94%D7%9E%D7%A9%D7%A4%D7%98%D7%99%D7%9D_%D7%91%D7%AA%D7%97%D7%95%D7%9D_%D7%9E%D7%A9%D7%A4%D7%97%D7%94_%D7%95%D7%9E%D7%A2%D7%9E%D7%93_%D7%90%D7%99%D7%A9%D7%99";
const WIKISOURCE_LAW = "https://he.wikisource.org/wiki/%D7%A1%D7%A4%D7%A8_%D7%94%D7%97%D7%95%D7%A7%D7%99%D7%9D_%D7%94%D7%A4%D7%AA%D7%95%D7%97";
const WIKISOURCE_INHERITANCE = "https://he.wikisource.org/wiki/%D7%97%D7%95%D7%A7_%D7%94%D7%99%D7%A8%D7%95%D7%A9%D7%94";
const RABBINICAL_COURTS = "https://www.gov.il/he/departments/the_rabbinical_courts/govil-landing-page";
const COMPANIES = "https://data.gov.il/api/3/action/package_search?q=%D7%A8%D7%A9%D7%9D%20%D7%94%D7%97%D7%91%D7%A8%D7%95%D7%AA";
const GOV_SMALL_CLAIMS = SMALL_CLAIMS_CEILING_SOURCE_URL;
const DATABASE_PAGE = "https://al-haasfalt.com/database";
const MATCH_PAGE = "https://al-haasfalt.com/services/match";

/** MATCH + CV pages must never list Knesset, courts, Nevo, or Kol-Zchut. */
export function isCareerKnowledgeService(service: string | null | undefined): boolean {
  return service === "match" || service === "cv-polish" || service === "candidate-screening";
}

export function getKnowledgeWidgetIntro(service: string): string {
  return getKnowledgePack(service)?.pageIntro ?? "";
}

/** Labels that belong on legal/traffic pages only — not career/MATCH. */
export function isLegalKnowledgeLabel(name: string): boolean {
  return /כנסת|חקיקה|שופט|נבו|כל[\s-]?זכות|תעבורה|פסק[י ]?דין|עירי|פקודת|פקח|ירושה|עיזבון|רשם|רבנ|judiciar|knesset|nevo|kolzchut|lawlib|inheritance/i.test(
    name,
  );
}

export function isSalesPointsKnowledgeLabel(name: string): boolean {
  return /נקודות מכירה|local_businesses|Cloudflare D1/i.test(name);
}

export function filterCareerKnowledgeSources<T extends { source_name?: string }>(
  service: string | null | undefined,
  sources: T[],
): T[] {
  if (!isCareerKnowledgeService(service)) return sources;
  return sources.filter((s) => {
    const name = String(s.source_name ?? "");
    return !isLegalKnowledgeLabel(name) && !isSalesPointsKnowledgeLabel(name);
  });
}

const SALES_POINTS_NAME = `מאגר ${Number(catalogCounts.total).toLocaleString("he-IL")} נקודות מכירה ורשתות בישראל (התאמת תחומי שטח)`;

const MATCH_SOURCES: KnowledgeSource[] = [
  {
    id: "match-engine",
    source_name: "מנוע MATCH על הפרופילים והמשרות שנקלטו",
    source_url: MATCH_PAGE,
    health: "local",
  },
  {
    id: "match-blind",
    source_name: "פרופיל דיסקרטי — שם ומעסיק נוכחי חסויים עד אישור",
    source_url: MATCH_PAGE,
    health: "local",
  },
];

const CV_SOURCES: KnowledgeSource[] = [
  {
    id: "ats-local",
    source_name: "מנוע ATS מקומי (מילות מפתח שטח / בכירים)",
    source_url: "https://al-haasfalt.com/services/cv-polish",
    health: "local",
  },
  {
    id: "campus-il-cv",
    source_name: "קמפוס IL — המדריך לכתיבת קורות חיים (שירות התעסוקה)",
    source_url: CAMPUS_IL_CV_COURSE,
  },
  {
    id: "cbs-occupations",
    source_name: "הלמ״ס — הסיווג האחיד של משלחי היד 2011 (3322 סוכני מכירות)",
    source_url: CBS_OCCUPATION_CLASSIFICATION,
  },
  {
    id: "mod-cv",
    source_name: "הכוונה (משהב״ט) — כתיבת קו״ח כשניסיון אזרחי מצומצם",
    source_url: MOD_CV_WRITING,
  },
];

const SCREENING_SOURCES: KnowledgeSource[] = [
  {
    id: "question-bank",
    source_name: "מאגר שאלות שטח להקלטת וידאו (הגרלה מקומית)",
    source_url: "https://al-haasfalt.com/services/candidate-screening",
    health: "local",
  },
];

/** Hebrew Wikipedia article (CC BY-SA 4.0): background explanation, attributed by name and link in the sources box. */
function wikipedia(title: string): KnowledgeSource {
  return {
    id: `wikipedia-${title}`,
    source_name: `ויקיפדיה: ${title} (CC BY-SA 4.0)`,
    source_url: `https://he.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`,
  };
}

export const SERVICE_KNOWLEDGE_PACKS: Record<ServiceKnowledgeId, ServiceKnowledgePack> = {
  "driver-shield": {
    service: "driver-shield",
    pageIntro: "המקורות של מגן נהג: השגה לגורם שנתן את הדוח (מפנ״א / עירייה / רש״ת), ערר לבית דין לתעבורה רק כשמצוין על הדוח, דיווח תאונה קלה, ובקשת תלונה במשטרה — מסלולים נפרדים. דוח חניה עירוני אינו בית הדין.",
    ledConnected: "הניתוח והערעור נבנים מהדוח שהעליתם ונבדקים מול מקורות רשמיים: פקודת התעבורה, תקנות התעבורה וחוקי עזר עירוניים.",
    ledConnecting: "בודקים את מקורות התעבורה והרשויות הרשמיים.",
    ledFallback: "מאגרי תעבורה פועלים במצב גיבוי מקומי",
    sources: [
      wikipedia("פקודת התעבורה"),
      wikipedia("עבירת תנועה"),
      wikipedia("נהיגה בשכרות"),
      wikipedia("דו\"ח חניה"),
      { id: "supreme-court-verdicts", source_name: "פסקי דין — העליון, מחוזי, שלום, תעבורה, תביעות קטנות ועבודה (מאגרים פתוחים; נשלפים לפי עובדות המקרה)", source_url: SUPREME_COURT_VERDICTS_DATASET, health: "d1" },
      { id: "knesset-inspectors-pdf", source_name: "חוק הרשויות המקומיות (אכיפה סביבתית – סמכויות פקחים), תשס״ח-2008 — PDF כנסת", source_url: KNESSET_INSPECTORS_PDF },
      { id: "knesset-admin-traffic", source_name: "חוק הפרות תעבורה מינהליות, תשפ״ד-2024 — PDF כנסת (בית דין לתעבורה)", source_url: KNESSET_ADMIN_TRAFFIC_OFFENSES_PDF },
      { id: "wikisource-muni", source_name: "פקודת העיריות (ויקיטקסט) — סמכות חוקי עזר", source_url: WIKISOURCE_MUNICIPALITIES_ORDINANCE },
      { id: "wikisource-traffic", source_name: "פקודת התעבורה (ויקיטקסט)", source_url: WIKISOURCE_TRAFFIC_ORDINANCE },
      { id: "kolzchut-fine", source_name: "כל-זכות: ערעור על דוח תנועה לתשלום קנס (חניה עירונית מול משטרה)", source_url: KOL_ZCHUT_TRAFFIC_FINE_APPEAL },
      { id: "datagov-bylaws", source_name: "data.gov.il — חיפוש חוקי עזר (לא ספריית 257 ערים)", source_url: DATA_GOV_BYLAWS },
      { id: "knesset", source_name: "מאגר החקיקה הלאומי (כנסת) — בדיקת זמינות", source_url: KNESSET_LAW },
      { id: "datagov-traffic", source_name: "data.gov.il — תעבורה ורשויות", source_url: DATA_GOV },
      { id: "datagov-muni", source_name: "data.gov.il — רשויות מקומיות", source_url: "https://data.gov.il/api/3/action/package_search?q=%D7%A8%D7%A9%D7%95%D7%99%D7%95%D7%AA%20%D7%9E%D7%A7%D7%95%D7%9E%D7%99%D7%95%D7%AA" },
      { id: "gov-appeal", source_name: "gov.il — ערעור דוח תנועה / מפנ״א (מסלול משטרה)", source_url: GOV_TRAFFIC_TICKET_APPEAL },
      { id: "gov-accident", source_name: "gov.il — דיווח תאונת דרכים קלה (לא תלונה פלילית ולא ערעור דוח)", source_url: GOV_TRAFFIC_ACCIDENT_NOTICE },
      { id: "gov-police-complaint", source_name: "gov.il — בקשה להגשת תלונה במשטרה (לא דוח ולא תאונה)", source_url: GOV_POLICE_COMPLAINT_REQUEST },
      { id: "kolzchut-police-complaint", source_name: "כל-זכות: בקשה לתלונה במשטרה דרך האינטרנט", source_url: KOL_ZCHUT_POLICE_COMPLAINT },
      { id: "tau-lawlib", source_name: "ספריית המשפט אונ׳ ת״א — מדריך מאגרי חקיקה", source_url: TAU_ISRAELI_LAW_DATABASES },
      { id: "wikisource", source_name: "ספר החוקים הפתוח (ויקיטקסט)", source_url: WIKISOURCE_LAW },
    ],
    promptBrief: `מאגר ידע מגן נהג (רשימת בדיקה בלבד — אל תמציא עובדות שאינן בדוח):
- תקנות התעבורה תשכ"א-1961: קנס מול הזמנה לדין; טלפון, נת"צ ומהירות; דירוג נקודות רק אם מופיע בדוח.
- שיטת ניקוד (תקנה 544 כהקשר): רפי 12 / 24 / 36 על הדוח הנוכחי בלבד. אין היסטוריית נהג במערכת. בדוח חניה עירוני בדרך כלל אין נקודות.
- מכשירי מדידה (מסלול משטרה): ממל"ז LTI, דבורה MPH Bee III, מצלמת א-3 — כשל כיול רק אם חסר בדוח.
- ${MUNICIPAL_ENFORCEMENT_BRIEF}
- שם הרשות, מספר הדוח והעבירה — מהצילום בלבד.
- ערעור משטרה: gov.il/service/appeal_traffic_report. עירוני: פורטל הרשות המנפיקה + חוק העזר שלה (לא מפנ״א).
${POLICE_CHANNELS_BRIEF}`,
  },
  "right-timing": {
    service: "right-timing",
    pageIntro: "המקורות של בצומת החלטות: מנוע מפת לידה ומעברים באתר, חישוב אסטרונומי מדויק של מיקומי כוכבי הלכת, לוח עברי מחושב, וקואורדינטות עיר הלידה.",
    ledConnected: "מנוע מפות מקומי + חישוב אסטרונומי",
    ledConnecting: "מחשבים מפת לידה במנוע המקומי",
    ledFallback: "מנוע המפות לא זמין — אין דוח אוטומטי",
    sources: [
      {
        id: "rt-engine",
        source_name: "מנוע מפת לידה ומעברים (מזל השמש, הירח, מרקורי, ונוס ומאדים + מעברי החודש)",
        source_url: "https://al-haasfalt.com/services/right-timing",
        health: "local",
      },
      {
        id: "rt-astronomy",
        source_name: "Astronomy Engine — חישוב מיקומי כוכבי הלכת (מאומת מול JPL Horizons של נאס״א)",
        source_url: "https://github.com/cosinekitty/astronomy",
      },
      {
        id: "rt-hebrew-calendar",
        source_name: "לוח עברי מחושב (תאריך עברי וחודש עברי)",
        source_url: "https://al-haasfalt.com/services/right-timing",
        health: "local",
      },
      {
        id: "rt-cities",
        source_name: "קואורדינטות יישובים בישראל (עיר לידה)",
        source_url: "https://al-haasfalt.com/services/right-timing",
        health: "local",
      },
    ],
    promptBrief: `שירות בצומת החלטות — חוות דעת אסטרולוגית בשפה פשוטה מול צומת הדרכים שהוזן, לכל אדם ובכל תחום:
- השתמש רק במיקומים, בבתים, באופק ובמעברים שסופקו מהמנוע. כשלא סופקו בתים/אופק (שעת לידה לא ידועה) — אל תמציא אותם. אל תמציא דירוג רודן.
- אין מאגר Astro-Databank, אין Solar Fire, אין Kaggle. אל תצטט מחקרים כאילו רצנו אותם.
- כתוב בעברית: מה מתאים עכשיו, ומה לבדוק בהמשך (4–6 שבועות) לפי המעברים.
- זה כלי עזר לקבלת החלטה, לא הבטחה ואין זה מדע.`,
  },
  "before-you-sign": {
    service: "before-you-sign",
    pageIntro: "המקורות של בדיקת החוזה: חוק הודעה לעובד ולמועמד לעבודה, חוק הגנת השכר, מאגר החקיקה הלאומי וספר החוקים הפתוח — מול הטקסט שהועלה.",
    ledConnected: "הבדיקה מתבססת על החוזה שהעליתם ומקורות רשמיים: חוק הודעה לעובד, חוק הגנת השכר, צווי הרחבה ופסיקה בדיני עבודה.",
    ledConnecting: "טוענים את מקורות דיני העבודה הרשמיים.",
    ledFallback: "מאגר דיני עבודה פועל מול גרסת תקדימים שמורה",
    sources: [
      wikipedia("חוק הגנת השכר"),
      wikipedia("שעות עבודה נוספות"),
      wikipedia("חופשה שנתית"),
      wikipedia("דמי הבראה"),
      wikipedia("שכר מינימום בישראל"),
      wikipedia("חוק החוזים (חלק כללי)"),
      { id: "supreme-court-verdicts", source_name: "פסקי דין — העליון, מחוזי, שלום, תעבורה, תביעות קטנות ועבודה (מאגרים פתוחים; נשלפים לפי עובדות המקרה)", source_url: SUPREME_COURT_VERDICTS_DATASET, health: "d1" },
      { id: "kolzchut", source_name: "כל-זכות: דיני עבודה", source_url: KOL_ZCHUT_WORK },
      { id: "kolzchut-notice", source_name: "כל-זכות: הודעה על תנאי העבודה", source_url: KOL_ZCHUT_NOTICE_TO_EMPLOYEE },
      { id: "kolzchut-contract", source_name: "כל-זכות: חוזה עבודה אישי", source_url: KOL_ZCHUT_PERSONAL_CONTRACT },
      { id: "wikisource-notice-law", source_name: "ויקיטקסט: חוק הודעה לעובד ולמועמד לעבודה", source_url: WIKISOURCE_NOTICE_TO_EMPLOYEE_LAW },
      { id: "wikisource-min-wage", source_name: "ויקיטקסט: חוק שכר מינימום, התשמ״ז-1987", source_url: WIKISOURCE_MINIMUM_WAGE_LAW },
      { id: "knesset", source_name: "מאגר החקיקה הלאומי (כנסת) — בדיקת זמינות", source_url: KNESSET_LAW },
      { id: "wikisource", source_name: "ספר החוקים הפתוח (ויקיטקסט)", source_url: WIKISOURCE_LAW },
    ],
    promptBrief: `מאגר ידע לפני שאתה חותם — רשימת נושאים לחיפוש בטקסט שהועלה בלבד (אם לא כתוב במסמך, כתוב שחסר):
${EMPLOYMENT_CONTRACT_BRIEF}
- חוק הגנת השכר (תלוש מפורט, קיזוזים); חוק שעות עבודה ומנוחה; חוק פיצויי פיטורים.
- ${LABOR_LAW_BENCHMARKS.wageProtectionLaw.section5}
- הלכת סער / הגבלת חופש עיסוק: סעיפי אי-תחרות ואיסור פנייה ללקוחות — סמן לבדיקת עודד, אל תפסוק בטלות.
- מבחן הלכת צ'ק פוינט לתוקף סעיף אי-תחרות (רק כרקע לבדיקת עודד, לא פסיקה עצמאית): ${LABOR_LAW_BENCHMARKS.nonCompeteLegalTest.checkPointCase}
- צווי הרחבה בענף המסחר/הפצה: קרן השתלמות, רכב/דלק, הבראה, פנסיה על עמלות — רק אם מופיע או חסר במסמך. צווי הרחבה נוספים שיכולים לחול: ${LABOR_LAW_BENCHMARKS.extensionOrders.join("; ")} — לפי הענף שבחוזה בלבד.
- מבנה שכר: בסיס / בסיס+עמלות / חשבונית; סעיף רכב (שווי שימוש מול רכב עבודה); קיזוז חובות לקוח מהעמלה. ${LABOR_LAW_BENCHMARKS.travelAndCarRules.fuelAndCar}
- הפרד תשובה לפי צד: סוכן/עובד מול מעסיק/חברה.`,
  },
  "contract-generation": {
    service: "contract-generation",
    pageIntro: "המקורות של בניית החוזה: חוק הודעה לעובד (סעיף 2), חוק הגנת השכר ומאגר החקיקה הלאומי — מול השדות שמילאתם. אין חובה לחתום «חוזה»; יש חובה למסור הודעה בכתב.",
    ledConnected: "המסמך נבנה מהפרטים שמילאתם, ונבדק מול מקורות רשמיים: חוק הודעה לעובד, חוק הגנת השכר ודיני העבודה.",
    ledConnecting: "טוענים את מקורות דיני העבודה הרשמיים.",
    ledFallback: "הרכבת טיוטת חוזה פועלת מול רשימת בדיקה שמורה",
    sources: [
      wikipedia("חוזה"),
      wikipedia("חוק החוזים (חלק כללי)"),
      { id: "kolzchut", source_name: "כל-זכות: דיני עבודה", source_url: KOL_ZCHUT_WORK },
      { id: "kolzchut-notice", source_name: "כל-זכות: הודעה על תנאי העבודה", source_url: KOL_ZCHUT_NOTICE_TO_EMPLOYEE },
      { id: "kolzchut-contract", source_name: "כל-זכות: חוזה עבודה אישי", source_url: KOL_ZCHUT_PERSONAL_CONTRACT },
      { id: "wikisource-notice-law", source_name: "ויקיטקסט: חוק הודעה לעובד ולמועמד לעבודה", source_url: WIKISOURCE_NOTICE_TO_EMPLOYEE_LAW },
      { id: "wikisource-min-wage", source_name: "ויקיטקסט: חוק שכר מינימום, התשמ״ז-1987", source_url: WIKISOURCE_MINIMUM_WAGE_LAW },
      { id: "knesset", source_name: "מאגר החקיקה הלאומי (כנסת) — בדיקת זמינות", source_url: KNESSET_LAW },
      { id: "wikisource", source_name: "ספר החוקים הפתוח (ויקיטקסט)", source_url: WIKISOURCE_LAW },
    ],
    promptBrief: `הרכבת חוזה שטח:
${EMPLOYMENT_CONTRACT_BRIEF}
אל תמציא סעיפים שלא הוזנו. סמן אי-תחרות להלכת סער (מבחן משלים: ${LABOR_LAW_BENCHMARKS.nonCompeteLegalTest.checkPointCase}). שכר/רכב/עמלות רק מהשדות. ${LABOR_LAW_BENCHMARKS.wageProtectionLaw.section5} צווי הרחבה אפשריים לפי הענף שהוזן: ${LABOR_LAW_BENCHMARKS.extensionOrders.join("; ")}.`,
  },
  goready: {
    service: "goready",
    pageIntro: "המקורות של מגיעים מוכנים: מקורות לפי תחום הפנייה — עבודה, ירושה, חקיקה, ובקשת תלונה / דיווח תאונה ב-gov.il — מול הקבצים שהועלו.",
    ledConnected: "הדוח נבנה מהקבצים שהעליתם ונבדק מול מקורות רשמיים לפי תחום הפנייה (עבודה, ירושה, תביעות קטנות ותעבורה).",
    ledConnecting: "טוענים את המקורות הרשמיים לפי תחום הפנייה.",
    ledFallback: "ניתוח מגיעים מוכנים פועל במצב גיבוי מקומי",
    sources: [
      wikipedia("פיצויי פיטורים"),
      wikipedia("שימוע"),
      wikipedia("חוק הודעה מוקדמת לפיטורים ולהתפטרות"),
      wikipedia("הלנת שכר"),
      wikipedia("התעמרות בעבודה"),
      wikipedia("בתי הדין לעבודה"),
      wikipedia("דמי אבטלה"),
      wikipedia("צוואה"),
      wikipedia("ירושה"),
      wikipedia("חוק הירושה"),
      wikipedia("דיני נזיקין"),
      wikipedia("רשלנות"),
      { id: "supreme-court-verdicts", source_name: "פסקי דין — העליון, מחוזי, שלום, תעבורה, תביעות קטנות ועבודה (מאגרים פתוחים; נשלפים לפי עובדות המקרה)", source_url: SUPREME_COURT_VERDICTS_DATASET, health: "d1" },
      { id: "gov-police-complaint", source_name: "gov.il — בקשה להגשת תלונה במשטרה (לא תאונה ולא דוח תנועה)", source_url: GOV_POLICE_COMPLAINT_REQUEST },
      { id: "kolzchut-police-complaint", source_name: "כל-זכות: בקשה לתלונה במשטרה דרך האינטרנט", source_url: KOL_ZCHUT_POLICE_COMPLAINT },
      { id: "gov-accident", source_name: "gov.il — דיווח תאונת דרכים קלה", source_url: GOV_TRAFFIC_ACCIDENT_NOTICE },
      { id: "kolzchut-work", source_name: "כל-זכות: דיני עבודה (מדריך ציבורי, לא פסיקה)", source_url: KOL_ZCHUT_WORK },
      { id: "kolzchut-estate", source_name: "כל-זכות: מימוש עיזבון / ירושה (מדריך ציבורי, לא ייעוץ)", source_url: KOL_ZCHUT_ESTATE },
      { id: "gov-inheritance-order", source_name: "gov.il — בקשה לצו ירושה (רשם הירושה; לא בית דין לעבודה)", source_url: GOV_INHERITANCE_ORDER },
      { id: "inheritance-registrar", source_name: "פורטל הרשם לענייני ירושה — צו ירושה / צו קיום צוואה (הגשה, לא מאגר פסקי דין)", source_url: INHERITANCE_REGISTRAR },
      { id: "kolzchut-family-court", source_name: "כל-זכות: בית המשפט לענייני משפחה (הסבר סמכות; לא מאגר פסקי דין)", source_url: KOL_ZCHUT_FAMILY_COURT },
      { id: "kolzchut-legal-aid", source_name: "כל-זכות: סיוע משפטי (משרד המשפטים) בתחום משפחה ומעמד אישי — זכאות לפי הכנסה", source_url: KOL_ZCHUT_LEGAL_AID_FAMILY },
      { id: "rabbinical-courts", source_name: "בתי דין רבניים (gov.il) — סמכות מקבילה לצו ירושה לפי דין תורה בחלק מהמקרים; לא גירושין אוטומטי", source_url: RABBINICAL_COURTS },
      { id: "knesset", source_name: "מאגר החקיקה הלאומי (כנסת) — בדיקת זמינות", source_url: KNESSET_LAW },
      { id: "wikisource", source_name: "ספר החוקים הפתוח (ויקיטקסט)", source_url: WIKISOURCE_LAW },
      { id: "wikisource-inheritance", source_name: "ויקיטקסט: חוק הירושה, התשכ״ה-1965", source_url: WIKISOURCE_INHERITANCE },
      { id: "wikisource-torts", source_name: "ויקיטקסט: פקודת הנזיקין [נוסח חדש]", source_url: WIKISOURCE_TORTS_ORDINANCE },
      { id: "wikisource-limitations", source_name: "ויקיטקסט: חוק ההתיישנות, התשי״ח-1958", source_url: WIKISOURCE_LIMITATIONS_LAW },
      { id: "gov-small-claims-goready", source_name: `gov.il — הגשת תביעה קטנה (תקרה ${formatSmallClaimsCeilingIls()}, נכון ל־${SMALL_CLAIMS_CEILING_AS_OF_YEAR})`, source_url: GOV_SMALL_CLAIMS },
    ],
    promptBrief: `מאגר ידע מגיעים מוכנים — ניתוח ראיות שהועלו בלבד. אין מנוי לנבו/LawData ואין מאגר פסקי דין:
${POLICE_CHANNELS_BRIEF}
- תקני קבילות ראיות: ${EVIDENCE_STANDARDS_BENCHMARKS.admissibilityRules.join(" | ")}
- התאם את הניתוח לתחום שציין הלקוח (ירושה, פלילי, אזרחי, עבודה, נזיקין או חופשי). אל תמציא עובדות או החזקות פסיקה.
- עובדות וכספים: רק מתוך הקבצים, הצילומים, התמלול או ההערות שסופקו. אם חסר — כתוב שחסר.
- דיני עבודה: חוק הגנת השכר / שעות נוספות / עמלות — רק אם התחום הוא עבודה או שהמסמכים הם תלושים/חוזה העסקה.
- ירושה / סכסוך משפחתי על עיזבון: זו לא ערכאת עבודה. חוק לציון בשם: חוק הירושה, התשכ"ה-1965 (כנסת / ויקיטקסט). הליכים ציבוריים: רשם לענייני ירושה (צו ירושה כשאין צוואה; צו קיום צוואה כשיש צוואה) ב-gov.il וב-inheritance.justice.gov.il. התנגדות או פגם בצוואה — בית המשפט לענייני משפחה, לא בית הדין לעבודה. בתי דין רבניים: רק אם החומר שהועלה מציין הליך שם; ירושה אינה גירושין אוטומטי.
- אם מהחומר עולה שהלקוח מתקשה בעלות ייצוג בתחום משפחה/ירושה: ציין כאפשרות לבדיקה עצמאית את הסיוע המשפטי של משרד המשפטים (זכאות לפי הכנסת המבקש בלבד בענייני משפחה) — לא הבטחת זכאות, וללא מילוי טופס בשם הלקוח.
- תחום אזרחי / נזיקין (סכסוך שאינו עבודה, ירושה או משטרה): ${CIVIL_TORT_LAW_BRIEF}
- סמן סתירות בין מסמכים שהועלו. אל תמציא ציטוטי פסיקה.
- המסמך מיועד ללקוח לבדיקה עצמית מול נורמות משפטיות — לא ייעוץ משפטי ולא הגשה ישירה לעורך דין.`,
  },
  "employer-claim": {
    service: "employer-claim",
    pageIntro: "המקורות של זכויות לסוכן שטח: דיני עבודה ציבוריים ותקרת תביעה קטנה ב-gov.il — מול הראיות שהועלו.",
    ledConnected: "המסמך נבנה מהראיות והפרטים שמילאתם, ונבדק מול מקורות רשמיים בדיני עבודה ובתביעות קטנות.",
    ledConnecting: "טוענים את מקורות דיני העבודה הרשמיים.",
    ledFallback: "הניתוח פועל במצב גיבוי מקומי — לפי הראיות שהועלו ומקורות ציבוריים",
    sources: [
      wikipedia("פיצויי פיטורים"),
      wikipedia("הלנת שכר"),
      wikipedia("חוק הגנת השכר"),
      wikipedia("שעות עבודה נוספות"),
      wikipedia("עמלה"),
      wikipedia("בתי הדין לעבודה"),
      { id: "supreme-court-verdicts", source_name: "פסקי דין — העליון, מחוזי, שלום, תעבורה, תביעות קטנות ועבודה (מאגרים פתוחים; נשלפים לפי עובדות המקרה)", source_url: SUPREME_COURT_VERDICTS_DATASET, health: "d1" },
      { id: "kolzchut", source_name: "כל-זכות: דיני עבודה", source_url: KOL_ZCHUT_WORK },
      { id: "kolzchut-notice", source_name: "כל-זכות: הודעה על תנאי העבודה", source_url: KOL_ZCHUT_NOTICE_TO_EMPLOYEE },
      { id: "gov-small-claims", source_name: `gov.il — הגשת תביעה קטנה (תקרה ${formatSmallClaimsCeilingIls()}, נכון ל־${SMALL_CLAIMS_CEILING_AS_OF_YEAR})`, source_url: GOV_SMALL_CLAIMS },
      { id: "knesset", source_name: "מאגר החקיקה הלאומי (כנסת) — בדיקת זמינות", source_url: KNESSET_LAW },
      { id: "wikisource", source_name: "ספר החוקים הפתוח (ויקיטקסט)", source_url: WIKISOURCE_LAW },
    ],
    promptBrief: `מאגר ידע «זכויות לסוכן שטח» — לעובדים וסוכני שטח בלבד (לא למעסיקים):
- ערכאה: בית הדין לעבודה (שכר, הלנה, פנסיה, שימוע, עמלות, פיצויים) / תביעות קטנות (תקרה ${formatSmallClaimsCeilingIls()} נכון ל־${SMALL_CLAIMS_CEILING_AS_OF_YEAR} לפי gov.il/service/filing_a_small_claim, אינו ייעוץ משפטי) / השלום.
- חוק הגנת השכר, חוק פיצויי פיטורים, חוק שעות עבודה ומנוחה, חוק הודעה מוקדמת, צו הרחבה ענף המסחר (רכב/דלק/טלפון) — רק אם מגובה במסמכים.
- חלץ סכומים רק מתלושים, דוחות עמלות והודעות. אל תמציא פסיקה.
- אם הלקוח מילא פרטי שימוע (מכתב זימון, הגעה, מה התרחש) — שלב אותם כעובדות שמסר, בלי להמציא פרוטוקול.
- התוצר: כתב תביעה מובנה + נספחים ממוספרים + הנחיית נט-המשפט. אינו ייעוץ משפטי.`,
  },
  database: {
    service: "database",
    pageIntro: "המקורות של מאגר העסקים: מאגר נקודות המכירה באתר, ורשם החברות / data.gov.il לבדיקת זמינות.",
    ledConnected: "נתוני העסקים נבדקים מול רשם החברות, רשויות מקומיות ומאגרים ממשלתיים פתוחים.",
    ledConnecting: "בודקים את מקורות רשם החברות והמאגרים הפתוחים.",
    ledFallback: "מאגר העסקים פועל במצב גיבוי מקומי",
    sources: [
      { id: "companies", source_name: "data.gov.il — רשם החברות", source_url: COMPANIES },
      { id: "datagov", source_name: "המאגר הממשלתי הפתוח", source_url: DATA_GOV },
    ],
    promptBrief: "",
  },
  match: {
    service: "match",
    pageIntro: "המקורות של MATCH: מנוע ההתאמה על הפרופילים והמשרות שנקלטו, וסיווג משלחי יד של הלמ״ס לכותרות תפקיד. פרופיל דיסקרטי עד אישור.",
    ledConnected: "מנוע MATCH על הפרופילים והמשרות שנקלטו",
    ledConnecting: "מתבצעת בדיקת סנכרון מול מנוע MATCH",
    ledFallback: "מנוע MATCH פועל במצב גיבוי מקומי",
    sources: [
      ...MATCH_SOURCES,
      {
        id: "cbs-occupations-match",
        source_name: "הלמ״ס — משלחי יד (3322 סוכן מכירות / סדר מנהלים)",
        source_url: CBS_OCCUPATION_CLASSIFICATION,
      },
    ],
    promptBrief: `MATCH משווה פרופיל סוכן למשרה לפי אזור, ענף וסוג לקוחות, ניסיון/רישיון/שפות, שכר ואשל, וקובץ קו״ח בתיק. שמות וטלפונים לא נכנסים לציון ולא ללוח. אין O*NET ואין מאגר משפטי. כותרות תפקיד: הלמ״ס 3322 למכירות שטח כללי, לא קוד טכני/ניהולי אלא אם הפרופיל תומך.`,
  },
  "cv-polish": {
    service: "cv-polish",
    pageIntro: "המקורות של קורות החיים: מנוע ATS מקומי, קמפוס IL לכתיבת קו״ח, סיווג משלחי יד של הלמ״ס, והכוונה לחיילים משוחררים.",
    ledConnected: "קורות החיים נבנים מהפרטים שהזנתם ונבדקים מול כללי מערכות מיון (ATS) וסיווגי מקצועות רשמיים.",
    ledConnecting: "טוענים את מקורות כתיבת קורות החיים והמקצועות.",
    ledFallback: "עיבוד קו״ח פועל במצב גיבוי מקומי",
    sources: CV_SOURCES,
    promptBrief: `${CV_WRITING_BRIEF}
התאם ניסוח לשטח ישראלי רק מהקלט: תיק לקוחות, פתיחת נקודות, עמידה ביעד, מסופון/פריוריטי, רישיון נהיגה.
מודל STAR: ${SALES_TAXONOMY_BENCHMARKS.starCriteria.fieldSales} (למסלול בכירים: ${SALES_TAXONOMY_BENCHMARKS.starCriteria.executiveSales})
קטגוריות מסחריות רלוונטיות לניסוח (רק אם עולה מהקלט, אל תמציא ענף שלא הוזכר): ${SALES_TAXONOMY_BENCHMARKS.categories.join(", ")}`,
  },
  "candidate-screening": {
    service: "candidate-screening",
    pageIntro: "המקורות של סינון מועמדים: מאגר שאלות שטח להקלטת וידאו. חוות דעת מקצועית ומקיפה.",
    ledConnected: "מאגר שאלות שטח ומסלול הקלטה במערכת",
    ledConnecting: "קישורי wa.me נשלחים למייל HR",
    ledFallback: "הזמנות ההקלטה פועלות במצב מקומי",
    sources: SCREENING_SOURCES,
    promptBrief: `סינון מועמדים: שאלות מהמאגר המקומי בלבד. אין ניתוח שפת גוף אוטומטי. קישור ההקלטה חייב להישלח ל-HR במייל עם wa.me לכל מועמד.`,
  },
  "small-claim-filing": {
    service: "small-claim-filing",
    pageIntro: "המקורות של הגשת תביעה קטנה: תקנות שיפוט בתביעות קטנות (סדרי דין), תקרת התביעה העדכנית, ונט המשפט להגשה — מול מה שהוקלד.",
    ledConnected: "המסמך נבנה ממה שמילאתם, ונבדק מול מקורות רשמיים: חוק בתי המשפט לתביעות קטנות, תקנות סדר הדין, ופסקי דין מפורסמים.",
    ledConnecting: "טוענים את מקורות החקיקה והפסיקה בתביעות קטנות.",
    ledFallback: "הרכבת כתב התביעה פועלת מול רשימת בדיקה שמורה",
    sources: [
      wikipedia("תביעה קטנה"),
      wikipedia("חוק הגנת הצרכן"),
      wikipedia("חוזה"),
      wikipedia("שכירות"),
      wikipedia("הוצאה לפועל"),
      wikipedia("רשות האכיפה והגבייה"),
      { id: "supreme-court-verdicts", source_name: "פסקי דין — העליון, מחוזי, שלום, תעבורה, תביעות קטנות ועבודה (מאגרים פתוחים; נשלפים לפי עובדות המקרה)", source_url: SUPREME_COURT_VERDICTS_DATASET, health: "d1" },
      { id: "wikisource-small-claims-regs", source_name: "ויקיטקסט: תקנות שיפוט בתביעות קטנות (סדרי דין), תשל״ז-1976", source_url: WIKISOURCE_SMALL_CLAIMS_PROCEDURE_REGULATIONS },
      { id: "gov-file-small-claim", source_name: `gov.il — הגשת תביעה קטנה (תקרה ${formatSmallClaimsCeilingIls()}, נכון ל־${SMALL_CLAIMS_CEILING_AS_OF_YEAR})`, source_url: GOV_FILE_SMALL_CLAIM },
      { id: "net-hamishpat-small-claims", source_name: "נט המשפט — תביעה קטנה: צפייה והגשה", source_url: NET_HAMISHPAT_SMALL_CLAIMS },
      { id: "knesset", source_name: "מאגר החקיקה הלאומי (כנסת) — בדיקת זמינות", source_url: KNESSET_LAW },
      { id: "wikisource", source_name: "ספר החוקים הפתוח (ויקיטקסט)", source_url: WIKISOURCE_LAW },
    ],
    promptBrief: SMALL_CLAIMS_FILING_PROMPT_BRIEF,
  },
  "statement-of-defense": {
    service: "statement-of-defense",
    pageIntro: "המקורות של כתב הגנה בתביעה קטנה: תקנות שיפוט בתביעות קטנות (סדרי דין) — מגבלת 30 הימים ונט המשפט — מול כתב התביעה וההערות שהוזנו.",
    ledConnected: "כתב ההגנה נבנה מכתב התביעה והפרטים שמילאתם, ונבדק מול מקורות רשמיים: תקנות השיפוט בתביעות קטנות, סדרי הדין ופסקי דין מפורסמים.",
    ledConnecting: "טוענים את מקורות החקיקה והפסיקה בתביעות קטנות.",
    ledFallback: "הרכבת כתב ההגנה פועלת מול רשימת בדיקה שמורה",
    sources: [
      wikipedia("תביעה קטנה"),
      wikipedia("חוק הגנת הצרכן"),
      wikipedia("חוזה"),
      wikipedia("לשון הרע"),
      wikipedia("עיקול"),
      { id: "supreme-court-verdicts", source_name: "פסקי דין — העליון, מחוזי, שלום, תעבורה, תביעות קטנות ועבודה (מאגרים פתוחים; נשלפים לפי עובדות המקרה)", source_url: SUPREME_COURT_VERDICTS_DATASET, health: "d1" },
      { id: "wikisource-small-claims-regs", source_name: "ויקיטקסט: תקנות שיפוט בתביעות קטנות (סדרי דין), תשל״ז-1976", source_url: WIKISOURCE_SMALL_CLAIMS_PROCEDURE_REGULATIONS },
      { id: "gov-statement-of-defense", source_name: "gov.il — הגשת כתב הגנה בתביעות קטנות", source_url: GOV_STATEMENT_OF_DEFENSE_SMALL_CLAIMS },
      { id: "net-hamishpat-small-claims", source_name: "נט המשפט — תביעה קטנה: צפייה והגשה", source_url: NET_HAMISHPAT_SMALL_CLAIMS },
      { id: "knesset", source_name: "מאגר החקיקה הלאומי (כנסת) — בדיקת זמינות", source_url: KNESSET_LAW },
      { id: "wikisource", source_name: "ספר החוקים הפתוח (ויקיטקסט)", source_url: WIKISOURCE_LAW },
    ],
    promptBrief: STATEMENT_OF_DEFENSE_PROMPT_BRIEF,
  },
  "site-chrome": {
    service: "site-chrome",
    pageIntro: "מקורות כרום האתר: מאגר נקודות מכירה, data.gov.il, ומנוע MATCH.",
    ledConnected: "הנתונים נבדקים מול רשם החברות והמאגר הממשלתי הפתוח.",
    ledConnecting: "בודקים את רשם החברות והמאגר הממשלתי הפתוח.",
    ledFallback: "חלק ממקורות הכרום במצב גיבוי",
    sources: [
      {
        id: "sales-points",
        source_name: SALES_POINTS_NAME,
        source_url: DATABASE_PAGE,
        health: "d1",
      },
      { id: "companies", source_name: "רשם החברות (data.gov.il)", source_url: COMPANIES, health: "ping" },
      { id: "datagov", source_name: "המאגר הממשלתי הפתוח (data.gov.il)", source_url: DATA_GOV, health: "ping" },
      {
        id: "match-engine",
        source_name: "מנוע MATCH (פרופילים ומשרות ב-D1)",
        source_url: MATCH_PAGE,
        health: "local",
      },
    ],
    promptBrief: "",
  },
};

export function getKnowledgePack(service: string | null | undefined): ServiceKnowledgePack | null {
  if (!service) return null;
  return SERVICE_KNOWLEDGE_PACKS[service as ServiceKnowledgeId] ?? null;
}

/**
 * The service's curated brief plus the real text of its sources that are
 * loaded in the mirror (see source-mirror.ts; primed per request).
 */
export function getKnowledgeBrief(service: ServiceKnowledgeId): string {
  const pack = SERVICE_KNOWLEDGE_PACKS[service];
  return pack.promptBrief + sourceContextBlock(pack.sources);
}

export function parseServiceQuery(raw: string | null): ServiceKnowledgeId | null {
  if (!raw) return null;
  return raw in SERVICE_KNOWLEDGE_PACKS ? (raw as ServiceKnowledgeId) : null;
}
