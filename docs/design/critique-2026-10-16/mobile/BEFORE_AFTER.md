# Mobile palette + menu: before / after (390px)

Oded's notes (2026-10-16, on his phone): the colors look AI-made, and the 'תפריט' menu looks unprofessional.

| | Before (live) | After (this branch, local dev) |
|---|---|---|
| Menu, top | ![](before-menu-390.png) | ![](after-menu-390.png) |
| Menu, scrolled | ![](before-menu-390-scroll.png) | ![](after-menu-390-scroll.png) |
| Home, top | ![](before-home-390.png) | ![](after-home-390.png) |
| Home, scrolled | ![](before-home-390-scroll.png) | ![](after-home-390-scroll.png) |

## What changed
- **Menu** (`MobileMenu.astro` + menu block in `global.css`): one white surface, navy text, gold as the only accent.
  - The 4 pastel tiles (green, cream, pink, blue) are now one plain list with small gold tags.
  - Gone: glowing beacon dots, emoji, the waving flag, orange side tabs, and the blue "יש לי שאלה" button.
  - Kept: every link, label and count. No copy changed.
- **Audience switch** (header): the active "סוכנים/מעסיקים" tab was teal or royal blue and is now gold on navy. The emoji are removed.
- **Mobile palette clamp** (`global.css`, `max-width: 1023px` only): Tailwind's sky/blue/indigo/cyan/teal/emerald/rose families now resolve to navy `#2E2118`, slate `#2C3E50` or navy tints. Amber/orange/yellow resolve to gold `#B5533C`, with darker gold `#7A6320` for text so it stays readable on white.
  - The theme's `accent-gold` was orange `#d97706` and is now `#B5533C` on phones.
  - Glowing status dots are hidden on phones.
  - Red (errors) and green (WhatsApp/success) are unchanged on purpose.
- **Desktop is untouched** until Oded approves the direction.

## Not done yet
- Emoji in homepage section titles (🚀, 🔥) and the remaining soft gradients in the dark tools panel.
- Desktop colors (see CRITIQUE.md P3).
