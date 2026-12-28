// Real server-side PayPal verification. Closes the P0 documented in
// ASPHALT_CURRENT_STATUS_REPORT.md section E/G: payments were previously
// 100% client-side (ServicePaymentBox.astro calling the PayPal Buttons SDK
// directly in the browser), with nothing ever verified or persisted
// server-side - a client could show itself a fake "payment succeeded" UI
// without ever paying.
//
// The API host (live vs sandbox) follows the credentials - see authenticate().
// The browser SDK reads the same client ID + resolved mode from
// GET /api/paypal/config, so both sides always talk to one environment.

import { chargedOrder, rememberOrder } from "./clearing.ts";

export interface PayPalEnv {
  PAYPAL_CLIENT_ID?: string;
  PAYPAL_SECRET?: string;
  PAYPAL_CLIENT_SECRET?: string;
  PAYPAL_WEBHOOK_ID?: string;
  /** "live" or "sandbox" pins the environment. In production defaults to "live". */
  PAYPAL_MODE?: string;
  /**
   * LOCAL TESTS ONLY: a mock PayPal API on this machine (http://localhost or http://127.0.0.1).
   * Any other value is ignored, so it cannot redirect production traffic. Not set in production.
   */
  PAYPAL_API_BASE_OVERRIDE?: string;
}

/** The API host: the local mock only when PAYPAL_API_BASE_OVERRIDE is a localhost URL, else PayPal. */
export function paypalApiBase(env: PayPalEnv, mode: PayPalMode): string {
  const override = (env.PAYPAL_API_BASE_OVERRIDE ?? "").trim();
  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d{2,5})?$/.test(override) ? override : API_BASE[mode];
}

export type PayPalMode = "live" | "sandbox";

const API_BASE: Record<PayPalMode, string> = {
  live: "https://api-m.paypal.com",
  sandbox: "https://api-m.sandbox.paypal.com",
};

let cached: { key: string; mode: PayPalMode; token: string; expiresAt: number } | null = null;

function getSecret(env: PayPalEnv): string | undefined {
  return (env.PAYPAL_CLIENT_SECRET ?? env.PAYPAL_SECRET ?? "").trim() || undefined;
}

function pinnedMode(env: PayPalEnv): PayPalMode {
  const m = (env.PAYPAL_MODE ?? "").trim().toLowerCase();
  if (m === "sandbox") return "sandbox";
  // Always default to live in production to prevent sandbox/live collision
  return "live";
}

async function requestToken(env: PayPalEnv, mode: PayPalMode): Promise<{ token: string; expiresIn: number } | { status: number }> {
  const secret = getSecret(env);
  const clientId = (env.PAYPAL_CLIENT_ID ?? "").trim();
  const basicAuth = btoa(`${clientId}:${secret}`);
  const response = await fetch(`${paypalApiBase(env, mode)}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  if (!response.ok) return { status: response.status };
  const data = (await response.json()) as { access_token: string; expires_in?: number };
  return { token: data.access_token, expiresIn: data.expires_in ?? 3000 };
}

async function authenticate(env: PayPalEnv): Promise<{ mode: PayPalMode; token: string }> {
  const clientId = (env.PAYPAL_CLIENT_ID ?? "").trim();
  const secret = getSecret(env);
  if (!clientId || !secret) {
    throw new Error("PAYPAL_CLIENT_ID/PAYPAL_CLIENT_SECRET not configured");
  }
  const mode = pinnedMode(env);
  const key = `${clientId}:${mode}`;
  if (cached && cached.key === key && cached.expiresAt > Date.now() + 60_000) {
    return { mode: cached.mode, token: cached.token };
  }
  const result = await requestToken(env, mode);
  if ("token" in result) {
    cached = { key, mode, token: result.token, expiresAt: Date.now() + result.expiresIn * 1000 };
    return { mode, token: result.token };
  }
  throw new Error(`PayPal OAuth token request failed on ${mode}: status ${result.status}`);
}

/** The environment the configured credentials belong to (live or sandbox). */
export async function resolvePayPalMode(env: PayPalEnv): Promise<PayPalMode> {
  return (await authenticate(env)).mode;
}

async function getAccessToken(env: PayPalEnv): Promise<{ base: string; token: string }> {
  const { mode, token } = await authenticate(env);
  return { base: paypalApiBase(env, mode), token };
}

export interface PayPalOrderDetails {
  id: string;
  status: string; // "COMPLETED" | "APPROVED" | "VOIDED" | ...
  amount?: { currencyCode: string; value: string };
  captureId?: string;
  customId?: string;
  payerEmail?: string;
  payerName?: string;
}

/** Name on PayPal's checkout page (the account's legal name stays in PayPal's own settings). */
export const PAYPAL_BRAND_NAME = "על האספלט";
/** Card-statement suffix (PayPal allows Latin letters, up to 22 characters incl. its prefix). */
export const PAYPAL_SOFT_DESCRIPTOR = "ALHAASFALT";

export async function createCheckoutOrder(
  env: PayPalEnv,
  args: { amount: string; currency: string; description: string; customId?: string },
): Promise<{ id: string; branded: boolean; approveUrl: string }> {
  const { base, token: accessToken } = await getAccessToken(env);
  let branded = true;
  const numVal = Number(args.amount);
  const formattedAmount = Number.isFinite(numVal) ? numVal.toFixed(2) : args.amount;
  const currencyCode = args.currency || "ILS";
  const unit = {
    description: args.description.slice(0, 127),
    custom_id: args.customId?.slice(0, 127),
    amount: { currency_code: currencyCode, value: formattedAmount },
  };
  const send = (body: unknown) =>
    fetch(`${base}/v2/checkout/orders`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  // The customer sees our brand on PayPal's page instead of the account's legal
  // name, and no shipping step (nothing is shipped). If PayPal ever rejects the
  // branding fields, the order is created without them: payment never breaks.
  const expContext = {
    brand_name: PAYPAL_BRAND_NAME,
    landing_page: "BILLING" as const,
    user_action: "PAY_NOW" as const,
    shipping_preference: "NO_SHIPPING" as const,
    locale: "he-IL",
    return_url: "https://al-haasfalt.com/order/success",
    cancel_url: "https://al-haasfalt.com/order/cancel",
  };
  let response = await send({
    intent: "CAPTURE",
    purchase_units: [{ ...unit, soft_descriptor: PAYPAL_SOFT_DESCRIPTOR }],
    application_context: expContext,
  });
  if (response.status === 400 || response.status === 422) {
    console.warn("[paypal] branded order rejected, retrying plain:", (await response.text().catch(() => "")).slice(0, 300));
    response = await send({
      intent: "CAPTURE",
      purchase_units: [unit],
      application_context: {
        landing_page: "BILLING",
        user_action: "PAY_NOW",
        shipping_preference: "NO_SHIPPING",
        locale: "he-IL",
        return_url: "https://al-haasfalt.com/order/success",
        cancel_url: "https://al-haasfalt.com/order/cancel",
      },
    });
    branded = false;
  }
  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`PayPal create order failed: ${response.status} ${errText.slice(0, 300)}`);
  }
  const data = (await response.json()) as { id?: string; links?: Array<{ rel: string; href: string }> };
  if (!data.id) throw new Error("PayPal create order returned no id");
  const approveUrl = data.links?.find((l) => l.rel === "approve")?.href || `https://www.paypal.com/checkoutnow?token=${data.id}`;
  await rememberOrder(env, { id: data.id, customId: unit.custom_id, amount: Number(formattedAmount), currency: currencyCode, description: args.description });
  return { id: data.id, branded, approveUrl };
}

/**
 * Captures an approved order (redirect checkout: the buyer returns to /order/success?token=<id>).
 * Idempotent: the request id is fixed per order, and an order that is already captured or not
 * approved is just read back, so the caller always decides by the order's real status.
 */
export async function capturePayPalOrder(env: PayPalEnv, orderId: string): Promise<PayPalOrderDetails> {
  // Paid by card or Bit through Invoice4U: the money is already in, there is nothing to capture at PayPal.
  const cleared = await chargedOrder(env, orderId);
  if (cleared) return cleared;
  const { base, token: accessToken } = await getAccessToken(env);
  const response = await fetch(`${base}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json", "PayPal-Request-Id": `capture-${orderId}` },
  });
  if (!response.ok && response.status !== 422) {
    throw new Error(`PayPal capture failed: ${response.status} ${(await response.text().catch(() => "")).slice(0, 300)}`);
  }
  return fetchOrderDetails(env, orderId);
}

export async function fetchOrderDetails(env: PayPalEnv, orderId: string): Promise<PayPalOrderDetails> {
  const cleared = await chargedOrder(env, orderId);
  if (cleared) return cleared;
  const { base, token: accessToken } = await getAccessToken(env);
  const response = await fetch(`${base}/v2/checkout/orders/${encodeURIComponent(orderId)}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok) {
    throw new Error(`PayPal order lookup failed: ${response.status}`);
  }
  const data = (await response.json()) as any;
  const unit = data.purchase_units?.[0];
  const capture = unit?.payments?.captures?.[0];
  const customId = typeof unit?.custom_id === "string" ? unit.custom_id : undefined;
  return {
    id: data.id,
    status: data.status,
    amount: capture?.amount ? { currencyCode: capture.amount.currency_code, value: capture.amount.value } : undefined,
    captureId: capture?.id,
    customId,
    payerEmail: typeof data.payer?.email_address === "string" ? data.payer.email_address : undefined,
    payerName: [data.payer?.name?.given_name, data.payer?.name?.surname].filter((v) => typeof v === "string" && v).join(" ") || undefined,
  };
}

export interface WebhookVerificationInput {
  transmissionId: string | null;
  transmissionTime: string | null;
  certUrl: string | null;
  authAlgo: string | null;
  transmissionSig: string | null;
  webhookEventBody: unknown;
}

// Real PayPal webhook signature verification via PayPal's own
// verify-webhook-signature API - this is the piece that was completely
// missing before (any POST body could be forged and accepted as a real
// payment notification). Returns true only if PayPal itself confirms the
// signature is valid for the configured PAYPAL_WEBHOOK_ID.
export const PAYPAL_WEBHOOK_URL = "https://al-haasfalt.com/api/paypal/webhook";

/**
 * Finds this site's webhook on the PayPal app (by URL), creating it when missing, and returns its id.
 * Lets the Worker set up the payment safety net itself, with the app's own credentials.
 */
export async function ensurePayPalWebhook(env: PayPalEnv, url = PAYPAL_WEBHOOK_URL): Promise<string> {
  const { base, token: accessToken } = await getAccessToken(env);
  const headers = { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" };
  const list = await fetch(`${base}/v1/notifications/webhooks`, { headers });
  if (!list.ok) throw new Error(`PayPal webhook list failed: ${list.status}`);
  const found = ((await list.json()) as { webhooks?: Array<{ id: string; url: string }> }).webhooks?.find((w) => w.url === url);
  if (found) return found.id;
  const created = await fetch(`${base}/v1/notifications/webhooks`, {
    method: "POST",
    headers,
    body: JSON.stringify({ url, event_types: [{ name: "PAYMENT.CAPTURE.COMPLETED" }] }),
  });
  if (!created.ok) throw new Error(`PayPal webhook create failed: ${created.status} ${(await created.text().catch(() => "")).slice(0, 300)}`);
  const id = ((await created.json()) as { id?: string }).id;
  if (!id) throw new Error("PayPal webhook create returned no id");
  return id;
}

export async function verifyWebhookSignature(env: PayPalEnv, input: WebhookVerificationInput): Promise<boolean> {
  if (!env.PAYPAL_WEBHOOK_ID) {
    throw new Error("PAYPAL_WEBHOOK_ID not configured");
  }
  if (!input.transmissionId || !input.transmissionTime || !input.certUrl || !input.authAlgo || !input.transmissionSig) {
    return false;
  }
  const { base, token: accessToken } = await getAccessToken(env);
  const response = await fetch(`${base}/v1/notifications/verify-webhook-signature`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      transmission_id: input.transmissionId,
      transmission_time: input.transmissionTime,
      cert_url: input.certUrl,
      auth_algo: input.authAlgo,
      transmission_sig: input.transmissionSig,
      webhook_id: env.PAYPAL_WEBHOOK_ID,
      webhook_event: input.webhookEventBody,
    }),
  });
  if (!response.ok) {
    return false;
  }
  const data = (await response.json()) as { verification_status?: string };
  return data.verification_status === "SUCCESS";
}
