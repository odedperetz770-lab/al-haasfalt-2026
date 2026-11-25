// Brand tokens for Worker-rendered HTML (admin/portal shell) that never
// goes through Tailwind. Must stay numerically identical to global.css
// `@theme`: navy `#1a2a4a` + gold `#f4a236`. bgLight stays pure white here
// (printable deliverable, not the site's off-white page background).

export const DESIGN_TOKENS = {
  primaryDark: "#1a2a4a",
  accentGold: "#f4a236",
  asphaltGrey: "#4a4c50",
  bgLight: "#ffffff",
} as const;
