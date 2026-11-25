// Category of one row in Oded's own lists (WMS, Aviad's ERP list, the accounting export,
// the weekly route workbook), from what the row itself says: Aviad's "תחום עיסוק", the route
// card notes, and the business name. The import used to give a whole file one category (every
// Aviad / accounting row -> cnc_machining, every route card -> work_tools), so iron yards,
// machine dealers and supply stores were sold as CNC shops.
//
// NULL > GUESS: a row gets a category only when exactly one of the 16 is clearly named.
// No signal, or two different ones, -> null (stays where it is, goes to review).

/** The 16 sold categories (CATEGORY_SEARCH_TERMS keys). */
export type OwnerListCategory =
  | "ceramics_sanitary" | "work_tools" | "claddings" | "cnc_machining" | "fuels_oils"
  | "spare_parts_automotive" | "spare_parts_tractors" | "spare_parts_motorcycles" | "spare_parts_cranes"
  | "storage_products" | "medical_equipment" | "dental_implants" | "dentists"
  | "industrial_cleaning" | "industrial_machines" | "iron_metals";

type Cat = OwnerListCategory;

const RULES: Array<[Cat, RegExp]> = [
  ["dental_implants", /מעבד(?:ת|ות) שיניים|שתלים|שתל דנטלי|דנטלי|שיניים מלאכותיות|לרפואת שיניים/],
  ["dentists", /מרפא(?:ת|ות) שיניים|רופא(?:ת)? שיניים/],
  ["industrial_machines", /מכונות (?:כלים|לעיבוד|עיבוד|השחזה|תעשי|לייצור)|ספק מכונות|תיקון מכונות|שיווק מכירות cnc|^haas$/i],
  ["cnc_machining", /עיבוד שבבי|שבבי|\bcnc\b|כרסום|חריטה|חיתוך בלייזר|חיתוך במים|swiss ?type|זיווד/i],
  ["iron_metals", /ברזל|מסגרי|מסגרות|עבודות מתכת|מפעל(?:י)? מתכת|נירוסטה|פלדה|גלוון|גילוון|דלתות מתכת|קונסטרוקצי/],
  ["work_tools", /אספקה טכנית|כלי עבודה|ציוד טכני|טמבור|חומרי בני(?:י)?ן|חומרי בניה|חומרי בנין|חמרי בנין|פרזול|ציוד לריתוך/],
  ["ceramics_sanitary", /קרמיקה|סניטרי|ריצוף|אריחים|פורצלן/],
  ["claddings", /שיש|חיפוי|חיפויי|אבני (?:שיש|בניין|לבנין)/],
  ["spare_parts_motorcycles", /אופנוע|קטנוע|דו.?גלגלי/],
  ["spare_parts_automotive", /מוסך|חלקי חילוף לרכב|חלפים לרכב|אבזרים של כלי רכב|אביזרי רכב|צמיגים/],
  ["spare_parts_tractors", /טרקטור|צמ["״]ה|ציוד מכני הנדסי/],
  ["spare_parts_cranes", /עגורן|מנופים/],
  ["fuels_oils", /דלקים|שמנים|חומרי סיכה|גריז/],
  ["industrial_cleaning", /חומרי ניקוי|ניקיון תעשייתי|דבקים|כימיקלים/],
  ["medical_equipment", /ציוד רפואי|מכשור רפואי/],
  ["storage_products", /מדפים|מידוף|מערכות אחסון/],
];

/** A more specific trade wins over the one it contains: a machine dealer mentions machining, a motorcycle shop is a garage. */
const SUPERSEDES: Partial<Record<Cat, Cat>> = {
  industrial_machines: "cnc_machining",
  spare_parts_motorcycles: "spare_parts_automotive",
};

/** Not trade signals: food oil, a competitor's note. */
const IGNORE = /שמן זית|מתחרה/;

export interface OwnerRowCategory {
  category: Cat;
  /** The words that decided it, for the preview. */
  reason: string;
}

export function classifyOwnerListRow(row: { name?: string; field?: string; notes?: string }): OwnerRowCategory | null {
  const text = [row.field, row.notes, row.name].map((s) => (s ?? "").trim()).filter(Boolean).join(" | ");
  if (!text || IGNORE.test(text)) return null;
  const hits = new Map<Cat, string>();
  for (const [cat, re] of RULES) {
    const m = text.match(re);
    if (m) hits.set(cat, m[0]);
  }
  for (const [winner, loser] of Object.entries(SUPERSEDES) as Array<[Cat, Cat]>) {
    if (hits.has(winner)) hits.delete(loser);
  }
  if (hits.size !== 1) return null;
  const [[category, reason]] = [...hits];
  return { category, reason };
}
