import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { CITY_SEARCH_ITEMS } from "./israel-cities-geo.ts";
import { FILING_GUIDES } from "./filing-guides.ts";
import { DRIVER_AUTHORITY_OPTIONS } from "./driver-shield-authorities.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const timing = readFileSync(join(root, "pages/services/right-timing.astro"), "utf8");
assert(timing.includes("HebrewDateFields"), "right-timing uses day/month/year");
assert(timing.includes("SearchableChoice"), "right-timing city is searchable");
assert(!timing.includes('type="date" name="gregorianDob"'), "native date spinner removed");
assert(CITY_SEARCH_ITEMS.some((c) => c.label === "הוד השרון"), "hod hasharon in city list");

const driver = readFileSync(join(root, "pages/services/driver-shield.astro"), "utf8");
assert(driver.includes("driver-police"), "police filing guide");
assert(driver.includes("driver-municipal"), "municipal filing guide");
assert(driver.includes("SearchableChoice"), "authority searchable");
assert(DRIVER_AUTHORITY_OPTIONS.some((row) => row.track === "police"), "police in authority list");
assert(DRIVER_AUTHORITY_OPTIONS.some((row) => row.label.includes("תל אביב")), "tlv in authority list");

assert(FILING_GUIDES["small-claims"].portalHref.includes("gov.il"));
assert(FILING_GUIDES["small-claims"].portalHref.includes("filing_a_small_claim"));
assert(FILING_GUIDES["driver-police"].where.includes("מפנ"));

const gate = readFileSync(join(root, "components/PaymentGate.astro"), "utf8");
assert(!gate.includes("קורות החיים ופרטי הקשר"), "payment lock is not CV-only");

const disclosure = readFileSync(join(root, "components/HiddenKnowledgeDisclosure.astro"), "utf8");
assert(disclosure.includes("מקורות רשמיים"), "sources button is honest reveal");

console.log("end-user form guidance ok");
