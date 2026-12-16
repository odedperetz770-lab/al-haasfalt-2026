// Shared journey driver: fills a service form with dummy data until the payment button shows, then STOPS.
// Safety: no non-GET request ever reaches the server. Expected intake POSTs are answered by a stub in
// the browser; any other POST, any payment/mail path and any external host is aborted and fails the test.
import { expect, test, type Page } from "@playwright/test";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { PRICES, type PriceId } from "../../src/config/prices.ts";

export interface Guard {
  /** Paths of the POSTs that were answered by a stub (never sent). */
  stubbed: string[];
  violations: string[];
  pageErrors: string[];
}

export interface Stub {
  path: RegExp;
  body?: Record<string, unknown>;
}

const PAYMENT_OR_MAIL = /paypal|stripe|tranzila|cardcom|meshulam|morning|greeninvoice|resend|sendgrid|mailchannels|mailgun/i;

export async function guard(page: Page, stubs: Stub[] = []): Promise<Guard> {
  const g: Guard = { stubbed: [], violations: [], pageErrors: [] };
  page.on("pageerror", (e) => g.pageErrors.push(String(e.message).slice(0, 200)));
  await page.context().route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const method = req.method();
    if (url.protocol === "data:" || url.protocol === "blob:") return route.continue();
    if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
      return route.fulfill({ status: 200, contentType: "text/css; charset=utf-8", body: "" });
    }
    if (url.hostname !== "127.0.0.1" && url.hostname !== "localhost") {
      g.violations.push(`external ${method} ${url.hostname}${url.pathname}`);
      return route.abort();
    }
    // PayPal config is held unanswered: the box stays in "loading" and no payment SDK is ever requested.
    if (url.pathname === "/api/paypal/config") return;
    const isGet = method === "GET" || method === "HEAD";
    if (!isGet) {
      const stub = stubs.find((s) => s.path.test(url.pathname));
      if (stub) {
        g.stubbed.push(url.pathname);
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(stub.body ?? {}) });
      }
      g.violations.push(`unexpected ${method} ${url.pathname}`);
      return route.abort();
    }
    if (url.pathname.startsWith("/api/payment") || url.pathname.startsWith("/api/paypal") || PAYMENT_OR_MAIL.test(url.pathname)) {
      g.violations.push(`payment/mail ${method} ${url.pathname}`);
      return route.abort();
    }
    return route.continue();
  });
  return g;
}

/** The usual answer of an intake endpoint, in every spelling the pages read. */
export function intake(path: RegExp, serviceId: PriceId, extra: Record<string, unknown> = {}): Stub[] {
  const id = "e2e-dummy-request";
  return [
    { path, body: { ok: true, success: true, requestId: id, serviceRequestId: id, request_id: id, id, serviceId, amount: PRICES[serviceId], ...extra } },
    { path: /^\/api\/payment\/quote$/, body: { ok: true, serviceId, amount: PRICES[serviceId] } },
  ];
}

export async function open(page: Page, path: string) {
  const res = await page.goto(path, { waitUntil: "load" });
  expect(res?.status(), `${path} status`).toBeLessThan(400);
  const dismiss = page.locator("#cookie-consent-dismiss");
  if (await dismiss.isVisible().catch(() => false)) await dismiss.click();
}

const STORY =
  "טקסט דמה לבדיקה אוטומטית. ביום 01/10/2026 הזמנתי שירות ושילמתי 5,000 ₪, והשירות לא סופק. פניתי פעמיים בכתב ולא קיבלתי תשובה. ".repeat(3);

let docx: Buffer | undefined;
async function dummyDocx(): Promise<Buffer> {
  if (docx) return docx;
  const lines = [
    "דנה בדיקה", "טלפון: 052-3456781 | test@example.com",
    "ניסיון תעסוקתי: סוכנת מכירות שטח בחברת דמה, 2019 עד 2024. ניהול תיק של 120 לקוחות באזור המרכז.",
    "פתיחת 25 נקודות מכירה חדשות ועמידה ביעד החודשי ב-11 מתוך 12 חודשים. גבייה, שירות ומשא ומתן.",
    "השכלה: קורס מכירות ושיווק, 2016. כישורים: CRM, Excel. שפות: עברית, אנגלית. רישיון נהיגה ב'.",
  ];
  const d = new Document({ sections: [{ children: lines.map((t) => new Paragraph({ bidirectional: true, children: [new TextRun({ text: t, rightToLeft: true })] })) }] });
  const made: Buffer = Buffer.from(await Packer.toBuffer(d));
  docx = made;
  return made;
}

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

/** Fills every visible, empty, enabled field of the current step. */
async function fillVisible(page: Page, values: Record<string, string>) {
  const fields = await page.evaluate(() => {
    document.querySelectorAll("[data-e2e]").forEach((e) => e.removeAttribute("data-e2e"));
    const out: { n: number; tag: string; type: string; key: string; id: string; name: string; value: string; checked: boolean; accept: string; required: boolean; options: string[] }[] = [];
    let n = 0;
    for (const el of document.querySelectorAll<HTMLInputElement>("main input, main textarea, main select")) {
      if (el.closest("[data-payment-widget], header, nav, footer, [data-cag-auth], #warning-check, [data-ats-dropzone], #cv-ats-dropzone")) continue;
      const type = el.tagName === "INPUT" ? el.type : el.tagName.toLowerCase();
      if (["hidden", "submit", "button", "reset"].includes(type) || (type === "search" && !el.id.endsWith("-q")) || el.disabled || el.readOnly) continue;
      // Custom-styled file/radio/checkbox inputs are invisible themselves: judge by their wrapper.
      const box = ["file", "radio", "checkbox"].includes(type) ? el.closest("label") ?? el.parentElement! : el;
      const r = box.getBoundingClientRect();
      if (!r.width || !r.height || getComputedStyle(box).visibility === "hidden") continue;
      el.setAttribute("data-e2e", String(++n));
      const label = el.labels?.[0]?.textContent ?? el.getAttribute("aria-label") ?? "";
      out.push({
        n, tag: el.tagName, type, id: el.id, name: el.name,
        key: `${el.id} ${el.name} ${el.placeholder ?? ""} ${label}`.toLowerCase(),
        value: el.value, checked: el.checked, accept: el.accept ?? "", required: el.required,
        options: el.tagName === "SELECT" ? Array.from((el as unknown as HTMLSelectElement).options).filter((o) => o.value && !o.disabled).map((o) => o.value) : [],
      });
    }
    return out;
  });

  const radios = new Set<string>();
  for (const f of fields) if (f.type === "radio" && f.checked) radios.add(f.name);

  for (const f of fields) {
    const el = page.locator(`[data-e2e="${f.n}"]`);
    const set = values[f.id] ?? values[f.name];
    // An earlier answer can hide a later field: never wait for one that is gone.
    const opts = { timeout: 3000 };
    try {
      if (f.type === "checkbox") {
        if (!f.checked && (f.required || /privacy|consent|agree|ack|declar|terms|confirm|אני|קראתי|מאשר|ידוע|הצהר|أوافق|أقر/.test(f.key))) {
          await el.scrollIntoViewIfNeeded(opts).catch(() => {});
          await el.click({ ...opts, force: true }).catch(() => {});
          if (!(await el.isChecked().catch(() => false))) {
            await el.evaluate((e: HTMLInputElement) => e.click()).catch(() => {});
          }
        }
      } else if (f.type === "radio") {
        if (!radios.has(f.name)) { await el.check({ ...opts, force: true }); radios.add(f.name); }
      } else if (f.type === "file") {
        if (f.value) continue;
        if (/docx|\.doc/.test(f.accept) || !f.accept) await el.setInputFiles({ name: "dummy.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: await dummyDocx() }, opts);
        else if (f.required) await el.setInputFiles({ name: "dummy.png", mimeType: "image/png", buffer: PNG }, opts);
      } else if (f.tag === "SELECT") {
        if (set !== undefined) await el.selectOption(set, opts);
        else if (!f.value && f.options.includes("1990") && /year|שנה|שנת/.test(f.key)) await el.selectOption("1990", opts);
        else if (!f.value && f.options.length) await el.selectOption(f.options[Math.min(1, f.options.length - 1)], opts);
      } else {
        if (set !== undefined) { await el.fill(set, opts); continue; }
        // Search comboboxes ("…-q") only accept a value picked from their list.
        const combo = f.id.endsWith("-q");
        if (f.value && !combo && !["range", "color"].includes(f.type)) continue;
        if (combo && f.value && (await page.locator(`[id="${f.id.slice(0, -2)}"]`).inputValue(opts).catch(() => "x"))) continue;
        await el.fill(combo ? "חיפה" : guess(f), opts);
        if (combo) {
          const option = page.locator("main [data-searchable-choice] button[data-value]:visible, main [role=option]:visible").first();
          if (await option.waitFor({ state: "visible", timeout: 2000 }).then(() => true, () => false)) await option.click(opts);
          else await el.press("Tab", opts);
        }
      }
    } catch (e) {
      if (!/Timeout|not visible|not attached|Malformed|not enabled/i.test(String(e))) throw e;
    }
  }

  // Explicit values go last: a date helper (year/month/day lists) may have rewritten the field.
  for (const [name, value] of Object.entries(values)) {
    await page.evaluate(([name, value]) => {
      const el = document.querySelector<HTMLInputElement>(`main [name="${name}"]`);
      if (!el || el.value === value) return;
      el.value = value;
      for (const type of ["input", "change"]) el.dispatchEvent(new Event(type, { bubbles: true }));
    }, [name, value] as const);
  }
}

function guess(f: { id: string; type: string; key: string; tag: string }): string {
  const k = f.key;
  if (f.type === "email" || /e-?mail|אימייל|מייל|دوא|البريد/.test(k)) return "test@example.com";
  if (f.type === "date") return /birth|לידה|dob/.test(k) ? "1990-05-05" : "2026-10-01";
  if (f.type === "time") return "09:30";
  if (f.type === "month") return "2026-09";
  if (f.type === "datetime-local") return "2026-10-01T09:30";
  if (f.type === "url") return "https://example.com";
  if (f.tag === "TEXTAREA" && !/address|כתובת|عنوان/.test(f.id)) return STORY;
  if (/birth|לידה/.test(k)) return "05/05/1990";
  if (/dd\/mm|יי\/חח|date|תאריך|تاريخ/.test(k)) return "01/10/2026";
  if (f.type === "tel" || /phone|mobile|טלפון|נייד|هاتف/.test(k)) return "0523456781";
  if (/(^|[ _-])id([ _-]|$)|idnum|id_number|ת\.?ז|ת"ז|זהות|ח\.פ|هوية/.test(k)) return "123456782";
  if (/plate|רישוי|מספר רכב/.test(k)) return "12345678";
  if (f.type === "number" || /amount|salary|sum|fee|price|סכום|שכר|₪|مبلغ|שעות|ימים/.test(k)) return "5000";
  if (/city|עיר|ישוב|יישוב|court|בית משפט|مدينة|محكمة/.test(k)) return "חיפה";
  if (/address|כתובת|عنوان/.test(k)) return "רחוב הדמה 1, חיפה";
  if (/zip|מיקוד/.test(k)) return "3100001";
  if (/name|שם|اسم/.test(k)) return "דנה בדיקה";
  return "בדיקה אוטומטית";
}

/** The payment button of a visible payment box (inside an unlocked gate where there is one). */
const payButton = (page: Page) => page.locator("[data-payment-widget] [data-fallback-cta]:visible").first();

async function clickForward(page: Page, submit?: string): Promise<string> {
  return page.evaluate((submit) => {
    const visible = (el: Element) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden" && !(el as HTMLButtonElement).disabled;
    };
    const all = Array.from(document.querySelectorAll<HTMLElement>("main button, main [role=button], main input[type=submit], main a[data-svc-start]"))
      .filter((el) => visible(el) && !el.closest("[data-payment-widget], [data-cag-auth], header, nav, footer, #warning-check"));
    const text = (el: HTMLElement) => (el.textContent || (el as HTMLInputElement).value || "").replace(/\s+/g, " ").trim();
    const back = /למילוי פרטים|חזרה|הקודם|ניקוי|מחק|הסר|הוספ|הקלט|רוצה|السابق|رجوع|إضافة/;
    const pick =
      all.find((el) => el.matches("#ag-risk-continue")) ??
      all.find((el) => el.matches("[data-svc-start]")) ??
      all.find((el) => !back.test(text(el)) && (el.matches("[data-wizard-next], [data-next], .sc-next-btn, .wizard-next, [data-step-next]") || /^(המשך|הבא|ממשיכים|לסיכום|التالي|متابعة|المتابعة)/.test(text(el)))) ??
      (submit ? all.find((el) => el.matches(submit)) : undefined) ??
      all.find((el) => !back.test(text(el)) && el.matches("form button[type=submit], form input[type=submit], form button:not([type]), [id*=submit]"));
    if (!pick) return "";
    pick.scrollIntoView({ block: "center", behavior: "instant" });
    pick.click();
    return text(pick) || pick.id;
  }, submit ?? null);
}

/** What the page is complaining about, for a readable failure. */
async function diagnose(page: Page): Promise<string> {
  return page.evaluate(() => {
    const vis = (e: Element) => (e as HTMLElement).offsetParent !== null;
    const invalid = Array.from(document.querySelectorAll<HTMLInputElement>("main :is(input,select,textarea):invalid")).filter(vis).map((e) => e.id || e.name);
    const msgs = Array.from(document.querySelectorAll("main [role=status], main [role=alert], main [id*=status], main [id*=error], main .error")).filter(vis).map((e) => e.textContent!.replace(/\s+/g, " ").trim()).filter(Boolean);
    return `invalid=[${invalid.join(",")}] messages=[${msgs.slice(0, 5).join(" | ").slice(0, 400)}]`;
  });
}

export interface JourneyOptions {
  /** Values by field id or name, where the generic guess is not enough. */
  values?: Record<string, string>;
  /** CSS of the submit button, where it is not a form submit. */
  submit?: string;
  /** Extra work before each step (custom widgets). */
  before?: (page: Page) => Promise<void>;
  /** Entry-choice buttons (track, report type…), each clicked once as soon as it is on screen. */
  choices?: string[];
  /** The page builds the document in the browser and sells the download: no intake POST. The
   * preview must show this text before the payment button counts. */
  clientOnly?: string;
  /** The send that must happen before payment, where the page also posts previews. */
  intakePath?: RegExp;
}

export async function journeyToPayment(page: Page, g: Guard, serviceId: PriceId, opts: JourneyOptions = {}) {
  const clicks: string[] = [];
  const isIntake = () => g.stubbed.some((p) => (opts.intakePath ? opts.intakePath.test(p) : p !== "/api/payment/quote"));
  const choices = [...(opts.choices ?? [])];
  let preview = false;
  for (let step = 0; step < 16; step++) {
    if (opts.clientOnly) {
      preview ||= (await page.locator("#live-doc-preview-body").innerText()).includes(opts.clientOnly);
      if (preview && (await payButton(page).isVisible())) break;
    } else if (isIntake() && (await payButton(page).isVisible())) break;
    for (const selector of [...choices]) {
      const choice = page.locator(`${selector}:visible`).first();
      if (await choice.isVisible()) {
        await choice.click();
        choices.splice(choices.indexOf(selector), 1);
        await page.waitForTimeout(500);
      }
    }
    if (opts.before) await opts.before(page);
    if (!isIntake()) await fillVisible(page, opts.values ?? {});
    const clicked = await clickForward(page, opts.submit);
    clicks.push(clicked || "-");
    await page.waitForTimeout(clicked ? 700 : 1000);
    if (g.violations.length) break;
  }
  expect(g.violations, "blocked requests").toEqual([]);
  const where = `clicks=${clicks.join(" > ")} ${await diagnose(page)}`;
  if (opts.clientOnly) expect(preview, `the preview never showed the typed details. ${where}`).toBe(true);
  else expect(isIntake(), `the intake form was never sent. ${where}`).toBe(true);
  await expectPayButton(page, serviceId, where);
  expect(g.pageErrors, "page errors").toEqual([]);
}

/** Visible, with the list price displayed in its payment card. The test stops here: it is never clicked. */
export async function expectPayButton(page: Page, serviceId: PriceId, where = "") {
  const cta = payButton(page);
  await expect(cta, `payment button. ${where}`).toBeVisible();
  await page.waitForTimeout(250);
  await cta.scrollIntoViewIfNeeded().catch(() => {});
  const expectedPrice = `${PRICES[serviceId]} ₪`;
  const cardText = await cta.evaluate((el) => {
    let cur: HTMLElement | null = el.parentElement;
    while (cur && cur !== document.body) {
      if ((cur.innerText || "").includes("₪")) return cur.innerText;
      cur = cur.parentElement;
    }
    return document.body.innerText;
  });
  expect(
    cardText.includes(expectedPrice),
    `expected ${expectedPrice} in enclosing payment card (${cardText.trim().slice(0, 120)}). ${where}`,
  ).toBe(true);
  await test.info().attach("payment-button", { body: await page.screenshot(), contentType: "image/png" });
}

/**
 * Read-only phone check at 390px: nothing is filled or sent. No horizontal scroll, and the page's
 * primary button is on screen and at least 44px high.
 */
export async function mobileCheck(page: Page, path: string, primary?: string) {
  await page.setViewportSize({ width: 390, height: 844 });
  const g = await guard(page);
  await open(page, path);
  await page.waitForTimeout(600);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, "horizontal overflow (px)").toBeLessThanOrEqual(1);
  const selector = primary ?? "main [data-svc-start]:visible, main [data-sc-entry-start]:visible, main form button[type=submit]:visible, main [data-wizard-next]:visible, main .sc-next-btn:visible";
  const button = page.locator(selector).first();
  await expect(button, "primary button").toBeVisible();
  await button.scrollIntoViewIfNeeded();
  const box = await button.boundingBox();
  expect(Math.round(box!.height), `primary button height ("${(await button.innerText()).trim().slice(0, 40)}")`).toBeGreaterThanOrEqual(44);
  expect(g.violations, "blocked requests").toEqual([]);
  expect(g.pageErrors, "page errors").toEqual([]);
  await test.info().attach("mobile-390", { body: await page.screenshot(), contentType: "image/png" });
}
