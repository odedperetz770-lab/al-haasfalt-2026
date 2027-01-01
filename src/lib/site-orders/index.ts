/**
 * Website orders: the client's API, Oded's screen and the daily job (28.12.2026).
 *
 * worker.ts needs two lines (see docs/site-orders/INTEGRATION.md):
 *   const site = await handleSiteOrders(request, env, deps); if (site) return site;
 *   await runSiteOrdersDaily(env, deps);            // from the daily cron
 * `deps.send` is the site's own mail sender, passed in so this folder has no address or key of its own.
 */
import { isAdminAuthorized } from "../admin-session.ts";
import { checkRateLimit, clientIp, RATE_LIMIT_MESSAGE } from "../rate-limit-d1.ts";
import { ADDONS, isDemoId, orderTotal, prepaid, pulses } from "../../data/business-website.ts";
import { cleanAnswers, CONSENT_VERSION, domainIdeas, dueNudge, pulseOf, PAYMENT_FOR, recommendStyles, STAGES, waitsForClient, type StageEvent } from "../../data/site-order.ts";
import { invoice4uReady, invoice4uReference } from "../invoice4u.ts";
import type { GenerateEnv } from "../ai-generate.ts";
import { cleanTexts, domainStatus, draftTexts, suggest, suggestSearches } from "./ai.ts";
import { deleteUnpaidOrder, unpaidSince, advance, byId, byToken, createOrder, ensureTables, fileById, listFiles, listOrders, listPayments, logEvent, savePatch, spendAi, type Db, type OrderRow } from "./db.ts";
import { clientMail, odedMail, type ClientMail } from "./emails.ts";
import { finishFile, putPart, removeAllFiles, removeFile, startFile, type Bucket, type Out } from "./files.ts";
import { activeProvider, amountOf, isPrepaid, METHODS, openPayment, paymentsOn, refundOf, setPayments, settle, settleByHand, type Method, type PaymentEnv } from "./payments.ts";
import { adminDetail, adminList } from "./admin.ts";

export interface SiteOrdersEnv extends GenerateEnv, PaymentEnv {
  DB: Db;
  EVIDENCE_FILES: Bucket;
}
export interface Deps {
  /** to = the client's address, or "oded" for the site owner's own alert inbox. */
  send(mail: { to: string; subject: string; html: string }): Promise<unknown>;
  now?: () => Date;
}

const AI_USES = 6;
const API = "/api/site-orders";
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
const fail = (error: string, status = 400) => json({ ok: false, error }, status);
const out = <T>(r: Out<T>) => (r.ok ? json({ ok: true, ...(typeof r.value === "object" ? r.value : {}) }) : fail(r.error, r.status));
const line = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max) : "");
const httpsUrl = (v: unknown) => {
  try {
    const u = new URL(String(v));
    return u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
};

export async function handleSiteOrders(request: Request, env: SiteOrdersEnv, deps: Deps): Promise<Response | null> {
  const url = new URL(request.url);
  const admin = url.pathname === "/admin/site-orders" || url.pathname.startsWith("/admin/site-orders/");
  if (!admin && url.pathname !== API && !url.pathname.startsWith(`${API}/`)) return null;
  if (!env.DB) return fail("השירות לא זמין כרגע.", 503);
  // Every change comes from our own pages, except the clearing company's notice, whose content is never trusted.
  if (request.method !== "GET" && url.pathname !== `${API}/callback` && request.headers.get("Origin") !== url.origin) return fail("בקשה לא מורשית.", 403);
  await ensureTables(env.DB);
  const now = (deps.now?.() ?? new Date()).toISOString();
  const ctx: Ctx = { env, deps, db: env.DB, origin: url.origin, host: url.hostname, now, on: await paymentsOn(env.DB) };
  try {
    return admin ? await adminRoute(request, url, ctx) : await clientRoute(request, url, ctx);
  } catch (e) {
    console.error("[site-orders]", e instanceof Error ? e.stack : e);
    return fail("משהו השתבש אצלנו. מה שכבר נשמר לא הלך לאיבוד. נסו שוב בעוד רגע.", 500);
  }
}

interface Ctx {
  env: SiteOrdersEnv;
  deps: Deps;
  db: Db;
  origin: string;
  host: string;
  now: string;
  /** The payment switch, as it stood when this request came in. */
  on: boolean;
}

/** A mail that fails must never undo a payment or a stage: it is logged on the order, where Oded sees it. */
async function mailClient(c: Ctx, order: OrderRow, kind: ClientMail): Promise<void> {
  try {
    await c.deps.send({ to: order.email, ...clientMail(kind, order, c.origin, { paymentsOpen: !!activeProvider(c.env, c.host, c.on) }) });
  } catch (e) {
    await logEvent(c.db, order.id, "system", "מייל ללקוח לא נשלח", `${kind}: ${e instanceof Error ? e.message : e}`, c.now);
  }
}
async function mailOded(c: Ctx, order: OrderRow, title: string, lines: string[] = []): Promise<void> {
  try {
    await c.deps.send({ to: "oded", ...odedMail(title, order, lines, c.origin) });
  } catch (e) {
    await logEvent(c.db, order.id, "system", "התראה לעודד לא נשלחה", `${title}: ${e instanceof Error ? e.message : e}`, c.now);
  }
}

/** One road for the return page, the clearing company's notice and the daily check. Safe to call again and again. */
async function finishPayment(c: Ctx, order: OrderRow, paymentId: string): Promise<"ok" | "unknown" | "not_paid" | "mismatch" | "already" | "twice"> {
  const provider = activeProvider(c.env, c.host, true);
  if (!provider) return "not_paid";
  const r = await settle(c.db, provider, order, paymentId, c.now);
  if (r.ok) {
    await afterPayment(c, r.order, r.payment.pulse);
    return "ok";
  }
  if (r.reason === "mismatch") await mailOded(c, order, "סכום ששולם לא תואם, צריך לבדוק");
  if (r.reason === "twice") await mailOded(c, order, "התקבל תשלום כפול, צריך להחזיר אותו");
  return r.reason;
}

const PAID_MAIL: ClientMail[] = ["paid1", "paid2", "paid3"];
async function afterPayment(c: Ctx, order: OrderRow, pulse: number): Promise<void> {
  await mailClient(c, order, PAID_MAIL[pulse]);
  await mailOded(c, order, isPrepaid(order) ? "תשלום מלא מראש התקבל" : `תשלום ${pulse + 1} מתוך 3 התקבל`, [`${amountOf(order, pulse)} ₪`, ...(pulse === 0 ? [`להתקשר לשיחת היכרות: ${order.phone}`] : []), `עכשיו: ${STAGES[order.stage].title}`]);
}

/* ---------- client ---------- */
async function clientRoute(request: Request, url: URL, c: Ctx): Promise<Response> {
  const path = url.pathname.slice(API.length) || "/";
  const body = async () => ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const ip = clientIp(request);

  if (request.method === "POST" && path === "/suggest") {
    if ((await checkRateLimit(c.db as any, `site-suggest:${ip}`, 12, 3600)).limited) return fail(RATE_LIMIT_MESSAGE, 429);
    const b = await body();
    const a = cleanAnswers(b);
    if (a.what.length < 3) return fail("כתבו במשפט מה העסק עושה.");
    if (b.only === "searches") return json({ ok: true, searches: await suggestSearches(c.env, a) });
    const ai = await suggest(c.env, a);
    const ideas = domainIdeas(line(b.english, 40) || ai?.english || "", ai?.extra ?? []);
    const domains = await Promise.all(ideas.map(async (name) => ({ name, status: await domainStatus(name) })));
    return json({ ok: true, styles: recommendStyles(a, ai?.style), field: ai?.field ?? "", headline: ai?.headline ?? "", english: ai?.english ?? "", domains: domains.filter((d) => d.status !== "taken") });
  }

  if (request.method === "POST" && path === "/") {
    if ((await checkRateLimit(c.db as any, `site-order:${ip}`, 5, 3600)).limited) return fail(RATE_LIMIT_MESSAGE, 429);
    const b = await body();
    const answers = cleanAnswers(b.answers as Record<string, unknown>);
    const name = line(b.name, 80);
    const email = line(b.email, 120).toLowerCase();
    const phone = line(b.phone, 20);
    if (answers.what.length < 3 || !answers.bizName) return fail("חסרים שם העסק ומה הוא עושה.");
    if (name.length < 2) return fail("חסר שם מלא.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail("כתובת המייל לא תקינה.");
    if (!/^[+\d][\d\s-]{7,18}$/.test(phone)) return fail("מספר הטלפון לא תקין.");
    if (!isDemoId(b.style as string)) return fail("בחרו סגנון.");
    if (b.consent !== true) return fail("צריך לאשר את תנאי ההזמנה.");
    const addons = ADDONS.map((a) => a.id).filter((id) => (id === "domain" ? answers.ownDomain : Array.isArray(b.addons) && b.addons.includes(id)));
    const full = b.plan === "full";
    const total = full ? prepaid(orderTotal(addons)) : orderTotal(addons);
    const order = await createOrder(c.db, { name, email, phone, answers, style: b.style as string, addons, total, payAmounts: full ? [total, 0, 0] : pulses(total), consent: `${CONSENT_VERSION} ${c.now}` }, c.now);
    await mailClient(c, order, "order");
    await mailOded(c, order, "הזמנת אתר חדשה", [answers.what, ...(answers.wish ? [`במילים שלו: ${answers.wish}`] : []), `סה״כ ${total} ₪${full ? ", תשלום מלא מראש בהנחה" : ""}`]);
    return json({ ok: true, token: order.token });
  }

  if (request.method === "POST" && path === "/callback") {
    const id = await invoice4uReference(request);
    const row = /^[0-9a-f-]{36}$/.test(id) ? await c.db.prepare(`SELECT order_id FROM site_order_payments WHERE id = ?`).bind(id).first<{ order_id: string }>() : null;
    if (!row) return fail("לא נמצא.", 404);
    await finishPayment(c, (await byId(c.db, row.order_id))!, id);
    return json({ ok: true });
  }

  const token = (request.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const order = /^[0-9a-f]{64}$/.test(token) ? await byToken(c.db, token) : null;
  if (!order) return fail("הקישור לא תקין. כדאי לפתוח אותו שוב מהמייל האחרון שקיבלת.", 404);
  const stage = STAGES[order.stage];
  const provider = activeProvider(c.env, c.host, c.on);

  if (request.method === "GET" && path === "/project") return json({ ok: true, project: await projectView(c, order) });

  if (path === "/pay" && request.method === "POST") {
    if (pulseOf(order.stage) === null) return fail("אין כרגע תשלום פתוח.", 409);
    const b = await body();
    const method = b.method as Method;
    if (!METHODS.some((m) => m.id === method)) return fail("בחרו אמצעי תשלום.");
    // Every stage is approved separately, in the client's own click, before its payment.
    if (b.agree !== true) return fail("צריך לאשר את השלב לפני התשלום.");
    const pulse = pulseOf(order.stage)!;
    await logEvent(c.db, order.id, "client", `אישר את שלב ${pulse + 1} ואת תנאיו`, `${isPrepaid(order) ? `תשלום מלא מראש. ${PAYMENT_FOR.map((x) => x.buys).join(" ")}` : PAYMENT_FOR[pulse].buys} ${amountOf(order, pulse)} ₪. תנאים מיום ${CONSENT_VERSION}`, c.now);
    if (!provider) return json({ ok: true, closed: true });
    const redirect = await openPayment(c.db, provider, order, method, { back: (id) => `${c.origin}/services/business-website/project/?paid=${id}`, callback: `${c.origin}${API}/callback` }, c.now);
    return redirect ? json({ ok: true, redirect }) : fail("אמצעי התשלום הזה לא זמין כרגע.", 409);
  }
  if (path === "/paid" && request.method === "POST") {
    if (!provider) return fail("אין כרגע תשלום פתוח.", 409);
    const why = await finishPayment(c, order, line((await body()).id, 40));
    if (why === "unknown") return fail("התשלום לא נמצא.", 404);
    // The clearing company may confirm a few seconds late, so nobody is told "you were not charged" as a fact.
    if (why === "not_paid") return json({ ok: true, waiting: true, project: await projectView(c, order) });
    return json({ ok: true, project: await projectView(c, (await byId(c.db, order.id))!) });
  }

  if (path === "/stop" && request.method === "POST") {
    if ((await body()).sure !== true) return fail("צריך לאשר את העצירה.");
    const moved = await stopOrder(c, order, "client");
    if (!moved && order.stage !== "stopped") return fail("אי אפשר לעצור אחרי שהאתר עלה לאוויר.", 409);
    return json({ ok: true, project: await projectView(c, (await byId(c.db, order.id))!) });
  }

  if (path.startsWith("/file") || path === "/texts" || path === "/materials") {
    if (stage.client !== "materials") return fail("החומרים כבר נשלחו. להוספה כותבים לנו בהערות.", 409);
    const id = line(url.searchParams.get("id"), 40);
    if (path === "/file" && request.method === "POST") return out(await startFile(c.db, c.env.EVIDENCE_FILES, order, await body(), c.now));
    if (path === "/file" && request.method === "PUT") return out(await putPart(c.db, c.env.EVIDENCE_FILES, order, id, Number(url.searchParams.get("n")), await request.arrayBuffer()));
    if (path === "/file/done" && request.method === "POST") return out(await finishFile(c.db, c.env.EVIDENCE_FILES, order, id));
    if (path === "/file" && request.method === "DELETE") {
      await removeFile(c.db, c.env.EVIDENCE_FILES, order, id);
      return json({ ok: true });
    }
    if (path === "/texts" && request.method === "POST") {
      if (!(await spendAi(c.db, order.id, AI_USES))) return fail("נוצלו כל ההצעות להזמנה הזו. אפשר לערוך את הטקסט ידנית, ואנחנו נלטש אותו.", 429);
      const answers = JSON.parse(order.answers);
      const texts = await draftTexts(c.env, { ...answers, special: (order.texts && JSON.parse(order.texts).special) || answers.special });
      return texts ? json({ ok: true, texts }) : fail("לא הצלחנו להציע טקסט כרגע. אפשר לכתוב כמה מילים, ואנחנו ננסח.", 503);
    }
    if (path === "/texts" && request.method === "PUT") {
      await savePatch(c.db, order.id, { texts: JSON.stringify(await textsFrom(await body())) }, c.now);
      return json({ ok: true });
    }
    if (path === "/materials" && request.method === "POST") {
      const b = await body();
      const files = await listFiles(c.db, order.id);
      if (files.some((f) => !f.done)) return fail("יש קובץ שעוד עולה. חכו שיסיים, או מחקו אותו.", 409);
      const texts = await textsFrom(b);
      if (!texts.phone) return fail("חסר מספר הטלפון שיופיע באתר.");
      if (texts.reviews.trim() && !texts.reviewsOk) return fail("צריך לאשר שההמלצות אמיתיות ושיש הסכמה לפרסם אותן.");
      if (files.length && !texts.rightsOk) return fail("צריך לאשר שמותר לך להשתמש בתמונות.");
      const moved = await advance(c.db, order, "materials_sent", c.now, { texts: JSON.stringify(texts) });
      if (moved) {
        await logEvent(c.db, order.id, "client", "החומרים נשלחו", `${files.length} קבצים`, c.now);
        await mailClient(c, moved, "materials_in");
        await mailOded(c, moved, "החומרים הגיעו, אפשר להתחיל בסקיצה", [`${files.length} קבצים`]);
      }
      return json({ ok: true, project: await projectView(c, (await byId(c.db, order.id))!) });
    }
  }

  if ((path === "/notes" || path === "/approve") && request.method === "POST") {
    if (stage.client !== "review") return fail("אין כרגע גרסה שמחכה לתשובה שלך.", 409);
    const isSketch = order.stage === "sketch_review";
    if (path === "/notes") {
      const notes = String((await body()).notes ?? "").trim().slice(0, 4000);
      if (notes.length < 3) return fail("כתבו מה לתקן.");
      const round = (isSketch ? order.sketch_rounds : order.full_rounds) + 1;
      const moved = await advance(c.db, order, "notes", c.now, isSketch ? { sketch_rounds: round, note: null } : { full_rounds: round, note: null });
      if (moved) {
        await logEvent(c.db, order.id, "client", `הערות ל${isSketch ? "סקיצה" : "אתר המלא"}, סבב ${round}`, notes, c.now);
        await mailClient(c, moved, "notes_in");
        await mailOded(c, moved, "הלקוח שלח הערות", [notes, ...(round > 1 ? ["זה מעבר לסבב הכלול במחיר."] : [])]);
      }
    } else {
      const moved = await advance(c.db, order, "approve", c.now, { note: null });
      if (moved) {
        await logEvent(c.db, order.id, "client", isSketch ? "הסקיצה אושרה" : "האתר המלא אושר", null, c.now);
        // Paid in advance: the approval itself opens the next stage.
        const on = isPrepaid(moved) ? await advance(c.db, moved, "paid", c.now) : null;
        if (on) {
          await mailClient(c, on, isSketch ? "paid2" : "paid3");
          await mailOded(c, on, isSketch ? "הסקיצה אושרה, אפשר לבנות" : "האתר אושר, אפשר להעלות", ["הכול שולם מראש."]);
          return json({ ok: true, project: await projectView(c, on) });
        }
        await mailClient(c, moved, isSketch ? "pay2" : "pay3");
        await mailOded(c, moved, isSketch ? "הסקיצה אושרה" : "האתר המלא אושר", provider ? [] : ["התשלום המקוון סגור. צריך לשלוח ללקוח דרך לשלם."]);
      }
    }
    return json({ ok: true, project: await projectView(c, (await byId(c.db, order.id))!) });
  }
  return fail("לא נמצא.", 404);
}

async function stopOrder(c: Ctx, order: OrderRow, who: "client" | "oded"): Promise<OrderRow | null> {
  const due = refundOf(order);
  const moved = await advance(c.db, order, "stop", c.now, { refund_due: due });
  if (!moved) return null;
  await logEvent(c.db, order.id, who, "הפרויקט נעצר", due ? `להחזיר ללקוח ${due} ₪` : "בלי החזר, ובלי תשלום נוסף", c.now);
  await mailClient(c, moved, "stopped");
  if (who === "client") await mailOded(c, moved, due ? `הלקוח עצר, להחזיר ${due} ₪` : "הלקוח עצר את הפרויקט", due ? ["ההחזר לא יוצא לבד. מחזירים דרך חברת הסליקה או בביט, ומסמנים בהזמנה."] : []);
  return moved;
}

async function textsFrom(b: Record<string, unknown>) {
  return {
    ...cleanTexts(b),
    phone: line(b.phone, 40),
    hours: String(b.hours ?? "").trim().slice(0, 400),
    links: String(b.links ?? "").trim().slice(0, 600),
    reviews: String(b.reviews ?? "").trim().slice(0, 6000),
    reviewsOk: b.reviewsOk === true,
    rightsOk: b.rightsOk === true,
    special: String(b.special ?? "").trim().slice(0, 3000),
    bigFiles: String(b.bigFiles ?? "").trim().slice(0, 1500),
    more: String(b.more ?? "").trim().slice(0, 3000),
  };
}

async function projectView(c: Ctx, o: OrderRow) {
  const provider = activeProvider(c.env, c.host, c.on);
  const files = await listFiles(c.db, o.id);
  const pays = await listPayments(c.db, o.id);
  const pulse = pulseOf(o.stage);
  return {
    id: o.id,
    name: o.name,
    stage: o.stage,
    title: STAGES[o.stage].title,
    view: STAGES[o.stage].client,
    answers: JSON.parse(o.answers),
    style: o.style,
    total: o.total,
    amounts: JSON.parse(o.pay_amounts) as number[],
    paid: pays.filter((p) => p.status === "PAID").map((p) => p.pulse),
    due: pulse === null ? null : { pulse, amount: amountOf(o, pulse) },
    payments: provider ? (provider.id === "simulation" ? "simulation" : "open") : "closed",
    methods: provider ? provider.methods : METHODS.map((m) => m.id),
    texts: o.texts ? JSON.parse(o.texts) : null,
    files: files.map((f) => ({ id: f.id, name: f.name, kind: f.kind, size: f.size, done: !!f.done })),
    url: o.stage.startsWith("full") || o.stage === "pay3" || o.stage === "launch" ? o.full_url : o.sketch_url,
    refund: STAGES[o.stage].client === "done" ? o.refund_due : refundOf(o),
    prepaid: isPrepaid(o),
    refunded: !!o.refunded_at,
    canStop: STAGES[o.stage].client !== "done",
    liveUrl: o.live_url,
    note: o.note,
    round: o.stage === "sketch_review" ? o.sketch_rounds : o.full_rounds,
    aiLeft: Math.max(0, AI_USES - o.ai_uses),
  };
}

/* ---------- Oded ---------- */
async function adminRoute(request: Request, url: URL, c: Ctx): Promise<Response> {
  if (!(await isAdminAuthorized(c.db as any, request))) return Response.redirect(`${c.origin}/admin/login?next=${encodeURIComponent(url.pathname + url.search)}`, 302);
  const html = (body: string, status = 200) => new Response(body, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
  const id = line(url.searchParams.get("id"), 20);
  if (request.method === "GET" && url.pathname === "/admin/site-orders/file") {
    const f = await fileById(c.db, id, line(url.searchParams.get("file"), 40));
    const obj = f?.done ? await c.env.EVIDENCE_FILES.get(f.r2_key) : null;
    if (!f || !obj?.body) return fail("הקובץ לא נמצא.", 404);
    return new Response(obj.body, { headers: { "Content-Type": "application/octet-stream", "Content-Length": String(obj.size), "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(f.name)}`, "Cache-Control": "no-store" } });
  }
  if (request.method === "GET") {
    if (!id) return html(adminList(await listOrders(c.db), { on: c.on, ready: invoice4uReady(c.env), live: c.env.I4U_ENV === "live" }));
    const order = await byId(c.db, id);
    return order ? html(await adminDetail(c.db, order, c.origin, url.searchParams.get("msg"))) : html("לא נמצא", 404);
  }
  const form = await request.formData();
  if (form.get("act") === "switch") {
    await setPayments(c.db, form.get("to") === "on" && form.get("sure") === "1");
    return Response.redirect(`${c.origin}/admin/site-orders`, 303);
  }
  const order = await byId(c.db, id);
  if (!order) return html("לא נמצא", 404);
  const back = (msg: string) => Response.redirect(`${c.origin}/admin/site-orders?id=${order.id}&msg=${encodeURIComponent(msg)}`, 303);
  const move = (event: StageEvent, patch = {}) => advance(c.db, order, event, c.now, patch);
  const act = String(form.get("act"));
  if (act === "show") {
    const link = httpsUrl(form.get("url"));
    if (!link) return back("צריך קישור מלא שמתחיל ב-https");
    const sketch = order.stage.startsWith("sketch");
    const moved = await move("show", { [sketch ? "sketch_url" : "full_url"]: link, note: String(form.get("note") ?? "").trim().slice(0, 1500) || null });
    if (!moved) return back("אי אפשר לשלוח בשלב הזה");
    await logEvent(c.db, order.id, "oded", sketch ? "סקיצה נשלחה ללקוח" : "האתר המלא נשלח ללקוח", link, c.now);
    await mailClient(c, moved, sketch ? "sketch" : "full");
    return back("נשלח ללקוח במייל");
  }
  if (act === "live") {
    const link = httpsUrl(form.get("url"));
    if (!link) return back("צריך את כתובת האתר, מתחילה ב-https");
    const moved = await move("live", { live_url: link, live_at: c.now });
    if (!moved) return back("אי אפשר בשלב הזה");
    await logEvent(c.db, order.id, "oded", "האתר עלה לאוויר", link, c.now);
    await mailClient(c, moved, "live");
    return back("הלקוח קיבל מייל שהאתר באוויר");
  }
  if (act === "paid") {
    if (form.get("sure") !== "1") return back("צריך לסמן שהכסף התקבל");
    const r = await settleByHand(c.db, order, Number(form.get("amount")), String(form.get("how") ?? ""), c.now);
    if (!r.ok) return back(r.reason === "mismatch" ? "הסכום לא תואם לתשלום שמחכה" : "אין תשלום שמחכה בשלב הזה");
    await afterPayment(c, r.order, r.payment.pulse);
    return back("התשלום נרשם, והלקוח קיבל מייל");
  }
  if (act === "stop") {
    if (form.get("sure") !== "1") return back("צריך לסמן אישור לעצירה");
    return back((await stopOrder(c, order, "oded")) ? "הפרויקט נעצר" : "אי אפשר לעצור בשלב הזה");
  }
  if (act === "start" && order.stage === "full_work" && !order.build_started_at) {
    await savePatch(c.db, order.id, { build_started_at: c.now }, c.now);
    await logEvent(c.db, order.id, "oded", "הבנייה התחילה", "מכאן התשלום השני לא מוחזר", c.now);
    return back("נרשם שהבנייה התחילה");
  }
  if (act === "refunded" && order.refund_due && !order.refunded_at) {
    if (form.get("sure") !== "1") return back("צריך לסמן שהכסף הוחזר");
    await savePatch(c.db, order.id, { refunded_at: c.now }, c.now);
    await logEvent(c.db, order.id, "oded", `הוחזרו ${order.refund_due} ₪`, line(form.get("how"), 80) || null, c.now);
    return back("ההחזר נרשם");
  }
  return back("פעולה לא מוכרת");
}

/* ---------- once a day ---------- */
const DAY = 86_400_000;
export async function runSiteOrdersDaily(env: SiteOrdersEnv, deps: Deps, origin = "https://al-haasfalt.com"): Promise<{ reminded: number; held: number; purged: number; deleted: number }> {
  await ensureTables(env.DB);
  const at = deps.now?.() ?? new Date();
  const c: Ctx = { env, deps, db: env.DB, origin, host: new URL(origin).hostname, now: at.toISOString(), on: await paymentsOn(env.DB) };
  const done = { reminded: 0, held: 0, purged: 0, deleted: 0 };
  const open = !!activeProvider(env, c.host, c.on);
  // Paid, but the notice never came and the tab was closed: found here.
  const lost = await c.db.prepare(`SELECT id, order_id FROM site_order_payments WHERE status = 'OPEN' AND provider LIKE 'invoice4u:%' AND created_at > ?`).bind(new Date(at.getTime() - 3 * DAY).toISOString()).all<{ id: string; order_id: string }>();
  for (const p of lost.results) await finishPayment(c, (await byId(c.db, p.order_id))!, p.id).catch((e) => console.error("[site-orders] check", e instanceof Error ? e.message : e));
  const { results } = await c.db.prepare(`SELECT * FROM site_orders WHERE files_purged_at IS NULL ORDER BY created_at LIMIT 500`).bind().all<OrderRow>();
  for (const o of results) {
    // Nobody is reminded to pay while there is no way to pay.
    if (waitsForClient(o.stage) && !o.on_hold && (open || pulseOf(o.stage) === null)) {
      const nudge = dueNudge(o.waiting_since, o.nudges, at.getTime());
      if (nudge) {
        const res = await c.db.prepare(`UPDATE site_orders SET nudges = nudges + 1, on_hold = ? WHERE id = ? AND stage = ? AND nudges = ?`).bind(nudge === "hold" ? 1 : 0, o.id, o.stage, o.nudges).run();
        if (res.meta?.changes) {
          await mailClient(c, o, nudge === "hold" ? "hold" : "remind");
          await logEvent(c.db, o.id, "system", nudge === "hold" ? "הפרויקט בהמתנה" : "תזכורת נשלחה", null, c.now);
          done[nudge === "hold" ? "held" : "reminded"]++;
        }
      }
    }
    // Source files: 90 days after the site went live or the project stopped.
    const ended = o.live_at ?? (o.stage === "stopped" ? o.waiting_since : null);
    if (ended && at.getTime() - Date.parse(ended) > 90 * DAY) {
      await removeAllFiles(c.db, env.EVIDENCE_FILES, o.id);
      await savePatch(c.db, o.id, { files_purged_at: c.now }, c.now);
      done.purged++;
    }
  }
  // An order nobody ever paid for: removed whole, 12 months after the last thing that happened in it (Oded, 1.1.2027).
  // Anything with a payment on it stays.
  for (const o of await unpaidSince(c.db, new Date(at.getTime() - 365 * DAY).toISOString())) {
    await removeAllFiles(c.db, env.EVIDENCE_FILES, o.id);
    await deleteUnpaidOrder(c.db, o.id);
    done.deleted++;
  }
  return done;
}
