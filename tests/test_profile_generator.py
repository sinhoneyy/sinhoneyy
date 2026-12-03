"""Automated tests for Midnight Winter data parsing, SVG/GIF generation, security, and README validation."""

from __future__ import annotations

import json
import sys
import tempfile
import unittest
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = ROOT_DIR / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from fetch_github_data import compute_contribution_metrics, parse_contributions_html
from generate_assets import ALL_GROUPS, generate_selected
from validate_assets import run_validation, validate_gif_file, validate_svg_file


SAMPLE_CONTRIB_HTML = """
<h2>83 contributions in the last year</h2>
<table>
  <tbody>
    <tr>
      <td id="contribution-day-component-0-0" data-date="2026-01-01" data-level="0"></td>
      <td id="contribution-day-component-0-1" data-date="2026-01-02" data-level="2"></td>
      <td id="contribution-day-component-0-2" data-date="2026-01-03" data-level="4"></td>
    </tr>
  </tbody>
</table>
<tool-tip for="contribution-day-component-0-0">No contributions on January 1.</tool-tip>
<tool-tip for="contribution-day-component-0-1">4 contributions on January 2.</tool-tip>
<tool-tip for="contribution-day-component-0-2">12 contributions on January 3.</tool-tip>
"""


class TestProfileGenerator(unittest.TestCase):
    def test_parse_contributions_html(self) -> None:
        parsed = parse_contributions_html(SAMPLE_CONTRIB_HTML)
        self.assertEqual(parsed["total_last_year"], 83)
        self.assertEqual(len(parsed["days"]), 3)
        self.assertEqual(parsed["days"][0], {"date": "2026-01-01", "level": 0, "count": 0})
        self.assertEqual(parsed["days"][1], {"date": "2026-01-02", "level": 2, "count": 4})
        self.assertEqual(parsed["days"][2], {"date": "2026-01-03", "level": 4, "count": 12})

    def test_compute_contribution_metrics(self) -> None:
        days = [
            {"date": "2026-01-01", "level": 0, "count": 0},
            {"date": "2026-01-02", "level": 2, "count": 4},
            {"date": "2026-01-03", "level": 4, "count": 12},
            {"date": "2026-01-04", "level": 0, "count": 0},
        ]
        metrics = compute_contribution_metrics(days)
        self.assertEqual(metrics["active_days"], 2)
        self.assertEqual(metrics["longest_streak"], 2)
        self.assertEqual(metrics["peak_day"]["count"], 12)

    def test_generate_all_svgs_in_temp_dir(self) -> None:
        cache_path = ROOT_DIR / "data" / "profile_cache.json"
        profile = json.loads(cache_path.read_text(encoding="utf-8"))
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "assets"
            written = generate_selected(profile, set(ALL_GROUPS), assets_dir=out_dir)
            self.assertEqual(len(written), 14)
            for path, size in written:
                self.assertGreater(size, 500)
                self.assertEqual(validate_svg_file(path), [])

    def test_animated_gifs_valid_and_looping(self) -> None:
        expected_gifs = [
            ROOT_DIR / "assets" / "hero" / "winter-hero.gif",
            ROOT_DIR / "assets" / "ascii" / "aurora-cabin-winter.gif",
            ROOT_DIR / "assets" / "dividers" / "aurora-stars-divider.gif",
            ROOT_DIR / "assets" / "contributions" / "winter-fox-contributions.gif",
            ROOT_DIR / "assets" / "footer" / "winter-footer.gif",
        ]
        for gif_path in expected_gifs:
            self.assertTrue(gif_path.exists(), f"Missing GIF: {gif_path}")
            self.assertEqual(validate_gif_file(gif_path), [])

    def test_repository_validation_passes(self) -> None:
        errors, stats = run_validation(ROOT_DIR)
        self.assertEqual(errors, [], f"Validation errors: {errors}")
        self.assertEqual(stats["svg_count"], 14)
        self.assertEqual(stats["gif_count"], 5)


if __name__ == "__main__":
    unittest.main()
