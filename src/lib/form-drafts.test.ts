import assert from "node:assert/strict";
import { cleanDraft, draftToken, isDraftToken } from "./form-drafts.ts";

const ok = cleanDraft({ path: "/services/employer-claim/", key: "", values: { name: "דני", agree: true, card_number: "4111", password: "x", empty: " " } });
assert.deepEqual(ok, { path: "/services/employer-claim/", key: "", values: { name: "דני", agree: true } }, "sensitive and empty fields are dropped");
assert.equal(cleanDraft({ path: "https://evil.example/", key: "", values: { a: "b" } }), null, "only site paths");
assert.equal(cleanDraft({ path: "//evil.example", key: "", values: { a: "b" } }), null, "no protocol-relative paths");
assert.equal(cleanDraft({ path: "/x/", key: "", values: { password: "x" } }), null, "nothing left to save");
assert.equal((cleanDraft({ path: "/x/", key: "", values: { a: "y".repeat(70000) } })?.values.a as string).length, 5000, "long values are cut");
assert.ok(isDraftToken(draftToken()));
assert.ok(!isDraftToken("../etc"));
console.log("form-drafts ok");
