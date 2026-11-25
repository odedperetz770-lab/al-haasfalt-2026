// The live consent wording must equal the archived wording of the live version,
// so the text cannot change without a new version (old acceptances keep their text).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CONSENT_ARCHIVE, LIVE_ACK_VERSION } from "./consent-archive.ts";
import { AI_PRIVACY_DISCLOSURE } from "./disclaimers.ts";

const src = join(process.cwd(), "src");
const ack = readFileSync(join(src, "components/SelfHelpAck.astro"), "utf8");
const liveVersion = ack.match(/data-ack-version="([^"]+)"/)?.[1];
assert.equal(liveVersion, LIVE_ACK_VERSION, "SelfHelpAck version = archive's live version");
const archived = CONSENT_ARCHIVE[LIVE_ACK_VERSION];
assert.ok(archived, "live version is archived");
assert.equal(AI_PRIVACY_DISCLOSURE, archived.aiPrivacyDisclosure, "AI_PRIVACY_DISCLOSURE unchanged for this version");
// The note in SelfHelpAck has a link in the middle; compare its visible text.
const note = ack.match(/<span>(הטקסט שהזנתם[\s\S]*?)<\/span>/)?.[1]?.replace(/<a [^>]*>/g, "").replace(/<\/a>/g, "");
assert.equal(note, archived.aiNote, "SelfHelpAck note unchanged for this version");
console.log("consent-archive ok");
