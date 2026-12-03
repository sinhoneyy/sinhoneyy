"""Validate README references, SVG/GIF well-formedness, security constraints, and asset budgets."""

from __future__ import annotations

import argparse
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
MAX_SVG_BYTES = 150 * 1024
MAX_GIF_BYTES = 1024 * 1024
MAX_TOTAL_ASSET_BYTES = 3 * 1024 * 1024

DECORATIVE_PREFIXES = ("assets/dividers/", "assets/about/")

UNSAFE_SVG_PATTERNS = [
    (re.compile(r"<\s*script\b", re.I), "Embedded <script> tag is forbidden"),
    (re.compile(r"<\s*foreignObject\b", re.I), "<foreignObject> is unsupported/unsafe on GitHub README"),
    (re.compile(r"\bon[a-z]+\s*=", re.I), "Inline DOM event handler attribute is forbidden"),
    (re.compile(r"javascript\s*:", re.I), "javascript: URI is forbidden"),
    (re.compile(r"@import\s+url\(", re.I), "External CSS @import is forbidden in self-contained SVGs"),
]


def validate_svg_file(path: Path) -> list[str]:
    """Validate XML well-formedness, accessibility, size budget, and security of one SVG."""
    errors: list[str] = []
    size = path.stat().st_size
    if size > MAX_SVG_BYTES:
        errors.append(f"{path}: size {size} bytes exceeds {MAX_SVG_BYTES} byte target")

    raw = path.read_text(encoding="utf-8")
    for pattern, reason in UNSAFE_SVG_PATTERNS:
        if pattern.search(raw):
            errors.append(f"{path}: {reason}")

    try:
        root = ET.fromstring(raw)
    except ET.ParseError as exc:
        errors.append(f"{path}: invalid XML ({exc})")
        return errors

    if not root.tag.endswith("svg"):
        errors.append(f"{path}: root element is {root.tag}, expected <svg>")

    if not root.attrib.get("viewBox"):
        errors.append(f"{path}: missing viewBox attribute")

    if "@keyframes" in raw and "prefers-reduced-motion" not in raw:
        errors.append(f"{path}: defines @keyframes without prefers-reduced-motion media query")

    return errors


def validate_gif_file(path: Path) -> list[str]:
    """Verify GIF89a header, Netscape infinite loop marker, and size budget."""
    errors: list[str] = []
    size = path.stat().st_size
    if size > MAX_GIF_BYTES:
        errors.append(f"{path}: GIF size {size} bytes exceeds {MAX_GIF_BYTES} byte target")
    data = path.read_bytes()
    if not (data.startswith(b"GIF89a") or data.startswith(b"GIF87a")):
        errors.append(f"{path}: invalid GIF header")
    if b"NETSCAPE2.0" not in data:
        errors.append(f"{path}: missing NETSCAPE2.0 infinite loop block")
    if not data.endswith(b"\x3b"):
        errors.append(f"{path}: missing GIF trailer byte (0x3B)")
    return errors


def validate_readme_links(readme_path: Path, root_dir: Path) -> list[str]:
    """Verify every local image/src/href reference in README.md resolves and has valid alt text."""
    errors: list[str] = []
    if not readme_path.exists():
        return [f"Missing README.md at {readme_path}"]

    text = readme_path.read_text(encoding="utf-8")

    for alt, target in re.findall(r"!\[([^\]]*)\]\(([^)]+)\)", text):
        if not alt.strip():
            errors.append(f"README.md: Markdown image '{target}' has empty alt text")
        if not target.startswith(("http://", "https://", "#")):
            clean = target.split("#", 1)[0].split("?", 1)[0]
            if not (root_dir / clean).exists():
                errors.append(f"README.md: missing local Markdown image target '{clean}'")

    for tag in re.findall(r"<(?:img|source)\b[^>]*>", text, re.I):
        is_img = tag.lower().startswith("<img")
        attr_name = "src" if is_img else "srcset"
        m = re.search(rf'\b{attr_name}\s*=\s*["\']([^"\']+)["\']', tag, re.I)
        if not m:
            errors.append(f"README.md: {tag[:60]} missing {attr_name}")
            continue
        target = m.group(1).strip()
        if not target.startswith(("http://", "https://")):
            clean = target.split("#", 1)[0].split("?", 1)[0]
            if not (root_dir / clean).exists():
                errors.append(f"README.md: missing local asset '{clean}'")
        if is_img:
            alt_m = re.search(r'\balt\s*=\s*["\']([^"\']*)["\']', tag, re.I)
            if not alt_m:
                errors.append(f"README.md: <img> '{target}' missing alt attribute")
            elif not alt_m.group(1).strip() and not any(p in target for p in DECORATIVE_PREFIXES):
                errors.append(f"README.md: <img> '{target}' missing non-empty alt attribute")

    return errors


def validate_workflows(workflows_dir: Path) -> list[str]:
    """Verify GitHub workflow files exist and pin third-party actions to commit SHAs."""
    errors: list[str] = []
    if not workflows_dir.exists():
        return [f"Missing workflows directory: {workflows_dir}"]

    ymls = list(workflows_dir.glob("*.yml")) + list(workflows_dir.glob("*.yaml"))
    if not ymls:
        return [f"No workflow YAML files found in {workflows_dir}"]

    sha_uses_re = re.compile(r"uses:\s*([A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+)@([0-9a-f]{40})\b")
    any_uses_re = re.compile(r"uses:\s*([^\s#]+)")
    for wf in ymls:
        content = wf.read_text(encoding="utf-8")
        if "permissions:" not in content:
            errors.append(f"{wf}: missing explicit permissions block")
        if "timeout-minutes:" not in content:
            errors.append(f"{wf}: missing job timeout-minutes")
        for line_no, line in enumerate(content.splitlines(), 1):
            m = any_uses_re.search(line)
            if m and not sha_uses_re.search(line):
                errors.append(f"{wf}:{line_no}: action '{m.group(1)}' must be pinned to a 40-char commit SHA")

    return errors


def run_validation(root_dir: Path = ROOT_DIR) -> tuple[list[str], dict[str, int]]:
    errors: list[str] = []
    assets_dir = root_dir / "assets"
    total_asset_bytes = 0
    svg_count = 0
    gif_count = 0

    if not assets_dir.exists():
        errors.append(f"Missing assets directory: {assets_dir}")
    else:
        for file_path in sorted(assets_dir.rglob("*")):
            if not file_path.is_file():
                continue
            sz = file_path.stat().st_size
            total_asset_bytes += sz
            ext = file_path.suffix.lower()
            if ext == ".svg":
                svg_count += 1
                errors.extend(validate_svg_file(file_path))
            elif ext == ".gif":
                gif_count += 1
                errors.extend(validate_gif_file(file_path))

        if total_asset_bytes > MAX_TOTAL_ASSET_BYTES:
            errors.append(
                f"Total asset payload {total_asset_bytes} bytes exceeds {MAX_TOTAL_ASSET_BYTES} byte budget"
            )

    errors.extend(validate_readme_links(root_dir / "README.md", root_dir))
    errors.extend(validate_workflows(root_dir / ".github" / "workflows"))

    return errors, {
        "svg_count": svg_count,
        "gif_count": gif_count,
        "total_asset_bytes": total_asset_bytes,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate Midnight Winter assets, README, and workflows.")
    parser.add_argument("--skip-readme", action="store_true", help="Validate assets only")
    args = parser.parse_args()

    errors, stats = run_validation(ROOT_DIR)
    if args.skip_readme:
        errors = [e for e in errors if not e.startswith("README.md:")]

    if errors:
        for err in errors:
            print(f"ERROR: {err}", file=sys.stderr)
        return 1

    print(
        f"Validation passed: {stats['svg_count']} SVGs + {stats['gif_count']} GIFs verified, "
        f"total payload {stats['total_asset_bytes'] / 1024:.1f} KB."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
