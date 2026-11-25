// GA4 events, consent-gated. Nothing here does anything until ANALYTICS.gaMeasurementId
// (src/consts.ts) is set, and even then gtag.js is fetched only after the visitor accepts
// cookies (consentBootstrap). Before that, track() only queues into dataLayer.
// Consent Mode starts "denied"; the cookie banner's "אני מסכים" grants analytics_storage
// and loads gtag.js (see grantAnalyticsConsent).

export const CONSENT_KEY = "al-haasfalt-cookie-consent";

export type AnalyticsEvent =
  | { name: "view_tool"; params: { tool: string } }
  | { name: "preview_open"; params: { tool: string } }
  | { name: "begin_checkout"; params: { service: string; method: "paypal" | "card" | "bit" } }
  | { name: "purchase"; params: { service: string; value: number; currency: "ILS"; transaction_id?: string } }
  | { name: "whatsapp_click"; params: { location: string } }
  | { name: "form_submit"; params: { form: string } };

type Gtag = (...args: unknown[]) => void;
const gtag = (): Gtag | undefined =>
  typeof window === "undefined" ? undefined : (window as unknown as { gtag?: Gtag }).gtag;

export function track<E extends AnalyticsEvent>(name: E["name"], params: E["params"]): void {
  try {
    gtag()?.("event", name, params);
  } catch {
    /* analytics must never break the page */
  }
}

export function grantAnalyticsConsent(): void {
  try {
    gtag()?.("consent", "update", { analytics_storage: "granted" });
    (window as unknown as { __alhLoadGa?: () => void }).__alhLoadGa?.();
  } catch {
    /* */
  }
  try {
    // Lets the internal marketing tracker start in the same page view.
    document.dispatchEvent(new CustomEvent("ah:consent-granted"));
  } catch {
    /* */
  }
}

/**
 * Withdraws analytics consent from now on (cookie settings → "סגירה" after an earlier "אני מסכים"):
 * Consent Mode back to denied and GA disabled for the rest of this page view; later page views do not load
 * gtag.js at all (consentBootstrap reads the stored choice). Data already sent is NOT deleted by this.
 */
export function withdrawAnalyticsConsent(measurementId = ""): void {
  try {
    gtag()?.("consent", "update", { analytics_storage: "denied" });
  } catch {
    /* */
  }
  try {
    if (measurementId) (window as unknown as Record<string, unknown>)[`ga-disable-${measurementId}`] = true;
  } catch {
    /* */
  }
  try {
    document.dispatchEvent(new CustomEvent("ah:consent-withdrawn"));
  } catch {
    /* */
  }
}

/** First path segment after /tools/ or /services/, e.g. "/tools/new-client/" -> "new-client". */
export function toolFromPath(path: string): string | null {
  const m = /^\/(?:ar\/)?(?:tools|services)\/([^/?#]+)/.exec(path);
  return m ? m[1] : null;
}

/**
 * Inline head script. Consent Mode defaults to denied, and gtag.js itself is only fetched
 * after consent: right away for a returning visitor who accepted, otherwise on the
 * "אני מסכים" click (grantAnalyticsConsent -> window.__alhLoadGa). Declined = no Google request.
 * `?ga_debug=1` turns on debug_mode so hits show in GA4 DebugView.
 */
export function consentBootstrap(measurementId = ""): string {
  const key = JSON.stringify(CONSENT_KEY);
  const id = JSON.stringify(measurementId);
  return [
    "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}",
    "gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',wait_for_update:500});",
    measurementId
      ? `gtag('js',new Date());gtag('config',${id},/[?&]ga_debug=1/.test(location.search)?{debug_mode:true}:{});` +
        `window.__alhLoadGa=function(){if(window.__alhGaLoaded)return;window.__alhGaLoaded=1;var j=document.createElement('script');j.async=true;j.src='https://www.googletagmanager.com/gtag/js?id='+${id};document.head.appendChild(j);};`
      : "",
    `try{if(localStorage.getItem(${key})==='accepted'){gtag('consent','update',{analytics_storage:'granted'});window.__alhLoadGa&&window.__alhLoadGa();}}catch(e){}`,
  ].join("");
}

let installed = false;
let lastViewed = "";

/** Site-wide listeners: tool views, WhatsApp clicks, form submits, checkout and purchase. */
export function installAnalytics(doc: Document = document): void {
  const tool = toolFromPath(location.pathname);
  // Called on first load and on astro:page-load; count each page view once.
  if (tool && lastViewed !== location.pathname) track("view_tool", { tool });
  lastViewed = location.pathname;
  if (installed) return;
  installed = true;

  doc.addEventListener(
    "click",
    (e) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a) return;
      const href = a.getAttribute("href") || "";
      if (!/(?:wa\.me|api\.whatsapp\.com|whatsapp:)/i.test(href)) return;
      const method = a.dataset.payMethod;
      if (method === "bit") {
        track("begin_checkout", { service: a.dataset.service || "unknown", method: "bit" });
        return;
      }
      const where = a.closest("[id]")?.id || location.pathname;
      track("whatsapp_click", { location: where });
    },
    { capture: true },
  );

  doc.addEventListener(
    "submit",
    (e) => {
      const f = e.target as HTMLFormElement | null;
      if (!f || f.tagName !== "FORM") return;
      track("form_submit", { form: f.id || f.getAttribute("name") || location.pathname });
    },
    { capture: true },
  );

  window.addEventListener("checkout:begin", (e) => {
    const d = (e as CustomEvent<{ serviceId?: string; method?: string }>).detail || {};
    const method = d.method === "card" ? "card" : d.method === "bit" ? "bit" : "paypal";
    track("begin_checkout", { service: d.serviceId || "unknown", method });
  });

  window.addEventListener("payment:success", (e) => {
    const d = (e as CustomEvent<{ serviceId?: string; paymentRef?: string | null; amount?: number }>).detail || {};
    track("purchase", {
      service: d.serviceId || "unknown",
      value: typeof d.amount === "number" ? d.amount : 5,
      currency: "ILS",
      ...(d.paymentRef ? { transaction_id: d.paymentRef } : {}),
    });
  });

  window.addEventListener("preview:open", (e) => {
    const d = (e as CustomEvent<{ tool?: string }>).detail || {};
    track("preview_open", { tool: d.tool || toolFromPath(location.pathname) || "unknown" });
  });
}
