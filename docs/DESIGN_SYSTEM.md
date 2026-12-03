# Living Winter ASCII Design System

## 1. Visual Philosophy

The profile avoids dashboard panels, rectangular card grids, and synthetic system microtext in favour of a continuous winter world: scenic nighttime artworks rendered via the ASCII Magic engine and MIT animation library paired with borderless, transparent-canvas SVG typography and constellation graphics.

## 2. Colour Palette

Defined centrally in [scripts/theme.py](../scripts/theme.py).

### Nighttime Winter Palette (Scenic GIFs & Dark Mode SVGs)

| Token | Hex | Role |
|---|---|---|
| Midnight Black | `#070D16` | Deep night backdrop |
| Deep Winter Navy | `#0C192A` | Night sky midtone |
| Polar Blue | `#122A40` | Horizon depth & shadows |
| Glacier Blue | `#315779` | Mid-depth ridges & snowdrifts |
| Frost Blue | `#87C5EB` | Primary cool accent & constellations |
| Ice Silver | `#CBE8FA` | Supporting prose & moonlight |
| Snow White | `#F1F8FF` | Display headings & high-contrast ink |
| Aurora Cyan | `#78DFDE` | Primary aurora & active highlight |
| Aurora Green | `#92E4B4` | Peak activity & orbital core |
| Soft Lavender | `#B1AFDF` | Secondary aurora & starlight |
| Warm Cabin Light | `#E9BD79` | Window firelight & winter fox accents |

### Light Mode SVG Variant (Transparent Canvas)

All typographic & diagram SVGs (`tech-constellation`, `master-skills`, `issue2dev`, `winter-stats`, `winter-links`, `frost-wave`, `winter-pine-vignette`) use `background: transparent` with high-contrast dark polar ink (`#0B192C`), glacier blue (`#1C5B8C`), and deep aurora teal (`#0E7478`) on GitHub Light Mode, while scenic GIFs preserve their nighttime cinematic appearance across both themes.

## 3. Typography Scale (`1200px` ViewBox)

- **Hero Username (`sinhoneyy`):** `84px` bold display with soft travelling frost-light gradient shimmer, paired with `22px` supporting copy.
- **Section Titles & Project Headings:** `44px` display headings (`master-skills`, `issue2dev`) and `54px` `tabular-nums` stat figures.
- **Supporting Descriptions & Labels:** `18–22px` clean sans/monospace labels, ensuring comfortable legibility across `320px` mobile to `896px` GitHub desktop width.
