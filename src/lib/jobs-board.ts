/**
 * Field-sales jobs board helpers (Google Sheet published CSV -> GET /api/jobs & /shetach/jobs/).
 * Keeps all sheet fields strictly plain-text (escaped on render) and only passes through
 * verified, non-expired listings linking to https://www.drushim.co.il/ or https://drushim.co.il/.
 */

export interface BoardJob {
  id: string;
  title: string;
  company_field: string;
  region: string;
  role: string;
  tags: string[];
  note: string;
  source_url: string;
  published_at: string;
  expires_at: string;
}

export const JOB_REGIONS = ["הכל", "צפון", "מרכז", "דרום", "ארצי"] as const;
export const JOB_ROLES = ["הכל", "סוכן שטח", "מנהל אזור", "מנהל תיקי לקוחות"] as const;

export const ALLOWED_DRUSHIM_PREFIXES = [
  "https://www.drushim.co.il/",
  "https://drushim.co.il/",
] as const;

const DAY_MS = 86_400_000;
const DEFAULT_TTL_DAYS = 30;

/** RFC-4180 CSV parser supporting UTF-8 BOM, quoted values, escaped quotes, and multiline cells. */
export function parseCsv(raw: string): string[][] {
  const text = (raw ?? "").replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\r") {
      if (text[i + 1] === "\n") i++;
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else if (ch === "\n") {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

/** Reject any non-HTTPS or non-drushim.co.il job link. */
export function isAllowedDrushimUrl(raw: string | undefined | null): boolean {
  const s = (raw ?? "").trim();
  if (!s) return false;
  if (!ALLOWED_DRUSHIM_PREFIXES.some((p) => s.startsWith(p))) return false;
  try {
    const u = new URL(s);
    return u.protocol === "https:" && (u.hostname === "www.drushim.co.il" || u.hostname === "drushim.co.il");
  } catch {
    return false;
  }
}

/** Parse YYYY-MM-DD or DD.MM.YYYY or DD/MM/YYYY into UTC date string YYYY-MM-DD, or empty string if invalid. */
export function normalizeSheetDate(raw: string | undefined | null): string {
  const s = (raw ?? "").trim();
  if (!s) return "";
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (iso) {
    const d = new Date(Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])));
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  const il = /^(\d{1,2})[./](\d{1,2})[./](\d{2,4})/.exec(s);
  if (il) {
    const yr = il[3].length === 2 ? 2000 + Number(il[3]) : Number(il[3]);
    const d = new Date(Date.UTC(yr, Number(il[2]) - 1, Number(il[1])));
    if (!Number.isNaN(d.getTime()) && d.getUTCMonth() === Number(il[2]) - 1) {
      return d.toISOString().slice(0, 10);
    }
  }
  return "";
}

function stableSlugId(seed: string, mailId: string): string {
  const cleanedMail = mailId
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  if (cleanedMail.length >= 3) return cleanedMail;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `job-${(hash >>> 0).toString(36)}`;
}

const HEADER_ALIASES: Record<string, string[]> = {
  published_at: ["תאריך", "date", "published_at"],
  title: ["תפקיד", "כותרת", "title", "שם משרה"],
  company_field: ["חברה/תחום", "חברה / תחום", "תחום", "חברה", "company_field"],
  region: ["אזור", "איזור", "region"],
  role: ["סוג תפקיד", "תפקיד ראשי", "role"],
  tags: ["תגיות", "tags"],
  note: ["מה חשוב לדעת", "הערה", "note"],
  source_url: ["קישור לדרושים", "קישור", "source_url", "url"],
  mail_id: ["מזהה מייל", "מזהה", "id", "mail_id"],
  expires_at: ["תוקף עד", "תוקף", "expires_at"],
};

function buildColumnMap(headerRow: string[]): Record<keyof typeof HEADER_ALIASES, number> {
  const norm = headerRow.map((h) => h.replace(/\s+/g, " ").trim().toLowerCase());
  const findCol = (key: keyof typeof HEADER_ALIASES, fallbackIdx: number) => {
    const idx = norm.findIndex((cell) => HEADER_ALIASES[key].some((alias) => cell === alias || cell.includes(alias)));
    return idx >= 0 ? idx : fallbackIdx;
  };
  return {
    published_at: findCol("published_at", 0),
    title: findCol("title", 1),
    company_field: findCol("company_field", 2),
    region: findCol("region", 3),
    role: findCol("role", 4),
    tags: findCol("tags", 5),
    note: findCol("note", 6),
    source_url: findCol("source_url", 7),
    mail_id: findCol("mail_id", 8),
    expires_at: findCol("expires_at", 9),
  };
}

/**
 * Parse published CSV into active, valid drushim.co.il jobs.
 * Row 0 is headers; invalid URLs and expired listings are dropped.
 */
export function parseJobsCsv(csvText: string, now = new Date()): BoardJob[] {
  const rows = parseCsv(csvText);
  if (rows.length < 2) return [];

  const cols = buildColumnMap(rows[0]);
  const todayUtc = now.toISOString().slice(0, 10);
  const seenIds = new Set<string>();
  const out: BoardJob[] = [];

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const get = (idx: number) => (r[idx] ?? "").trim();

    const title = get(cols.title);
    const source_url = get(cols.source_url);
    if (!title || !isAllowedDrushimUrl(source_url)) continue;

    const published_at = normalizeSheetDate(get(cols.published_at)) || todayUtc;
    let expires_at = normalizeSheetDate(get(cols.expires_at));
    if (!expires_at) {
      const baseMs = Date.parse(`${published_at}T00:00:00Z`);
      const ttlMs = Number.isNaN(baseMs) ? now.getTime() + DEFAULT_TTL_DAYS * DAY_MS : baseMs + DEFAULT_TTL_DAYS * DAY_MS;
      expires_at = new Date(ttlMs).toISOString().slice(0, 10);
    }

    if (expires_at < todayUtc) continue;

    const mailId = get(cols.mail_id);
    let id = stableSlugId(`${source_url}|${title}`, mailId);
    if (seenIds.has(id)) {
      id = `${id}-${i}`;
    }
    seenIds.add(id);

    const tags = get(cols.tags)
      .split(/[,;|·]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 12);

    out.push({
      id,
      title: title.slice(0, 160),
      company_field: cleanCompanyField(get(cols.company_field)),
      region: get(cols.region).slice(0, 60) || "ארצי",
      role: get(cols.role).slice(0, 80) || "סוכן שטח",
      tags,
      note: get(cols.note).slice(0, 400),
      source_url,
      published_at,
      expires_at,
    });
  }

  return out;
}

const EMPTY_COMPANY_RE = /^(?:לא צוין|לא צוינה|לא ידוע|חסוי|ללא|[-—–]+|n\/a)$/i;

export function cleanCompanyField(raw: string): string {
  const v = String(raw || "").trim().slice(0, 140);
  if (!v || EMPTY_COMPANY_RE.test(v)) return "";
  return v;
}

export function matchesJobFilter(job: BoardJob, region: string, role: string): boolean {
  const normRegion = (region || "הכל").trim();
  const normRole = (role || "הכל").trim();
  const regionOk =
    normRegion === "הכל" ||
    job.region.includes(normRegion) ||
    (normRegion === "ארצי" && /ארצי|כל הארץ/.test(job.region));
  const roleOk = normRole === "הכל" || job.role.includes(normRole) || job.title.includes(normRole);
  return regionOk && roleOk;
}

/** Format a structured board job for parseJobAd/matchCvToJob and Claude CV tailoring. */
export function formatBoardJobAsAd(job: BoardJob): string {
  const lines = [
    job.title,
    job.company_field ? `תחום: ${job.company_field}` : "",
    job.region ? `אזור: ${job.region}` : "",
    job.role ? `סוג תפקיד: ${job.role}` : "",
    job.tags.length ? `דרישות ותגיות: ${job.tags.join(", ")}` : "",
    job.note ? `מה חשוב לדעת: ${job.note}` : "",
  ].filter(Boolean);
  return lines.join("\n");
}
