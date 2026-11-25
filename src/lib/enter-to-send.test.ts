import assert from "node:assert/strict";
import { isSendEnter } from "./enter-to-send.ts";

const base = { key: "Enter", shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, isComposing: false, keyCode: 13 };

assert.equal(isSendEnter(base), true, "plain Enter sends");
assert.equal(isSendEnter({ ...base, shiftKey: true }), false, "Shift+Enter keeps the newline");
assert.equal(isSendEnter({ ...base, isComposing: true }), false, "Enter during IME composition does not send");
assert.equal(isSendEnter({ ...base, keyCode: 229 }), false, "keyCode 229 does not send");
assert.equal(isSendEnter({ ...base, ctrlKey: true }), false);
assert.equal(isSendEnter({ ...base, altKey: true }), false);
assert.equal(isSendEnter({ ...base, metaKey: true }), false);
assert.equal(isSendEnter({ ...base, key: "a" }), false, "other keys do not send");

console.log("enter-to-send: ok");
