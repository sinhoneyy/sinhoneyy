"""Generate Midnight Winter transparent-canvas animated SVG assets."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from svg_scenery import build_about_vignette_svg, build_frost_wave_divider_svg
from svg_sections import (
    build_project_showcase_svg,
    build_social_links_svg,
    build_tech_constellation_svg,
    build_winter_stats_svg,
)

ROOT_DIR = SCRIPT_DIR.parent
DEFAULT_CACHE = ROOT_DIR / "data" / "profile_cache.json"
ASSETS_DIR = ROOT_DIR / "assets"

ALL_GROUPS = ("dividers", "about", "tech", "projects", "stats", "social")


def write_svg(path: Path, content: str) -> int:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")
    return path.stat().st_size


def find_repo(profile: dict[str, Any], name: str) -> dict[str, Any]:
    for r in profile.get("repos", []):
        if r.get("name") == name:
            return r
    return {"name": name, "stars": 0, "forks": 0, "primary_language": "Code"}


def generate_selected(profile: dict[str, Any], groups: set[str], assets_dir: Path = ASSETS_DIR) -> list[tuple[Path, int]]:
    written: list[tuple[Path, int]] = []
    modes = ("dark", "light")

    if "dividers" in groups:
        for m in modes:
            p = assets_dir / "dividers" / f"frost-wave-{m}.svg"
            written.append((p, write_svg(p, build_frost_wave_divider_svg(m))))

    if "about" in groups:
        for m in modes:
            p = assets_dir / "about" / f"winter-pine-vignette-{m}.svg"
            written.append((p, write_svg(p, build_about_vignette_svg(m))))

    if "tech" in groups:
        for m in modes:
            p = assets_dir / "technologies" / f"tech-constellation-{m}.svg"
            written.append((p, write_svg(p, build_tech_constellation_svg(m))))

    if "projects" in groups:
        for slug in ("master-skills", "issue2dev"):
            repo = find_repo(profile, slug)
            for m in modes:
                p = assets_dir / "projects" / f"{slug}-{m}.svg"
                written.append((p, write_svg(p, build_project_showcase_svg(slug, m, repo))))

    if "stats" in groups:
        for m in modes:
            p = assets_dir / "stats" / f"winter-stats-{m}.svg"
            written.append((p, write_svg(p, build_winter_stats_svg(m, profile))))

    if "social" in groups:
        for m in modes:
            p = assets_dir / "social" / f"winter-links-{m}.svg"
            written.append((p, write_svg(p, build_social_links_svg(m, profile))))

    return written


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate Midnight Winter SVG assets.")
    parser.add_argument("--cache", type=Path, default=DEFAULT_CACHE, help="Path to profile_cache.json")
    parser.add_argument(
        "--only",
        default="all",
        help="Comma-separated asset groups to regenerate (or 'all'): " + ",".join(ALL_GROUPS),
    )
    args = parser.parse_args()

    if not args.cache.exists():
        print(f"ERROR: Cache file not found: {args.cache}. Run scripts/fetch_github_data.py first.", file=sys.stderr)
        return 1

    profile = json.loads(args.cache.read_text(encoding="utf-8"))
    if args.only.strip().lower() == "all":
        groups = set(ALL_GROUPS)
    else:
        groups = {g.strip().lower() for g in args.only.split(",") if g.strip()}
        unknown = groups - set(ALL_GROUPS)
        if unknown:
            print(f"ERROR: Unknown asset group(s): {', '.join(sorted(unknown))}", file=sys.stderr)
            return 1

    written = generate_selected(profile, groups)
    total_bytes = sum(sz for _, sz in written)
    for path, sz in written:
        print(f"  {path.relative_to(ROOT_DIR)} ({sz / 1024:.1f} KB)")
    print(f"Generated {len(written)} SVG assets ({total_bytes / 1024:.1f} KB total).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
