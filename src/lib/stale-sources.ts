/**
 * Stale legal sources: mirrored sources that never loaded, or whose last good load is older
 * than N days. The daily cron emails the admin one summary (never when nothing is stale).
 */
import type { D1Database } from "@cloudflare/workers-types";
import { KOLZCHUT_TEXT_ALLOWED } from "./kolzchut-source";

export const DEFAULT_SOURCE_STALE_DAYS = 7;

export interface MirrorStatusRow {
  url: string;
  title: string;
  kind: string;
  last_ok_at: string | null;
  fetched_at: string | null;
  error: string | null;
}

export function staleDaysFromEnv(raw: string | undefined): number {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : DEFAULT_SOURCE_STALE_DAYS;
}

/** Link-only sources are never fetched (gov.il blocks bots, Kol-Zchut text is off), so they can never be "stale". */
export function isLinkOnlySource(row: Pick<MirrorStatusRow, "url" | "kind">, kolzchutTextAllowed = KOLZCHUT_TEXT_ALLOWED): boolean {
  if (row.kind === "local") return true;
  if (/^https:\/\/(www\.)?gov\.il\//.test(row.url)) return true;
  if (!kolzchutTextAllowed && /^https:\/\/(www\.)?kolzchut\.org\.il\//.test(row.url)) return true;
  return false;
}

/** Pure: rows whose last_ok_at is null or older than `days` before `now`, link-only sources excluded. */
export function selectStaleSources(rows: MirrorStatusRow[], now: Date, days: number, kolzchutTextAllowed = KOLZCHUT_TEXT_ALLOWED): MirrorStatusRow[] {
  const cutoff = now.getTime() - days * 86_400_000;
  return rows
    .filter((r) => !isLinkOnlySource(r, kolzchutTextAllowed))
    .filter((r) => {
      if (!r.last_ok_at) return true;
      const t = Date.parse(r.last_ok_at);
      return Number.isNaN(t) || t < cutoff;
    })
    .sort((a, b) => (a.last_ok_at ?? "").localeCompare(b.last_ok_at ?? "") || a.url.localeCompare(b.url));
}

export async function findStaleSources(db: D1Database, now: Date = new Date(), days: number = DEFAULT_SOURCE_STALE_DAYS): Promise<MirrorStatusRow[]> {
  const { results } = await db
    .prepare(`SELECT url, title, kind, last_ok_at, fetched_at, error FROM knowledge_source_mirror`)
    .all<MirrorStatusRow>();
  return selectStaleSources(results ?? [], now, days);
}

const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Subject and HTML body of the alert, or null when there is nothing to report. */
export function staleSourcesEmail(rows: MirrorStatusRow[], days: number): { subject: string; html: string } | null {
  if (!rows.length) return null;
  const items = rows
    .slice(0, 50)
    .map(
      (r) =>
        `<li><strong>${esc(r.title)}</strong><br>${esc(r.url)}<br>טעינה תקינה אחרונה: ${esc(r.last_ok_at ?? "אף פעם")}<br>שגיאה אחרונה: ${esc(r.error ?? "אין")}</li>`,
    )
    .join("");
  const more = rows.length > 50 ? `<p>ועוד ${rows.length - 50} מקורות.</p>` : "";
  return {
    subject: `מקורות שלא התעדכנו ${days} ימים | על האספלט`,
    html: `<div dir="rtl" style="font-family:Arial,sans-serif"><h2>מקורות משפטיים שלא התעדכנו ${days} ימים או יותר</h2><p>${rows.length} מקורות לא נטענו בהצלחה בחלון הזה.</p><ul>${items}</ul>${more}</div>`,
  };
}
