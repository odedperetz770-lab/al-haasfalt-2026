// The customer must confirm the self-help acknowledgement before paying, and the
// server must both refuse an order without it and record it (2026-11-05).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const worker = readFileSync(join(root, "src/worker.ts"), "utf8");
const box = readFileSync(join(root, "src/components/ServicePaymentBox.astro"), "utf8") + "\n" + readFileSync(join(root, "src/scripts/service-payment-box.ts"), "utf8");
const ack = readFileSync(join(root, "src/components/SelfHelpAck.astro"), "utf8");

const create = worker.slice(worker.indexOf("async function handleCreatePayPalOrder"), worker.indexOf("async function handleAdminPricesPage"));
assert(/if \(body\.selfHelpAck !== true\) \{/.test(create), "create-order must refuse an order without selfHelpAck, for every service");
assert(create.indexOf("selfHelpAck !== true") < create.indexOf("createCheckoutOrder("), "the check must run before PayPal is called");
assert(/INSERT INTO audit_logs[\s\S]*SELF_HELP_ACK/.test(create), "create-order must record the acknowledgement");

assert(/selfHelpAck: !!\(ackBox\(\) && ackBox\(\)\.checked\)/.test(box), "the payment box must send the checkbox state");
assert(/ackVersion:/.test(box), "the payment box must send the wording version");
assert(/if \(ack && !ack\.checked\)/.test(box), "the payment box must stop before PayPal when the box is unticked");

assert(/data-ack-version="\d{4}-\d{2}-\d{2}"/.test(ack), "SelfHelpAck must carry its wording version");
assert(!ack.includes("14ג(ד)(4)"), "14ג(ד)(4) is goods made to order; documents fall under 14ג(ד)(3)");
assert(!ack.includes("אינו נשמר במאגר מידע קבוע"), "content is kept up to 90 days, so the 'not stored' claim must not return");

// 22.11.2026: the recorded line keeps the version the browser sent, whole (sanitizeHeaderField(..., 20)),
// and the live version (consent-archive.ts) fits in it, so a v2 acceptance is stored as ackVersion=2026-11-21.
assert(/sanitizeHeaderField\(body\.ackVersion, 20\)/.test(create) && /ackVersion=\$\{ackVersion\}/.test(create), "the audit line stores the sent ackVersion");
const liveAck = /LIVE_ACK_VERSION = "([^"]+)"/.exec(readFileSync(join(root, "src/content/consent-archive.ts"), "utf8"))?.[1] ?? "";
assert(liveAck.length > 0 && liveAck.length <= 20 && /^[ -~]+$/.test(liveAck), "the live ackVersion survives sanitizeHeaderField unchanged");
assert(ack.includes(`data-ack-version="${liveAck}"`), "the checkbox sends the live version");

console.log("ok   src/lib/self-help-consent.test.ts");
