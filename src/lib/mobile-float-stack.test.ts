import assert from "node:assert/strict";
import { computeFloatStack } from "./mobile-float-stack.ts";

// Phone, banner showing: it covers the bar, buttons float above the taller of the two.
assert.deepEqual(computeFloatStack({ barHeight: 69.4, bannerHeight: 61 }), { bar: 69, floatBottom: 69 });
// Banner dismissed (display:none -> 0): only the bar.
assert.deepEqual(computeFloatStack({ barHeight: 69, bannerHeight: 0 }), { bar: 69, floatBottom: 69 });
// Desktop: bar is md:hidden, banner still there -> banner sits at 0.
assert.deepEqual(computeFloatStack({ barHeight: 0, bannerHeight: 80 }), { bar: 0, floatBottom: 80 });
// Garbage never produces negative / NaN offsets.
assert.deepEqual(computeFloatStack({ barHeight: Number.NaN, bannerHeight: -5 }), { bar: 0, floatBottom: 0 });
console.log("mobile-float-stack ok");
