# X3 stage 1 plan: form labels follow the document language

## Problem
`DocumentLanguageSelector` (he | ar | bi) sets `documentLanguage` (hidden input, localStorage
`alhaasfalt_doc_lang`, event `doc-lang-change`). The preview / delivery follow it; the form labels stay Hebrew.

## What exists and is reused (no duplicates)
- The text-node swap pattern of `CvUiLanguage.astro` (Hebrew text is the key, restore on switch back,
  skip `[data-ui-keep]`, keep `<option>` without `value`).
- Arabic labels already written: `AR_FIELD_LABELS` (`documents-agreements-ar.ts`),
  `AR_LETTER_FIELD_LABELS` + `AR_LETTER_OPTION_LABELS` (`documents-letters-ar.ts`), `AR_UI`.
  They are keyed by field name, so they are mapped to the Hebrew label via the field definitions.
- `withEmojiFreeKeys` (`src/lib/ar-dict.ts`).

## Not changed
- The document language (hidden input, localStorage, preview, delivery, `getDocumentLanguage`,
  `setDocumentLanguage`, `doc-lang-change`) - exactly as today.
- No Hebrew wording changes. CV pages keep their own `CvUiLanguage` (labels do not follow the
  document language there: the selector with `withEnglish`, or a page with `#cv-ui-ar-dict`, is skipped).

## New
- `src/i18n/ar.json`: Hebrew label -> Arabic, for form labels that have no Arabic yet
  (small claim wizard + step 2, statement of defense, employer claim, driver shield,
  contract construction, legal-tech case form, templates/[id], before-sign intake, documents "other" box,
  shared form chrome: buttons, step names, errors). Appendix A of the X3 command word for word.
- `src/i18n/index.ts`: `DocLang = "he"|"ar"|"bi"`; `AR` = merged dictionary
  (agreement/letter labels by Hebrew label + ar.json, ar.json wins; through `withEmojiFreeKeys`);
  `t(he, lang)` -> he: the Hebrew, ar: Arabic (or the Hebrew when missing), bi: `"<he> / <ar>"`;
  `isolateSegments(text)` -> runs of digits / Latin / ₪ / dates marked for `<bdi>`.
  No `he.json` / `bilingual.json`: the key is the Hebrew text itself, and bilingual is composed
  from both, so no key can be missing in one language only.
- `src/i18n/doc-ui.ts` (bundled client module, imported by the selector's `<script>`):
  scopes = every `[data-doc-ui]`, plus the closest `form` / `[data-wizard]` of each selector.
  On `doc-lang-change` and on load (`window.getDocumentLanguage()`): restore, then for ar/bi replace
  each matching text node with `<span data-doc-i18n>` (Arabic segments in `<span lang="ar">`,
  numbers / ₪ / Latin in `<bdi>`), and `placeholder` / `aria-label` / `title` with `t()`.
  Scope gets `lang` (`ar` for ar, `he` otherwise) and keeps `dir="rtl"`. A MutationObserver per
  scope covers text the wizards write later. Skips: `[data-ui-keep]`, the selector itself,
  `script/style/textarea/[contenteditable]`, `option` without `value`, document sheets / previews.
- Markup: `data-doc-ui` on `#sc-wizard-section` and `#upload-section` (small claim),
  `#doc-other-box` (documents.astro); `data-ui-keep` on every live document sheet/preview inside a scope.

## Tests
- `src/i18n/i18n.test.ts`: every value contains Arabic script; appendix A entries exact;
  `t()` for he/ar/bi; every `<label>` text in the target forms / every agreement and letter field label
  has an Arabic entry (no missing key); the swap logic switches and restores labels (pure function on
  fake nodes).
- `npm test` + `npm run check`. Browser check at 390 / 1280.

## Machine translations
Everything in `src/i18n/ar.json` that is not appendix A is machine-translated and listed in PROGRESS.
