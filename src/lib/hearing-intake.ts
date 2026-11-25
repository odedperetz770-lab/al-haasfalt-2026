/** Hearing (שימוע) intake for agent-rights / employer-claim — persisted for the letter engine. */

export const HEARING_LETTER_OPTIONS = {
  yes: "כן, התקבל מכתב זימון לשימוע",
  no: "לא התקבל מכתב",
  unknown: "לא בטוח / לא זוכר",
} as const;

export const HEARING_HELD_OPTIONS = {
  yes: "כן, השימוע התקיים",
  scheduled: "זומן ועדיין לא התקיים",
  no: "לא התקיים שימוע",
  unknown: "לא בטוח",
} as const;

export const HEARING_ATTENDED_OPTIONS = {
  yes: "כן, הגעתי",
  no: "לא הגעתי",
  na: "לא רלוונטי",
} as const;

export const HEARING_FORMAT_OPTIONS = {
  in_person: "פנים אל פנים",
  video: "שיחת וידאו",
  phone: "טלפון",
  other: "אחר",
  unknown: "לא בטוח",
} as const;

export const HEARING_OUTCOME_OPTIONS = {
  still_employed: "עדיין מועסק/ת",
  dismissed: "ההעסקה הסתיימה / פוטרתי",
  resigned: "עזבתי את התפקיד",
  pending: "ממתין/ה להחלטה",
  unknown: "לא ידוע / אחר",
} as const;

export const HEARING_FORM_KEYS = [
  "hearingLetter",
  "hearingLetterDate",
  "hearingHeld",
  "hearingDate",
  "hearingAttended",
  "hearingFormat",
  "hearingOutcome",
  "hearingHowItWent",
  "hearingWhatHappened",
] as const;

type OptionMap = Record<string, string>;

export interface HearingIntake {
  hearingLetter: string;
  hearingLetterDate: string;
  hearingHeld: string;
  hearingDate: string;
  hearingAttended: string;
  hearingFormat: string;
  hearingOutcome: string;
  hearingHowItWent: string;
  hearingWhatHappened: string;
}

function pickOption(raw: FormDataEntryValue | null, options: OptionMap, max = 40): string {
  const value = typeof raw === "string" ? raw.trim().slice(0, max) : "";
  return value && value in options ? value : "";
}

function pickText(raw: FormDataEntryValue | null, max: number): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/[\r\n]+/g, "\n").trim().slice(0, max);
}

function pickDate(raw: FormDataEntryValue | null): string {
  if (typeof raw !== "string") return "";
  const value = raw.trim().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
}

export function parseHearingIntake(form: FormData): HearingIntake {
  return {
    hearingLetter: pickOption(form.get("hearingLetter"), HEARING_LETTER_OPTIONS),
    hearingLetterDate: pickDate(form.get("hearingLetterDate")),
    hearingHeld: pickOption(form.get("hearingHeld"), HEARING_HELD_OPTIONS),
    hearingDate: pickDate(form.get("hearingDate")),
    hearingAttended: pickOption(form.get("hearingAttended"), HEARING_ATTENDED_OPTIONS),
    hearingFormat: pickOption(form.get("hearingFormat"), HEARING_FORMAT_OPTIONS),
    hearingOutcome: pickOption(form.get("hearingOutcome"), HEARING_OUTCOME_OPTIONS),
    hearingHowItWent: pickText(form.get("hearingHowItWent"), 1200),
    hearingWhatHappened: pickText(form.get("hearingWhatHappened"), 1200),
  };
}

export function hearingHasContent(hearing: HearingIntake): boolean {
  return Object.values(hearing).some((value) => value.length > 0);
}

function label(options: OptionMap, key: string): string {
  return key && options[key] ? options[key] : "";
}

/** Hebrew block for Gemini / the structured claim letter. */
export function formatHearingForAnalysis(hearing: HearingIntake): string {
  if (!hearingHasContent(hearing)) return "";
  const lines = [
    "פרטי שימוע שמסר הלקוח (תיאור עובדתי, לא חוות דעת):",
    label(HEARING_LETTER_OPTIONS, hearing.hearingLetter)
      ? `מכתב זימון: ${label(HEARING_LETTER_OPTIONS, hearing.hearingLetter)}`
      : "",
    hearing.hearingLetterDate ? `תאריך המכתב (כפי שנמסר): ${hearing.hearingLetterDate}` : "",
    label(HEARING_HELD_OPTIONS, hearing.hearingHeld)
      ? `האם התקיים: ${label(HEARING_HELD_OPTIONS, hearing.hearingHeld)}`
      : "",
    hearing.hearingDate ? `תאריך השימוע (כפי שנמסר): ${hearing.hearingDate}` : "",
    label(HEARING_ATTENDED_OPTIONS, hearing.hearingAttended)
      ? `הגעה: ${label(HEARING_ATTENDED_OPTIONS, hearing.hearingAttended)}`
      : "",
    label(HEARING_FORMAT_OPTIONS, hearing.hearingFormat)
      ? `אופן קיום: ${label(HEARING_FORMAT_OPTIONS, hearing.hearingFormat)}`
      : "",
    label(HEARING_OUTCOME_OPTIONS, hearing.hearingOutcome)
      ? `מה היה בסוף, לפי הלקוח: ${label(HEARING_OUTCOME_OPTIONS, hearing.hearingOutcome)}`
      : "",
    hearing.hearingHowItWent ? `איך התנהל, במילים של הלקוח: ${hearing.hearingHowItWent}` : "",
    hearing.hearingWhatHappened ? `מה קרה אחר כך, במילים של הלקוח: ${hearing.hearingWhatHappened}` : "",
  ].filter(Boolean);
  return lines.join("\n");
}
