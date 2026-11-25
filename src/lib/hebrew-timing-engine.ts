import { D1Database } from '@cloudflare/workers-types';

/**
 * ====================================================================
 * Hebrew Timing Engine for "Al-Haasfalt"
 * Price: 5 ILS
 * Methodologies:
 * 1. Small Gematria (גימטריה קטנה) reduction for candidate name.
 * 2. Sefer Yetzirah (ספר היצירה) Hebrew Month & Planet Correspondences.
 * 3. Kabbalistic career advice & ideal transaction timing window calculation.
 * ====================================================================
 */

export interface TimingInput {
  fullName: string;
  dob: string; // YYYY-MM-DD format
  targetGoal?: string; // e.g., 'career_change', 'salary_negotiation', 'business_launch'
}

export interface TimingResult {
  gematriaScore: number;
  hebrewMonth: string;
  associatedPlanet: string;
  associatedHebrewLetter: string;
  favorableDays: string[];
  timingAnalysis: string;
  priceILS: number; // Strictly 5 ILS
}

const HEBREW_MONTH_PLANETS: Record<number, { monthName: string; planet: string; letter: string; attribute: string }> = {
  1: { monthName: 'ניסן (Nisan)', planet: 'מאדים (Mars)', letter: 'ה', attribute: 'שיחה ומנהיגות (Speech & Leadership)' },
  2: { monthName: 'אייר (Iyar)', planet: 'נוגה (Venus)', letter: 'ו', attribute: 'הרהור ותכנון (Thought & Planning)' },
  3: { monthName: 'סיון (Sivan)', planet: 'כוכב חמה (Mercury)', letter: 'ז', attribute: 'תנועה ומסחר (Movement & Commerce)' },
  4: { monthName: 'תמוז (Tammuz)', planet: 'לבנה (Moon)', letter: 'ח', attribute: 'ראייה ואינטואיציה (Sight & Intuition)' },
  5: { monthName: 'אב (Av)', planet: 'חמה (Sun)', letter: 'ט', attribute: 'שמיעה והקשבה (Hearing & Listening)' },
  6: { monthName: 'אלול (Elul)', planet: 'כוכב חמה (Mercury)', letter: 'י', attribute: 'מעשה ותיקון (Action & Rectification)' },
  7: { monthName: 'תשרי (Tishrei)', planet: 'נוגה (Venus)', letter: 'ל', attribute: 'תשוקה ומאזניים (Desire & Equilibrium)' },
  8: { monthName: 'חשון (Cheshvan)', planet: 'מאדים (Mars)', letter: 'נ', attribute: 'ריח ועומק (Smell & Depth)' },
  9: { monthName: 'כסלו (Kislev)', planet: 'צדק (Jupiter)', letter: 'ס', attribute: 'שינה וחלומות (Sleep & Vision)' },
  10: { monthName: 'טבת (Tevet)', planet: 'שבתאי (Saturn)', letter: 'ע', attribute: 'רוגז ומיקוד (Focus & Discipline)' },
  11: { monthName: 'שבט (Shevat)', planet: 'שבתאי (Saturn)', letter: 'צ', attribute: 'לעיסה והזנה (Nourishment & Growth)' },
  12: { monthName: 'אדר (Adar)', planet: 'צדק (Jupiter)', letter: 'ק', attribute: 'שחוק ושמחה (Laughter & Joy)' }
};

const GEMATRIA_MAP: Record<string, number> = {
  'א': 1, 'ב': 2, 'ג': 3, 'ד': 4, 'ה': 5, 'ו': 6, 'ז': 7, 'ח': 8, 'ט': 9,
  'י': 1, 'כ': 2, 'ך': 2, 'ל': 3, 'מ': 4, 'ם': 4, 'נ': 5, 'ן': 5, 'ס': 6,
  'ע': 7, 'פ': 8, 'ף': 8, 'צ': 9, 'ץ': 9, 'ק': 1, 'ר': 2, 'ש': 3, 'ת': 4
};

export class HebrewTimingEngine {
  private d1?: D1Database;

  constructor(d1?: D1Database) {
    this.d1 = d1;
  }

  public calculateTiming(input: TimingInput): TimingResult {
    const gematriaScore = this.calculateSmallGematria(input.fullName);
    const dobDate = new Date(input.dob);
    const monthNum = isNaN(dobDate.getTime()) ? 1 : (dobDate.getMonth() % 12) + 1;

    const monthData = HEBREW_MONTH_PLANETS[monthNum] || HEBREW_MONTH_PLANETS[1];

    const favorableDays = this.getFavorableDays(gematriaScore);
    const timingAnalysis = this.generateKabbalisticAnalysis(input.fullName, gematriaScore, monthData);

    return {
      gematriaScore,
      hebrewMonth: monthData.monthName,
      associatedPlanet: monthData.planet,
      associatedHebrewLetter: monthData.letter,
      favorableDays,
      timingAnalysis,
      priceILS: 5
    };
  }

  public calculateSmallGematria(name: string): number {
    let total = 0;
    for (const char of name) {
      if (GEMATRIA_MAP[char]) {
        total += GEMATRIA_MAP[char];
      }
    }

    // Reduce to single digit (1-9) or keep Master numbers (11, 22)
    while (total > 9 && total !== 11 && total !== 22) {
      total = String(total)
        .split('')
        .reduce((acc, digit) => acc + parseInt(digit, 10), 0);
    }

    return total;
  }

  private getFavorableDays(gematria: number): string[] {
    // Scheduling rules for ASPHALT strictly disallow Saturdays and Monday evenings
    const dayOptions = [
      'יום ראשון (Sunday) - שעות הבוקר (09:00 - 12:00)',
      'יום שני (Monday) - שעות הבוקר בלבד (08:30 - 12:00, ללא ערב)',
      'יום שלישי (Tuesday) - יום הכפיל "כי טוב" (10:00 - 16:00)',
      'יום רביעי (Wednesday) - חלון תנועה ומסחר (11:00 - 15:00)',
      'יום חמישי (Thursday) - סגירת חוזים ומשא ומתן (09:00 - 14:00)'
    ];

    const idx1 = gematria % dayOptions.length;
    const idx2 = (gematria + 2) % dayOptions.length;

    return Array.from(new Set([dayOptions[idx1], dayOptions[idx2]]));
  }

  private generateKabbalisticAnalysis(
    name: string,
    gematria: number,
    monthData: typeof HEBREW_MONTH_PLANETS[number]
  ): string {
    return `לפי חכמת ספר היצירה וגימטריה קטנה, שמו של ${name} מצמצם לערך נומרולוגי ${gematria}. מזל החודש המשויך הוא ${monthData.monthName} בהשפעת כוכב ${monthData.planet} והאות העברית ${monthData.letter}. השילוב מעיד על מיקוד ב${monthData.attribute}. מומלץ לקיים שיחות שכר, ראיונות עבודה אסטרטגיים או חתימת חוזי מכירות בימים ובחלונות הזמן המומלצים, תוך הימנעות מוחלטת מביצוע עסקאות בימי שבת ובימי שני בערב.`;
  }
}
