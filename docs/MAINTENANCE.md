# Maintenance Guide

## Automated Daily Refresh

`.github/workflows/update-profile.yml` runs daily at `03:17 UTC` and on manual `workflow_dispatch`:

1. Runs `python scripts/fetch_github_data.py --username "${{ github.repository_owner }}"` (with `GITHUB_TOKEN` for GraphQL contributions, falling back to public REST + contributions HTML, and preserving existing `data/profile_cache.json` on failure).
2. Regenerates dynamic SVGs (`python scripts/generate_assets.py --only projects,stats`).
3. If Chrome/Chromium is available on the runner, regenerates `assets/contributions/winter-fox-contributions.gif` via `node scripts/render_winter_gifs.mjs --only contributions`.
4. Validates all assets, README references, workflows, and unit tests before committing changed files.

## Local Regeneration Commands

```bash
# Refresh verified GitHub data
python scripts/fetch_github_data.py

# Regenerate all 14 transparent dark/light SVG assets
python scripts/generate_assets.py --only all

# Regenerate all 5 animated GIFs + static hero PNG (requires local Chrome/Chromium + Node 20+)
node scripts/render_winter_gifs.mjs

# Validate SVGs, GIFs, README links, and workflow SHA pinning
python scripts/validate_assets.py

# Run test suite
python -m unittest discover -s tests -p "test_*.py" -v
```

## Publishing to GitHub

1. Initialize Git in `c:\Users\sinho\Downloads\profilereadme` and push to `https://github.com/sinhoneyy/sinhoneyy` (`main`).
2. Verify GitHub Actions are enabled in repository settings so daily refreshes run automatically.
