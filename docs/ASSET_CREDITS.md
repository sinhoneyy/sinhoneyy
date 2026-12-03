# Asset Credits, Licensing & Attribution

## 1. ASCII Magic Animated Art Library (MIT License)

The procedural ASCII runtime helpers in `scripts/ascii_engine/` (`kit.js`, `glyphs.js`, `canvas.js`) and the four animated winter scenes adapted in [scripts/ascii_engine/scenes.js](../scripts/ascii_engine/scenes.js) are derived from **[kailashsr38/ascii-magic-art](https://github.com/kailashsr38/ascii-magic-art)** (`https://www.ascii-magic.com/ascii`):

```text
MIT License
Copyright (c) 2026 ASCII Magic (ascii-magic.com)
```

Adapted pieces (each recolored to the Midnight Winter palette and refactored for exact periodic phase looping):
- `aurora-cabin-snowfall.js` -> `createAuroraCabinScene()` (`assets/ascii/aurora-cabin-winter.gif`)
- `stars-divider.js` -> `createStarsDividerScene()` (`assets/dividers/aurora-stars-divider.gif`)
- `snow-fox-trot.js` -> `createWinterFoxScene()` (`assets/contributions/winter-fox-contributions.gif`)
- `northern-lights.js` -> `createNorthernLightsFooterScene()` (`assets/footer/winter-footer.gif`)

Notice: Photo-derived pieces listed in upstream `NOTICE` (`ocean-sunset.js`, `starry-ridge.js`) were **not** used.

## 2. ASCII Magic MCP Engine

`data/hero_ascii_base.png` (`1376x768`) was stylized using the authenticated **ASCII Magic MCP** (`stylize_image`, style `characters`, `font_size: 8`, recipe `recipe:v1:eyJ2IjoxLCJmb250U2l6ZSI6OCwiYmdCbHVyIjowLCJicmlnaHRuZXNzIjozOSwiY29udHJhc3QiOjEyNSwicGZ4Ijp7InNjYW5MaW5lcyI6eyJlbmFibGVkIjp0cnVlLCJpbnRlbnNpdHkiOjM0fSwiY2hhckJsb29tIjp7ImVuYWJsZWQiOnRydWV9fX0`) from an original generated winter night landscape, then composited with live procedural snowfall, aurora waves, lake shimmer, flickering cabin light, and `sinhoneyy` typography into `assets/hero/winter-hero.gif`.

## 3. Contribution Visualization Reference

The scheduled GitHub Actions regeneration workflow pattern was informed by [Platane/snk](https://github.com/Platane/snk); the Winter Fox contribution calendar itself is an original Canvas + GIF89a implementation driven by real GitHub contribution data.
