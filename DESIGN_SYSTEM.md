# Design System Notes — al-haasfalt.com

Internal reference only. This documents the design patterns as they actually
exist in the codebase today — it does not change any font size, color, or
spacing value. Written as part of Phase 2B (Design System Foundation).

## Color tokens

Single source of truth: [`src/lib/design-tokens.ts`](src/lib/design-tokens.ts).

| Token | Hex | Tailwind (`global.css` `@theme`) | Role |
|---|---|---|---|
| `primaryDark` | `#0a192f` | `--color-primary-dark` | Navy — dark backgrounds, primary text on light, WhatsApp button surface |
| `accentGold` | `#d4af37` | `--color-accent-gold` | Gold — CTAs, accents, accessibility-widget surface |
| `asphaltGrey` | `#2c3e50` | `--color-secondary-blue` (legacy token name; holds asphalt grey) | Focus rings, borders, secondary UI |
| `bgLight` | `#ffffff` | `--color-text-light` (legacy token name) | White — light backgrounds, text on dark |

`global.css`'s Tailwind `@theme` block is CSS-native and cannot import a
TypeScript module at build time, so it cannot reference `design-tokens.ts`
directly. `cv-polish-html.ts` (a plain `.ts` file used for Admin/Portal HTML
that never passes through Tailwind) imports `design-tokens.ts` directly. The
two must stay manually synchronized in value — if a color ever changes,
update both.

## Type scale (as used, not prescriptive)

No formal type-scale was ever defined; Tailwind's default `text-xs`
through `text-6xl` steps are used ad hoc throughout. This table documents the
role each step has settled into by usage, so future work can stay consistent
without re-deriving it from scratch each time.

| Class | Approx. size | Occurrences | Typical role observed in the codebase |
|---|---|---|---|
| `text-xs` | 12px | 34 | Micro-labels: badges, meta text, step numbers, fine print |
| `text-sm` | 14px | 75 | Body copy in cards/forms, nav links, secondary text, form labels-adjacent text |
| `text-base` | 16px | 6 | Default body text (mostly implicit — this class rarely needs to be stated explicitly) |
| `text-lg` | 18px | 26 | Sub-headings, card headings, step-wizard headings |
| `text-xl` | 20px | 18 | Section sub-headings, larger card titles |
| `text-2xl` | 24px | 47 | Section headings (most common heading size site-wide) |
| `text-3xl` | 30px | 14 | Page-level headings, larger section headings |
| `text-4xl` | 36px | 6 | Hero-adjacent headings |
| `text-5xl` | 48px | 3 | Hero headline (mobile→tablet step) |
| `text-6xl` | 60px | 5 | Hero headline (desktop step), largest blog/page titles |

Observations, not action items:
- `text-2xl` is the de facto standard section-heading size — the most-used
  heading step by a wide margin.
- Hero headlines (`Hero.astro`, `index.astro`, `blog/[...page].astro`)
  consistently step through `text-4xl` → `text-5xl` → `text-6xl` across
  breakpoints, which is a consistent, intentional pattern already.
- `text-xs`/`text-sm` dominate form and card UI — consistent with a
  content-dense, utilitarian design language rather than an editorial one.

## Shared UI primitives (Phase 2B)

| Component | Path | Purpose |
|---|---|---|
| `WhatsAppIcon` | `src/components/icons/WhatsAppIcon.astro` | Single source for the WhatsApp SVG glyph (previously duplicated in 4 places) |
| `FloatingActionButton` | `src/components/ui/FloatingActionButton.astro` | Shape-only primitive (`w-14 h-14 rounded-full` circle) shared by `WhatsAppButton` and `AccessibilityWidget`'s toggle. Deliberately excludes `fixed` positioning — callers own their own position/color, since `AccessibilityWidget`'s panel anchors via `absolute` to an outer wrapper that must keep its own `fixed` class. |
| `FormField` | `src/components/ui/FormField.astro` | Label + single input/textarea, using the shared border/focus-ring classes. Narrow by design — no hint paragraphs, selects, or dropzones; those stay hand-written per-form. |
| `form-ux.ts` | `src/lib/form-ux.ts` | `showStatus()` and `bindValidityToggle()` — shared status-pill and submit-button-disable logic, copied verbatim from what every form already did. |
| `dropzone.ts` | `src/lib/dropzone.ts` | `setupDropzone()` — shared drag/drop + file-validation flow for `CvPolishForm` and `ResumeUploadForm`. Validation rules (`maxBytes`, `acceptedTypes`) are still supplied by each caller. |

`InquiryForm.astro` is intentionally excluded from the `form-ux`/`dropzone`
extraction: its script uses `<script define:vars={{...}}>`, which Astro
treats as an inline, non-module script that cannot use ESM `import`
statements. Migrating it would require restructuring how server values reach
the client script — a real change, not a mechanical one — so it was left
out of scope for this pass.
