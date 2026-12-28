import assert from "node:assert/strict";
import { test } from "vitest";
import { buildInterviewPack, renderInterviewPackEmailHtml } from "../src/lib/interview-pack.ts";

test("buildInterviewPack generates 9 questions, 3 weak spots, WhatsApp and email templates", () => {
  const pack = buildInterviewPack({
    fullName: "דניאל כהן",
    targetRole: "סוכן מכירות שטח B2B",
    companyName: "אלפא אספקה טכנית",
    experienceSummary: "5 שנות ניסיון בניהול תיק של 80 לקוחות במרכז",
  });
  assert.equal(pack.questions.length, 9);
  assert.equal(pack.weakSpots.length, 3);
  assert.match(pack.whatsappMessage, /דניאל כהן/);
  assert.match(pack.whatsappMessage, /אלפא אספקה טכנית/);
  assert.match(pack.recruiterEmailSubject, /סוכן מכירות שטח B2B/);
  assert.match(pack.recruiterEmailBody, /מצורפים קורות החיים/);
});

test("renderInterviewPackEmailHtml produces complete RTL Hebrew deliverable", () => {
  const pack = buildInterviewPack({ targetRole: "מנהל תיקי לקוחות" });
  const mail = renderInterviewPackEmailHtml({ contactName: "רוני", pack });
  assert.match(mail.subject, /מנהל תיקי לקוחות/);
  assert.match(mail.html, /dir="rtl"/);
  assert.match(mail.html, /9 שאלות ראיון ממוקדות/);
  assert.match(mail.html, /3 נקודות תורפה אפשריות/);
  assert.match(mail.html, /הודעת וואטסאפ קצרה/);
});
