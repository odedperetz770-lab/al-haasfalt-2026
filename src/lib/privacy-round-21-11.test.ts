// Privacy round, stage 2 (21.11.2026): the texts describe the real mechanism, consent can be withdrawn, notices sit
// next to free text and uploads, Arabic pages get Arabic consent texts and an Arabic privacy summary, and the
// accessibility statement claims only what exists. Source-level guards; browser checks are in the round's package.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..", "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

test("privacy: no claims the code does not back (Gemini, 'anonymous', photo never leaves, guaranteed deletion)", () => {
  const p = read("src/pages/privacy.astro");
  assert.ok(!p.includes("Google (Gemini)"), "Gemini is not called by the code");
  assert.ok(!p.includes("ניתוח אנונימי") && !p.includes("סופרים באופן אנונימי") && !p.includes("סטטיסטיות אנונימיות"));
  assert.ok(!p.includes("התמונה לא נשלחת לשום ספק חיצוני"), "the photo is stored and rendered at Cloudflare");
  assert.ok(p.includes("מידע שמוזן בטפסים נשמר עד 12 חודשים") && p.includes("מה לא נמחק אוטומטית כרגע"));
  assert.ok(p.includes("תוקף אינו מחיקה") && p.includes("Cloudflare D1") && p.includes("לוגים טכניים וגיבויי ניהול אינם כלולים במחיקה האוטומטית"));
  assert.ok(p.includes("מזהה אקראי של הדפדפן ושל הביקור") && p.includes("UTM"));
});

test("privacy: withdrawal is explained and reachable; it does not promise deleting data already sent", () => {
  const p = read("src/pages/privacy.astro");
  assert.ok(p.includes("data-open-cookie-settings"));
  assert.ok(p.includes("היא לא מוחקת נתונים שכבר נשלחו"));
  assert.ok(read("src/components/Footer.astro").includes("data-open-cookie-settings"), "footer button");
});

test("consent text and privacy §4 stay identical until a new consent version is approved", () => {
  const p = read("src/pages/privacy.astro");
  assert.ok(p.includes("§4 must stay identical to the live consent text"));
  const arch = read("src/content/consent-archive.ts");
  assert.ok(arch.includes('export const LIVE_ACK_VERSION = "2026-11-21";'), "new consent version is live");
  assert.ok(arch.includes('"2026-11-05": {') && arch.includes("90 יום אחרי המסירה, או 30 יום אם ההזמנה לא שולמה"), "old version kept for older acceptances");
});

test("cookie banner: reopenable, withdrawal stops GA and clears local identifiers, Arabic on /ar", () => {
  const b = read("src/components/CookieBanner.astro");
  assert.ok(b.includes("withdrawAnalyticsConsent(ANALYTICS.gaMeasurementId)") && b.includes("clearMarketingStorage()"));
  assert.ok(b.includes('if (prev === "accepted") withdrawAnalyticsConsent'));
  assert.ok(b.includes("openCookieSettings") && b.includes("[data-open-cookie-settings]"));
  assert.ok(b.includes('href="/ar/privacy/"') && b.includes("أوافق") && b.includes("الضرورية فقط") && b.includes("شروط الاستخدام (بالعبرية)"));
  const a = read("src/lib/analytics.ts");
  assert.ok(a.includes('gtag()?.("consent", "update", { analytics_storage: "denied" });'));
  assert.ok(a.includes("ga-disable-${measurementId}"));
  // first-party events read the stored choice at every send
  assert.ok(read("src/lib/marketing-attribution.ts").includes('localStorage.getItem(CONSENT_KEY) === "accepted"'));
});

test("Arabic: privacy summary page exists and points to the binding Hebrew text; PrivacyAgree speaks Arabic on /ar", () => {
  assert.ok(existsSync(join(root, "src/pages/ar/privacy.astro")));
  const ar = read("src/pages/ar/privacy.astro");
  assert.ok(ar.includes('lang="ar"') && ar.includes('href="/privacy/"') && ar.includes("النص الملزم هو"));
  assert.ok(ar.includes("لا يوجد موعد حذف مضمون") && ar.includes("لا يحذف بيانات أُرسلت سابقًا"));
  const pa = read("src/components/PrivacyAgree.astro");
  assert.ok(pa.includes('href="/ar/privacy/"') && pa.includes("بإرسال الطلب فإنك توافق على "));
});

test("notices before upload / free text: CV (both forms, three CV languages), /ask (two fields), assistant", () => {
  const cv = read("src/components/CvServicePage.astro");
  for (const id of ['id="cv-file-privacy"', 'id="cv-photo-privacy"']) assert.ok(cv.includes(id), id);
  assert.ok(cv.indexOf('id="cv-file-privacy"') < cv.indexOf('id="cv-file-input"'), "file notice before the file input");
  assert.ok(cv.indexOf('id="cv-photo-privacy"') < cv.indexOf('id="cv-photo-input"'), "photo notice before the photo input");
  assert.ok(/file_privacy_note:\s*\[\s*"[^"]+",\s*"[^"]+",\s*"[^"]+",?\s*\]/.test(cv) && /photo_privacy_note:\s*\[\s*"[^"]+",\s*"[^"]+",\s*"[^"]+",?\s*\]/.test(cv), "he / en / ar");
  assert.ok(cv.includes('privacy_href: ["/privacy/", "/privacy/", "/ar/privacy/"]'));
  const pol = read("src/components/CvPolishForm.astro");
  assert.ok(pol.includes('id="cvp-file-privacy"') && pol.includes('id="cvp-photo-privacy"'));
  assert.ok(pol.indexOf('id="cvp-photo-privacy"') < pol.indexOf('id="cvp-photo-input"'));
  const ask = read("src/pages/ask.astro");
  assert.ok(ask.includes('id="ask-q-privacy"') && ask.includes('id="ask-other-privacy"'));
  assert.ok(ask.indexOf('id="ask-other-privacy"') < ask.indexOf('id="ask-other-submit"'), "before the submit button");
  assert.ok(read("src/components/LegalConciergeWidget.astro").includes('id="concierge-privacy"'));
});

test("accessibility statement claims only what exists (no link highlighting, no 'הותאם' on an automatic check)", () => {
  const a = read("src/pages/accessibility.astro");
  assert.ok(!a.includes("הדגשת קישורים"));
  assert.ok(!a.includes("הותאם לתקן ת\"י 5568 ברמה AA ·"));
  const w = read("src/components/AccessibilityWidget.astro");
  for (const f of ["contrast", "large-text", "readable-font", "no-motion"]) assert.ok(w.includes(`data-a11y-action="${f}"`), f);
  assert.ok(!w.includes('data-a11y-action="highlight-links"'));
});

test("terms: no absolute at-rest / training / 90-day deletion promises", () => {
  const t = read("src/pages/terms.astro");
  assert.ok(!t.includes("(הצפנת SSL/TLS בתעבורה ובמנוחה)"));
  assert.ok(!t.includes("ואינם משמשים לאימון מודלי בינה מלאכותית ציבוריים"));
  assert.ok(!t.includes("נמחקים אוטומטית 90 יום אחרי מסירת השירות"));
});

test("consent 2026-11-21: qualified no-training wording, no 90/30 promise, photo consent archived by version", () => {
  const arch = read("src/content/consent-archive.ts");
  const live = /"2026-11-21": \{\s*aiNote:\s*"([^"]+)",\s*aiPrivacyDisclosure:\s*"([^"]+)"/.exec(arch);
  assert.ok(live, "2026-11-21 entry");
  for (const t of [live![1], live![2]]) {
    assert.ok(t.includes("אנחנו לא משתמשים במידע הזה לאימון מודלים") && t.includes("לפי הצהרות הספקים"));
    assert.ok(t.includes("בלי מועד מובטח") && !t.includes("90 יום") && !t.includes("30 יום"));
  }
  assert.ok(read("src/components/SelfHelpAck.astro").includes('data-ack-version="2026-11-21"'));
  // photo consent: live Hebrew text equals the archived live version; the old text is kept
  const ph = /"2026-11-21": "([^"]+)",\s*\};\s*export const LIVE_PHOTO_CONSENT_VERSION = "2026-11-21";/.exec(arch);
  assert.ok(ph && arch.includes('"until-2026-11-21": "אני מאשר/ת שימוש בתמונה לקורות החיים (נמחקת תוך 30 יום לאחר המסירה)."'));
  const cv = read("src/components/CvServicePage.astro");
  const cvFlat = cv.replace(/\s+/g, " ");
  const phEsc = ph![1].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  assert.ok(cvFlat.includes(ph![1]) && new RegExp(`data-i18n="photo_consent"[^>]*>\\s*${phEsc}\\s*</span>`).test(cvFlat), "CV form shows the archived live photo text");
  assert.ok(!cv.includes("נמחקת תוך 30 יום") && !read("src/data/cv-ui-ar.json").includes("נמחקת תוך 30 יום"));
  // the CV client script must import PRICES itself (ReferenceError on the live site, 21.11.2026)
  const script = cv.slice(cv.indexOf("<script>\r\n  import") >= 0 ? cv.indexOf("<script>\r\n  import") : cv.indexOf("<script>\n  import"));
  assert.ok(/import \{ PRICES \} from "\.\.\/config\/prices";/.test(script.slice(0, 1200)));
});

test("early deletion request: no promised date (he / ar); policy dated 11.12.2026", () => {
  const p = read("src/pages/privacy.astro");
  assert.ok(p.includes("ונבחן אותה, בלי מועד מובטח") && !p.includes("נטפל בבקשה תוך 30 יום") && !p.includes("ונמחק תוך 30 יום"));
  assert.ok(p.includes('const lastUpdated = "11 בדצמבר 2026";'));
  const ar = read("src/pages/ar/privacy.astro");
  assert.ok(ar.includes("وسندرس الطلب، دون موعد مضمون") && !ar.includes("خلال 30 يومًا"));
});

test("Arabic privacy summary shows the same update date as the Hebrew policy", () => {
  const he = /const lastUpdated = "(\d+) (בנובמבר|בדצמבר) (\d{4})";/.exec(read("src/pages/privacy.astro"));
  assert.ok(he, "Hebrew date in the expected form");
  const ar = /data-last-updated>آخر تحديث: (\d+) (نوفمبر|ديسمبر) (\d{4})/.exec(read("src/pages/ar/privacy.astro"));
  assert.ok(ar, "Arabic date shown");
  assert.deepEqual([ar![1], ar![3]], [he![1], he![3]]);
});

test("CV-custom: the opening screen has no Hebrew-only text in en / ar (lead, language labels)", () => {
  const cv = read("src/components/CvServicePage.astro");
  // 19.12.2026: the "קריירה / התאמה למשרה" kicker was a second trail under the breadcrumb and is gone.
  assert.ok(!cv.includes('data-i18n="kicker"'));
  for (const k of ["lang_doc_label", "lang_sync_note"]) {
    assert.ok(cv.includes(`data-i18n="${k}"`), `element carries data-i18n="${k}"`);
    assert.ok(new RegExp(`\\s+${k}:\\s*\\[\\s*"[^"]+",\\s*"[^"]+",\\s*"[^"]+",?\\s*\\]`).test(cv), `${k}: he / en / ar`);
  }
  assert.ok(cv.includes('<p id="cv-page-lead" class="cvc-lead">'));
  assert.ok(cv.includes('arabicTranslations["cv-page-lead"] = arabicTranslations["cv-page-desc"];') && cv.includes('englishTranslations["cv-page-lead"] = englishTranslations["cv-page-desc"];'));
});
