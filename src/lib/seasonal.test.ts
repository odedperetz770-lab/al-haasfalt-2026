import assert from "node:assert/strict";
import { effectivePostDate } from "./seasonal.ts";

const winter = { data: { date: "2025-10-20", seasonal: { from: "11-01", to: "03-31" } } };
assert.equal(effectivePostDate(winter, new Date(2026, 10, 13)), "2026-11-01", "inside, before year end");
assert.equal(effectivePostDate(winter, new Date(2027, 0, 10)), "2026-11-01", "inside, after year end wraps back");
assert.equal(effectivePostDate(winter, new Date(2027, 2, 31)), "2026-11-01", "last day of the window");
assert.equal(effectivePostDate(winter, new Date(2026, 10, 1)), "2026-11-01", "first day of the window");
assert.equal(effectivePostDate(winter, new Date(2026, 5, 15)), "2025-10-20", "outside the window keeps the normal date");
assert.equal(effectivePostDate(winter, new Date(2027, 3, 1)), "2025-10-20", "day after the window");
const summer = { data: { date: "2025-01-01", seasonal: { from: "05-01", to: "08-31" } } };
assert.equal(effectivePostDate(summer, new Date(2026, 6, 4)), "2026-05-01", "non-wrapping window");
assert.equal(effectivePostDate(summer, new Date(2026, 10, 4)), "2025-01-01");
assert.equal(effectivePostDate({ data: { date: "2024-02-02" } }, new Date(2026, 10, 13)), "2024-02-02", "no seasonal");
console.log("seasonal ok");
