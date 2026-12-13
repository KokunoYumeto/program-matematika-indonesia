"""Links to our removed Zenodo records (410 Gone since Nov 2026) in generated pages and data: the Python twin of
scripts/removed-record-links-v1.mjs, reading the same successor records and giving the same result byte for byte.

A file of one of our records (files/, preview/ or api/.../content) goes to the GitHub release asset whose SHA-256 equals
the file's recorded SHA-256; a link to the record itself or its DOI goes to the GitHub release or releases page named in
the successor records. Any other link to one of our records loses its anchor and keeps its text; a bare URL of such a
record becomes an empty string. Third-party records (ids below 21,000,000, e.g. The Turing Way) are untouched, and so is
a URL that goes on with a path none of these forms has (rewriting part of it would make a broken link)."""
from __future__ import annotations

import json
import re
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[1]
OURS = 21_000_000


def _load(path: str):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))


_FILE_SUCCESSORS = {row["name"]: row["github_url"]
                    for row in _load("backend/authority/removed-record-file-successors-20261119.json")["successors"]}
_URL_SUCCESSORS = {row["from"]: row["to"]
                   for row in _load("backend/authority/removed-record-url-successors-20261119.json")["successors"]}
_MAP_20261211 = _load("backend/authority/removed-record-successors-20261211.json")
_RECORD_FILE_SUCCESSORS: dict[str, str] = {}
_RECORD_SUCCESSORS: dict[str, str] = {}
for _row in _MAP_20261211["file_successors"]:
    for _from in _row["from"]:
        _URL_SUCCESSORS.setdefault(_from, _row["to"])
    _RECORD_FILE_SUCCESSORS[f"{_row['record']}/{_row['name']}"] = _row["to"]
for _row in _MAP_20261211["record_successors"]:
    for _from in _row["from"]:
        _URL_SUCCESSORS.setdefault(_from, _row["to"])
    _RECORD_SUCCESSORS[str(_row["record"])] = _row["to"]

RECORD_URL = re.compile(
    r"""https?://(?:www\.)?(?:zenodo\.org/(?:api/)?records?/(\d+)(?:/(?:files|preview)/([^"'\s<>?#/]+)(?:/content)?"""
    r"""(?:\?download=1)?|/?)(?![A-Za-z0-9_/])|doi\.org/10\.5281/zenodo\.(\d+)/?(?![A-Za-z0-9_/]))""")
ANCHOR = re.compile(
    r"""<a\b[^>]*\bhref=(["'])(https?://(?:www\.)?(?:zenodo\.org/(?:api/)?records?/(\d+)[^"']*|"""
    r"""doi\.org/10\.5281/zenodo\.(\d+)[^"']*))\1[^>]*>([\s\S]*?)</a>""")


def _successor(url: str, record: str, file: str | None):
    if int(record) < OURS:
        return None
    if url in _URL_SUCCESSORS:
        return _URL_SUCCESSORS[url]
    if file:
        name = unquote(file)
        if f"{record}/{name}" in _RECORD_FILE_SUCCESSORS:
            return _RECORD_FILE_SUCCESSORS[f"{record}/{name}"]
        if name in _FILE_SUCCESSORS:
            return _FILE_SUCCESSORS[name]
        return ""
    return _RECORD_SUCCESSORS.get(str(record), "")


def removed_record_successor(url: str):
    """None: not a link to one of our records; '': ours, with no successor; else the successor URL."""
    m = RECORD_URL.fullmatch(url)
    if not m:
        return None
    return _successor(url, m.group(1) or m.group(3), m.group(2))


def rehome_removed_record_links(value):
    is_bytes = isinstance(value, (bytes, bytearray))
    text = bytes(value).decode("utf-8") if is_bytes else str(value)

    def step1(m):
        nxt = _successor(m.group(0), m.group(1) or m.group(3), m.group(2))
        return nxt if nxt else m.group(0)

    def step2(m):
        return m.group(0) if int(m.group(3) or m.group(4)) < OURS else m.group(5)

    def step3(m):
        return m.group(0) if int(m.group(1) or m.group(3)) < OURS else ""

    out = RECORD_URL.sub(step1, text)
    out = ANCHOR.sub(step2, out)
    out = RECORD_URL.sub(step3, out)
    return out.encode("utf-8") if is_bytes else out


def count_removed_record_links(value) -> int:
    text = bytes(value).decode("utf-8") if isinstance(value, (bytes, bytearray)) else str(value)
    return sum(1 for m in RECORD_URL.finditer(text) if int(m.group(1) or m.group(3)) >= OURS)


# Since 13 Dec 2026, for links that learners follow: the corrected releases of 11 Dec (as in removed-record-links-v1.mjs:
# docs/interface/evidence/release-successors-readback-20261211.json; B80's two repositories held). Evidence keeps the copy
# with the recorded bytes (rehome_removed_record_links and removed_record_successor are unchanged).
_RELEASE_RECORD = _load("docs/interface/evidence/release-successors-readback-20261211.json")
_HELD_RELEASE_REPOSITORIES = {
    "KokunoYumeto/mathematical-computing-reproducible-experiments-id",
    "KokunoYumeto/mathematical-computing-reproducible-experiments-en",
}
_CORRECTED_RELEASE = {f"{row['repository']}/{row['superseded_release']}": row["release"]
                      for row in _RELEASE_RECORD["successions"] if row["repository"] not in _HELD_RELEASE_REPOSITORIES}
_CORRECTED_ASSETS = {f"{row['repository']}/{row['release']}/{row['name']}" for row in _RELEASE_RECORD["public_readback"]}
_RELEASE_URL = re.compile(r"https://github\.com/(KokunoYumeto/[^/]+)/releases/(?:download/([^/]+)/([^/?#]+)|tag/([^/?#]+))")


def current_release_link(url: str) -> str:
    m = _RELEASE_URL.fullmatch(url)
    if not m:
        return url
    repository, asset_tag, asset, page_tag = m.groups()
    nxt = _CORRECTED_RELEASE.get(f"{repository}/{asset_tag or page_tag}")
    if not nxt:
        return url
    if page_tag:
        return f"https://github.com/{repository}/releases/tag/{nxt}"
    if f"{repository}/{nxt}/{unquote(asset)}" in _CORRECTED_ASSETS:
        return f"https://github.com/{repository}/releases/download/{nxt}/{asset}"
    return url


def rehome_learner_links(value):
    is_bytes = isinstance(value, (bytes, bytearray))
    text = bytes(value).decode("utf-8") if is_bytes else str(value)

    def step1(m):
        nxt = _successor(m.group(0), m.group(1) or m.group(3), m.group(2))
        return current_release_link(nxt) if nxt else m.group(0)

    out = rehome_removed_record_links(RECORD_URL.sub(step1, text))
    return out.encode("utf-8") if is_bytes else out
