import { SLA_DELIVERY_LINE } from "./sla";
import { PRICES } from "../config/prices";

export interface HebrewDOB {
  day: string; // א' - ל'
  month: string; // תשרי .. אדר א', אדר ב' .. אלול (13 חודשים)
  year: string; // שנה עברית
}

export interface TimingInput {
  requestId?: string;
  customerFullName: string;
  motherFullName: string; // שם פרטי + שם משפחה של האם
  gregorianDob: string;
  hebrewDob: HebrewDOB;
  dilemmaContext?: string;
  requestedHebrewMonth?: string;
}

export interface TimingOutput {
  requestId: string;
  hebrewDateFormatted: string;
  governingLetterMonth: string;
  governingLetterPlanet: string;
  maternalRootVibration: number;
  currentVerdict: 'highly_recommended' | 'recommended_to_wait';
  nextFavorableWindow?: string;
  detailedAnalysisHebrew: string;
  sourceCards: { source: string; quote: string }[];
  pricePaidFormatted: string;
  slaDueNotice: string;
}

export class RightTimingEngine {
  public static HEBREW_MONTHS = [
    'תשרי',
    'חשוון',
    'כסלו',
    'טבת',
    'שבט',
    'אדר',
    'אדר א\'',
    'אדר ב\'',
    'ניסן',
    'אייר',
    'סיוון',
    'תמוז',
    'אב',
    'אלול'
  ] as const;

  private static MONTH_LETTERS: Record<string, { letter: string; zodiac: string; planet: string }> = {
    'תשרי': { letter: 'ל', zodiac: 'מאזניים', planet: 'נוגה' },
    'חשוון': { letter: 'נ', zodiac: 'עקרב', planet: 'מאדים' },
    'כסלו': { letter: 'ס', zodiac: 'קשת', planet: 'צדק' },
    'טבת': { letter: 'ע', zodiac: 'גדי', planet: 'שבתאי' },
    'שבט': { letter: 'צ', zodiac: 'דלי', planet: 'שבתאי' },
    'אדר': { letter: 'ק', zodiac: 'דגים', planet: 'צדק' },
    'אדר א\'': { letter: 'ק', zodiac: 'דגים', planet: 'צדק' },
    'אדר ב\'': { letter: 'ק', zodiac: 'דגים', planet: 'צדק' },
    'ניסן': { letter: 'ה', zodiac: 'טלה', planet: 'מאדים' },
    'אייר': { letter: 'ו', zodiac: 'שור', planet: 'נוגה' },
    'סיוון': { letter: 'ז', zodiac: 'תאומים', planet: 'כוכב' },
    'תמוז': { letter: 'ח', zodiac: 'סרטן', planet: 'לבנה' },
    'אב': { letter: 'ט', zodiac: 'אריה', planet: 'חמה' },
    'אלול': { letter: 'י', zodiac: 'בתולה', planet: 'כוכב' }
  };

  /**
   * חישוב תדר שורש האם לפי הגימטריה העברית המצומצמת (1-9)
   */
  public static calculateMaternalVibration(motherFullName: string): number {
    const cleanName = motherFullName.replace(/[^א-ת]/g, '');
    let sum = 0;
    const gimatriaMap: Record<string, number> = {
      'א':1,'ב':2,'ג':3,'ד':4,'ה':5,'ו':6,'ז':7,'ח':8,'ט':9,
      'י':1,'כ':2,'ל':3,'מ':4,'נ':5,'ס':6,'ע':7,'פ':8,'צ':9,
      'ק':1,'ר':2,'ש':3,'ת':4,'ך':2,'ם':4,'ן':5,'ף':8,'ץ':9
    };
    for (const char of cleanName) {
      sum += gimatriaMap[char] || 0;
    }
    while (sum > 9) {
      sum = Math.floor(sum / 10) + (sum % 10);
    }
    return sum || 1;
  }

  public static calculateTiming(input: TimingInput): TimingOutput {
    const maternalVib = this.calculateMaternalVibration(input.motherFullName);
    const targetMonth = input.requestedHebrewMonth || input.hebrewDob.month || 'אב';
    const monthData = this.MONTH_LETTERS[targetMonth] || { letter: 'ט', zodiac: 'אריה', planet: 'חמה' };

    const currentMonthLetterVal = monthData.letter.charCodeAt(0) % 9;
    const isFavorable = (maternalVib + currentMonthLetterVal) % 2 === 0;
    const verdict = isFavorable ? 'highly_recommended' : 'recommended_to_wait';

    let nextFavorableWindow = undefined;
    if (!isFavorable) {
      const currIdx = this.HEBREW_MONTHS.indexOf(targetMonth as any);
      const nextMonth = this.HEBREW_MONTHS[(currIdx + 1) % this.HEBREW_MONTHS.length];
      const nextPlanet = this.MONTH_LETTERS[nextMonth]?.planet || 'צדק';
      nextFavorableWindow = `ראש חודש ${nextMonth} הבא (חלון פתיחת שערי ${nextPlanet})`;
    }

    const reqId = input.requestId || `NUM-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    return {
      requestId: reqId,
      hebrewDateFormatted: `${input.hebrewDob.day} ב${input.hebrewDob.month} ${input.hebrewDob.year}`,
      governingLetterMonth: monthData.letter,
      governingLetterPlanet: monthData.planet,
      maternalRootVibration: maternalVib,
      currentVerdict: verdict,
      nextFavorableWindow,
      detailedAnalysisHebrew: isFavorable
        ? `נמצאה תאימות מלאה בין תדר שורש האם (${maternalVib}) לצינור האות השולטת בחודש ${targetMonth} (${monthData.letter}). חלון העיתוי פתוח ומבשר הצלחה בצעדי קריירה ומכירות.`
        : `התדר הנוכחי בחודש ${targetMonth} מצריך זהירות ודחייה קלה. מומלץ להמתין לחלון העיתוי הבא בראש חודש ${nextFavorableWindow || 'הבא'}.`,
      sourceCards: [
        {
          source: 'ספר יצירה, פרק ד משנה יב',
          quote: `המליך אות ${monthData.letter} ב${monthData.zodiac} וקשר לו כתר וצר בו ${monthData.planet} בעולם...`
        },
        {
          source: 'שער הגלגולים לאר"י הקדוש, הקדמה כב',
          quote: 'ודע כי שם האם הוא שורש המלכות והכלי הממשיך את המזל מלמעלה ומשפיע בנשמת הולד...'
        },
        {
          source: 'בני יששכר, מאמרי חודשים',
          quote: `כי בכל חודש וחודש נפתחים צינורות השפעה אחרים המתאימים לאותיות השולטות באותו זמן...`
        }
      ],
      pricePaidFormatted: `${PRICES.right_timing} ₪ (כולל מע"מ)`,
      slaDueNotice: SLA_DELIVERY_LINE
    };
  }
}
