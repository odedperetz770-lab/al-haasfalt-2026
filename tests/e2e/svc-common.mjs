import { BASE, d1 } from "./harness.mjs";
// ---------- shared helpers ----------
let apiIp = 200;
export async function call(path, { method = "POST", json, form, raw, headers = {} } = {}) {
  const h = { "CF-Connecting-IP": `10.88.0.${(apiIp++ % 250) + 1}`, ...headers };
  let body;
  if (json !== undefined) { h["Content-Type"] = "application/json"; body = JSON.stringify(json); }
  else if (form) body = form;
  else if (raw !== undefined) { h["Content-Type"] = "application/json"; body = raw; }
  const t0 = Date.now();
  const res = await fetch(BASE + path, { method, headers: h, body });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch {}
  return { status: res.status, ct: res.headers.get("content-type") || "", text, data, ms: Date.now() - t0 };
}

/** Bad-input contract: 4xx, JSON, with an error field. Never 5xx / HTML. */
export async function badInput(checks, name, path, opts, { allow = [400, 401, 402, 404, 405, 413, 415, 422, 429] } = {}) {
  const r = await call(path, opts);
  const isJson = /json/.test(r.ct) && r.data && typeof r.data === "object";
  const hasErr = isJson && (r.data.error !== undefined || r.data.errors !== undefined || r.data.ok === false);
  const ok = allow.includes(r.status) && isJson && hasErr;
  checks.push({ name, ok, status: r.status, ms: r.ms, detail: ok ? "" : `status ${r.status}, content-type "${r.ct}", body ${r.text.slice(0, 100).replace(/\s+/g, " ")}` });
}

export function row(sql) { try { return d1(sql); } catch (e) { return [{ error: String(e).slice(0, 120) }]; } }

export const center = (l) => l.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" })).catch(() => {});
export async function fillSel(page, sel, value) { const l = page.locator(sel).first(); await center(l); try { await l.fill(String(value), { timeout: 15000 }); } catch (e) { throw new Error("fill " + sel + ": " + String(e.message).split(String.fromCharCode(10))[0]); } }
export async function tick(page, sel) {
  const l = page.locator(sel).first(); await center(l);
  for (let a = 0; a < 3; a++) {
    if (await l.isChecked().catch(() => false)) return;
    await l.click({ force: true, timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(250);
  }
  if (!(await l.isChecked().catch(() => false))) throw new Error("check " + sel + ": could not tick the box");
}
export function sideEffects(rec, label, sr) {
  rec.sideEffects = rec.sideEffects || [];
  rec.sideEffects.push({ label, ...sr });
}

export function finish(rec, chk, shot) {
  rec.finalScreen = shot;
  for (const p of chk.problems) rec.problems.push("final screen: " + p);
}

