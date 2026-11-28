#!/usr/bin/env python3
"""
Publishes a KPlayer TV Android TV Box release into updates/latest.json and updates/history.json.

Used automatically by .github/workflows/auto-update.yml right after Gradle builds the APK,
or manually after compiling releases/KPlayer-TV-vX.Y.Z-AndroidTV.apk.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parent.parent
UPDATES_DIR = ROOT / "updates"
LATEST_FILE = UPDATES_DIR / "latest.json"
HISTORY_FILE = UPDATES_DIR / "history.json"


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def load_json(path: Path, default: Any) -> Any:
    if not path.exists():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def parse_notes_from_markdown(md_path: Path) -> list[str]:
    if not md_path.exists():
        return []
    notes: list[str] = []
    for raw in md_path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if line.startswith("- ") or line.startswith("* "):
            cleaned = line[2:].replace("**", "").strip()
            if cleaned:
                notes.append(cleaned[:180])
        if len(notes) >= 6:
            break
    return notes


def main() -> None:
    parser = argparse.ArgumentParser(description="Update KPlayer TV updater manifests.")
    parser.add_argument("--version", required=True, help="Semantic version (e.g. 3.1.0)")
    parser.add_argument("--repo", default="", help="GitHub repository slug (owner/repo)")
    parser.add_argument("--branch", default="main", help="Git branch for updates/ folder")
    parser.add_argument("--apk", default="", help="Path to compiled release APK")
    parser.add_argument("--notes-file", default="releases/RELEASE_NOTES.md", help="Release notes markdown path")
    args = parser.parse_args()

    version = args.version.strip().lstrip("vV")
    repo = args.repo.strip()
    branch = args.branch.strip() or "main"
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    filename = f"KPlayer-TV-v{version}-AndroidTV.apk"
    apk_path = Path(args.apk) if args.apk else (ROOT / "releases" / filename)
    sha256 = ""
    size_bytes = 0
    if apk_path.exists() and apk_path.is_file():
        sha256 = sha256_file(apk_path)
        size_bytes = apk_path.stat().st_size

    existing_latest = load_json(LATEST_FILE, {})
    notes = parse_notes_from_markdown(ROOT / args.notes_file)
    if not notes:
        notes = existing_latest.get("notes") or [
            f"KPlayer TV v{version} para Android TV Box com interface Launcher 10-foot e Auto-Update."
        ]

    release_download_url = (
        f"https://github.com/{repo}/releases/download/v{version}/{filename}" if repo else ""
    )
    release_page_url = f"https://github.com/{repo}/releases/tag/v{version}" if repo else ""

    latest_payload = {
        "version": version,
        "releasedAt": now_iso,
        "repository": repo or existing_latest.get("repository", ""),
        "branch": branch,
        "releasePageUrl": release_page_url,
        "notes": notes,
        "preserveUserPaths": [
            "iptv_usuario/",
            "radios_usuario/",
            "Movies/",
            "Music/",
            "settings.cfg",
            "favorites.txt",
        ],
        "android": {
            "filename": filename,
            "path": f"releases/{filename}",
            "url": release_download_url,
            "releaseUrl": release_download_url,
            "sha256Url": f"{release_download_url}.sha256" if release_download_url else "",
            "sha256": sha256,
            "sizeBytes": size_bytes,
        },
    }

    UPDATES_DIR.mkdir(parents=True, exist_ok=True)
    LATEST_FILE.write_text(
        json.dumps(latest_payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    history = load_json(HISTORY_FILE, {"latest": version, "releases": []})
    releases: list[dict[str, Any]] = [
        r for r in history.get("releases", []) if isinstance(r, dict) and r.get("version") != version
    ]
    releases.insert(
        0,
        {
            "version": version,
            "releasedAt": now_iso,
            "platform": "Android TV Box",
            "apkUrl": release_download_url,
            "sha256": sha256,
            "sizeBytes": size_bytes,
            "notes": notes,
        },
    )
    history_payload = {
        "latest": version,
        "repository": repo or history.get("repository", ""),
        "releases": releases[:20],
    }
    HISTORY_FILE.write_text(
        json.dumps(history_payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    print(f"Updated {LATEST_FILE.relative_to(ROOT)} and {HISTORY_FILE.relative_to(ROOT)} for v{version}")
    if sha256:
        print(f"APK SHA-256: {sha256} ({size_bytes} bytes)")


if __name__ == "__main__":
    main()
