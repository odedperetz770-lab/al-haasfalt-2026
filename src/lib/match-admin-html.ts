// MATCH admin dashboard - one screen listing every active agent/job and
// recent scored pairs, with staleness (last-nudged) visibility. Before this,
// managing MATCH meant opening each service_requests row individually via
// the generic /admin/requests/:id view - there was no system-wide picture.
// Reuses the shared admin shell so it matches every other /admin page.

import { shell, escapeHtml } from "./admin-shell";
import type { MatchAgentProfileRow, MatchEmployerJobRow, AdminMatchPairRow } from "./match-db";

const REGION_LABELS: Record<string, string> = {
  north: "צפון",
  center: "מרכז",
  south: "דרום",
  jerusalem: "ירושלים והסביבה",
  national: "ארצי",
};

function regionLabel(region: string): string {
  return REGION_LABELS[region] ?? region;
}

function daysSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / (24 * 60 * 60 * 1000));
}

function staleBadge(updatedAt: string, lastNudgedAt: string | null): string {
  const days = daysSince(updatedAt);
  if (days < 14) return `<span class="badge" style="background:#059669;color:#fff">עדכני (${days} ימים)</span>`;
  const nudged = lastNudgedAt
    ? `נשלחה תזכורת (${daysSince(lastNudgedAt)} ימים)`
    : "ממתין לתזכורת הבאה";
  return `<span class="badge" style="background:#d97706;color:#fff">לא עודכן ${days} ימים - ${escapeHtml(nudged)}</span>`;
}

function gradeBadge(grade: string, score: number): string {
  const color = grade === "EXCELLENT" ? "#059669" : grade === "GOOD" ? "#d97706" : "#6b7280";
  return `<span class="badge" style="background:${color};color:#fff">${score.toFixed(1)}/10</span>`;
}

export function renderAdminMatchDashboard(args: {
  agents: MatchAgentProfileRow[];
  jobs: MatchEmployerJobRow[];
  pairs: AdminMatchPairRow[];
}): string {
  const agentRows = args.agents
    .map((a) => {
      return `<tr>
        <td>${escapeHtml(a.full_name)}</td>
        <td>${escapeHtml(regionLabel(a.region))}</td>
        <td>${a.experience_years} שנים</td>
        <td><a href="/admin/requests/${a.service_request_id}">פרטים מלאים</a></td>
        <td>${staleBadge(a.updated_at, a.last_nudged_at)}</td>
        <td class="muted">${new Date(a.created_at).toLocaleDateString("he-IL")}</td>
      </tr>`;
    })
    .join("");

  const jobRows = args.jobs
    .map((j) => {
      const company = j.company_confidential ? "[חסוי]" : j.company_name || "-";
      return `<tr>
        <td>${escapeHtml(j.role_title)}</td>
        <td>${escapeHtml(company)}</td>
        <td>${escapeHtml(regionLabel(j.region))}</td>
        <td>${escapeHtml(j.hr_contact_name)} · <a href="mailto:${escapeHtml(j.hr_email)}">${escapeHtml(j.hr_email)}</a></td>
        <td><a href="/admin/requests/${j.service_request_id}">פרטים מלאים</a></td>
        <td>${staleBadge(j.updated_at, j.last_nudged_at)}</td>
        <td class="muted">${new Date(j.created_at).toLocaleDateString("he-IL")}</td>
      </tr>`;
    })
    .join("");

  const pairRows = args.pairs
    .map((p) => {
      const company = p.company_confidential ? "[חסוי]" : p.company_name || "-";
      return `<tr>
        <td>${gradeBadge(p.grade, p.score)}</td>
        <td>${escapeHtml(p.agent_name)} (${escapeHtml(regionLabel(p.agent_region))}) - ${p.agent_status === "ACTIVE" ? "פעיל" : escapeHtml(p.agent_status)}</td>
        <td>${escapeHtml(p.role_title)} אצל ${escapeHtml(company)} (${escapeHtml(regionLabel(p.job_region))}) - ${p.job_status === "ACTIVE" ? "פעיל" : escapeHtml(p.job_status)}</td>
        <td>${p.notified_at ? `<span class="badge" style="background:#2563eb;color:#fff">עודד קיבל התראה</span>` : "<span class=\"muted\">מתחת לסף התראה</span>"}</td>
        <td class="muted">${new Date(p.created_at).toLocaleDateString("he-IL")}</td>
      </tr>`;
    })
    .join("");

  const body = `
    <p><a href="/admin">&larr; חזרה לניהול הראשי</a></p>
    <div class="card">
      <h2 style="margin-top:0">סיכום</h2>
      <p>
        <span class="badge">${args.agents.length} סוכנים פעילים</span>
        <span class="badge">${args.jobs.length} משרות פעילות</span>
        <span class="badge">${args.pairs.length} התאמות מדורגות (Top ${args.pairs.length})</span>
      </p>
      <p class="muted">תזכורת אוטומטית נשלחת אחרי 14 יום ללא עדכון (Cron שבועי, יום ראשון). "עודכן" = updated_at על השורה - נדחק כל פעם שמישהו מאשר דרך קישור הסטטוס.</p>
      <p><a href="/admin/match-finance">תור חשבוניות MATCH (שלי)</a></p>
    </div>

    <div class="card">
      <h2 style="margin-top:0">סוכנים פעילים (${args.agents.length})</h2>
      ${args.agents.length === 0 ? `<p class="muted">אין סוכנים פעילים כרגע.</p>` : `
      <table>
        <thead><tr><th>שם</th><th>אזור</th><th>ניסיון</th><th>תיק מלא (מסלול העסקה, שכר, שפות...)</th><th>עדכניות</th><th>נרשם</th></tr></thead>
        <tbody>${agentRows}</tbody>
      </table>`}
    </div>

    <div class="card">
      <h2 style="margin-top:0">משרות פתוחות (${args.jobs.length})</h2>
      ${args.jobs.length === 0 ? `<p class="muted">אין משרות פעילות כרגע.</p>` : `
      <table>
        <thead><tr><th>תפקיד</th><th>חברה</th><th>אזור</th><th>איש קשר</th><th>תיק מלא (שכר, הטבות...)</th><th>עדכניות</th><th>פורסם</th></tr></thead>
        <tbody>${jobRows}</tbody>
      </table>`}
    </div>

    <div class="card">
      <h2 style="margin-top:0">התאמות מדורגות (Top ${args.pairs.length})</h2>
      ${args.pairs.length === 0 ? `<p class="muted">אין עדיין זוגות מדורגים - נוצרים אוטומטית כשיש גם סוכן וגם משרה פעילים.</p>` : `
      <table>
        <thead><tr><th>ציון</th><th>סוכן</th><th>משרה</th><th>התראה</th><th>נוצר</th></tr></thead>
        <tbody>${pairRows}</tbody>
      </table>`}
    </div>
  `;

  return shell("MATCH - ניהול", body, "אספלט — ניהול MATCH", { wide: true });
}
