import { sanitizeOptionalMediaUrl } from "./optional-media-url.ts";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const empty = sanitizeOptionalMediaUrl("");
assert(empty.ok && empty.url === "", "empty ok");
const yt = sanitizeOptionalMediaUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
assert(yt.ok && yt.url.startsWith("https://"), "youtube https ok");
assert(sanitizeOptionalMediaUrl("https://www.tiktok.com/@user/video/1").ok, "tiktok https ok");
assert(!sanitizeOptionalMediaUrl("javascript:alert(1)").ok, "reject javascript");
assert(!sanitizeOptionalMediaUrl("not a url").ok, "reject garbage");

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const goreadySrc = readFileSync(join(root, "pages/goready.astro"), "utf8");
assert(goreadySrc.includes("goready-links") && goreadySrc.includes("goready-transcript"), "goready has links and transcript fields (they replace the single media URL)");

const cleanedLegalPages = [
  "pages/services/small-claim-filing.astro",
  "pages/services/statement-of-defense.astro",
  "pages/services/employer-claim.astro",
  "pages/services/driver-shield.astro",
  "pages/services/contract-construction.astro",
  "components/BeforeSignIntakeForm.astro",
];
for (const rel of cleanedLegalPages) {
  const src = readFileSync(join(root, rel), "utf8");
  assert(!src.includes("OptionalMediaUrlField"), `${rel} cleaned of video URL fields`);
}

const worker = readFileSync(join(root, "worker.ts"), "utf8");
assert(worker.includes("sanitizeOptionalMediaUrl"), "worker persists media URL");
assert(worker.includes("mediaUrlEmailRow"), "worker emails media URL");

const filing = readFileSync(join(root, "pages/services/small-claim-filing.astro"), "utf8");
assert(filing.includes("SMALL_CLAIMS_CEILING"), "filing shows 2026 ceiling");
assert(filing.includes("SMALL_CLAIMS_COURT_LOCATIONS"), "filing has court dropdown");
assert(filing.includes("HowToUpload"), "filing HowToUpload");
assert(filing.includes("ChoiceHelp"), "filing ChoiceHelp");
assert(filing.includes("ArabicServiceCta"), "filing Arabic");
assert(filing.includes("SLA_DELIVERY_LINE"), "filing SLA");

const defense = readFileSync(join(root, "pages/services/statement-of-defense.astro"), "utf8");
assert(defense.includes("SMALL_CLAIMS_COURT_LOCATIONS"), "defense court dropdown");

const matchHub = readFileSync(join(root, "pages/services/match.astro"), "utf8");
assert(!matchHub.includes("candidateFields"), "MATCH hub dropped field-list extra");
assert(!matchHub.includes("MatchComparisonTable"), "MATCH hub dropped comparison table");
assert(!matchHub.includes("המובילה"), "no banned superlative");
assert(!matchHub.includes("SLA_DELIVERY_LINE"), "MATCH hub does not fake report SLA");

const cand = readFileSync(join(root, "pages/services/match-candidate.astro"), "utf8");
assert(cand.includes("ProcessSteps"), "candidate has process steps");
assert(!cand.includes("SLA_DELIVERY_LINE"), "candidate does not fake SLA");

const emp = readFileSync(join(root, "pages/services/match-employer.astro"), "utf8");
assert(emp.includes("ProcessSteps"), "employer has process steps");
assert(!emp.includes("MatchComparisonTable"), "employer dropped duplicate comparison table");

const gate = readFileSync(join(root, "components/CustomerAccountGate.astro"), "utf8");
assert(!/data-cag-register\s+disabled/.test(gate), "register stays enabled");

console.log("optional-media-url + legal intake tests ok");
