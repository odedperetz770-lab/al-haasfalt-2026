/**
 * Card and Bit in the site's pay box (28.12.2026). Shows only when the server says clearing is on for this service;
 * otherwise the box stays exactly as it was. The buyer pays on the clearing company's page and comes back here.
 * Card details are never typed on this site.
 */
import { deliveryPromise } from "../lib/delivery-promise";
interface Box {
  boxId: string;
  serviceId: string;
  needsRequest: boolean;
  hasRequest(): boolean;
  preflight(): boolean;
  open(): Promise<string>;
  confirm(orderId: string): Promise<void>;
  error(text: string): void;
  clearError(): void;
  ready(): void;
}
const KEY = "clearing-back";
const DONE = "clearing-done";
const LABEL: Record<string, string> = { card: "תשלום בכרטיס אשראי", bit: "תשלום בביט" };
const get = (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch {} };
const drop = (k: string) => { try { sessionStorage.removeItem(k); } catch {} };

export async function mountClearing(widget: HTMLElement) {
  const box = (widget as any).__clearing as Box | undefined;
  const slot = widget.querySelector<HTMLElement>("[data-clearing]");
  if (!box || !slot || slot.dataset.bound) return;
  slot.dataset.bound = "1";
  const done = get(DONE);
  if (done) {
    drop(DONE);
    try { const d = JSON.parse(done); panel("")(d.text, true, d.href); } catch {}
  }
  const back = new URLSearchParams(location.search).get("clearing");
  if (back && /^[A-Z0-9]{10,32}$/.test(back)) returned(box, back);

  const conf: any = await fetch(`/api/clearing/config?service=${encodeURIComponent(box.serviceId)}`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (!conf?.on) return;
  box.ready();

  const id = `clr-${box.boxId}`;
  const field = (name: string, label: string, type: string, auto: string) =>
    `<label for="${id}-${name}">${label}<input id="${id}-${name}" data-f="${name}" type="${type}" autocomplete="${auto}" ${type === "text" ? "" : 'dir="ltr"'} data-fx-skip></label>`;
  slot.innerHTML = `<div class="clr">${field("name", "שם מלא, לקבלה", "text", "name")}${field("phone", "טלפון נייד", "tel", "tel")}${field("email", "מייל", "email", "email")}
    <div class="clr-pay">${(conf.methods as string[]).map((m) => `<button type="button" data-m="${m}">${LABEL[m]}</button>`).join("")}</div>
    <p class="clr-safe">מקלידים את פרטי הכרטיס רק בעמוד המאובטח של חברת הסליקה. הם לא נשמרים באתר.</p>
    <p class="clr-or">או ב-PayPal:</p></div>`;
  slot.hidden = false;
  widget.dataset.clearingOn = "";
  const intro = widget.querySelector("[data-pay-intro]");
  if (intro) intro.textContent = "משלמים בכרטיס אשראי, בלי לפתוח חשבון.";
  const f = (n: string) => slot.querySelector<HTMLInputElement>(`[data-f="${n}"]`)!;

  // What the buyer already typed on this page is not asked twice.
  const known = () => {
    const from = (sel: string) => [...document.querySelectorAll<HTMLInputElement>(sel)].find((e) => !slot.contains(e) && e.value.trim())?.value.trim() ?? "";
    for (const [n, sel] of [["name", 'input[autocomplete="name"], input[name="fullName"], input[name="name"]'], ["phone", 'input[type="tel"]'], ["email", 'input[type="email"]']] as const)
      if (!f(n).value) f(n).value = get(`clr-${n}`) || from(sel);
  };
  known();
  slot.addEventListener("focusin", known, { once: true });

  let busy = false;
  slot.querySelectorAll<HTMLButtonElement>("[data-m]").forEach((b) =>
    b.addEventListener("click", async () => {
      if (busy || !box.preflight()) return;
      known();
      const [name, phone, email] = ["name", "phone", "email"].map((n) => f(n).value.trim());
      const bad = name.length < 2 ? ["name", "חסר שם מלא."] : !/^[+\d][\d\s-]{7,18}$/.test(phone) ? ["phone", "מספר הטלפון לא תקין."] : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? ["email", "כתובת המייל לא תקינה."] : null;
      if (bad) {
        box.error(bad[1]);
        return f(bad[0]).focus();
      }
      busy = true;
      const label = b.textContent;
      b.textContent = "עוברים לעמוד התשלום...";
      box.clearError();
      try {
        window.dispatchEvent(new CustomEvent("checkout:begin", { detail: { serviceId: box.serviceId, method: b.dataset.m } }));
        const orderId = await box.open();
        const r: any = await fetch("/api/clearing/open", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId, name, phone, email, method: b.dataset.m, back: decodeURI(location.pathname) }) }).then((x) => x.json());
        if (!r.ok) throw new Error(r.error);
        set("clr-name", name); set("clr-phone", phone); set("clr-email", email);
        set(KEY, JSON.stringify({ id: orderId, box: box.boxId }));
        location.href = r.url;
      } catch (e) {
        const text = (e as Error)?.message ?? "";
        box.error(/[א-ת]/.test(text) ? text : "לא הצלחנו לפתוח את עמוד התשלום, ולא חויבת. נסו שוב.");
        b.textContent = label;
        busy = false;
      }
    }),
  );
}

let handled = false;
async function returned(box: Box, id: string) {
  let mark: { id?: string; box?: string } = {};
  try { mark = JSON.parse(get(KEY) ?? "{}"); } catch {}
  const same = mark.id === id;
  // Another tab or app (Bit on a phone): this page does not know the order, the site's own order page does.
  if (same && mark.box !== box.boxId) return;
  if (handled) return;
  handled = true;
  history.replaceState(null, "", location.pathname);
  const say = panel("בודקים את התשלום מול חברת הסליקה...");
  let paid = false;
  for (let n = 0; n < 12 && !paid; n++) {
    if (n) await new Promise((r) => setTimeout(r, 2500));
    paid = await fetch(`/api/clearing/status?id=${id}`).then((r) => r.json()).then((r: any) => !!r.paid).catch(() => false);
  }
  if (!paid) return say("עוד לא קיבלנו אישור מחברת הסליקה. אם שילמת, לא משלמים שוב: ההזמנה תושלם לבד ותגיע במייל. אם יצאת לפני התשלום, אפשר לנסות שוב.", true);
  if (!same || (box.needsRequest && !box.hasRequest())) return location.replace(`/order/success?token=${id}`);
  drop(KEY);
  // The confirmation the box already knows, plus a line on top: the box itself may sit in a closed step of the page.
  document.addEventListener("payment:success", (e) => {
    const r = (e as CustomEvent).detail?.result;
    const text = `התשלום התקבל.${r?.orderNo ? ` מספר ההזמנה: ${r.orderNo}.` : ""} ${deliveryPromise(box.serviceId) ?? "פרטים נשלחים למייל."}`;
    const href = /^https:\/\/al-haasfalt\.com\/order\/[a-f0-9]{64}$/.test(r?.orderUrl ?? "") ? (r.orderUrl as string) : undefined;
    say(text, true, href);
    // Some services reload the page to show what was opened; the message survives that.
    set(DONE, JSON.stringify({ text, href }));
    setTimeout(() => drop(DONE), 4000);
  }, { once: true });
  if (document.readyState !== "complete") await new Promise((r) => addEventListener("load", r, { once: true }));
  await box.confirm(id);
}

function panel(first: string) {
  const el = document.createElement("div");
  el.className = "clr-panel";
  el.dir = "rtl";
  el.setAttribute("role", "status");
  const p = Object.assign(document.createElement("p"), { textContent: first });
  el.appendChild(p);
  document.body.appendChild(el);
  return (text: string, close = false, href?: string) => {
    p.textContent = text;
    el.querySelectorAll("a, button").forEach((x) => x.remove());
    if (href) el.appendChild(Object.assign(document.createElement("a"), { href, textContent: "למעקב אחרי ההזמנה" }));
    if (close) {
      const b = Object.assign(document.createElement("button"), { type: "button", textContent: "סגירה" });
      b.addEventListener("click", () => el.remove());
      el.appendChild(b);
    }
  };
}
