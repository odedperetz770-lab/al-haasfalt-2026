export const AFTER_LOGIN_KEY = "afterLogin";

export type AfterLoginIntent = {
  path: string;
  hash?: string;
  region?: string;
  track?: "police" | "municipal";
  action?: "join-map" | "unlock" | "form";
};

export const GATED_HASH_IDS = [
  "upload-section",
  "driver-shield-form",
  "customer-account-gate",
  "agent-unlock",
  "cv-polish-form",
  "before-sign-form",
  "timing-form",
  "employer-claim-form",
  "contract-gen-form",
  "candidate-screening-form",
  "resume-upload",
  "interview-prep-payment-step",
  "match-candidate-form",
  "match-employer-form",
] as const;

const GATED_HASH_SET = new Set<string>(GATED_HASH_IDS);

export function normalizePath(path: string): string {
  if (!path) return "/";
  const trimmed = path.split("?")[0].split("#")[0];
  if (trimmed === "/") return "/";
  return trimmed.replace(/\/+$/, "") || "/";
}

export function parseAfterLogin(raw: string | null | undefined): AfterLoginIntent | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as AfterLoginIntent;
    if (!data || typeof data.path !== "string" || data.path.charAt(0) !== "/") return null;
    if (data.path.charAt(1) === "/") return null;
    const intent: AfterLoginIntent = { path: data.path.slice(0, 200) };
    if (typeof data.hash === "string" && data.hash && data.hash.indexOf("/") === -1) {
      intent.hash = data.hash.slice(0, 80);
    }
    if (typeof data.region === "string" && data.region && data.region !== "all") {
      intent.region = data.region.slice(0, 40);
    }
    if (data.track === "police" || data.track === "municipal") intent.track = data.track;
    if (data.action === "join-map" || data.action === "unlock" || data.action === "form") {
      intent.action = data.action;
    }
    return intent;
  } catch {
    return null;
  }
}

export function serializeAfterLogin(intent: AfterLoginIntent): string {
  return JSON.stringify(intent);
}

export function isGatedHash(id: string): boolean {
  return GATED_HASH_SET.has(id);
}

export type GatedClickInput = {
  href: string | null;
  id: string;
  className: string;
  hasGatedAttr: boolean;
  isProcessJump: boolean;
  dataTrack: string | null;
  dataRegion: string | null;
  dataAction: string | null;
};

export type GatedClickResult = {
  gated: boolean;
  intent: Partial<AfterLoginIntent>;
};

function hashFromHref(href: string): string {
  if (!href) return "";
  if (href.charAt(0) === "#") return href.slice(1);
  const idx = href.indexOf("#");
  if (idx === -1) return "";
  return href.slice(idx + 1);
}

export function classifyGatedClick(input: GatedClickInput): GatedClickResult {
  const intent: Partial<AfterLoginIntent> = {};
  const href = input.href || "";
  const hash = hashFromHref(href);
  const className = ` ${input.className} `;
  const isBuy = className.includes(" buy-region-btn ");
  const isTrack = className.includes(" track-card ");
  const isTopic = Boolean(input.dataAction === "topic");
  const isJoin = input.id === "open-join-db-btn" || input.dataAction === "join-map";
  const isRole = className.includes(" contract-role-btn ");

  if (input.dataTrack === "police" || input.dataTrack === "municipal") intent.track = input.dataTrack;
  if (input.dataRegion && input.dataRegion !== "all") intent.region = input.dataRegion;
  if (isJoin) intent.action = "join-map";
  if (isBuy || hash === "agent-unlock") intent.action = intent.action || "unlock";
  if (hash) intent.hash = hash;

  const gated =
    input.hasGatedAttr ||
    input.isProcessJump ||
    isBuy ||
    isTrack ||
    isTopic ||
    isJoin ||
    isRole ||
    (hash !== "" && isGatedHash(hash));

  return { gated, intent };
}

export function mergeIntent(path: string, partial: Partial<AfterLoginIntent>): AfterLoginIntent {
  const intent: AfterLoginIntent = { path };
  if (partial.hash) intent.hash = partial.hash;
  if (partial.region) intent.region = partial.region;
  if (partial.track) intent.track = partial.track;
  if (partial.action) intent.action = partial.action;
  return intent;
}

export function pathsMatch(stored: string, current: string): boolean {
  return normalizePath(stored) === normalizePath(current);
}
