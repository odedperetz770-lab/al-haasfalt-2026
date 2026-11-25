# Static performance architecture review

## Three.js (~724 KB production chunk)

Only `HeroOrb.astro` imports it. Loading is already isolated behind a dynamic import after window load/idle, skipped below 768 px, skipped for reduced motion and missing WebGL, capped at 1.5 device pixel ratio, and rendering is paused off-screen. Retain (A) preserves premium interaction at high transfer/parse cost on eligible desktop visits. CSS (B) is cheapest but loses real spatial motion. SVG (C) can preserve a crafted premium wireframe with much lower cost and accessible deterministic motion. Current lazy isolation (D) is the lowest-risk immediate choice and is already implemented. Custom WebGL (E) could be much smaller but raises bespoke shader/rendering maintenance and compatibility risk.

Recommendation: retain current behavior until real-user transfer/interaction evidence is available; prototype an art-directed SVG alongside it and compare quality. Do not remove the premium interaction merely for byte count. A custom WebGL rewrite is justified only if SVG fails the visual bar and desktop engagement warrants maintenance cost.

## Mammoth (~492 KB) and PDF.js (~428 KB)

Both are imported only inside `resume-extract-client.ts` after a user selects a supported file. They are not global route dependencies. PDF.js separately loads its worker; Mammoth uses the browser build. This is appropriate capability-on-demand isolation.

Recommendation: retain dynamic imports, prefetch neither globally, preserve file-type branching, and measure extraction latency/error rates. Further split the upload UI module only if route-level bundle analysis shows wrapper leakage; do not move parsers into the Worker without a runtime-compatibility proof.
