import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// The /services/legal-tech/ quick shortcuts must land on a real subject in
// the inquiry generator (and a tab that exists), never a dead end.
const page = readFileSync(new URL("../pages/services/legal-tech/index.astro", import.meta.url), "utf8");

const selectHtml = page.slice(page.indexOf('<select id="lt-case-type"'), page.indexOf("</select>", page.indexOf('<select id="lt-case-type"')));
const subjects = new Set([...selectHtml.matchAll(/<option value="([a-z_]+)"/g)].map((m) => m[1]));
assert.ok(subjects.size >= 10, "subject select found");
assert.ok(selectHtml.includes('<option value="" disabled selected>'), "subject starts unchosen");

const panes = new Set([...page.matchAll(/id="tab-pane-([a-z-]+)"/g)].map((m) => `tab-${m[1]}`));
const launches = [...page.matchAll(/quickLaunchArm\('([a-z_]+)'(?:,\s*'([a-z-]+)')?\)/g)];
assert.ok(launches.length >= 10, "shortcuts found");
for (const [, subject, tab] of launches) {
  assert.ok(subjects.has(subject), `shortcut subject ${subject} exists in the generator`);
  // A shortcut that names a subject opens the generator with it chosen.
  if (tab) assert.equal(tab, "tab-generator", `shortcut ${subject} opens the generator`);
}
for (const [, tab] of page.matchAll(/switchPortalTab\('([a-z-]+)'\)/g)) {
  assert.ok(panes.has(tab), `tab ${tab} has a pane`);
}

assert.ok(!/מעומד/.test(page), "no unclear 'מעומדת' wording");

console.log("legal-tech shortcuts tests ok");
