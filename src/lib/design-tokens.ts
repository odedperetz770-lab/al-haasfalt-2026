// Brand tokens for Worker-rendered HTML (admin/portal shell) that never
// goes through Tailwind. Must stay numerically identical to global.css
// `@theme`: asphalt `#24282C` + action blue `#3F4A28`. bgLight stays pure white here
// (printable deliverable, not the site's off-white page background).

export const DESIGN_TOKENS = {
  primaryDark: "#24282C",
  accentGold: "#3F4A28",
  asphaltGrey: "#4a4c50",
  bgLight: "#ffffff",
} as const;
