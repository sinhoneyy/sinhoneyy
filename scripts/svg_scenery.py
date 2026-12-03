"""Borderless animated SVG dividers and winter horizon vignette."""

from __future__ import annotations

from theme import WinterPalette, get_palette, svg_wrap


def build_frost_wave_divider_svg(mode: str) -> str:
    """Delicate 1200x52 animated aurora-frost ribbon divider with zero text labels."""
    p: WinterPalette = get_palette(mode)
    W, H = 1200, 52

    defs = f"""    <linearGradient id="fw-grad-{mode}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="{p.frost}" stop-opacity="0"/>
      <stop offset="25%" stop-color="{p.frost}" stop-opacity="0.45"/>
      <stop offset="50%" stop-color="{p.aurora_cyan}" stop-opacity="0.85"/>
      <stop offset="75%" stop-color="{p.lavender}" stop-opacity="0.50"/>
      <stop offset="100%" stop-color="{p.lavender}" stop-opacity="0"/>
    </linearGradient>"""

    styles = """    @keyframes waveFloat {
      0%, 100% { transform: translateX(-18px); opacity: 0.72; }
      50% { transform: translateX(18px); opacity: 1; }
    }
    @keyframes gemSpin {
      0% { transform: rotate(0deg) scale(1); opacity: 0.8; }
      50% { transform: rotate(180deg) scale(1.12); opacity: 1; }
      100% { transform: rotate(360deg) scale(1); opacity: 0.8; }
    }
    @keyframes orbGlide {
      0% { transform: translateX(-240px); opacity: 0.2; }
      50% { transform: translateX(0px); opacity: 0.95; }
      100% { transform: translateX(240px); opacity: 0.2; }
    }
    .fw-ribbon { animation: waveFloat 11s ease-in-out infinite; }
    .fw-gem { animation: gemSpin 18s linear infinite; transform-origin: 600px 26px; }
    .fw-orb { animation: orbGlide 9s ease-in-out infinite alternate; }"""

    body = f"""  <path d="M 60,26 Q 330,10 600,26 T 1140,26" fill="none" stroke="url(#fw-grad-{mode})" stroke-width="1.6" class="fw-ribbon"/>
  <path d="M 140,28 Q 400,40 600,26 T 1060,24" fill="none" stroke="{p.frost}" stroke-width="0.9" opacity="0.32" class="fw-ribbon"/>
  <circle cx="600" cy="26" r="2.8" fill="{p.aurora_green}" class="fw-orb"/>
  <g class="fw-gem">
    <line x1="600" y1="15" x2="600" y2="37" stroke="{p.frost}" stroke-width="1.3" stroke-linecap="round"/>
    <line x1="590.5" y1="20.5" x2="609.5" y2="31.5" stroke="{p.aurora_cyan}" stroke-width="1.3" stroke-linecap="round"/>
    <line x1="590.5" y1="31.5" x2="609.5" y2="20.5" stroke="{p.lavender}" stroke-width="1.3" stroke-linecap="round"/>
    <circle cx="600" cy="26" r="3" fill="{p.aurora_cyan}"/>
  </g>"""

    return svg_wrap(W, H, "Frost ribbon transition", "Animated winter aurora ribbon divider.", styles, defs, body)


def build_about_vignette_svg(mode: str) -> str:
    """Compact 1200x104 borderless snowy horizon & crescent moon vignette with swaying snow."""
    p: WinterPalette = get_palette(mode)
    W, H = 1200, 104

    defs = f"""    <linearGradient id="vig-line-{mode}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="{p.frost}" stop-opacity="0"/>
      <stop offset="20%" stop-color="{p.frost}" stop-opacity="0.55"/>
      <stop offset="50%" stop-color="{p.aurora_cyan}" stop-opacity="0.8"/>
      <stop offset="80%" stop-color="{p.lavender}" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="{p.lavender}" stop-opacity="0"/>
    </linearGradient>"""

    styles = """    @keyframes vigSnowA {
      0%, 100% { transform: translate(0, 0); opacity: 0.45; }
      50% { transform: translate(8px, 14px); opacity: 0.95; }
    }
    @keyframes vigSnowB {
      0%, 100% { transform: translate(0, 0); opacity: 0.85; }
      50% { transform: translate(-10px, 12px); opacity: 0.35; }
    }
    @keyframes moonGlow {
      0%, 100% { opacity: 0.72; }
      50% { opacity: 1; }
    }
    .vs-a { animation: vigSnowA 7.5s ease-in-out infinite; }
    .vs-b { animation: vigSnowB 9.3s ease-in-out -2s infinite; }
    .v-moon { animation: moonGlow 8s ease-in-out infinite; }"""

    # Soft mountain & pine silhouette horizon spanning 1200px, zero background box
    snow_pts_a = [(180, 26), (340, 18), (520, 32), (760, 22), (960, 34), (1090, 20)]
    snow_pts_b = [(240, 42), (430, 16), (650, 28), (850, 18), (1020, 40)]
    flakes_a = "".join(f'<circle cx="{x}" cy="{y}" r="2.1" fill="{p.frost}" class="vs-a"/>' for x, y in snow_pts_a)
    flakes_b = "".join(f'<circle cx="{x}" cy="{y}" r="1.6" fill="{p.aurora_cyan}" class="vs-b"/>' for x, y in snow_pts_b)

    body = f"""  <!-- Soft snow-ridge line -->
  <path d="M 40,86 Q 190,62 340,78 T 650,70 T 940,76 T 1160,86" fill="none" stroke="url(#vig-line-{mode})" stroke-width="1.6"/>
  <path d="M 120,90 Q 320,74 520,86 T 880,82 T 1100,90" fill="none" stroke="{p.frost}" stroke-width="0.9" opacity="0.35"/>
  <!-- Crescent moon & stars -->
  <g class="v-moon">
    <path d="M 1035,28 A 14,14 0 1,0 1052,45 A 11,11 0 1,1 1035,28 Z" fill="{p.aurora_cyan}"/>
    <circle cx="998" cy="36" r="2" fill="{p.snow}"/>
    <circle cx="1074" cy="24" r="1.6" fill="{p.lavender}"/>
  </g>
  {flakes_a}
  {flakes_b}"""

    return svg_wrap(W, H, "Winter horizon vignette", "Animated snowy ridge line and crescent moon.", styles, defs, body)
