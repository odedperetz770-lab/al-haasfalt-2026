/** Questions on small claims. Moved as is from /faq/ to /legal/ (Oded, 1.1.2027: the site shows field services only). */
import { coreFaqData } from "./faqData";
import { SMALL_CLAIMS_CEILING_ILS } from "../lib/small-claims-ceiling";

const ceiling = SMALL_CLAIMS_CEILING_ILS.toLocaleString("he-IL");

export const smallClaimsFaq = [
  {
    question: "מה הסכום המקסימלי לתביעה קטנה?",
    answer: `נכון ל-1.1.2026, עד ${ceiling} ₪ (מקור: הודעת מנהל בתי המשפט לפי צו בתי המשפט, gov.il/he/service/filing_a_small_claim · תאריך בדיקה: 30.10.2026). הסכום מתעדכן מדי שנה, ולכן כדאי לוודא אותו באתר הרשות השופטת לפני ההגשה.`,
  },
  {
    question: "מי רשאי לתבוע בתביעה קטנה, ומה מגבלת התביעות בשנה?",
    answer:
      "יחיד (אדם פרטי) בלבד רשאי להגיש תביעה קטנה; תאגיד/חברה אינם רשאים לתבוע במסלול זה (אך ניתן לתבוע אותם). הגשת יותר מחמש תביעות בשנה באותו בית משפט עלולה להביא להעברת התביעה לבית משפט שלום (סעיף 60(ב) לחוק בתי המשפט) (מקור: חוק בתי המשפט [נוסח משולב], התשמ\"ד-1984, סעיף 60(ב); תקנות שיפוט בתביעות קטנות (סדרי דין), התשל\"ז-1976, תקנה 3, טופס 1; המועצה הישראלית לצרכנות, תאריך בדיקה: 6.11.2026; gov.il/he/service/filing_a_small_claim, תאריך בדיקה: 1.12.2026).",
  },
  {
    question: "מהו המועד להגשת כתב הגנה בתביעה קטנה?",
    answer:
      "הנתבע נדרש להגיש כתב הגנה בתוך 30 יום מיום קבלת כתב התביעה והזימון לדיון (הנשלחים יחד). מקור: תקנות שיפוט בתביעות קטנות (סדרי דין), התשל\"ז-1976, תקנה 4(א) ואתר gov.il/he/service/statement_of_defense_in_small_claims (תאריך בדיקה: 6.11.2026).",
  },
  {
    question: "איך מוצאים את הסמכות המקומית (לאיזה בית משפט מגישים)?",
    answer:
      "הסמכות המקומית נקבעת לפי תקנות שיפוט בתביעות קטנות (סדרי דין). לפני הגשת התביעה יש לבדוק את כללי הסמכות המקומית ואת שלוחות בתי המשפט ישירות בדף השירות הרשמי של הרשות השופטת (https://www.gov.il/he/service/filing_a_small_claim) ובאתר בתי המשפט (https://www.court.gov.il).",
  },
  {
    question: "איך מוצאים כתובת רשמית או מספר ח.פ. של הנתבע?",
    answer:
      "אם הנתבע הוא חברה בע\"מ, ניתן לאתר את השם המדויק, מספר ה-ח.פ. והכתובת הרשומה במאגר רשם החברות הפתוח ב-data.gov.il (https://data.gov.il/dataset/ica_companies) או בשירות החיפוש הרשמי של רשם החברות במשרד המשפטים (https://ica.justice.gov.il/GenericCorporarionInfo/SearchCorporation). לאיתור בית המשפט המתאים והגשה מקוונת, פונים לאתר הרשות השופטת (https://www.court.gov.il).",
  },
  {
    question: "כמה עולה האגרה?",
    answer:
      "האגרה משולמת לבית המשפט בנפרד מהשירות שלנו: 1% מסכום התביעה, ולא פחות מ-50 ₪, מעוגל כלפי מעלה לכפולה של 5 ₪ (מקור: תקנות שיפוט בתביעות קטנות, תקנה 6(א)(1)-(3) · תאריך בדיקה: 30.10.2026). הסכום המדויק מחושב בנט המשפט.",
  },
  {
    question: "מה מקבלים בסוף?",
    answer:
      "טיוטת כתב תביעה (או כתב הגנה) מסודרת, וגם ספר נספחים ממוספר בקובץ PDF אחד — עם תוכן עניינים ומספרי עמודים — מוכן להעלאה עצמאית לנט המשפט. אפשר גם להוריד את המסמך לעריכה ב-Word.",
  },
];

/** General questions on the document services. Moved as is from /faq/ (Oded, 1.1.2027). */
export const legalServiceFaq = [
  ...coreFaqData.filter((f) => f.id === "legal-status" || f.id === "filing-process").map((f) => ({ question: f.question, answer: f.answer })),
];
