import assert from "node:assert/strict";
import { CONTACT_STEP, isPausedRoute, nextSteps } from "./next-steps.ts";
import { QA_TOPICS } from "./legal-qa.ts";
import { SITE_CATALOG as CATALOG } from "./ai-agents/site-catalog.ts";

// Every /ask topic ends with 2–3 actions, the contact form last, nothing paused.
for (const t of QA_TOPICS) {
  const s = nextSteps(t.referrals);
  assert.ok(s.length >= 2 && s.length <= 3, `${t.id}: ${s.length} steps`);
  assert.deepEqual(s.at(-1), CONTACT_STEP, `${t.id}: contact last`);
  assert.ok(s.every((x) => !isPausedRoute(x.href)), `${t.id}: paused route offered`);
  assert.equal(new Set(s.map((x) => x.href)).size, s.length, `${t.id}: duplicates`);
}

// A single primary tool gets a related tool and the contact form.
const driver = nextSteps([{ label: "מגן נהג", href: "/services/driver-shield/" }]);
assert.deepEqual(driver.map((x) => x.href), ["/services/driver-shield/", "/submission-guides/", "/contact/"]);

// Paused services are never offered, even when they are the match.
for (const href of ["/services/interview-prep/", "/services/consulting/", "/services/circles/", "/services/candidate-screening/"]) {
  assert.ok(isPausedRoute(href), href);
  assert.ok(nextSteps([{ label: "x", href }]).every((x) => x.href !== href), href);
}

// Every catalog route the widget can show yields a valid set.
for (const e of CATALOG) {
  const s = nextSteps([{ label: e.name, href: e.url }]);
  assert.ok(s.length >= 2 && s.at(-1)!.href === "/contact/", e.url);
}
console.log("next-steps ok");
