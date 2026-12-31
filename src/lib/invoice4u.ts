/**
 * Invoice4U hosted payment page (28.12.2026). Docs: invoice4u.gitbook.io/invoice4u-docs/clearing-payments.
 * Generic on purpose: any paid service of the site can use it. Card numbers never pass through here.
 *
 * I4U_API_KEY  the account's API key. Cloudflare secret only.
 * I4U_ENV      "live" = the real terminal. Anything else = the QA environment.
 * I4U_METHODS  "card" (default) or "card,bit". Add bit only after Invoice4U confirmed it on the terminal.
 * I4U_DOCS     "on" = Invoice4U issues the document. Oded is an exempt dealer (עוסק פטור), so it must be a receipt.
 */
export interface Invoice4uEnv {
  I4U_API_KEY?: string;
  I4U_ENV?: string;
  I4U_METHODS?: string;
  I4U_DOCS?: string;
}
const ILS = 1;
const base = (env: Invoice4uEnv) => `https://${env.I4U_ENV === "live" ? "api" : "apiqa"}.invoice4u.co.il/Services/ApiService.svc`;
export const invoice4uReady = (env: Invoice4uEnv) => /^[0-9a-f-]{32,36}$/i.test(env.I4U_API_KEY ?? "");
export const invoice4uMethods = (env: Invoice4uEnv): ("card" | "bit")[] => (/\bbit\b/.test(env.I4U_METHODS ?? "") ? ["card", "bit"] : ["card"]);

async function post(env: Invoice4uEnv, path: string, body: unknown, fetcher: typeof fetch): Promise<any> {
  const res = await fetcher(`${base(env)}/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`Invoice4U ${path}: HTTP ${res.status}`);
  const data = (await res.json()) as any;
  return data && typeof data === "object" && "d" in data ? data.d : data;
}
/** Error codes only: the answer echoes the request, key included, so it must never reach a log. */
const codes = (d: any) => (Array.isArray(d?.Errors) ? d.Errors.map((e: any) => `${e?.ID ?? "?"} ${String(e?.Error ?? "").slice(0, 60)}`) : []);

export interface CheckoutRequest {
  amount: number;
  description: string;
  reference: string;
  name: string;
  phone: string;
  email: string;
  returnUrl: string;
  callbackUrl: string;
  method: "card" | "bit";
}
export async function createInvoice4uCheckout(env: Invoice4uEnv, r: CheckoutRequest, fetcher: typeof fetch = fetch): Promise<{ url: string; traceId: string }> {
  const d = await post(env, "ProcessApiRequestV2", {
    request: {
      Invoice4UUserApiKey: env.I4U_API_KEY,
      Sum: r.amount,
      Currency: "NIS",
      Type: 1,
      FullName: r.name,
      Phone: r.phone,
      Email: r.email,
      Description: r.description,
      OrderIdClientUsage: r.reference,
      ReturnUrl: r.returnUrl,
      CallBackUrl: r.callbackUrl,
      IsQaMode: env.I4U_ENV !== "live",
      ...(r.method === "bit" ? { IsBitPayment: true } : {}),
      ...(env.I4U_DOCS === "on" ? { IsDocCreate: true, DocHeadline: r.description, TaxPercentage: 0, Language: 1 } : { IsDocCreate: false }),
    },
  }, fetcher);
  const problems = codes(d);
  if (problems.length) throw new Error(`Invoice4U: ${problems.join("; ")}`);
  const url = String(d?.ClearingRedirectUrl ?? "");
  // The docs: anything but an https address in this field is an error message.
  if (!/^https:\/\//i.test(url)) throw new Error("Invoice4U: no payment page");
  const info = Array.isArray(d?.OpenInfo) ? d.OpenInfo : [];
  const row = info.find((x: any) => (x?.Key ?? x?.key) === "ClearingTraceId");
  const traceId = String(row?.Value ?? row?.value ?? "");
  if (!traceId) throw new Error("Invoice4U: no trace id");
  return { url, traceId };
}

const wcf = (ms: number) => `/Date(${ms}+0000)/`;
export interface Charge {
  amount: number;
  currency: string;
  paymentId: string;
  /** Which document was issued for it. Its type is read from the document itself, never from this log. */
  documentId: string;
  documentCreated: boolean;
}
/**
 * Asks Invoice4U's own log whether this checkout was charged. The callback only says "look now";
 * what it claims is never used. Rows are matched by the trace id we got when the page was opened.
 */
export async function findInvoice4uCharge(env: Invoice4uEnv, q: { traceId: string; openedAt: string; now: number }, fetcher: typeof fetch = fetch): Promise<Charge | null> {
  const rows = await post(env, "GetClearingLogByParams", { searchParams: { FromDate: wcf(Date.parse(q.openedAt) - 3_600_000), ToDate: wcf(q.now + 3_600_000), IsSuccess: true }, token: env.I4U_API_KEY }, fetcher);
  const row = (Array.isArray(rows) ? rows : []).find((x: any) => x?.IsSuccess === true && String(x?.ClearingTraceId ?? "") === q.traceId);
  if (!row) return null;
  return { amount: Number(row.Amount), currency: row.Currency === ILS ? "ILS" : String(row.CurrencyName ?? row.Currency), paymentId: String(row.PaymentId ?? ""), documentId: String(row.DocId ?? ""), documentCreated: row.IsDocumentCreated === true };
}

export interface Invoice4uDocument {
  type: number;
  number: number;
  total: number;
}
const documentOf = (d: any): Invoice4uDocument | null => {
  const doc = { type: Number(d?.DocumentType), number: Number(d?.DocumentNumber), total: Number(d?.Total) };
  return doc.type > 0 && doc.number > 0 && Number.isFinite(doc.total) ? doc : null;
};
/** The document as Invoice4U registered it, or null when it is not registered yet. Reads only. */
export async function readInvoice4uDocument(env: Invoice4uEnv, c: Charge, q: { openedAt: string }, fetcher: typeof fetch = fetch): Promise<Invoice4uDocument | null> {
  if (/^[0-9a-f-]{36}$/i.test(c.documentId) && !/^[0-]+$/.test(c.documentId)) {
    const d = await post(env, "GetDocument", { docId: c.documentId, token: env.I4U_API_KEY }, fetcher);
    if (codes(d).length) throw new Error(`Invoice4U GetDocument: ${codes(d).join("; ")}`);
    return documentOf(d);
  }
  if (!c.documentCreated) return null;
  // The log says a document exists but not which one: look for this sum, created around the payment. Receipt first.
  const from = Date.parse(q.openedAt);
  for (const DocumentType of [2, 3, 1]) {
    const d = await post(env, "GetDocuments", { dr: { DocumentType, FromActualCreationDate: wcf(from - 3_600_000), ToActualCreationDate: wcf(from + 6 * 3_600_000), FromAmount: c.amount, ToAmount: c.amount, Limit: 5 }, token: env.I4U_API_KEY }, fetcher);
    if (codes(d).length) throw new Error(`Invoice4U GetDocuments: ${codes(d).join("; ")}`);
    const hit = (Array.isArray(d?.Response) ? d.Response : []).map(documentOf).find((x: Invoice4uDocument | null) => x && Math.abs(x.total - c.amount) <= 0.05);
    if (hit) return hit;
  }
  return null;
}

/** The callback is a form field "Data" with JSON. Only our own reference is read from it. */
export async function invoice4uReference(request: Request): Promise<string> {
  try {
    const data = JSON.parse(String((await request.formData()).get("Data") ?? "{}"));
    return String(data.OrderIdClientUsage ?? "").slice(0, 60);
  } catch {
    return "";
  }
}
