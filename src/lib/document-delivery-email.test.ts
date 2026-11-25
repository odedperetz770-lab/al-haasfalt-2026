import assert from "node:assert/strict";
import { buildDocumentDeliveryEmail } from "./document-delivery-email.ts";

const result = buildDocumentDeliveryEmail({
  customerName: "ישראל ישראלי",
  serviceName: "מגן נהג - פענוח דוח וטיוטת מכתב",
  documentUrl: "https://al-haasfalt.com/driver-shield/letter/sample-token",
});

assert(result.subject === "[על האספלט] המסמך המוכן שלך + מדריך הגשה צעד-אחר-צעד", "subject matches");
assert(result.html.includes("ישראל ישראלי"), "html has customer name");
assert(result.html.includes("מגן נהג - פענוח דוח וטיוטת מכתב"), "html has service name");
assert(result.html.includes("https://www.gov.il/he/service/drivers_inquiries_forms"), "html has MFN\"A link");
assert(result.html.includes("https://www.gov.il/he/service/filing_a_small_claim"), "html has small claims link");
assert(result.html.includes("שלב 1: בדיקה וחתימה"), "html has step 1");
assert(result.html.includes("שלב 2: הכנת הנספחים (חובה!)"), "html has step 2");
assert(result.html.includes("שלב 3: לאן ואיך מגישים?"), "html has step 3");
assert(result.html.includes("שלב 4: שמירת אסמכתא"), "html has step 4");
assert(result.html.includes('target="_blank"'), "links open in new tab");
assert(result.html.includes('rel="noopener noreferrer"'), "links have noopener");

assert(result.text.includes("https://www.gov.il/he/service/drivers_inquiries_forms"), "text has MFN\"A link");
assert(result.text.includes("שלב 1: בדיקה וחתימה"), "text has step 1");

console.log("document-delivery-email.test.ts passed");
