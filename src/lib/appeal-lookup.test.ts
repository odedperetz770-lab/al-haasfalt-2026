import assert from "node:assert/strict";
import { validateAppealLookup, generateAppealSessionId, APPEAL_LOOKUP_REQUIRED_MESSAGE } from "./appeal-lookup.ts";

const ok = validateAppealLookup("APP-ABC-123456789ABC", " 12345 ");
assert.equal(ok.ok, true);
if (ok.ok) assert.equal(ok.doh, "12345");

for (const [s, d] of [["APP-X", ""], ["", "123"], [null, "123"], ["APP-X", undefined], ["", ""], ["  ", "123"]] as const) {
  const r = validateAppealLookup(s, d);
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.error, APPEAL_LOOKUP_REQUIRED_MESSAGE);
}
assert.equal(APPEAL_LOOKUP_REQUIRED_MESSAGE, "נדרשים מספר הסימוכין ומספר הדוח");

const ids = new Set<string>();
for (let i = 0; i < 50; i++) {
  const id = generateAppealSessionId();
  assert.match(id, /^APP-[0-9A-Z]+-[0-9A-F]{12}$/);
  ids.add(id);
}
assert.equal(ids.size, 50);
