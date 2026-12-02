import { addIsraeliBusinessDays, calculateSlaDeadline, SLA_REPLY_SHORT } from "./sla.ts";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

// Monday 2026-09-14 (after RH) + 2 business days → Wednesday 16th.
const mon = addIsraeliBusinessDays(new Date("2026-09-14T10:00:00+03:00"), 2);
assert(mon.toISOString().startsWith("2026-09-16"), `Mon+2 → Wed, got ${mon.toISOString()}`);

// Saturday 2026-09-19 skipped; Sun then Yom Kippur Mon 21 skipped → Wed 23.
const sat = addIsraeliBusinessDays(new Date("2026-09-19T10:00:00+03:00"), 2);
assert(sat.toISOString().startsWith("2026-09-23"), `Sat+2 → Wed, got ${sat.toISOString()}`);

// Yom Kippur Mon 2026-09-21: skip holiday, then +2 working days → Thu 24.
const yk = addIsraeliBusinessDays(new Date("2026-09-21T10:00:00+03:00"), 2);
assert(yk.toISOString().startsWith("2026-09-24"), `YK+2 → Thu, got ${yk.toISOString()}`);

const labeled = calculateSlaDeadline(new Date("2026-09-14T10:00:00+03:00"));
assert(labeled.formattedDeadlineHebrew.includes("רביעי") || labeled.formattedDeadlineHebrew.includes("16"), labeled.formattedDeadlineHebrew);

assert(SLA_REPLY_SHORT.includes("הפקה אוטומטית אחרי אימות התשלום"), "public copy reflects auto generation after payment");
assert(SLA_REPLY_SHORT.includes("שליחה למייל"), "public copy mentions email delivery");

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const before = readFileSync(join(root, "pages/services/before-you-sign.astro"), "utf8");
assert(before.includes("SLA_REPLY_SHORT") || before.includes("SLA_BADGE_WITH_ODED"), "before-you-sign uses shared SLA copy");
assert(!before.includes("מענה תוך יום עסקים"), "before-you-sign dropped 1-day promise");

const goready = readFileSync(join(root, "pages/goready.astro"), "utf8");
assert(!goready.includes("24 שעות ימי עבודה"), "GoReady dropped 24h promise");

console.log("sla tests ok");
