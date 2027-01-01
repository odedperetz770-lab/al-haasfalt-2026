/**
 * Deterministic knowledge appendix for paid customer reports.
 * Pack text + named public sources, no invented holdings.
 */

import {
  getKnowledgePack,
  type ServiceKnowledgeId,
} from "./knowledge-bases/packs";
import { escapeHtml } from "./admin-shell";
import { mirroredSource } from "./knowledge-bases/source-context";

/** Field services: no legal sources, so the appendix does not speak of them. */
const NOT_LEGAL: ReadonlySet<ServiceKnowledgeId> = new Set<ServiceKnowledgeId>(["right-timing", "cv-polish"]);

/**
 * Appendix for a customer document. Truthful by construction:
 * - "checked in this document": law sections / verdicts actually given to the AI (extraHits);
 * - "loaded sources": pack sources whose text is in the mirror, with their date;
 * - everything else is listed as further reading only.
 */
export function knowledgeAppendixHtml(service: ServiceKnowledgeId, extraHits: string[] = []): string {
  const pack = getKnowledgePack(service);
  if (!pack) return "";
  const loaded: string[] = [];
  const engines: string[] = [];
  const reading: string[] = [];
  for (const s of pack.sources) {
    const row = mirroredSource(s.source_url);
    const link = `<a href="${escapeHtml(s.source_url)}" rel="noopener noreferrer">${escapeHtml(s.source_name)}</a>`;
    if (row) loaded.push(`<li>${link} — נטען ${escapeHtml((row.fetchedAt || "").slice(0, 10))}</li>`);
    else if (s.health === "local" || s.health === "d1") engines.push(`<li>${escapeHtml(s.source_name)}</li>`);
    else reading.push(`<li>${link}</li>`);
  }
  const hits = extraHits.length
    ? `<h3>נבדק במסמך הזה</h3><ul>${extraHits.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul>`
    : "";
  return `<section class="knowledge-appendix" dir="rtl" style="overflow-wrap:anywhere;word-break:break-word">
    <h2>על מה המסמך מבוסס</h2>
    <p>עובדות המקרה — רק מהטופס ומהקבצים שהעליתם. ${NOT_LEGAL.has(service) ? "מידע כללי לעזרה עצמית." : "הידע המשפטי — רק מהמקורות שלמטה, שנטענו למערכת ונבדקו. מידע כללי לעזרה עצמית, לא ייעוץ משפטי."}</p>
    ${hits}
    ${loaded.length ? `<h3>מקורות שנטענו למערכת לשירות זה</h3><ul>${loaded.join("")}</ul>` : ""}
    ${engines.length ? `<h3>מנועים ומאגרים באתר</h3><ul>${engines.join("")}</ul>` : ""}
    ${reading.length ? `<h3>לקריאה נוספת (קישורים בלבד)</h3><ul>${reading.join("")}</ul>` : ""}
  </section>`;
}

export function knowledgeAppendixPlain(service: ServiceKnowledgeId, extraHits: string[] = []): string {
  const pack = getKnowledgePack(service);
  if (!pack) return "";
  const src = pack.sources.map((s) => `- ${s.source_name}: ${s.source_url}`).join("\n");
  const hits = extraHits.length ? `\nזוהה בטקסט:\n${extraHits.map((h) => `- ${h}`).join("\n")}` : "";
  return `${pack.promptBrief.trim()}\n${hits}\nמקורות:\n${src}`;
}
