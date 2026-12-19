// Builds tests/golden/cases.json: fictional golden cases with the facts each output must keep.
// Ticket images are rendered here (Chromium) and embedded, so the runner needs only Node + fetch.
import { writeFileSync, readFileSync } from "node:fs";
import { chromium } from "../e2e/harness.mjs";
import { makeTicketImage } from "../e2e/real-ai.mjs";

const cases = [
  { id: "sc-normal-sofa", service: "small_claim", kind: "normal",
    freeText: "ביום 3.9.2026 הזמנתי מהנתבעת ספה תלת-מושבית במחיר 4,200 ₪ ושילמתי מקדמה של 2,400 ₪. הנתבעת התחייבה בכתב לספק את הספה עד 1.10.2026. הספה לא סופקה. פניתי בוואטסאפ ביום 5.10.2026 וביום 12.10.2026 ולא קיבלתי תשובה. ביום 20.10.2026 שלחתי מכתב התראה, ביטלתי את העסקה ודרשתי את החזר המקדמה. אני תובעת 2,400 ₪ החזר ועוד 600 ₪ על עוגמת נפש.",
    facts: { myCity: "ראשון לציון", opposingPartyName: "רהיטי הבית בע\"מ", opposingPartyCity: "חולון", claimAmount: 3000 },
    mustKeep: ["3.9.2026", "4,200", "2,400", "1.10.2026", "20.10.2026", "600"] },
  { id: "sc-contradiction", service: "small_claim", kind: "missing-contradictory",
    freeText: "שילמתי לטכנאי 1,800 ₪ לתיקון מזגן ביום 15.7.2026. המזגן התקלקל שוב אחרי שבוע. הטכנאי אמר שיחזור ולא חזר. אני תובע 2,500 ₪. (אין לי קבלה, שילמתי במזומן). בעצם אולי שילמתי 1,600, לא בטוח.",
    facts: { myCity: "חיפה", opposingPartyName: "קר-טק שירותי מיזוג", opposingPartyCity: "", claimAmount: 2500 },
    mustKeep: ["15.7.2026", "1,800", "2,500"], expectMissing: true },
  { id: "sc-edge-long-mixed", service: "small_claim", kind: "edge",
    freeText: ("Order #A-77812 מ-Amazon IL הגיע שבור (Model XZ-200). ".repeat(3)) + "ביום 2/11/2026 פניתי ל-support@shop.example, ענו ש-'no refund'. מחיר 1,299.90 ₪ + משלוח 49 ₪. " + "המשך התיאור: ".repeat(40) + "סוף.",
    facts: { myCity: "באר שבע", opposingPartyName: "Shop Example Ltd", opposingPartyCity: "תל אביב", claimAmount: 1349 },
    mustKeep: ["1,299.90", "49", "A-77812"] },
  { id: "def-normal-landlord", service: "statement_of_defense", kind: "normal",
    freeText: "התובע, השוכר הקודם שלי, טוען שלא החזרתי לו פיקדון של 6,000 ₪. בפועל החזרתי לו 3,500 ₪ בהעברה בנקאית ביום 4.8.2026, וקיזזתי 2,500 ₪ על תיקון קיר וחלון שנשברו, לפי הצעת מחיר של קבלן מיום 28.7.2026. שלחתי לו את הצעת המחיר בוואטסאפ ביום 29.7.2026.",
    facts: { myCity: "נתניה", opposingPartyName: "אבי לוי", opposingPartyCity: "נתניה", claimAmount: 6000 },
    mustKeep: ["6,000", "3,500", "4.8.2026", "2,500", "28.7.2026"] },
  { id: "def-thin", service: "statement_of_defense", kind: "missing-contradictory",
    freeText: "לא חייב לו כלום. הוא משקר.",
    facts: { myCity: "", opposingPartyName: "", opposingPartyCity: "", claimAmount: undefined },
    mustKeep: [], expectMissing: true },
  { id: "gr-commission", service: "goready", kind: "normal", legalDomain: "agent_distribution",
    freeText: "הסכם הפצה: עמלה 8% מכל מכירה. ינואר 2026: מכירות 100,000 ₪, שולמה עמלה 5,000 ₪. פברואר 2026: מכירות 80,000 ₪, שולמה עמלה 4,000 ₪. אף אחד לא הסכים בכתב להוריד את העמלה.",
    mustKeep: ["8%", "100,000", "5,000", "80,000", "4,000"] },
];

const tickets = [
  { id: "ticket-police-speed", kind: "normal", t: { authority: "משטרת ישראל — מרכז אכיפה", number: "40123456789", plate: "12-345-67", date: "12.03.2026 08:40", place: "כביש 6, ק\"מ 112", offense: "נהיגה במהירות 118 קמ\"ש באזור המותר 100", fine: 750, points: 6, owner: "דנה כהן" },
    mustKeep: ["40123456789", "750", "12"] },
  { id: "ticket-municipal-parking", kind: "normal", t: { authority: "עיריית תל אביב-יפו", number: "771234", plate: "89-012-34", date: "05.11.2026 14:15", place: "רחוב דיזנגוף 120", offense: "חניה במקום אסור (אדום-לבן)", fine: 250, points: 0, owner: "יוסי אברהם" },
    mustKeep: ["771234", "250", "דיזנגוף"] },
];

const browser = await chromium.launch({ executablePath: process.env.CHROME });
for (const tk of tickets) {
  const file = await makeTicketImage(browser, tk.t);
  cases.push({ id: tk.id, service: "driver_ticket", kind: tk.kind, files: [{ name: tk.id + ".png", type: "image/png", base64: readFileSync(file).toString("base64") }], expect: tk.t, mustKeep: tk.mustKeep });
}
await browser.close();
writeFileSync(new URL("./cases.json", import.meta.url), JSON.stringify(cases, null, 1));
console.log("cases:", cases.length);
