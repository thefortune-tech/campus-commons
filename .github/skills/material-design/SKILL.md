---
name: material-design
description: Build frontend UI following Google's Material Design 3 (M3). Use when creating or editing components, pages, layouts, themes, or styling for web apps with React/TypeScript.
---

# Material Design 3 frontend skill

## Stack defaults
- React + TypeScript + Vite
- Use MUI (`@mui/material`, `@emotion/react`, `@emotion/styled`, `@mui/icons-material`) unless the project already uses another UI library
- Font: Roboto (or Roboto Flex); icons: Material Symbols / `@mui/icons-material`

## Theming (never hardcode colors)
- Define one theme with `createTheme` and wrap the app in `ThemeProvider` + `CssBaseline`
- Use the M3 color roles: primary, on-primary, primary-container, secondary, tertiary, error, surface, surface-variant, outline, background
- Generate the palette from one seed color (Material Theme Builder) and support light and dark mode
- Reference colors only through `theme.palette.*` or the `sx` prop, never raw hex values in components

## Shape, elevation, spacing
- 8px spacing grid (`theme.spacing`)
- Rounded corners: small 8px, medium 12px, large 16px, buttons fully rounded (20px+)
- Prefer tonal surfaces over heavy shadows; keep elevation to levels 0-3

## Typography scale
Use M3 roles: Display, Headline, Title, Body, Label (large/medium/small). Map them to MUI `Typography` variants. Never use arbitrary font sizes.

## Components
- Buttons: filled (primary action), tonal, outlined, text. Only one filled button per view
- Use FAB for the single main action on a screen
- Navigation: top app bar, navigation bar (mobile), navigation rail (tablet), navigation drawer (desktop)
- Cards: elevated, filled, or outlined; use Dialogs sparingly; use Snackbar for feedback
- Text fields: outlined or filled, always with labels and helper/error text

## Layout and responsiveness
- Mobile-first with the Material breakpoints: compact <600px, medium 600-839px, expanded 840px+
- Minimum touch target 48x48px
- Use CSS Grid/Flexbox or MUI `Grid`/`Stack`

## Accessibility (required)
- Contrast: 4.5:1 for text, 3:1 for UI elements
- Visible focus states, aria-labels on icon buttons, full keyboard support
- Respect `prefers-reduced-motion`

## Motion
- Use standard easing (`cubic-bezier(0.2, 0, 0, 1)`), 150-300ms for most transitions

## Output rules
- Build a reusable component per UI piece, in TypeScript with typed props
- Include loading, empty, and error states
- Do not mix in other design systems (no Bootstrap/Tailwind component classes unless asked)
- After generating, list any new dependencies to install


## Anti-slop rules (override anything above)
- Read design.md first. All colours, fonts, radius and spacing come from its tokens only
- Font: one family, weight never above 500, never Inter or Roboto
- Icons: one library and one style from design.md, never Material Symbols/Lucide defaults, corner style matches button radius
- No gradient text, no pill badge above headlines, no glowing cards, no hover shadows on buttons
- Gradients: two token colours max, soft
- No invented stats or testimonials. Use real content or skip the section
- Headings max 2 lines, subtitles max 3 lines. Copy comes only from the section .md files
- Hero: centred, product image peeking in from the bottom or side. Never image-left, text-right
- Features: bento grid with different card sizes, never six identical cards with gradient icon squares
- FAQ: plain divider rows, one open at a time, no card per question
- Pricing: no glowing middle card
- Dashboard: custom floating sidebar with active marker and one large chart panel, not four equal metric cards
- Override @material/web tokens (--md-sys-typescale-*, --md-sys-shape-*, --md-sys-color-*) so components don't look stock
- Build one section at a time, then check mobile one section at a time