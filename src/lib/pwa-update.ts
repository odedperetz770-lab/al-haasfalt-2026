/**
 * "A new version is available" for a tab or installed app that stays open across a deploy.
 *
 * - The page knows its own build (<meta name="ah-build">), the server publishes the live one at
 *   /version.json (no-store), the service worker answers with its own (message AH_VERSION).
 * - When the server is newer than the page: a small notice with a button. Never an automatic reload.
 *   If the page has edits that were not sent, the button asks first. Service forms keep their fields in
 *   the browser anyway (FormAutosave), so they come back after the reload.
 * - Offline: a clear "no connection" notice; nothing is claimed as updated or sent.
 * - Checks run on load, when the tab comes back to the front, when the connection returns, and every
 *   30 minutes while visible. A failed check changes nothing.
 * - ?ah-version on any URL shows the three builds (for checking on a phone without dev tools).
 */

export const CHECK_EVERY_MS = 30 * 60 * 1000;

declare const __AH_BUILD__: string;
/** The build this script file was made in (Vite define); "dev" outside a build. */
export const SCRIPT_BUILD = typeof __AH_BUILD__ === "string" ? __AH_BUILD__ : "dev";

/** Builds are UTC yyyymmddhhmmss; "dev" / missing never counts as behind. */
export function isBehind(pageBuild: string | null | undefined, serverBuild: string | null | undefined): boolean {
  if (!pageBuild || !serverBuild) return false;
  if (!/^\d{14}$/.test(pageBuild) || !/^\d{14}$/.test(serverBuild)) return false;
  return serverBuild > pageBuild;
}

/** Reads {build} from /version.json. null on any failure (offline, 404, bad JSON): nothing is concluded. */
export async function fetchServerBuild(fetchImpl: typeof fetch = fetch): Promise<string | null> {
  try {
    const res = await fetchImpl(`/version.json?t=${Date.now()}`, { cache: "no-store", headers: { Accept: "application/json" } });
    if (!res.ok) return null;
    const j = (await res.json()) as { build?: unknown };
    return typeof j.build === "string" && /^\d{14}$/.test(j.build) ? j.build : null;
  } catch {
    return null;
  }
}

/** The build of this page's current copy on the server (fetched fresh, not shown). null on failure. */
export async function fetchPageBuild(fetchImpl: typeof fetch = fetch, href = typeof location !== "undefined" ? location.href : "/"): Promise<string | null> {
  try {
    const res = await fetchImpl(href, { cache: "reload", headers: { Accept: "text/html" } });
    if (!res.ok) return null;
    const m = (await res.text()).match(/<meta name="ah-build" content="(\d{14})"/);
    return m ? m[1] : ""; // reached the server, but no build mark: not "offline"

  } catch {
    return null;
  }
}

// Wording approved by Oded 20.11.2026 (new version, no connection, confirm before reload, not yet available).
export const TEXT = {
  notYet: "הגרסה החדשה עוד מתעדכנת. נסו שוב בעוד כמה דקות.",
  update: "יש גרסה חדשה של האתר.",
  reload: "לרענון",
  later: "אחר כך",
  offline: "אין חיבור לאינטרנט כרגע. הפרטים שבעמוד נשארים, ושליחה תתאפשר כשהחיבור יחזור.",
  confirmDirty: "יש בעמוד פרטים שעוד לא נשלחו. לרענן עכשיו?",
} as const;

const DISMISS_KEY = "ah-update-dismissed";

function workerBuild(): Promise<string | null> {
  const ctl = typeof navigator !== "undefined" ? navigator.serviceWorker?.controller : null;
  if (!ctl) return Promise.resolve(null);
  return new Promise((resolve) => {
    const ch = new MessageChannel();
    const t = setTimeout(() => resolve(null), 1500);
    ch.port1.onmessage = (e) => {
      clearTimeout(t);
      resolve(typeof e.data?.build === "string" ? e.data.build : null);
    };
    try {
      ctl.postMessage({ type: "AH_VERSION" }, [ch.port2]);
    } catch {
      clearTimeout(t);
      resolve(null);
    }
  });
}

export function initUpdateNotice(): void {
  if (typeof document === "undefined") return;
  const pageBuild = document.querySelector<HTMLMetaElement>('meta[name="ah-build"]')?.content ?? null;

  // Unsent edits on this page: any typing in a form since the last submit, a chosen file, or a busy region.
  let dirty = false;
  // Any field the person typed into counts, inside a <form> or not (some service pages have no form element).
  document.addEventListener("input", (e) => {
    const el = e.target as HTMLElement | null;
    if (!e.isTrusted || !el) return;
    if (el.matches('input:not([type="search"]):not([type="hidden"]), textarea, select, [contenteditable="true"]')) dirty = true;
  }, true);
  document.addEventListener("submit", () => { dirty = false; }, true);
  const busy = () =>
    dirty ||
    Boolean(document.querySelector('[aria-busy="true"]')) ||
    [...document.querySelectorAll<HTMLInputElement>('input[type="file"]')].some((i) => (i.files?.length ?? 0) > 0);

  let bar: HTMLDivElement | null = null;
  const show = (kind: "update" | "offline" | "info", text: string, withButtons: boolean) => {
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "ah-update-notice";
      bar.setAttribute("role", "status");
      bar.setAttribute("aria-live", "polite");
      bar.setAttribute("dir", "rtl");
      bar.style.cssText =
        "position:fixed;z-index:2147483000;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 76px);" +
        "width:min(28rem,calc(100% - 32px));box-sizing:border-box;padding:12px 14px;border-radius:14px;" +
        "background:#2E2118;color:#FFFBF4;font:600 15px/1.5 Heebo,system-ui,sans-serif;box-shadow:0 6px 20px rgba(46,33,24,.25);" +
        "display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px";
      document.body.appendChild(bar);
    }
    bar.dataset.kind = kind;
    bar.replaceChildren();
    const p = document.createElement("span");
    p.textContent = text;
    p.style.cssText = "flex:1 1 100%"; // text on its own line, the buttons together below it
    bar.appendChild(p);
    if (withButtons) {
      const btn = (label: string, primary: boolean, onClick: () => void) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = label;
        b.style.cssText =
          "min-height:44px;padding:0 16px;border-radius:10px;cursor:pointer;font:700 15px Heebo,system-ui,sans-serif;" +
          (primary ? "background:#FFFBF4;color:#2E2118;border:0" : "background:transparent;color:#FFFBF4;border:1px solid rgba(255,251,244,.5)");
        b.addEventListener("click", onClick);
        bar!.appendChild(b);
        return b;
      };
      btn(TEXT.reload, true, async () => {
        if (busy() && !window.confirm(TEXT.confirmDirty)) return;
        // The edge may still hand out the old page for a few minutes after a deploy: reload only when
        // this page's new copy really carries a newer build, otherwise say so instead of reloading into the old one.
        const fresh = await fetchPageBuild();
        if (fresh === null) { show("offline", TEXT.offline, false); return; }
        if (!isBehind(pageBuild, fresh)) { show("info", TEXT.notYet, false); setTimeout(hide, 8000); return; }
        location.reload();
      }).dataset.ahReload = "";
      btn(TEXT.later, false, () => {
        try { sessionStorage.setItem(DISMISS_KEY, bar?.dataset.build ?? ""); } catch { /* private mode */ }
        hide();
      }).dataset.ahLater = "";
    }
  };
  const hide = () => {
    bar?.remove();
    bar = null;
  };

  let checking = false;
  const check = async () => {
    if (checking || document.visibilityState !== "visible") return;
    checking = true;
    try {
      navigator.serviceWorker?.getRegistration?.().then((r) => r?.update()).catch(() => undefined);
      const server = await fetchServerBuild();
      if (server === null) return; // offline or failed: say nothing new
      let dismissed: string | null = null;
      try { dismissed = sessionStorage.getItem(DISMISS_KEY); } catch { /* ignore */ }
      if (isBehind(pageBuild, server) && dismissed !== server) {
        show("update", TEXT.update, true);
        if (bar) bar.dataset.build = server;
      } else if (bar?.dataset.kind === "update" && !isBehind(pageBuild, server)) {
        hide();
      }
    } finally {
      checking = false;
    }
  };

  window.addEventListener("load", () => setTimeout(check, 3000));
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(); });
  window.addEventListener("online", () => {
    if (bar?.dataset.kind === "offline") hide();
    check();
  });
  window.addEventListener("offline", () => show("offline", TEXT.offline, false));
  setInterval(check, CHECK_EVERY_MS);

  if (new URLSearchParams(location.search).has("ah-version")) {
    window.addEventListener("load", async () => {
      const [server, worker] = await Promise.all([fetchServerBuild(), workerBuild()]);
      show("info", `דף: ${pageBuild ?? "-"} · שרת: ${server ?? "לא זמין"} · אפליקציה: ${worker ?? "לא פעילה"}`, false);
    });
  }

  (window as unknown as { __ahVersion?: () => Promise<object> }).__ahVersion = async () => ({
    page: pageBuild,
    script: SCRIPT_BUILD,
    server: await fetchServerBuild(),
    worker: await workerBuild(),
  });
}
