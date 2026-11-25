# Design critique: homepage + /services/ (2026-10-16)

⚠️ DEGRADED: single-context (the harness doesn't allow subagents unless the user asks for them, so the design review and the detector/browser pass both ran here, design review first)

Live site, Playwright, 390×844 and 1280×800 (plus 1280×560, 1366×640 and 844×390 to check the reveal bug).
Screenshots are in this folder. Skills used: impeccable (critique), al-haasfalt-visual-design.
No copy was changed. The only code change is the reveal fix (P0 below).

## Baseline numbers (lab, live site)

| | Mobile 390 | Desktop 1280 |
|---|---|---|
| LCP | ~0.5 s (H1 text) | ~0.3 s (hero paragraph) |
| CLS | 0.022 | 0.012 |
| JS transferred | ~3 KB | ~3 KB |
| Images above the fold | 0 | 0 |
| Page height | 3,773 px | 9,293 px |

The site is fast: text LCP, almost no JS. **Any "signature" effect has to fit inside that.** Right now the site is premium on speed and loses that on looks.

## Design health score (Persuade surface; 7 and 10 n/a)

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | System status | 3 | Breadcrumbs, active tabs and form states are fine |
| 2 | Real-world match | 3 | Field language fits the audience |
| 3 | User control | 3 | Tabs and sheets close properly |
| 4 | Consistency | 1 | 6+ button colors; emoji icons next to line icons; mobile and desktop homepages are two different sites |
| 5 | Error prevention | 3 | Forms have patterns and required fields |
| 6 | Recognition | 2 | Too many entry points (see #2) |
| 7 | Flexibility | n/a | Marketing surface |
| 8 | Minimalist | 1 | 9 sections, ~30 cards and 3 forms on the desktop homepage |
| 9 | Error recovery | 2 | Not deeply tested |
| 10 | Help | n/a | Marketing surface |
| **Total** | | **18/32 (56%)** | **Acceptable**: solid base, but it doesn't read as premium |

## Design specificity verdict

Under the chrome, the page is a generic Tailwind SaaS template: white rounded cards, `slate` grays, a `sky-600` accent, emoji in section titles. Swap the Hebrew and it could be any service marketplace. The brand system (navy, gold, asphalt road) shows up in only two places: the dark field-tools panel and the dotted route card in the desktop hero. Those two are the strongest things on the site, and they're surrounded by off-brand UI.

Detector: 7 findings. Real ones: the gold **side-tab border** on testimonial cards (`index.astro:399,412`, a classic AI-UI tell), and `sky-50` hover states (`index.astro:706`). The three "slate-950 on amber-500" flags are false positives: dark text on gold has fine contrast. The `border-b-2` on a rounded link in `Hero.astro:107` is minor.

## Ranked: what keeps the site from feeling premium

### P0. The whole services section was invisible on short screens (fixed in this branch)
`.reveal` used `threshold: 0.15`. The home services grid is ~3,500 px tall, so on viewports under ~580 px (a laptop with browser chrome, any landscape phone) it can never reach 15% visibility and stays at `opacity: 0`. Reproduced on live at 1280×560 and 844×390. Fix: `threshold: 0` (`BaseLayout.astro`), verified in the browser: all 5 reveal sections now show.

### P1. No hierarchy on desktop: the H1 isn't first
On desktop, the first thing under the header is "במה אפשר לעזור?", a 6-card chooser, and the H1 only comes after it. Above the fold that's 2 portal toggles, 5 nav pills, 6 chooser cards and a support link: **14 choices before the visitor knows whose site this is.** Premium sites are confident: one statement, one action.
**Fix:** hero first (H1 plus one gold CTA plus the route visual), then the chooser as a second step. Cap the visible header at 1 toggle and 3 pills.

### P2. Too much: desktop home is 9,300 px of everything
The homepage repeats `/services/`: the services grid (~20 cards, many of them marked "לפי פנייה" with duplicated descriptions), two working forms (WhatsApp helper, field card) and the lead form, the B2B database block, the blog and About. Each section has the same weight, so nothing reads as important.
**Fix (structure only, no copy changes):** home = hero → 3 flagship services → proof (stats + testimonials) → Oded → blog teaser → one CTA. Everything else links to `/services/`. That's about 5 sections instead of 9.
On mobile it's the reverse problem: home **is** the services portal (the same blocks as `/services/`, with no Oded, no testimonials and no blog). Mobile visitors never meet the person behind the brand.

### P3. Colors drift off brand
Button and link backgrounds on the live homepage, by count: navy and gold (correct), plus **royal blue `#1e3a8a` (16×)**, **blue-700 (2×, "פתח טופס", support)**, **teal `#0f766e`/`#0d9488` (portal toggle)**, **green `#15803d` (WhatsApp connect, 4×)**, amber-600 and **emerald** in the header mega-menu. The desktop H1 accent is **`sky-600`** while the mobile one is gold. The `sky-*` hovers and icons all over the desktop services cards survived this morning's mobile recolor.
**Fix:** every primary action gold `#B5533C` on navy, secondary actions navy or slate `#2C3E50`. Map `sky-*`, `blue-*`, `teal-*` and `emerald-*` to brand tokens. WhatsApp green stays only on the floating WhatsApp button, where it means "WhatsApp".

### P4. Images look like stock or AI
About: a lone silhouette on a mountain at sunset, the most generic "leadership" image there is, sitting next to Oded's personal story. Blog grid: a handshake in a warehouse, a man on the phone by a car, wooden mannequins on red. The skill rule is that every image has to be about the content next to it.
**Fix:** a real photo of Oded for About (only one he provides; don't generate it). For blog cards, use the brand cards already built for Facebook (navy/gold, title, road motif) whenever a post's cover is stock or AI.

### P5. Emoji used as icons
Section titles use 🚀 📄 ⚖️ 🔥 🏆 ✍️ ⏳ while the cards beside them use clean line icons. Emoji render differently on every OS and make the site look cheap.
**Fix:** one line-icon set in gold or navy at a single stroke weight.

### P6. Weak type scale and sameness
Section H2s on desktop are ~20–24 px against a ~36 px H1. Eyebrows are orange-700, not gold. Every section is "eyebrow + H2 + card grid".
**Fix:** Heebo 900 at a real display size for 2–3 key H2s (clamp to ~48 px), gold eyebrows, and vary the section form (one full-bleed navy band, one split, one list).

### P7. Too many floating layers on mobile
At 390 px you can see, all at once: the accessibility button (orange), the WhatsApp button (green), the cookie bar (blue button), the bottom nav, and on desktop a "עוזר חכם" pill. Together they cover about 25% of the first screen.
**Fix:** move the accessibility button into the bottom nav or header, hide the WhatsApp FAB while the cookie bar is open, and make the cookie button navy.

### Persona red flags
- **Casey (field rep, phone, between visits):** lands on the mobile home and gets a services portal with 5 overlays. Never sees who Oded is or any proof. The tools are good, but the page doesn't build trust.
- **Jordan (first-time visitor, desktop):** 14 choices before the H1. Can't tell in 5 seconds whether this is a consultant, a marketplace or a SaaS.
- **Riley (stress test):** short laptop window: the services section was blank (P0, now fixed).

## Signature moment: plan (not built, needs your OK)

**Important context:** the three.js icosahedron (`HeroOrb.astro`) was deliberately removed in commit `9a359372` ("הסרת מראה AI"), and `src/lib/anti-ai-look.test.ts` now fails the build if `<HeroOrb` is mounted. Bringing the orb back would reverse a decision that was already made. The visual-design skill still says the orb is "already in the hero", so the skill is out of date.

**Recommendation: "the road at night".** One asphalt surface for the hero band on both mobile and desktop:
- **Layer 1 (static, 0 JS, ships to everyone):** a navy `#2E2118` hero with an asphalt-grain texture (tiny tiled WebP, ≤6 KB, or an inline SVG `feTurbulence` baked to an image) plus the existing dashed gold center line receding to a vanishing point, in CSS/SVG. This is the LCP-safe base, and it also means mobile gets a hero visual for the first time.
- **Layer 2 (motion, progressive):** the center-line dashes drift toward the viewer slowly (the `route-line-drift` keyframes already exist), with a faint headlight sweep made from a CSS gradient. CSS only, transform and opacity only, compositor-friendly.
- **Layer 3 (optional, desktop only):** a single hand-written fragment shader (~1.5 KB, no library) for wet-asphalt sheen, mounted after `load` with `requestIdleCallback`, only if `(min-width: 768px)`, `prefers-reduced-motion: no-preference`, WebGL is available and `navigator.connection.saveData` isn't set. It pauses with IntersectionObserver when off-screen and on `visibilitychange`, at DPR capped at 1.5 and ~30 fps.
- **Reduced motion:** layers 2 and 3 off, layer 1 stays.

**Mobile performance budget (CI-checkable):**
- LCP stays text: the H1 must remain the LCP element, ≤ 1.0 s lab / ≤ 2.5 s field p75.
- Texture ≤ 6 KB, loaded with `fetchpriority=low` as a CSS background (it can't become LCP).
- No new JS on mobile. Desktop shader ≤ 2 KB gz, loaded after `load`.
- INP: no main-thread work per frame (CSS animations only on mobile). CLS: unchanged (≤ 0.02).
- Measure before and after with Lighthouse mobile (Moto G Power, 4G) on `/` and `/services/`. Block on any LCP regression over 100 ms.

## Lenis, paper-shaders, three.js for this audience

The audience is field-sales people on mid-range Android phones, often on mobile data and in a hurry. Every KB and every battery-heavy effect costs trust.

| Library | Cost | Verdict |
|---|---|---|
| **Lenis** (smooth scroll) | ~3–4 KB gz plus a permanent rAF loop. On touch devices it doesn't smooth native scroll by default, so phones gain nothing. On desktop it takes over the wheel, can break `scroll-mt`/hash anchors (`HashScroll.astro`), the bottom sheets and screen-reader or keyboard scrolling. | **No.** Phone users get nothing from it and desktop users get scroll-jacking. Native `scroll-behavior: smooth` for anchors is enough. |
| **paper-shaders** (`@paper-design/shaders`) | Roughly 10–20 KB gz per shader plus mount code, a WebGL2 context, and a full-screen fragment shader every frame. That's heat and battery on phones. | **Not as a dependency.** The look is right (grain, mesh), but a single ~1.5 KB custom shader (layer 3 above) gets the same result, and the CSS/WebP layer covers mobile. Fine to try for desktop if the custom shader isn't wanted. |
| **three.js** | ~130–170 KB gz minimum (renderer plus scene), roughly 40× the site's current JS, plus GPU work. Still listed in `package.json` but no longer imported anywhere live. | **No.** It was already removed as "AI-looking", and it's far too heavy for a 2D texture effect. Removing the unused `three` dependency is a reasonable follow-up. |

## Questions for Oded
1. Which first: **hierarchy and section cuts** (P1 + P2), or **color consistency** (P3)?
2. Should the mobile homepage introduce you (photo, story, testimonials) before the tools, or stay a tools portal?
3. Can you provide a real photo of yourself to replace the sunset silhouette?
4. Is the "road at night" hero OK as the one signature, given the orb was removed on purpose?
