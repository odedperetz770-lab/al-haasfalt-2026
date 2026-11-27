# X3: legal facts waiting for Oded

Source of truth: [`src/content/legal-facts.json`](../../src/content/legal-facts.json).
Only entries with `verified: true` may show on the site. To approve an item, Oded checks
the source and the entry changes to `verified: true` (and gets a precise `source`).

| id | fact | source / what to check | status |
|---|---|---|---|
| `small-claims-ceiling-2026` | small-claims ceiling 39,900 ₪ from 1.1.2026 | **confirmed 30.10.2026** from the primary source: Director of Courts notice of 22.12.2025 under s. 2(ג) of the Courts Order (change of the small-claims amount) 2008, "...תעמוד מיום י\"ב בטבת התשפ\"ו (1 בינואר 2026) על 39,900 שקלים חדשים" ([gov.il fees_3 PDF](https://www.gov.il/BlobFolder/generalpage/fees_3/he/8869-11-19_fees_8869-11-19_fees_scf1126.pdf)) | verified |
| `small-claims-fee-formula` | fee formula: 1% with a minimum | **confirmed 30.10.2026**: Small Claims Regulations (Procedure) 1976, reg. **6(א)(1)-(3)**: "אגרה של 1% משווי התביעה", "לא תפחת ... מ-50 שקלים חדשים", "יעוגל כלפי מעלה לסכום שהוא מכפלה של 5 שקלים" ([nevo, current text as of 14.04.2025](https://www.nevo.co.il/law_html/law00/98563.htm)). Not in the Courts (Fees) Regulations 2007 schedule | verified |
| `atm-12825-12-24` | administrative petition 12825-12-24 | ruling text, court, date, what it decided | waiting |
| `privacy-directive-2026` | privacy directive 2026 | Privacy Protection Authority, name and number | waiting |
| `cap-500-ils-cancelled` | 500 ₪ cap cancelled | which cap, in what context, source | waiting |
| `advance-notice-table` | advance notice days by seniority | Advance Notice for Dismissal and Resignation Law 2001 | waiting |
| `rental-deposit-ceiling` | rental deposit ceiling vs monthly rent | Rental and Loan Law, chapter 2A | waiting |
| `hearing-prep-days` | minimum days between the hearing summons and the hearing | Labour court case law (no fixed number in the law), the number of days Oded approves | waiting |

## Text that appears when a fact is verified (stage 4, approve together with the fact)
- `advance-notice-table` → the calculator box on the termination letter (`src/pages/documents/letters/[kind].astro`):
  "הודעה מוקדמת לפי החוק: N ימים / חודש ימים", "יום אחרון משוער: dd.mm.yyyy" and the band's rule string
  (e.g. "סעיף 3(1): יום אחד בשל כל חודש עבודה, בששת החודשים הראשונים").
- `hearing-prep-days` (value = the number of days) → the risk alert on the hearing summons:
  "בין הזימון לשימוע יש פחות מ-N ימים: ייתכן שלעובד/ת לא יהיה זמן סביר להתכונן."
- Already live before X3 and not from this file: the termination letter footnote and risk alert compute the
  notice from the hard-coded `noticePeriod()` table (`src/data/document-formats.ts:89`). Oded's call whether
  to keep them or hide them until `advance-notice-table` is verified.

## Note for later stages
39,900 ₪ is already hardcoded on the live site (not from this file), e.g.
`src/components/SmallClaimWizard.astro`, `src/components/SmallClaimsTools.astro`,
`src/pages/services/small-claim-filing.astro`, `src/pages/services/before-you-sign.astro`,
`src/lib/ai-agents/site-catalog.ts`. Stage 0 doesn't touch them. Moving them to read from
legal-facts is a decision for the stage that touches those files.

## Stage 5: driver shield (all `verified: false`, nothing shows until approved)
| id | fact | source / what to check | status |
|---|---|---|---|
| `traffic-points-table` | points by offence (speed, red light, phone, bus lane, sign, overtaking, seatbelt, lane change). The values are `null` and Oded fills them in | Traffic Regulations 1961, the points-system schedule (reg. 544 onward). A points reform was reported: check whether it's in force | waiting |
| `traffic-points-thresholds` | 12 points = driving course, 36 = 3-month suspension (`value {course:12, suspension:36}`) | Traffic Regulations, points system. The code also has a 24 band (advanced course) in `knowledge-match.ts`, used in the letter | waiting |
| `traffic-cancel-request-days` | cancellation request within 30 days of service | Criminal Procedure Law 1982, s. 229(ח1) | waiting |
| `traffic-trial-request-days` | request to be tried within 90 days of service | Criminal Procedure Law 1982, s. 229(א)(2) | waiting |
| `ground-lpr-camera` | ground for an LPR-camera ticket (the text is a TODO draft) | which law governs LPR cameras in local authorities | waiting: wording + source |
| `ground-bus-lane-100m` | entering a bus lane within 100 m before a turn (TODO draft) | the Traffic Regulations rule on bus lanes. **The search found no source for 100 m** | waiting: wording + source |
| `ground-amendment-137` | ground under amendment 137 (TODO draft) | Traffic Ordinance amendment 137 (2025): what we found changes the fine ceiling in s. 77. Which ground did the command mean? | waiting: Oded to specify |
| `ground-sign` | a hidden, faulty or unlawfully placed sign (TODO draft) | Traffic Regulations + the traffic-arrangements notice | waiting |

Text that appears when verified (stage 5, `src/components/DriverShield*.astro`, also behind `DRIVER_SHIELD_STAGE5_LIVE`):
the fact text itself, plus the computed date line "המועד האחרון לפי תאריך הדוח: dd.mm.yyyy" and the points bar with the 12/36 marks.
Already live before X3 and not from this file: "30 יום לבקשת ביטול · 90 יום לבקשה להישפט (סעיף 229)"
(`DriverShieldEssentials.astro:20`, `driver-shield.astro:78`, the labels in `driver-shield-track.ts:59-63`). Oded's call whether to keep them.

## Stage 5: checked against primary sources (30.10.2026, at Oded's request)
Oded wrote that he doesn't know how to answer the legal facts. Each one was checked against the official text; `verified: true` only where the
fact matches the source word for word / number for number (`verifiedBy: "Claude, primary source, 30.10.2026"`).

| id | status | source |
|---|---|---|
| `traffic-cancel-request-days` (30) | **confirmed** | Criminal Procedure Law, s. **229(א)(1)**: "תוך שלושים ימים מיום ההמצאה, בקשה לביטול" (the earlier note said 229(ח1), which was wrong). When the vehicle owner wants to show who was driving, the window is 90 days. [nevo, current text as of 04.08.2026](https://www.nevo.co.il/law_html/law00/74903.htm) |
| `traffic-trial-request-days` (90) | **confirmed** | same law, s. **229(א)(2)**: "הודיע, תוך תשעים ימים מיום ההמצאה ... שיש ברצונו להישפט". s. 228(א): applies to every fine offence (ברירת משפט), traffic included |
| `traffic-points-thresholds` (12/36) | **confirmed** | Traffic Regulations 1961, reg. **549(א)** "12 עד 22 נקודות תקפות" → basic course; **549(ג)** "36 נקודות תקפות או יותר" → 3-month suspension. [nevo](https://www.nevo.co.il/law_html/law01/p230_011.htm) (no update date on the page; the text already uses the 2024 "violations" wording). The code's 24 band = reg. 549(ב) "24 עד 34" (further course) |
| `traffic-points-table` | hidden | the per-offence points are in the schedule to the regulations; not copied (long table, and a reform was reported). The radar needs this fact too, so **the radar stays hidden** |
| `ground-lpr-camera` | hidden | no primary source found for an LPR-specific ground |
| `ground-bus-lane-100m` | hidden | no rule with 100 m found in the Traffic Regulations text |
| `ground-amendment-137` | hidden | amendment 137 to the Traffic Ordinance (2025) changes the fine ceiling in s. 77; no driver ground found in it |
| `ground-sign` | hidden | the wording is a draft; no single section was matched |

What shows on the site now: on driver shield, once a ticket date is entered, "בקשה לביטול עד dd.mm.yyyy" (+30) and "בקשה להישפט עד dd.mm.yyyy" (+90),
with "המועד המחייב כתוב על גבי הדוח.". The existing live "30 יום / 90 יום (סעיף 229)" texts now match a confirmed source.

## X4 stage 8: small claims and driver transfer
| id | fact | source / what to check | status |
|---|---|---|---|
| `small-claims-representation-s63` | representation by a lawyer in small claims only with the court's permission | **confirmed 31.10.2026**: Courts Law [consolidated version] 1984, s. **63(א)**, verbatim: "ייצוג בעל דין בבית משפט לתביעות קטנות על ידי עורך דין יהיה רק ברשות בית המשפט ומטעמים מיוחדים שיירשמו" ([nevo law01/055_002, version 01-09-2026](https://www.nevo.co.il/law_html/law01/055_002.htm)) | verified |
| `traffic-owner-transfer-days` | vehicle owner proving who drove: request within 90 days of service (`value` 90) | **confirmed 31.10.2026**: Criminal Procedure Law [consolidated version] 1982, s. **229(א)(1)** with s. 27ב of the Traffic Ordinance ([nevo law00/74903, version 04-08-2026](https://www.nevo.co.il/law_html/law00/74903.htm)) | verified |
| `small-claims-venue-rule` | venue of a small claim: defendant's residence or business, place the obligation arose, place the property was delivered, place of the act or omission | **NOT verified.** Needs reg. **2** of the Small Claims Regulations (Procedure) 1976 from nevo. Only secondary sources found (rulings quoting it). The venue-basis select on the small claim form stays hidden until this is verified | waiting |


## Traffic: winter lights and the administrative traffic law (12.11.2026)
| id | fact | source / what to check | status |
|---|---|---|---|
| `admin-traffic-law-commencement` | commencement of the Administrative Traffic Offences Law postponed to 8.2.2026; second stage 8.8.2026 | **confirmed 12.11.2026** from the primary source: the law s. 47; postponement notice Kovetz HaTakanot 5786, 190 (Wikisource) | verified |
| `winter-daylights-rule` | lights on 1 Nov to 31 Mar outside built-up roads | **confirmed 12.11.2026**: Traffic Regulations 1961, reg. 97(ב)-(ג) (Wikisource, updated text) | verified |
| `winter-daylights-fine` | fine for driving without lights in winter: 100 ILS | **NOT verified.** Found only in news articles. Check against the schedule to the regulations / the Administrative Traffic Offences Law | waiting |

## Stage 5 (command 12.11): winter lights and administrative traffic violations

Shown in two posts: `src/content/blog-posts/winter-headlights-law.md` and `src/content/blog-posts/admin-traffic-violations-law-guide.md` (through `{{fact:ID}}` tokens, resolved at build time by `src/lib/remark-legal-facts.ts`).

| id | fact | source / what to check | status |
|---|---|---|---|
| `admin-traffic-objection-days` | objection within 30 days (90 if "not me", s. 27b), decision within 45 days | Administrative Traffic Offences Law 2024, s. 8(א), 8(ג) (Nevo, text current to 26-08-2026) | verified by Claude from Nevo, for Oded to confirm |
| `admin-traffic-appeal-days` | appeal to the traffic court within 90 days; 30 days after an objection decision | same law, s. 19(ב) | verified by Claude from Nevo, for Oded to confirm |
| `admin-traffic-payment` | pay within 90 days; 30% late surcharge | same law, s. 9(א), 10(ב)(1) | verified by Claude from Nevo, for Oded to confirm |
| `admin-traffic-points` | the notice also states the points recorded against the driver | same law, s. 4(א)(6) | verified by Claude from Nevo, for Oded to confirm |
| `winter-daylights-fine` | fine for driving without lights in winter: 100 ILS | **NOT verified.** Found only in news. Check the schedule to the regulations / the admin law tariffs | waiting (the posts show "הנתון בבדיקה") |
| `winter-daylights-rule` | lights on 1 Nov to 31 Mar outside built-up roads | already verified 12.11.2026 (reg. 97(ב)-(ג)) | verified, now shown in the winter post |
| `admin-traffic-law-commencement` | commencement 8.2.2026, second stage 8.8.2026 | already verified 12.11.2026 (s. 47) | verified, now shown in both posts |


## Stage 5: facts moved out of stage-4 start screens

Hard-coded in the stage-4 start screens, now read from `legal-facts.json`. An unverified fact is not shown (the fact part of the sentence is dropped).

| id | fact | source / what to check | status |
|---|---|---|---|
| `severance-childcare-months` | resignation to care for a child within 9 months of birth (s. 7(א)); `value` 9 | already verified 7.11.2026 | verified, shown (months read from `value`) |
| `small-claims-defense-days` | small claims defense within 30 days (reg. 4(א)) | already verified 6.11.2026 | verified (the combined small claims + Shalom page `statement-of-defense` no longer shows "30 עד 45" in the start screen: 45 has no fact) |
| `severance-health-s6` | resignation for health reasons of the worker or a family member = dismissal, s. 6 | checked 13.11.2026 against the s. 6 text (Wikisource, up to ס"ח תשפ"ו 470; Knesset law 2001162) | verified, shown. Approved by Oded 14.11.2026 |
| `severance-relocation-s8` | resignation on relocation (marriage, development area) = dismissal, s. 8 | checked 13.11.2026 against the s. 8 text (Wikisource, up to ס"ח תשפ"ו 470; Knesset law 2001162) | verified, shown. Approved by Oded 14.11.2026 |
| `resignation-11a-warning-days` | reasonable time to fix before resigning as a dismissed worker; range 7-14 days | **no number of days in the law**; case law ("reasonable time"). Oded decides whether to show a range | waiting (the number is hidden) |
| `wage-protection-s25-deductions` | s. 25 of the Wage Protection Law limits deductions from wages | TODO: nevo text of s. 25 | waiting (the other "סעיף 25" mentions are listed for Oded, not gated yet) |
| `wage-protection-amendment-24-fuel-claim` | "amendment 24 bans deducting fuel / toll / deductible from a sales agent's pay unless a specific annex was signed" | initial check 13.11.2026: per secondary sources (bizportal, workrights) amendment 24 of the Wage Protection Law (2008) concerns the duty to hand over a payslip, not a fuel-deduction ban. **Likely wrong, hidden** until Oded or a primary source decides | likely wrong, hidden |

## Round B2: goready analyzer legal basis (`verified: false`, the card shows "הבסיס החוקי בבדיקה" until approved)
| id | fact | source / what to check | status |
|---|---|---|---|
| `contracts-law-s39-good-faith` | Contracts Law (General Part) 1973, s. 39: good faith in performing a contract | statute text (Nevo / Knesset) | waiting |
| `unjust-enrichment-law-s1` | Unjust Enrichment Law 1979, s. 1: duty to return a benefit received without legal entitlement | statute text (Nevo / Knesset) | waiting |
