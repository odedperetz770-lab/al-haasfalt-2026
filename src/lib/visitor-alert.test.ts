import { test } from "node:test";
import assert from "node:assert/strict";
import {
  VISITOR_ALERT_SUBJECT,
  VISITOR_ALERT_WINDOW_SEC,
  _resetVisitorAlertMemory,
  buildVisitorAlertEmail,
  detectDeviceType,
  extractCountry,
  isHumanVisitorRequest,
  maybeSendVisitorAlert,
} from "./visitor-alert.ts";
import { ODED_OPS_EMAIL } from "./ops-contacts.ts";

const CHROME_MOBILE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";
const CHROME_DESKTOP_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const IPAD_UA = "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/604.1";

test("filters out bots, Googlebot, curl, empty UA, prefetch, API/admin/assets, owner IP and admin cookie", () => {
  const cases: Array<[string, Request, string, string | undefined]> = [
    ["Googlebot", new Request("https://al-haasfalt.com/", { headers: { "User-Agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" } }), "/", undefined],
    ["curl", new Request("https://al-haasfalt.com/", { headers: { "User-Agent": "curl/8.4.0" } }), "/", undefined],
    ["empty UA", new Request("https://al-haasfalt.com/"), "/", undefined],
    ["prefetch", new Request("https://al-haasfalt.com/", { headers: { "User-Agent": CHROME_DESKTOP_UA, "Sec-Purpose": "prefetch" } }), "/", undefined],
    ["POST", new Request("https://al-haasfalt.com/", { method: "POST", headers: { "User-Agent": CHROME_DESKTOP_UA } }), "/", undefined],
    ["API path", new Request("https://al-haasfalt.com/api/prices", { headers: { "User-Agent": CHROME_DESKTOP_UA } }), "/api/prices", undefined],
    ["admin path", new Request("https://al-haasfalt.com/admin/login", { headers: { "User-Agent": CHROME_DESKTOP_UA } }), "/admin/login", undefined],
    ["static asset", new Request("https://al-haasfalt.com/images/logo.webp", { headers: { "User-Agent": CHROME_DESKTOP_UA } }), "/images/logo.webp", undefined],
    ["owner IP", new Request("https://al-haasfalt.com/", { headers: { "User-Agent": CHROME_DESKTOP_UA, "CF-Connecting-IP": "198.51.100.7" } }), "/", "198.51.100.7, 203.0.113.9"],
    ["admin cookie", new Request("https://al-haasfalt.com/", { headers: { "User-Agent": CHROME_DESKTOP_UA, Cookie: "alh_admin_session=abc123" } }), "/", undefined],
  ];
  for (const [label, req, path, excluded] of cases) {
    assert.equal(isHumanVisitorRequest(req, path, excluded), false, `${label} must be ignored`);
  }

  const humanReq = new Request("https://al-haasfalt.com/services/cv/", {
    headers: { "User-Agent": CHROME_MOBILE_UA, "CF-Connecting-IP": "203.0.113.42", "CF-IPCountry": "IL" },
  });
  assert.equal(isHumanVisitorRequest(humanReq, "/services/cv/", "198.51.100.7"), true, "human visitor allowed");
});

test("detects device type and country cleanly", () => {
  assert.equal(detectDeviceType(CHROME_MOBILE_UA), "נייד");
  assert.equal(detectDeviceType(IPAD_UA), "טאבלט");
  assert.equal(detectDeviceType(CHROME_DESKTOP_UA), "מחשב");

  const ilReq = new Request("https://al-haasfalt.com/", { headers: { "CF-IPCountry": "il" } });
  assert.equal(extractCountry(ilReq), "IL");
  const unknownReq = new Request("https://al-haasfalt.com/", { headers: { "CF-IPCountry": "XX" } });
  assert.equal(extractCountry(unknownReq), "לא ידוע");
});

test("email payload goes only to Oded, has subject 'מבקר באתר', strips query string, and never contains IP or UA", () => {
  const mail = buildVisitorAlertEmail({ page: "/services/cv/?utm_source=fb&email=secret@example.com", country: "IL", device: "נייד" });
  assert.equal(mail.to, ODED_OPS_EMAIL);
  assert.equal(mail.subject, VISITOR_ALERT_SUBJECT);
  assert.ok(mail.html.includes("/services/cv/"));
  assert.ok(mail.html.includes("IL"));
  assert.ok(mail.html.includes("נייד"));
  assert.ok(!mail.html.includes("utm_source"), "query string must be stripped");
  assert.ok(!mail.html.includes("secret@example.com"), "no personal data");
  assert.ok(!mail.html.includes("203.0.113"), "no IP");
});

test("enforces 1 email per 15 minutes cooldown without storing IP", async () => {
  _resetVisitorAlertMemory();
  const sent: Array<{ to: string; subject: string; html: string }> = [];
  const req = new Request("https://al-haasfalt.com/services/lectures/", {
    headers: { "User-Agent": CHROME_MOBILE_UA, "CF-Connecting-IP": "203.0.113.55", "CF-IPCountry": "IL" },
  });

  const t0 = 1_700_000_000_000;
  const r1 = await maybeSendVisitorAlert({
    request: req,
    pathname: "/services/lectures/",
    db: null,
    excludedIpsRaw: "198.51.100.7",
    sendEmail: async (m) => { sent.push(m); },
    nowMs: t0,
  });
  assert.equal(r1.sent, true);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, "odedperetz770@gmail.com");
  assert.equal(sent[0].subject, "מבקר באתר");
  assert.ok(!sent[0].html.includes("203.0.113.55"), "visitor IP must never appear in email");

  // 5 minutes later -> suppressed
  const r2 = await maybeSendVisitorAlert({
    request: req,
    pathname: "/services/cv/",
    db: null,
    excludedIpsRaw: "198.51.100.7",
    sendEmail: async (m) => { sent.push(m); },
    nowMs: t0 + 5 * 60 * 1000,
  });
  assert.equal(r2.sent, false);
  assert.equal(r2.reason, "cooldown");
  assert.equal(sent.length, 1);

  // 15 minutes + 1s later -> allowed again
  const r3 = await maybeSendVisitorAlert({
    request: req,
    pathname: "/services/cv/",
    db: null,
    excludedIpsRaw: "198.51.100.7",
    sendEmail: async (m) => { sent.push(m); },
    nowMs: t0 + (VISITOR_ALERT_WINDOW_SEC + 1) * 1000,
  });
  assert.equal(r3.sent, true);
  assert.equal(sent.length, 2);
});
