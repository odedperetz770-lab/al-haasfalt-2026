import assert from "node:assert/strict";
import { isShabbatInIsrael } from "./shabbat.ts";

assert.equal(isShabbatInIsrael(new Date("2026-10-03T09:00:00Z")), true, "Saturday noon");
assert.equal(isShabbatInIsrael(new Date("2026-10-02T20:59:00Z")), false, "Friday 23:59 Israel (IDT) is still Friday");
assert.equal(isShabbatInIsrael(new Date("2026-10-02T21:00:00Z")), true, "Saturday 00:00 Israel");
assert.equal(isShabbatInIsrael(new Date("2026-10-03T20:59:00Z")), true, "Saturday 23:59 Israel");
assert.equal(isShabbatInIsrael(new Date("2026-10-03T21:00:00Z")), false, "Sunday 00:00 Israel");
assert.equal(isShabbatInIsrael(new Date("2026-12-05T21:59:00Z")), true, "winter: Saturday 23:59 Israel (IST)");
assert.equal(isShabbatInIsrael(new Date("2026-12-05T22:00:00Z")), false, "winter: Sunday 00:00 Israel");
console.log("shabbat ok");
