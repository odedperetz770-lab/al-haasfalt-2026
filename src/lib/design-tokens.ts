// Brand tokens for Worker-rendered HTML (admin/portal shell) that never
// goes through Tailwind. Must stay numerically identical to global.css
// `@theme`: asphalt `#24282C` + action blue `#1F5FBF`. bgLight stays pure white here
// (printable deliverable, not the site's off-white page background).

export const DESIGN_TOKENS = {
  primaryDark: "#24282C",
  accentGold: "#1F5FBF",
  asphaltGrey: "#4a4c50",
  bgLight: "#ffffff",
} as const;
