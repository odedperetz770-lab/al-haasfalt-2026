# X3: how to read the command (Oded's decisions, 30.10.2026)

The original command: [`X3_COMMAND_ORIGINAL.md`](X3_COMMAND_ORIGINAL.md). The decisions below override it.

## Oded's decisions (30.10.2026)
1. **Colours: the warm palette stays.** Iron rule 7 in the command (Navy #0A192F / Gold #D4AF37) is **cancelled**.
   - CLAUDE.md fixed rule 3 applies: no navy, no gold, no strong orange, no light blue.
   - The palette: cream `#FFFBF4`, dark brown `#2E2118`, terracotta `#B5533C`, olive `#5B6B3A`.
   - The rest of rule 7 stands: RTL, WCAG AA, thumb zone, LCP, no AI images of people.
2. **Build only what's missing.** Each stage starts with a scout that checks what already exists on the site. Only the gaps get built.
   - Don't rebuild something that works, and don't add duplicates.
   - What already exists (do not rebuild):
     - the whole documents section (`/documents/`: agreements, letters, proofreading, articles, signature block, upsells; 29–30.10)
     - small claims and statement of defense with a preview
     - the CV system (cv, cv-custom, executive, templates, ats-keywords.ts)
     - delivery of PDF/Word and Arabic/bilingual
   - "Bugs" that don't exist in this repo: ID number validation already checks `/^\d{5,9}$/` before `padStart` (`documents-signature.ts`, `database-access.ts`, `company-registry.ts`). There is no `default("ישראלי ישראלי")`. There is no `refine(()=>true)`. Don't create files only to "fix" them.
3. **A clean session per stage.** Each stage runs in a new session. Context comes from `docs/x3/PROGRESS.md`, this file and `docs/SYSTEM_BOOK/CURRENT_STATE.md`.

## Oded's decisions after stage 2 (30.10.2026, 09:05)
4. **The Self-Help checkbox (`SelfHelpAck.astro`):** a generic wording for now, in **every service connected to the courts or the law**: small claims, statement of defense, hearing prep / GoReady, the documents section (agreements and letters), building / checking a contract, and similar. The interim wording (Oded asked for a generic one; it can be replaced later):
   > "אני מבין/ה שזהו כלי לעזרה עצמית, שמכין טיוטה לפי הפרטים שמילאתי. הוא אינו ייעוץ משפטי ואינו מחליף עורך דין, ובאחריותי לבדוק את המסמך לפני השימוש בו."
   Wired up in the stage that touches each page (stage 4: /documents/, stage 6: small claims). A stage that touches a page connected to the law adds the checkbox there.
5. **Smart Blur for the free draft: yes, 70%,** as the command suggested. The customer sees about 30% of the draft before payment, and the rest is blurred. The blur is visual only. The full text isn't sent to the browser before payment where the existing flow allows it. If the existing flow sends it anyway, note it in PROGRESS and don't break it.
6. **Watermark: on in every free draft** ("טיוטה לסקירה — על האספלט"), removed after payment. Check the size on a real PDF before turning it on.

## Also holds (CLAUDE.md, above everything else)
- No direct contact details (phone / email / wa.me with a number).
- Mobile matches desktop, no dark mode.
- Oded decides names, services and wording. A new service (e.g. the "evidence transcript" in stage 6) needs his approval before it's built. Unapproved wording goes under `TODO: תוכן ממתין לאישור עודד`.
- No "משפטי" in prominent places.
- Before "done": a browser check at 390 and 1280 with screenshots.
- Deploy = `git push` to main (GitHub Actions). This command authorises a push at the end of a stage, after tests + review pass, with no BLOCKER.
- Never deploy directly with wrangler.
- No real payment, no real email to customers.
- Never delete data from the production database (Oded does that).

## Repo facts the command got wrong
- A test runner already exists: `npm test` (scripts/run-tests.mjs, `*.test.ts` files). Don't install vitest.
- `npm run check` = astro sync + tsc.
- There's no React and no zod. Astro islands only. Adding zod is fine if a stage really needs it.
- The site is a Cloudflare Worker (`al-haasfalt-com`), not Pages.
- Price: the launch rate is 5 ₪ on every service until Oded changes it (memory, 23.10).

## Oded's decisions after stage 4 (30.10.2026, 14:36)
7. **The 5 new stage 4 clauses are approved** (the lease switch, the handover annex, the Subject to Contract memorandum, the fuel card, plus the UI lines). `PENDING_WORDING_LIVE = true`.
8. Oded delegated two small decisions ("I accept any choice"). Decided:
   - **Preparation days before a hearing (`hearing-prep-days`):** stays without a number and the alert stays hidden. There's no verified number from a source, so we don't invent a legal deadline. If Oded or a source gives a number, it gets added to legal-facts with verified:true.
   - **Advance notice in the existing dismissal letter:** stays as is (the `noticePeriod()` calculation that was live before X3). Additive only: nothing working is removed. The new calculator stays hidden until the table is approved.

## Oded's decisions, 31.10.2026: two rules from X4 that apply from now on (X3 and X4)
9. **PayPal runs in Live mode in production and stays that way.** Never change `PAYPAL_MODE`, the URL or the keys, and never add a default to sandbox. The existing payment flow doesn't change. In tests, `fetch` is mocked, and no test calls PayPal. No real payment or refund for testing.
10. **Every new price is read from `src/config/prices.ts`** (currently 5 ₪, a real test). Don't write a price directly in a component. Moving the existing prices there is X4 stage 9.

## X4 (queued after X3)
The command: [`X4_COMMAND.md`](X4_COMMAND.md), stages 8–12. It starts only after X3 stage 7 (tag `x3-complete`), with the same agents, cycle and tracking files.
