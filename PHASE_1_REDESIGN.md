# Redesign phase 1: brand foundation

The supplied Oltimo logo was downloaded from `https://oltimo.co.in/wp-content/uploads/2026/02/Oltimo-Logo_page-0001.jpg` and saved locally at `frontend/public/brand/oltimo-logo-original.jpg`. The image remains the original company wordmark; a small SVG favicon uses its orange line and star motif.

## Measured palette

`node backend/scripts/analyze-logo.mjs frontend/public/brand/oltimo-logo-original.jpg` quantizes the image pixels into 8-step colour bins. The strongest nonwhite bins are **#202020** (13,007 pixels) and **#F88828** (892 pixels), with nearby antialiasing bins. Visual inspection confirms the charcoal wordmark and orange accent.

| Token | Day | Night |
| --- | --- | --- |
| Primary / text | `#202020` | `#FAF6EF` |
| Secondary / muted | `#5C554F` | `#CBC2B9` |
| Accent | `#F88828` | `#F88828` |
| Accent text | `#A44D0A` | `#F88828` |
| Background | `#FAF8F4` | `#171717` |
| Surface | `#FFFFFF` | `#242322` |
| Raised surface | `#F4F0EA` | `#2E2B28` |
| Border | `#D7CEC2` | `#655C53` |
| Success | `#246B42` | `#7BD6A0` |
| Danger | `#B0322C` | `#FF9B94` |

The accent text colour in Day mode keeps the orange hue and darkens it for small text. `node frontend/scripts/check-brand-contrast.mjs` checks the main text, muted text, accent text, success, danger and button pairs. The lowest checked ratio is **5.43:1**, above WCAG AA's 4.5:1 normal-text threshold. This checks the new design tokens, not every legacy page component.

## Built in this phase

- Day and Night tokens come from the measured logo colours. The existing `next-themes` setup follows the device setting, remembers manual choice and writes its theme before hydration. A 150 ms colour transition is used for the page surface.
- The header and footer use the local wordmark. The header keeps the three categories visible in a horizontal rail; the mobile menu includes the remaining site and account links.
- The mobile bottom navigation exposes Home, Categories, Search and Cart at all times. Category and search links lead to the existing shop selection and product filters.
- The favicon uses a vector motif from the logo. Social metadata points to the local wordmark.

The homepage sections and existing product flows are still present. Phase 2 of the new brief is the homepage redesign. A visual browser preview was unavailable in this environment; build, lint and token contrast checks completed locally.
