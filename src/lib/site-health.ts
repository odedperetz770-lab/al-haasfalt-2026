// Daily health check (cron "0 8 * * *" in worker.ts): key pages and files still build and
// serve, the database answers, and payments/email are configured. Only failures send mail,
// so a quiet inbox means a healthy site.

export interface HealthProbe {
  name: string;
  run: () => Promise<boolean>;
}

export interface HealthResult {
  name: string;
  ok: boolean;
  detail?: string;
}

/** Pages a visitor or a crawler reaches first; each must serve 200 from the static build. */
export const HEALTH_PAGES = [
  "/",
  "/services/",
  "/services/before-you-sign/",
  "/blog/",
  "/sitemap-index.xml",
  "/robots.txt",
] as const;

export async function runHealthChecks(probes: HealthProbe[]): Promise<HealthResult[]> {
  return Promise.all(
    probes.map(async (p) => {
      try {
        return { name: p.name, ok: await p.run() };
      } catch (e) {
        return { name: p.name, ok: false, detail: e instanceof Error ? e.message : String(e) };
      }
    }),
  );
}

export function healthAlertHtml(failed: HealthResult[]): string {
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const rows = failed.map((f) => `<li><strong>${esc(f.name)}</strong>${f.detail ? ` — ${esc(f.detail)}` : ""}</li>`).join("");
  return `<div dir="rtl" style="font-family:sans-serif"><h2>בדיקת תקינות יומית: ${failed.length} בעיות</h2><ul>${rows}</ul><p>הבדיקה רצה כל בוקר ב-08:00 UTC. מייל נשלח רק כשמשהו נכשל.</p></div>`;
}
