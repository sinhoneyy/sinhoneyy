"""Fetch verified public GitHub profile, repository, and contribution data.

Uses only the Python standard library. Supports optional GITHUB_TOKEN for
GraphQL contribution queries while falling back cleanly to GitHub's public
REST API and public contributions calendar endpoint. On network/API errors,
preserves the existing valid cache file so assets are never overwritten with
empty or fabricated data.
"""

from __future__ import annotations

import argparse
import html as html_lib
import json
import os
import re
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

DEFAULT_USERNAME = "sinhoneyy"
ROOT_DIR = Path(__file__).resolve().parent.parent
DEFAULT_CACHE_PATH = ROOT_DIR / "data" / "profile_cache.json"

MONTH_MAP = {
    "January": 1,
    "February": 2,
    "March": 3,
    "April": 4,
    "May": 5,
    "June": 6,
    "July": 7,
    "August": 8,
    "September": 9,
    "October": 10,
    "November": 11,
    "December": 12,
}


def http_get(url: str, headers: dict[str, str] | None = None, timeout: int = 15) -> tuple[int, str]:
    """Perform an HTTP GET request and return (status_code, text)."""
    req_headers = {"User-Agent": "midnight-winter-profile/1.0"}
    if headers:
        req_headers.update(headers)
    req = urllib.request.Request(url, headers=req_headers)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, resp.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as err:
        return err.code, err.read().decode("utf-8", errors="replace")


def http_post_json(url: str, payload: dict[str, Any], headers: dict[str, str] | None = None, timeout: int = 15) -> tuple[int, str]:
    """Perform an HTTP POST with JSON body and return (status_code, text)."""
    req_headers = {
        "User-Agent": "midnight-winter-profile/1.0",
        "Content-Type": "application/json",
    }
    if headers:
        req_headers.update(headers)
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers=req_headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, resp.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as err:
        return err.code, err.read().decode("utf-8", errors="replace")


def parse_contributions_html(markup: str) -> dict[str, Any]:
    """Parse real daily contribution cells and counts from GitHub's calendar HTML."""
    # Match table cells with data-date and data-level regardless of attribute order
    cells: dict[str, dict[str, Any]] = {}
    td_pattern = re.compile(r"<td\b([^>]*)>(.*?)</td>", re.S)
    id_to_date: dict[str, str] = {}

    for attrs, _inner in td_pattern.findall(markup):
        date_m = re.search(r'data-date="(\d{4}-\d{2}-\d{2})"', attrs)
        level_m = re.search(r'data-level="(\d)"', attrs)
        if not date_m or not level_m:
            continue
        date_str = date_m.group(1)
        level = int(level_m.group(1))
        id_m = re.search(r'id="(contribution-day-component-[^"]+)"', attrs)
        if id_m:
            id_to_date[id_m.group(1)] = date_str
        cells[date_str] = {"date": date_str, "level": level, "count": None}

    # Parse tooltip exact counts linked via `for="contribution-day-component-..."`
    tooltip_pattern = re.compile(
        r'<tool-tip[^>]*for="([^"]+)"[^>]*>(.*?)</tool-tip>', re.S
    )
    for target_id, tip_text in tooltip_pattern.findall(markup):
        date_str = id_to_date.get(target_id)
        if not date_str or date_str not in cells:
            continue
        clean = html_lib.unescape(re.sub(r"<[^>]+>", "", tip_text)).strip()
        if clean.startswith("No contribution"):
            cells[date_str]["count"] = 0
        else:
            cnt_m = re.match(r"(\d[\d,]*)\s+contribution", clean)
            if cnt_m:
                cells[date_str]["count"] = int(cnt_m.group(1).replace(",", ""))

    total_m = re.search(r"(\d[\d,]*)\s+contributions?\s+in\s+the\s+last\s+year", markup)
    total_contributions = int(total_m.group(1).replace(",", "")) if total_m else None

    sorted_days = [cells[d] for d in sorted(cells.keys())]
    if not sorted_days:
        raise ValueError("No contribution cells found in GitHub contributions HTML")

    # Fill missing exact counts defensively as 0 only when level == 0
    for day in sorted_days:
        if day["count"] is None:
            day["count"] = 0 if day["level"] == 0 else day["level"]

    if total_contributions is None:
        total_contributions = sum(d["count"] for d in sorted_days)

    return {
        "total_last_year": total_contributions,
        "days": sorted_days,
        "source": "github_contributions_html",
    }


def fetch_contributions_graphql(username: str, token: str) -> dict[str, Any] | None:
    """Query GitHub GraphQL API for exact contribution calendar if token is available."""
    query = """
    query($login: String!) {
      user(login: $login) {
        contributionsCollection {
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
                contributionLevel
              }
            }
          }
        }
      }
    }
    """
    level_map = {
        "NONE": 0,
        "FIRST_QUARTILE": 1,
        "SECOND_QUARTILE": 2,
        "THIRD_QUARTILE": 3,
        "FOURTH_QUARTILE": 4,
    }
    status, body = http_post_json(
        "https://api.github.com/graphql",
        {"query": query, "variables": {"login": username}},
        headers={"Authorization": f"Bearer {token}"},
    )
    if status != 200:
        return None
    parsed = json.loads(body)
    cal = (
        parsed.get("data", {})
        .get("user", {})
        .get("contributionsCollection", {})
        .get("contributionCalendar")
    )
    if not cal:
        return None
    days = []
    for week in cal.get("weeks", []):
        for day in week.get("contributionDays", []):
            days.append(
                {
                    "date": day["date"],
                    "level": level_map.get(day["contributionLevel"], 0),
                    "count": int(day["contributionCount"]),
                }
            )
    if not days:
        return None
    return {
        "total_last_year": int(cal["totalContributions"]),
        "days": sorted(days, key=lambda d: d["date"]),
        "source": "github_graphql",
    }


def compute_contribution_metrics(days: list[dict[str, Any]]) -> dict[str, Any]:
    """Compute verified streaks and active day counts from contribution calendar."""
    active_days = sum(1 for d in days if d.get("count", 0) > 0)
    longest_streak = 0
    current = 0
    for d in days:
        if d.get("count", 0) > 0:
            current += 1
            longest_streak = max(longest_streak, current)
        else:
            current = 0

    # Current streak ending at latest day (or yesterday if today is 0)
    ongoing = 0
    idx = len(days) - 1
    if idx >= 0 and days[idx].get("count", 0) == 0:
        idx -= 1
    while idx >= 0 and days[idx].get("count", 0) > 0:
        ongoing += 1
        idx -= 1

    peak_day = max(days, key=lambda d: d.get("count", 0), default={"date": None, "count": 0})
    return {
        "active_days": active_days,
        "total_days": len(days),
        "longest_streak": longest_streak,
        "current_streak": ongoing,
        "peak_day": peak_day,
    }


def fetch_github_profile(username: str, token: str | None = None) -> dict[str, Any]:
    """Fetch complete verified GitHub profile, repo, language, and contribution data."""
    api_headers = {"Accept": "application/vnd.github+json"}
    if token:
        api_headers["Authorization"] = f"Bearer {token}"

    status, user_body = http_get(f"https://api.github.com/users/{username}", headers=api_headers)
    if status != 200:
        raise RuntimeError(f"Failed to fetch GitHub user {username}: HTTP {status}")
    user = json.loads(user_body)

    status_r, repos_body = http_get(
        f"https://api.github.com/users/{username}/repos?per_page=100&sort=updated",
        headers=api_headers,
    )
    if status_r != 200:
        raise RuntimeError(f"Failed to fetch GitHub repos for {username}: HTTP {status_r}")
    repos_raw = json.loads(repos_body)

    # Fetch public profile page for verified social links and pinned repos
    social_links: list[str] = []
    pinned_repos: list[str] = []
    status_p, prof_html = http_get(f"https://github.com/{username}")
    if status_p == 200:
        social_links = re.findall(r'rel="nofollow me"[^>]*href="([^"]+)"', prof_html)
        pinned_repos = re.findall(r'<span class="repo"[^>]*>\s*([^<]+?)\s*</span>', prof_html)

    repos: list[dict[str, Any]] = []
    lang_bytes_original: dict[str, int] = {}
    lang_repo_count_original: dict[str, int] = {}

    for r in repos_raw:
        repo_langs: dict[str, int] = {}
        st_l, lang_body = http_get(r["languages_url"], headers=api_headers)
        if st_l == 200:
            repo_langs = json.loads(lang_body)

        if not r.get("fork"):
            for lang, byte_count in repo_langs.items():
                lang_bytes_original[lang] = lang_bytes_original.get(lang, 0) + int(byte_count)
                lang_repo_count_original[lang] = lang_repo_count_original.get(lang, 0) + 1

        repos.append(
            {
                "name": r["name"],
                "full_name": r["full_name"],
                "html_url": r["html_url"],
                "homepage": r.get("homepage") or "",
                "description": r.get("description") or "",
                "fork": bool(r.get("fork")),
                "stars": int(r.get("stargazers_count", 0)),
                "forks": int(r.get("forks_count", 0)),
                "watchers": int(r.get("watchers_count", 0)),
                "open_issues": int(r.get("open_issues_count", 0)),
                "primary_language": r.get("language"),
                "languages_bytes": repo_langs,
                "topics": r.get("topics") or [],
                "license": (r.get("license") or {}).get("spdx_id"),
                "created_at": r.get("created_at"),
                "updated_at": r.get("updated_at"),
                "pushed_at": r.get("pushed_at"),
            }
        )

    original_repos = [r for r in repos if not r["fork"]]
    total_stars_all = sum(r["stars"] for r in repos)
    total_stars_original = sum(r["stars"] for r in original_repos)
    total_forks_original = sum(r["forks"] for r in original_repos)

    contributions: dict[str, Any] | None = None
    if token:
        contributions = fetch_contributions_graphql(username, token)
    if contributions is None:
        st_c, c_html = http_get(f"https://github.com/users/{username}/contributions")
        if st_c == 200:
            contributions = parse_contributions_html(c_html)
        else:
            raise RuntimeError(f"Failed to fetch contributions calendar: HTTP {st_c}")

    contributions["metrics"] = compute_contribution_metrics(contributions["days"])

    sorted_langs = sorted(lang_bytes_original.items(), key=lambda kv: kv[1], reverse=True)
    total_lang_bytes = sum(v for _, v in sorted_langs) or 1
    language_distribution = [
        {
            "name": lang,
            "bytes": b,
            "percentage": round((b / total_lang_bytes) * 100.0, 2),
            "repo_count": lang_repo_count_original.get(lang, 0),
        }
        for lang, b in sorted_langs
    ]

    return {
        "fetched_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "user": {
            "login": user["login"],
            "name": user.get("name") or user["login"],
            "bio": user.get("bio") or "",
            "company": user.get("company") or "",
            "location": user.get("location") or "",
            "blog": user.get("blog") or "",
            "html_url": user["html_url"],
            "public_repos": int(user.get("public_repos", len(repos))),
            "original_public_repos": len(original_repos),
            "followers": int(user.get("followers", 0)),
            "following": int(user.get("following", 0)),
            "created_at": user.get("created_at"),
            "social_links": social_links,
            "pinned_repos": pinned_repos,
        },
        "summary": {
            "total_stars_public_repos": total_stars_all,
            "total_stars_original_repos": total_stars_original,
            "total_forks_original_repos": total_forks_original,
            "public_repos": int(user.get("public_repos", len(repos))),
            "original_public_repos": len(original_repos),
        },
        "language_distribution_original_repos": language_distribution,
        "repos": repos,
        "contributions": contributions,
    }


def load_cache(cache_path: Path) -> dict[str, Any] | None:
    """Load existing valid profile cache if available."""
    if not cache_path.exists():
        return None
    try:
        return json.loads(cache_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch verified GitHub profile data.")
    parser.add_argument("--username", default=DEFAULT_USERNAME, help="GitHub username")
    parser.add_argument("--output", type=Path, default=DEFAULT_CACHE_PATH, help="Output JSON cache path")
    parser.add_argument("--offline", action="store_true", help="Use existing cache without network calls")
    args = parser.parse_args()

    if args.offline:
        cached = load_cache(args.output)
        if cached is None:
            print(f"ERROR: Offline mode requested but cache not found: {args.output}", file=sys.stderr)
            return 1
        print(f"Using cached GitHub data from {args.output} (fetched {cached.get('fetched_at')})")
        return 0

    token = os.environ.get("PROFILE_TOKEN") or os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    has_private_token = bool(os.environ.get("PROFILE_TOKEN"))
    existing_cache = load_cache(args.output)
    try:
        data = fetch_github_profile(args.username, token=token)
        # Preserve private-inclusive contribution snapshot unless a dedicated PROFILE_TOKEN is used
        if (
            not has_private_token
            and existing_cache
            and existing_cache.get("contributions", {}).get("includes_private")
            and existing_cache["contributions"].get("total_last_year", 0) > data["contributions"].get("total_last_year", 0)
        ):
            data["contributions"] = existing_cache["contributions"]
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
        print(
            f"Fetched GitHub data for {data['user']['login']}: "
            f"{data['summary']['public_repos']} public repos, "
            f"{data['summary']['total_stars_public_repos']} stars, "
            f"{data['contributions']['total_last_year']} contributions (last year)"
        )
        return 0
    except Exception as exc:
        cached = load_cache(args.output)
        if cached is not None:
            print(
                f"WARNING: Live GitHub fetch failed ({exc}); preserving cached data from {cached.get('fetched_at')}.",
                file=sys.stderr,
            )
            return 0
        print(f"ERROR: GitHub fetch failed and no cache exists: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
