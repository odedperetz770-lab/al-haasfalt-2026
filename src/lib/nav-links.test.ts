import { NAV_LINKS } from "../consts.ts";
import { MATCH_ENABLED, isMatchHref } from "./match-visibility.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const labels = NAV_LINKS.filter((link) => !link.featured).map((link) => link.label);

// Four intents (Oded's UX brief, 2026-09-18): who the visitor is, not a list
// of products. Home is deliberately not a text item - it is the logo and the
// first breadcrumb on every menu page.
assert(labels.includes("סוכני שטח"), "field agents is in nav");
assert(labels.includes("מעסיקים"), "employers is in nav");
assert(labels.includes("כלים והסדרת הסכמים מסחריים") || labels.includes("המחלקה המשפטית") || labels.includes("כלים משפטיים והגנה") || labels.includes("חוזים, זכויות ותביעות") || labels.includes("עזרה משפטית בלי עורך דין"), "commercial agreements/legal is in nav");
assert(labels.includes("ידע ומאמרים"), "knowledge/articles is in nav");
assert(!labels.includes("דף הבית"), "home lives on the logo and breadcrumbs, not as a text item");
assert(!labels.includes("הדרכות מקצועיות"), "trainings removed from nav");
assert(labels.length === 4, `header must keep 4 text items, got ${labels.length}: ${labels.join(", ")}`);

const agentChildren = NAV_LINKS.find((link) => link.label === "סוכני שטח")?.children;
assert(!agentChildren?.some((c) => c.href === "/services/field-agent-calculator"), "calculator removed from nav");
assert(agentChildren?.some((c) => c.href === "/database" || c.href === "/database/"), "B2B database reachable from the agents menu");

const legalChildren = NAV_LINKS.find((link) => link.label === "כלים והסדרת הסכמים מסחריים" || link.label === "המחלקה המשפטית" || link.label === "כלים משפטיים והגנה" || link.label === "חוזים, זכויות ותביעות" || link.label === "עזרה משפטית בלי עורך דין")?.children;
assert(!legalChildren?.some((c) => c.href === "/services/employer-claim"), "employer-claim removed from nav");
assert(legalChildren?.some((c) => c.href.startsWith("/services/small-claim-filing")), "small claims is back in legal nav");
for (const slug of ["worsened-terms", "deposit-recovery", "deal-cancellation"]) {
  assert(legalChildren?.some((c) => c.href.startsWith(`/services/${slug}`)), `${slug} is in legal nav`);
}

const employerChildren = NAV_LINKS.find((link) => link.label === "מעסיקים")?.children;
// Human-led services were removed (fully automated site, 2026-10-08).
for (const slug of ["consulting", "circle", "onboarding"]) {
  assert(!NAV_LINKS.flatMap((l) => l.children ?? []).some((c) => c.href.startsWith(`/services/${slug}`)), `${slug} is not in the nav`);
}

// The three former circular header CTAs must still be one tap away.
const allChildHrefs = NAV_LINKS.flatMap((link) => link.children ?? []).map((c) => c.href);
for (const href of ["/services/match-candidate", "/services/right-timing", "/database"].filter((h) => MATCH_ENABLED || !isMatchHref(h))) {
  assert(allChildHrefs.some((h) => h.replace(/\/$/, "") === href.replace(/\/$/, "")), `${href} still reachable from the menu`);
}

console.log("nav-links tests ok");
