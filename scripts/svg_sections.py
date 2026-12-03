"""Borderless, transparent-canvas animated SVG sections with large editorial typography."""

from __future__ import annotations

from typing import Any

from theme import DISPLAY_FONT, MONO_FONT, WinterPalette, get_palette, svg_wrap, xml_text


def _tech_glyph(kind: str, p: WinterPalette) -> str:
    """Clean 28x28 monochrome frost-tinted SVG technology emblem."""
    c1, c2, c3 = p.frost, p.aurora_cyan, p.snow
    icons = {
        "python": (
            f'<rect x="4" y="3" width="12" height="10" rx="4" fill="none" stroke="{c1}" stroke-width="1.8"/>'
            f'<rect x="12" y="15" width="12" height="10" rx="4" fill="none" stroke="{c2}" stroke-width="1.8"/>'
            f'<circle cx="9" cy="7.5" r="1.4" fill="{c3}"/><circle cx="19" cy="20.5" r="1.4" fill="{c3}"/>'
        ),
        "rust": (
            f'<circle cx="14" cy="14" r="8.5" fill="none" stroke="{c1}" stroke-width="1.8" stroke-dasharray="3.2 2.2"/>'
            f'<circle cx="14" cy="14" r="5" fill="none" stroke="{c2}" stroke-width="1.5"/>'
            f'<text x="14" y="17.5" text-anchor="middle" font-family="{MONO_FONT}" font-size="9.5" font-weight="700" fill="{c3}">R</text>'
        ),
        "fastapi": (
            f'<circle cx="14" cy="14" r="9.5" fill="none" stroke="{c2}" stroke-width="1.8"/>'
            f'<polygon points="15.5,7.5 10,15 14,15 12.5,20.5 18,13 14,13" fill="{c3}"/>'
        ),
        "typescript": (
            f'<rect x="3" y="3" width="22" height="22" rx="4" fill="none" stroke="{c1}" stroke-width="1.8"/>'
            f'<text x="14" y="18.5" text-anchor="middle" font-family="{MONO_FONT}" font-size="11.5" font-weight="700" fill="{c3}">TS</text>'
        ),
        "javascript": (
            f'<rect x="3" y="3" width="22" height="22" rx="4" fill="none" stroke="{c2}" stroke-width="1.8"/>'
            f'<text x="14" y="18.5" text-anchor="middle" font-family="{MONO_FONT}" font-size="11.5" font-weight="700" fill="{c3}">JS</text>'
        ),
        "shell": (
            f'<rect x="2.5" y="4.5" width="23" height="19" rx="3.5" fill="none" stroke="{c1}" stroke-width="1.8"/>'
            f'<polyline points="7.5,11 12,14.5 7.5,18" fill="none" stroke="{c2}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<line x1="14.5" y1="18" x2="20" y2="18" stroke="{c3}" stroke-width="2" stroke-linecap="round"/>'
        ),
        "web": (
            f'<polyline points="9,9 3.5,14 9,19" fill="none" stroke="{c1}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<polyline points="19,9 24.5,14 19,19" fill="none" stroke="{c1}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<line x1="16" y1="7" x2="12" y2="21" stroke="{c2}" stroke-width="1.9" stroke-linecap="round"/>'
        ),
        "node": (
            f'<polygon points="14,2.5 24,8.2 24,19.8 14,25.5 4,19.8 4,8.2" fill="none" stroke="{c2}" stroke-width="1.8"/>'
            f'<circle cx="14" cy="14" r="3.4" fill="{c1}"/>'
        ),
        "octokit": (
            f'<circle cx="14" cy="7.5" r="3.2" fill="none" stroke="{c1}" stroke-width="1.8"/>'
            f'<circle cx="7.5" cy="20.5" r="3.2" fill="none" stroke="{c2}" stroke-width="1.8"/>'
            f'<circle cx="20.5" cy="20.5" r="3.2" fill="none" stroke="{c3}" stroke-width="1.8"/>'
            f'<line x1="12.4" y1="10.4" x2="9.1" y2="17.6" stroke="{p.muted}" stroke-width="1.5"/>'
            f'<line x1="15.6" y1="10.4" x2="18.9" y2="17.6" stroke="{p.muted}" stroke-width="1.5"/>'
        ),
        "zod": (
            f'<polygon points="14,3 25,14 14,25 3,14" fill="none" stroke="{c1}" stroke-width="1.8"/>'
            f'<polyline points="10,10.5 18,10.5 10,17.5 18,17.5" fill="none" stroke="{c2}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
        ),
        "vitest": (
            f'<polygon points="14,24 4.5,6.5 23.5,6.5" fill="none" stroke="{c2}" stroke-width="1.8" stroke-linejoin="round"/>'
            f'<polyline points="10.5,11.5 14,18 18.5,10" fill="none" stroke="{c3}" stroke-width="1.8" stroke-linecap="round"/>'
        ),
        "tsup": (
            f'<rect x="4" y="5" width="20" height="18" rx="3" fill="none" stroke="{c1}" stroke-width="1.8"/>'
            f'<line x1="4" y1="11.5" x2="24" y2="11.5" stroke="{c1}" stroke-width="1.5"/>'
            f'<line x1="14" y1="11.5" x2="14" y2="23" stroke="{c2}" stroke-width="1.8"/>'
        ),
        "pnpm": (
            f'<rect x="4.5" y="4.5" width="8" height="8" rx="1.5" fill="none" stroke="{c1}" stroke-width="1.7"/>'
            f'<rect x="15.5" y="4.5" width="8" height="8" rx="1.5" fill="none" stroke="{c2}" stroke-width="1.7"/>'
            f'<rect x="15.5" y="15.5" width="8" height="8" rx="1.5" fill="none" stroke="{c3}" stroke-width="1.7"/>'
            f'<rect x="4.5" y="15.5" width="8" height="8" rx="1.5" fill="none" stroke="{p.muted}" stroke-width="1.7"/>'
        ),
        "actions": (
            f'<circle cx="14" cy="14" r="10" fill="none" stroke="{c1}" stroke-width="1.8"/>'
            f'<polygon points="11.5,9.2 19.5,14 11.5,18.8" fill="{c2}"/>'
        ),
        "mcp": (
            f'<circle cx="7.5" cy="14" r="3" fill="none" stroke="{c2}" stroke-width="1.8"/>'
            f'<circle cx="20.5" cy="7.5" r="3" fill="none" stroke="{c1}" stroke-width="1.8"/>'
            f'<circle cx="20.5" cy="20.5" r="3" fill="none" stroke="{c3}" stroke-width="1.8"/>'
            f'<line x1="10.2" y1="12.6" x2="17.8" y2="8.9" stroke="{c1}" stroke-width="1.6"/>'
            f'<line x1="10.2" y1="15.4" x2="17.8" y2="19.1" stroke="{c2}" stroke-width="1.6"/>'
        ),
        "vercel": (
            f'<polygon points="14,4.5 24.5,22.5 3.5,22.5" fill="none" stroke="{c3}" stroke-width="1.9" stroke-linejoin="round"/>'
        ),
    }
    return icons.get(kind, f'<circle cx="14" cy="14" r="7" fill="none" stroke="{c1}" stroke-width="1.8"/>')


def build_tech_constellation_svg(mode: str) -> str:
    """Borderless 1200x348 animated constellation of verified technologies (clean spacing, zero halo overlap)."""
    p = get_palette(mode)
    W, H = 1200, 348

    rows = [
        ("Languages", 66, [
            ("python", "Python"),
            ("typescript", "TypeScript"),
            ("javascript", "JavaScript"),
            ("rust", "Rust"),
            ("shell", "Shell"),
            ("web", "HTML & CSS"),
        ]),
        ("Runtime & Frameworks", 180, [
            ("node", "Node.js"),
            ("fastapi", "FastAPI"),
            ("octokit", "Octokit"),
            ("zod", "Zod"),
            ("vitest", "Vitest"),
            ("tsup", "tsup"),
        ]),
        ("Tooling & Platforms", 292, [
            ("pnpm", "pnpm"),
            ("actions", "GitHub Actions"),
            ("mcp", "MCP & Agent Skills"),
            ("vercel", "Vercel"),
        ]),
    ]

    nodes_svg = []
    threads_svg = []
    # Subtle ambient starlight dots in background
    star_coords = [(260, 26), (520, 118), (880, 126), (1140, 22), (410, 232), (990, 248), (1105, 312)]
    stars_bg = "".join(
        f'  <circle cx="{sx}" cy="{sy}" r="1.6" fill="{p.frost}" opacity="0.45" class="t-star"/>\n'
        for sx, sy in star_coords
    )

    for r_idx, (cat_label, cy, items) in enumerate(rows):
        nodes_svg.append(
            f'  <text x="20" y="{cy}" font-family="{DISPLAY_FONT}" font-size="21" font-weight="600" fill="{p.frost}">{xml_text(cat_label)}</text>'
        )
        start_x = 315
        step_x = 160 if len(items) == 6 else 215
        pts = []
        for c_idx, (icon_key, name) in enumerate(items):
            nx = start_x + c_idx * step_x
            # Center of icon is at (nx, cy - 10); halo radius is 22 -> bottom at cy + 12; label sits cleanly at cy + 36
            icon_top_y = cy - 24
            pts.append((nx, cy - 10))
            delay = ((r_idx * 6 + c_idx) * 0.42) % 4.2
            nodes_svg.append(
                f'  <g transform="translate({nx - 14}, {icon_top_y})">\n'
                f'    <circle cx="14" cy="14" r="22" fill="{p.polar if mode == "dark" else p.navy}" fill-opacity="0.35" stroke="{p.aurora_cyan}" stroke-width="1" stroke-opacity="0.38" class="t-halo" style="animation-delay: -{delay:.2f}s"/>\n'
                f'    {_tech_glyph(icon_key, p)}\n'
                f'    <text x="14" y="54" text-anchor="middle" font-family="{DISPLAY_FONT}" font-size="16.5" font-weight="500" fill="{p.snow}">{xml_text(name)}</text>\n'
                f'  </g>'
            )
        # Smooth curved constellation arc linking row nodes
        curve_parts = [f"M {pts[0][0]},{pts[0][1]}"]
        for i in range(1, len(pts)):
            x0, y0 = pts[i - 1]
            x1, y1 = pts[i]
            mx = (x0 + x1) / 2
            arc_y = y0 + (-10 if i % 2 == 1 else 10)
            curve_parts.append(f"Q {mx:.1f},{arc_y:.1f} {x1},{y1}")
        threads_svg.append(
            f'  <path d="{" ".join(curve_parts)}" fill="none" stroke="{p.frost}" stroke-width="1.15" stroke-dasharray="4 6" opacity="0.30" class="t-thread"/>'
        )

    defs = ""
    styles = """    @keyframes haloBreathe {
      0%, 100% { opacity: 0.28; transform: scale(0.96); }
      50% { opacity: 0.78; transform: scale(1.05); }
    }
    @keyframes threadFlow {
      from { stroke-dashoffset: 0; }
      to { stroke-dashoffset: -40; }
    }
    @keyframes starPulse {
      0%, 100% { opacity: 0.25; }
      50% { opacity: 0.75; }
    }
    .t-halo { animation: haloBreathe 5.8s ease-in-out infinite; transform-origin: 14px 14px; }
    .t-thread { animation: threadFlow 8s linear infinite; }
    .t-star { animation: starPulse 6.5s ease-in-out infinite; }"""

    body = stars_bg + "\n".join(threads_svg) + "\n" + "\n".join(nodes_svg)
    return svg_wrap(
        W,
        H,
        "Technology Constellation",
        "Animated constellation of languages, frameworks, and tooling: Python, TypeScript, JavaScript, Rust, Shell, HTML and CSS, Node.js, FastAPI, Octokit, Zod, Vitest, tsup, pnpm, GitHub Actions, MCP, and Vercel.",
        styles,
        defs,
        body,
    )


def build_project_showcase_svg(slug: str, mode: str, repo: dict[str, Any]) -> str:
    """Borderless 1200x220 asymmetric animated artwork for each featured repository."""
    p = get_palette(mode)
    W, H = 1200, 220
    stars = repo.get("stars", 0)
    forks = repo.get("forks", 0)
    lang = repo.get("primary_language") or "Code"

    if slug == "master-skills":
        # Asymmetric: Typography Left, Animated 15-Domain Orbital Constellation Right
        cx, cy = 940, 110
        satellites = [
            (832, 54, 0), (924, 34, 1), (1026, 48, 2), (1080, 108, 0),
            (1038, 174, 1), (944, 190, 2), (846, 168, 0), (802, 112, 1),
        ]
        spokes = "".join(
            f'<line x1="{cx}" y1="{cy}" x2="{sx}" y2="{sy}" stroke="{p.frost}" stroke-width="1.3" stroke-dasharray="4 5" opacity="0.55" class="ms-spoke"/>'
            for sx, sy, _ in satellites
        )
        nodes = "".join(
            f'<circle cx="{sx}" cy="{sy}" r="5" fill="{p.ice if g == 0 else p.aurora_cyan if g == 1 else p.lavender}" class="ms-node-{g}"/>'
            for sx, sy, g in satellites
        )
        art = (
            f'  <circle cx="{cx}" cy="{cy}" r="82" fill="none" stroke="{p.frost}" stroke-width="1" stroke-dasharray="3 6" opacity="0.35" class="ms-orbit"/>\n'
            f'  <circle cx="{cx}" cy="{cy}" r="48" fill="none" stroke="{p.aurora_cyan}" stroke-width="1.1" opacity="0.45"/>\n'
            f'  {spokes}\n  {nodes}\n'
            f'  <circle cx="{cx}" cy="{cy}" r="11" fill="{p.aurora_green}" class="ms-core"/>\n'
            f'  <circle cx="{cx}" cy="{cy}" r="20" fill="none" stroke="{p.aurora_green}" stroke-width="1.5" opacity="0.55" class="ms-core"/>'
        )
        styles = """    @keyframes orbitTurn {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    @keyframes spokeFlow {
      from { stroke-dashoffset: 0; }
      to { stroke-dashoffset: -36; }
    }
    @keyframes corePulse {
      0%, 100% { opacity: 0.72; transform: scale(0.95); }
      50% { opacity: 1; transform: scale(1.08); }
    }
    @keyframes satGlow {
      0%, 100% { opacity: 0.45; }
      50% { opacity: 1; }
    }
    .ms-orbit { animation: orbitTurn 34s linear infinite; transform-origin: 940px 110px; }
    .ms-spoke { animation: spokeFlow 4.5s linear infinite; }
    .ms-core { animation: corePulse 4.2s ease-in-out infinite; transform-origin: 940px 110px; }
    .ms-node-0 { animation: satGlow 4.1s ease-in-out infinite; }
    .ms-node-1 { animation: satGlow 5.3s ease-in-out -1.4s infinite; }
    .ms-node-2 { animation: satGlow 6.7s ease-in-out -2.8s infinite; }"""

        text_block = (
            f'  <text x="24" y="68" font-family="{DISPLAY_FONT}" font-size="44" font-weight="700" fill="{p.snow}">master-skills</text>\n'
            f'  <text x="24" y="112" font-family="{DISPLAY_FONT}" font-size="22" fill="{p.ice}">Unified AI-agent skill catalog — 2,658+ skills across 15 domains.</text>\n'
            f'  <line x1="24" y1="142" x2="660" y2="142" stroke="{p.frost}" stroke-width="1.2" opacity="0.35"/>\n'
            f'  <text x="24" y="176" font-family="{MONO_FONT}" font-size="19" fill="{p.aurora_green}">{xml_text(lang)}  ·  ★ {stars}  ·  {forks} forks  ·  MIT</text>'
        )
        title = "master-skills — Animated Skill Constellation"
        desc = f"master-skills: Unified AI-agent skill catalog with {stars} stars and {forks} forks."
    else:
        # Reversed Asymmetric: Animated Repository Intelligence Flow Left, Typography Right
        art = (
            f'  <path d="M 48,110 C 125,45 185,45 256,110 C 325,175 395,175 468,110" fill="none" stroke="{p.frost}" stroke-width="1.6" opacity="0.45"/>\n'
            f'  <path d="M 48,110 C 125,45 185,45 256,110 C 325,175 395,175 468,110" fill="none" stroke="{p.aurora_cyan}" stroke-width="2.4" stroke-dasharray="18 220" stroke-linecap="round" class="i2d-pulse"/>\n'
            f'  <circle cx="48" cy="110" r="14" fill="none" stroke="{p.frost}" stroke-width="2" class="i2d-n1"/>\n'
            f'  <circle cx="48" cy="110" r="5" fill="{p.snow}"/>\n'
            f'  <text x="48" y="150" text-anchor="middle" font-family="{DISPLAY_FONT}" font-size="16" font-weight="600" fill="{p.ice}">Issue</text>\n'
            f'  <circle cx="256" cy="110" r="18" fill="none" stroke="{p.aurora_cyan}" stroke-width="2.2" class="i2d-n2"/>\n'
            f'  <circle cx="256" cy="110" r="6" fill="{p.aurora_green}"/>\n'
            f'  <text x="256" y="74" text-anchor="middle" font-family="{DISPLAY_FONT}" font-size="16" font-weight="600" fill="{p.aurora_cyan}">Repo Analysis</text>\n'
            f'  <circle cx="468" cy="110" r="14" fill="none" stroke="{p.lavender}" stroke-width="2" class="i2d-n3"/>\n'
            f'  <circle cx="468" cy="110" r="5" fill="{p.snow}"/>\n'
            f'  <text x="468" y="150" text-anchor="middle" font-family="{DISPLAY_FONT}" font-size="16" font-weight="600" fill="{p.ice}">PRD &amp; Plan</text>'
        )
        styles = """    @keyframes packetFlow {
      from { stroke-dashoffset: 238; }
      to { stroke-dashoffset: 0; }
    }
    @keyframes stagePulse {
      0%, 100% { opacity: 0.55; transform: scale(0.95); }
      50% { opacity: 1; transform: scale(1.06); }
    }
    .i2d-pulse { animation: packetFlow 3.4s linear infinite; }
    .i2d-n1 { animation: stagePulse 4.5s ease-in-out infinite; transform-origin: 48px 110px; }
    .i2d-n2 { animation: stagePulse 4.5s ease-in-out -1.5s infinite; transform-origin: 256px 110px; }
    .i2d-n3 { animation: stagePulse 4.5s ease-in-out -3.0s infinite; transform-origin: 468px 110px; }"""

        text_block = (
            f'  <text x="520" y="68" font-family="{DISPLAY_FONT}" font-size="44" font-weight="700" fill="{p.snow}">issue2dev</text>\n'
            f'  <text x="520" y="112" font-family="{DISPLAY_FONT}" font-size="21" fill="{p.ice}">Turns GitHub issues into repository-aware plans &amp; PRDs.</text>\n'
            f'  <line x1="520" y1="142" x2="1176" y2="142" stroke="{p.frost}" stroke-width="1.2" opacity="0.35"/>\n'
            f'  <text x="520" y="176" font-family="{MONO_FONT}" font-size="19" fill="{p.aurora_cyan}">{xml_text(lang)}  ·  ★ {stars}  ·  {forks} forks  ·  Apache-2.0</text>'
        )
        title = "issue2dev — Animated Repository Intelligence Flow"
        desc = f"issue2dev: Repository-aware implementation planning with {stars} stars and {forks} forks."

    body = f"""{art}
{text_block}"""

    return svg_wrap(W, H, title, desc, styles, "", body)


def build_winter_stats_svg(mode: str, profile: dict[str, Any]) -> str:
    """Borderless 1200x290 animated GitHub stats & icy byte-composition streams (zero dashboard cards)."""
    p = get_palette(mode)
    W, H = 1200, 290
    summary = profile.get("summary", {})
    contribs = profile.get("contributions", {})
    metrics = contribs.get("metrics", {})
    peak = metrics.get("peak_day", {})
    langs = profile.get("language_distribution_original_repos", [])[:4]

    stats = [
        (str(summary.get("public_repos", 0)), "Public Repositories", p.snow),
        (str(summary.get("total_stars_public_repos", 0)), "Stars Received", p.frost),
        (str(contribs.get("total_last_year", 0)), "Contributions (1Y)", p.aurora_cyan),
        (f"{peak.get('count', 0)}", f"Peak Day ({peak.get('date') or '—'})", p.aurora_green),
    ]

    stat_cols = [150, 445, 745, 1045]
    stat_svgs = []
    for idx, (val, lbl, col) in enumerate(stats):
        cx = stat_cols[idx]
        stat_svgs.append(
            f'  <text x="{cx}" y="82" text-anchor="middle" font-family="{DISPLAY_FONT}" font-size="54" font-weight="700" style="font-variant-numeric: tabular-nums" fill="{col}">{xml_text(val)}</text>\n'
            f'  <text x="{cx}" y="114" text-anchor="middle" font-family="{DISPLAY_FONT}" font-size="18" fill="{p.muted}">{xml_text(lbl)}</text>'
        )

    # Animated icy horizon bar for public repository byte composition
    bar_x, bar_y, bar_w, bar_h = 36, 174, W - 72, 16
    bar_colors = [p.frost, p.aurora_cyan, p.lavender, p.aurora_green]
    curr_x = float(bar_x)
    rects = []
    legends = []
    other_pct = max(0.0, round(100.0 - sum(x["percentage"] for x in langs), 2))
    segments = [(x["name"], x["percentage"]) for x in langs]
    if other_pct > 0:
        segments.append(("Other", other_pct))

    for i, (name, pct) in enumerate(segments):
        col = bar_colors[i % len(bar_colors)]
        sw = max(6.0, (pct / 100.0) * bar_w)
        if i == len(segments) - 1:
            sw = max(6.0, (bar_x + bar_w) - curr_x)
        rects.append(f'<rect x="{curr_x:.1f}" y="{bar_y}" width="{sw:.1f}" height="{bar_h}" fill="{col}"/>')
        curr_x += sw
        lx = 36 + i * 232
        legends.append(
            f'  <g transform="translate({lx}, 220)">\n'
            f'    <circle cx="7" cy="7" r="6" fill="{col}"/>\n'
            f'    <text x="22" y="13" font-family="{DISPLAY_FONT}" font-size="19" font-weight="500" fill="{p.snow}">{xml_text(name)}</text>\n'
            f'    <text x="22" y="38" font-family="{MONO_FONT}" font-size="16" style="font-variant-numeric: tabular-nums" fill="{p.muted}">{pct:.2f}%</text>\n'
            f'  </g>'
        )

    defs = f"""    <clipPath id="st-bar-clip-{mode}">
      <rect x="{bar_x}" y="{bar_y}" width="{bar_w}" height="{bar_h}" rx="8"/>
    </clipPath>
    <linearGradient id="st-shimmer-{mode}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>"""

    styles = """    @keyframes barShimmer {
      from { transform: translateX(-220px); }
      to { transform: translateX(1200px); }
    }
    .st-gleam { animation: barShimmer 5.5s ease-in-out infinite; }"""

    body = f"""{chr(10).join(stat_svgs)}
  <line x1="36" y1="144" x2="{W - 36}" y2="144" stroke="{p.frost}" stroke-width="1" opacity="0.24"/>
  <rect x="{bar_x}" y="{bar_y}" width="{bar_w}" height="{bar_h}" rx="8" fill="{p.track}"/>
  <g clip-path="url(#st-bar-clip-{mode})">
    {''.join(rects)}
    <rect x="0" y="{bar_y}" width="220" height="{bar_h}" fill="url(#st-shimmer-{mode})" class="st-gleam"/>
  </g>
{chr(10).join(legends)}"""

    return svg_wrap(
        W,
        H,
        "GitHub Activity & Language Composition",
        f"Verified GitHub stats: {summary.get('public_repos', 0)} public repositories, {summary.get('total_stars_public_repos', 0)} stars, {contribs.get('total_last_year', 0)} contributions.",
        styles,
        defs,
        body,
    )


def build_social_links_svg(mode: str, profile: dict[str, Any]) -> str:
    """Borderless 1200x104 animated winter constellation icons for verified public links."""
    p = get_palette(mode)
    W, H = 1200, 104
    login = profile.get("user", {}).get("login", "sinhoneyy")

    items = [
        (220, f"github.com/{login}", p.snow, "gh"),
        (600, "sinhoney55@gmail.com", p.aurora_cyan, "mail"),
        (980, "@sinhoney_", p.frost, "ig"),
    ]

    nodes = []
    for idx, (cx, handle, col, kind) in enumerate(items):
        delay = idx * 1.4
        if kind == "gh":
            icon = f'<circle cx="{cx}" cy="34" r="9" fill="none" stroke="{col}" stroke-width="2"/><circle cx="{cx}" cy="34" r="3" fill="{p.aurora_green}"/>'
        elif kind == "mail":
            icon = (
                f'<rect x="{cx - 9.5}" y="26.5" width="19" height="15" rx="3" fill="none" stroke="{col}" stroke-width="1.9"/>'
                f'<polyline points="{cx - 9},{27.5} {cx},{35} {cx + 9},{27.5}" fill="none" stroke="{col}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
            )
        else:
            icon = f'<rect x="{cx - 8.5}" y="25.5" width="17" height="17" rx="5" fill="none" stroke="{col}" stroke-width="2"/><circle cx="{cx}" cy="34" r="3.8" fill="none" stroke="{col}" stroke-width="1.8"/><circle cx="{cx + 5}" cy="29" r="1.2" fill="{p.aurora_cyan}"/>'

        nodes.append(
            f'  <circle cx="{cx}" cy="34" r="20" fill="none" stroke="{p.frost}" stroke-width="1.1" opacity="0.35" class="sig-ring" style="animation-delay: -{delay:.1f}s"/>\n'
            f'  {icon}\n'
            f'  <text x="{cx}" y="80" text-anchor="middle" font-family="{DISPLAY_FONT}" font-size="20" font-weight="500" fill="{col}">{xml_text(handle)}</text>'
        )

    styles = """    @keyframes ringPulse {
      0%, 100% { transform: scale(0.95); opacity: 0.25; }
      50% { transform: scale(1.1); opacity: 0.72; }
    }
    .sig-ring { animation: ringPulse 5.2s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }"""

    body = (
        f'  <path d="M 244,34 Q 410,16 576,34 M 624,34 Q 790,52 956,34" fill="none" stroke="{p.frost}" stroke-width="1.1" stroke-dasharray="4 6" opacity="0.35"/>\n'
        + "\n".join(nodes)
    )
    return svg_wrap(
        W,
        H,
        "Public Links",
        f"Public links for {login}: GitHub, email sinhoney55@gmail.com, and Instagram.",
        styles,
        "",
        body,
    )
