// Labor Law Knowledge Pack (For Contract Review & Drafting) - wired into
// the before-you-sign and contract-generation prompt briefs in
// knowledge-bases/packs.ts. Verified 2026-09-10 against live search
// results before wiring: Wage Protection Law section is genuinely §5, not
// the "section24" the field below was previously (mis)named after - text
// itself was always correct, only the object key was wrong.
export const LABOR_LAW_BENCHMARKS = {
  extensionOrders: [
    "צו הרחבה בענף המסחר הסיטונאי",
    "צו הרחבה בענף ההובלה",
    "צו הרחבה בענף המתכת והחשמל",
  ],
  wageProtectionLaw: {
    section5: "איסור שכר כולל לפי סעיף 5 לחוק הגנת השכר - חובת הפרדה ברורה בין שכר יסוד לעמלות מכירה ושעות נוספות",
  },
  nonCompeteLegalTest: {
    checkPointCase: 'הלכת צ\'ק פוינט (ע"ע 164/99) - תנאים מצטברים להגבלת חופש העיסוק: סוד מסחרי מוכח, הכשרה מיוחדת, או תמורה מיוחדת',
  },
  travelAndCarRules: {
    fuelAndCar: "זמן נסיעה ברכב חברה בענף מכירות שטח - נהלים חוקיים וזכויות נסיעה",
  }
};
