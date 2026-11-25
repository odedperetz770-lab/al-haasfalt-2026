/**
 * Preview only: the category each live business from Oded's Excel lists should have, row by row.
 * The first imports gave a whole file one category (Aviad + accounting -> cnc_machining, route
 * cards -> work_tools or, for "חומרי בניין", claddings). This reads the same files with the
 * row-level classifier (classifyOwnerListRow) and compares with the live database.
 *
 * In scope: active rows with source_type excel_import, IndustrialDatabaseBGate, B2B_Merged_Database
 * or FieldRoute_*. A row moves only when its list rows name exactly one clear category, different
 * from the current one, and that business is not already in the target category. Everything
 * else stays and, when its category came from a file default, is listed for review.
 * Also lists file rows that are not in the database at all, with the reason.
 *
 * Usage (repo root):
 *   node --experimental-strip-types --no-warnings --import "data:text/javascript,import{register}from\"node:module\";register(\"./scripts/test-resolve-hook.mjs\",\"file:///C:/Users/USER/al-haasfalt/\");" scripts/reclassify_owner_lists.ts "E:/HASFALT/EXCEL EXPORT" <outDir>
 *     -> reclassify-preview.csv, reclassify-review.csv, reclassify-missing.csv, reclassify.sql, reclassify-summary.json.
 *   Nothing is written to the database; reclassify.sql is run only after Oded approves.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { classifyOwnerListRow } from "../src/lib/business-database/owner-list-category.ts";
import { normalizeLocation } from "../src/lib/business-database/normalization.ts";
import {
  CATEGORY_LABEL, fromAccounting, fromAviad, fromWeekly, fromWms, phoneKey, sameBusiness, sameCity,
  type Candidate, type SkippedRow,
} from "./import-excel-businesses.ts";

const DB_NAME = "al-haasfalt-services";
const [folder, outDir] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
if (!folder || !outDir) {
  console.error("usage: reclassify_owner_lists.ts <excelFolder> <outDir>");
  process.exit(1);
}
fs.mkdirSync(outDir, { recursive: true });

interface DbRow {
  id: string; business_name: string; city: string; category: string; phone: string; phone_norm: string;
  address: string; source_type: string; is_active: number;
}

function d1(sql: string): any[] {
  // wrangler's own entry through node: no shell, so the SQL reaches it as one argument on Windows too.
  const wrangler = path.join(process.cwd(), "node_modules", "wrangler", "bin", "wrangler.js");
  const out = execFileSync(process.execPath, [wrangler, "d1", "execute", DB_NAME, "--remote", "--json", "--command", sql], {
    maxBuffer: 64 * 1024 * 1024,
  }).toString();
  return JSON.parse(out)[0].results;
}

const label = (c: string | null | undefined) => (c ? CATEGORY_LABEL[c] ?? c : "");
const csv = (cells: Array<string | number | null | undefined>) => cells.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",");
const sqlStr = (v: string) => `'${v.replace(/'/g, "''")}'`;
const inScope = (s: string) => ["excel_import", "IndustrialDatabaseBGate", "B2B_Merged_Database"].includes(s) || s.startsWith("FieldRoute_");
/** Where the current category came from a whole-file default, not from the row. */
const fileDefault: Record<string, string> = {
  IndustrialDatabaseBGate: "כל קובץ הנהלת החשבונות נכנס ל-CNC (חוץ משמות עם מתכת / מכונות)",
  excel_import: "ייבוא Excel: אביעד והנהלת חשבונות ל-CNC, כרטיסי מסלול ו-WMS לפי סוכן",
  B2B_Merged_Database: "seed_businesses.json: general_industry מופה ל-CNC",
  FieldRoute: "כרטיסי מסלול: חומרי בניין ושיש נכנסו לחיפויים, השאר לכלי עבודה",
};

const rows = d1(
  `SELECT id, business_name, COALESCE(city,'') city, category, COALESCE(phone,'') phone, COALESCE(phone_norm,'') phone_norm,
          COALESCE(address,'') address, COALESCE(source_type,'') source_type, COALESCE(is_active,1) is_active
   FROM local_businesses`,
) as DbRow[];
const active = rows.filter((r) => r.is_active === 1);

const log: string[] = [];
const skipped: SkippedRow[] = [];
const knownCities = [...new Set(rows.map((r) => r.city).filter(Boolean))];
const candidates: Candidate[] = [
  ...(await fromWms(folder, log, skipped)),
  ...(await fromAviad(folder, log, skipped)),
  ...(await fromWeekly(folder, knownCities, log, skipped)),
  ...(await fromAccounting(folder, log, skipped)),
];
console.log(log.join("\n"));

const addrKey = (a: string) => normalizeLocation(a ?? "");
function listRowsFor(r: { business_name: string; city: string; phone: string; phone_norm: string; address: string }): Candidate[] {
  const pk = phoneKey(r.phone_norm || r.phone);
  return candidates.filter((c) =>
    (pk && phoneKey(c.phone) === pk) ||
    (sameBusiness(c.name, r.business_name) && (sameCity(c.city, r.city) || (!!c.address && addrKey(c.address) === addrKey(r.address)))));
}

const exists = new Set(active.map((r) => `${r.business_name}|${r.city}|${r.category}`));
const preview = [csv(["from", "to", "business_name", "city", "decided_by", "evidence", "list", "source_type", "id"])];
const review = [csv(["category_now", "business_name", "city", "why", "list_evidence", "source_type", "id"])];
const statements: string[] = [];
const moves: Record<string, number> = {};
const reviewWhy: Record<string, number> = {};
const before: Record<string, number> = {};
const after: Record<string, number> = {};
for (const r of active) before[r.category] = (before[r.category] ?? 0) + 1;
Object.assign(after, before);

let scoped = 0, matched = 0;
for (const r of active) {
  if (!inScope(r.source_type)) continue;
  scoped++;
  const hits = listRowsFor(r);
  if (hits.length) matched++;
  let proposal: { category: string; by: string; evidence: string } | null = null;
  let why = "";
  if (hits.length) {
    // A row that states its trade (Aviad's field, a card note) outranks a bare name: an implant maker
    // listed by Aviad as "עיבוד שבבי" is not settled by "שתלים" in its accounting name.
    // WMS: Oded's ceramic agents are his explicit rule (ceramics); "every other agent -> work_tools"
    // is a file default, so for those rows only the name counts.
    const stated = hits.filter((h) => (h.field ?? "").trim() || (h.notes ?? "").trim());
    const voters = stated.length ? stated : hits;
    const votes = voters.map((h) => {
      const wms = h.source.includes("אבני סלע");
      if (!wms || h.category === "ceramics_sanitary") return { h, category: h.category, evidence: wms ? `סוכן קרמיקה: ${h.tag ?? ""}` : h.categoryReason ?? "" };
      const byName = classifyOwnerListRow({ name: h.name });
      return { h, category: byName?.category ?? null, evidence: byName ? `שם ב-WMS: ${h.name}` : "" };
    });
    const cats = [...new Set(votes.map((v) => v.category).filter((c): c is string => !!c))];
    if (cats.length === 1) {
      const v = votes.find((x) => x.category === cats[0])!;
      proposal = { category: cats[0], by: `רשימה: ${v.h.source}`, evidence: v.evidence };
    } else why = cats.length > 1 ? `רשימות סותרות: ${cats.map(label).join(" / ")}` : "ברשימה בלי תחום ברור";
  } else {
    const byName = classifyOwnerListRow({ name: r.business_name });
    if (byName) proposal = { category: byName.category, by: "שם העסק", evidence: byName.reason };
    else why = "לא נמצא ברשימות, ובשם אין תחום ברור";
  }
  const evidence = hits.map((h) => [h.source, h.field || h.notes || ""].filter(Boolean).join(": ")).join(" | ");
  if (proposal && proposal.category !== r.category) {
    if (exists.has(`${r.business_name}|${r.city}|${proposal.category}`)) {
      why = `כבר קיים ב${label(proposal.category)} (כפילות)`;
    } else {
      const key = `${r.category} -> ${proposal.category}`;
      moves[key] = (moves[key] ?? 0) + 1;
      after[r.category]--;
      after[proposal.category] = (after[proposal.category] ?? 0) + 1;
      exists.add(`${r.business_name}|${r.city}|${proposal.category}`);
      statements.push(`UPDATE local_businesses SET category = ${sqlStr(proposal.category)} WHERE id = ${sqlStr(r.id)} AND category = ${sqlStr(r.category)};`);
      preview.push(csv([label(r.category), label(proposal.category), r.business_name, r.city, proposal.by, proposal.evidence, evidence, r.source_type, r.id]));
      continue;
    }
  }
  if (!proposal || why) {
    const src = r.source_type.startsWith("FieldRoute_") ? "FieldRoute" : r.source_type;
    const reason = why || "";
    reviewWhy[reason] = (reviewWhy[reason] ?? 0) + 1;
    review.push(csv([label(r.category), r.business_name, r.city, `${reason} · ${fileDefault[src] ?? ""}`, evidence, r.source_type, r.id]));
  }
}

// List rows that are not in the database at all (any category, active or not).
const missing = [csv(["list", "business_name", "city", "why_not_in_db", "category_by_row"])];
const missingWhy: Record<string, number> = {};
const inDb = (c: { name: string; city: string; phone?: string }) => {
  const pk = phoneKey(c.phone);
  return rows.some((r) => (pk && phoneKey(r.phone_norm || r.phone) === pk) || (sameCity(r.city, c.city) && sameBusiness(c.name, r.business_name)));
};
for (const s of skipped) {
  if (inDb({ name: s.name, city: s.city })) continue;
  const key = `${s.source.split("/")[0]}: ${s.reason.startsWith("חברה:") ? "שורת WMS של חברה אחרת" : s.reason}`;
  missingWhy[key] = (missingWhy[key] ?? 0) + 1;
  missing.push(csv([s.source, s.name, s.city, s.reason, ""]));
}
for (const c of candidates) {
  if (inDb(c)) continue;
  const reason = c.category ? "עבר את כללי הקובץ אבל לא נכנס (ייבוא קודם לא הוחל / נדחה)" : "קטגוריה לא ברורה";
  const key = `${c.source}: ${reason}`;
  missingWhy[key] = (missingWhy[key] ?? 0) + 1;
  missing.push(csv([c.source, c.name, c.city, reason, label(c.category)]));
}

const summary = {
  listCandidates: candidates.length, listSkipped: skipped.length, dbRowsInScope: scoped, matchedToListRow: matched,
  moving: statements.length, review: review.length - 1, moves, reviewWhy, missingFromDb: missing.length - 1, missingWhy,
  before, after,
};
fs.writeFileSync(path.join(outDir, "reclassify-preview.csv"), "\ufeff" + preview.join("\n"));
fs.writeFileSync(path.join(outDir, "reclassify-review.csv"), "\ufeff" + review.join("\n"));
fs.writeFileSync(path.join(outDir, "reclassify-missing.csv"), "\ufeff" + missing.join("\n"));
fs.writeFileSync(path.join(outDir, "reclassify.sql"), statements.join("\n") + "\n");
fs.writeFileSync(path.join(outDir, "reclassify-summary.json"), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
