"""Centralized Midnight Winter colour tokens, typography scale, and SVG helpers."""

from __future__ import annotations

from dataclasses import dataclass
from xml.sax.saxutils import escape


DISPLAY_FONT = "'Segoe UI', -apple-system, BlinkMacSystemFont, 'Inter', Helvetica, Arial, sans-serif"
MONO_FONT = "'JetBrains Mono', 'Cascadia Code', 'SFMono-Regular', Consolas, monospace"


@dataclass(frozen=True)
class WinterPalette:
    mode: str
    bg: str
    navy: str
    polar: str
    glacier: str
    frost: str
    ice: str
    snow: str
    aurora_cyan: str
    aurora_green: str
    lavender: str
    cabin_amber: str
    muted: str
    track: str
    contrib_levels: tuple[str, str, str, str, str]


# Rich cinematic nighttime palette for dark mode & scenic artworks
DARK_PALETTE = WinterPalette(
    mode="dark",
    bg="#070D16",
    navy="#0C192A",
    polar="#122A40",
    glacier="#315779",
    frost="#87C5EB",
    ice="#CBE8FA",
    snow="#F1F8FF",
    aurora_cyan="#78DFDE",
    aurora_green="#92E4B4",
    lavender="#B1AFDF",
    cabin_amber="#E9BD79",
    muted="#8BA3BA",
    track="#16293E",
    contrib_levels=("#101F33", "#1E4364", "#36729E", "#78DFDE", "#92E4B4"),
)

# High-contrast transparent-canvas ink palette for GitHub Light Mode
LIGHT_PALETTE = WinterPalette(
    mode="light",
    bg="transparent",
    navy="#E6EFF8",
    polar="#D4E4F4",
    glacier="#2B5B84",
    frost="#1C5B8C",
    ice="#294866",
    snow="#0B192C",
    aurora_cyan="#0E7478",
    aurora_green="#167A5A",
    lavender="#535096",
    cabin_amber="#B87A24",
    muted="#46607A",
    track="#DCE8F4",
    contrib_levels=("#E2ECF6", "#B6D2EA", "#6EA4CE", "#296A9B", "#167A5A"),
)


def get_palette(mode: str) -> WinterPalette:
    return DARK_PALETTE if mode == "dark" else LIGHT_PALETTE


def xml_text(value: str) -> str:
    return escape(str(value), {'"': "&quot;", "'": "&apos;"})


def svg_wrap(
    width: int,
    height: int,
    title: str,
    desc: str,
    styles: str,
    defs: str,
    body: str,
    viewbox: str | None = None,
) -> str:
    vb = viewbox or f"0 0 {width} {height}"
    reduced_motion = (
        "@media (prefers-reduced-motion: reduce) {\n"
        "  *, *::before, *::after {\n"
        "    animation-duration: 0.001ms !important;\n"
        "    animation-iteration-count: 1 !important;\n"
        "    transition-duration: 0.001ms !important;\n"
        "  }\n"
        "}"
    )
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" '
        f'width="{width}" height="{height}" role="img" aria-labelledby="svg-title svg-desc">\n'
        f'  <title id="svg-title">{xml_text(title)}</title>\n'
        f'  <desc id="svg-desc">{xml_text(desc)}</desc>\n'
        f'  <defs>\n{defs}\n  </defs>\n'
        f'  <style>\n{styles}\n{reduced_motion}\n  </style>\n'
        f'{body}\n'
        f'</svg>\n'
    )


def deterministic_rng(seed: int):
    state = seed & 0xFFFFFFFF

    def rand() -> float:
        nonlocal state
        state = (1664525 * state + 1013904223) & 0xFFFFFFFF
        return state / 0x100000000

    return rand
