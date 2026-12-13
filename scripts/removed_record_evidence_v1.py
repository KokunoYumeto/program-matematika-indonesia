"""Evidence that names one of our deleted Zenodo records, in data the hub serves: the Python twin of
scripts/removed-record-evidence-v1.mjs (same readback, same result once serialized the same way).

The current locator is the anonymous GitHub readback of 12 Dec 2026 (backend/authority/
removed-record-evidence-readback-20261212.json): the release asset with the SHA-256 that the earlier verification
checked, downloaded in full, or, for evidence that named only the record, the record's GitHub release page. The evidence
then carries that readback's URL, date and SHA-256; the earlier verification stays beside it as a dated entry
(`earlier_verification`), without the dead URL or record. Any other link to one of our deleted records goes to its GitHub
successor or is taken out (removed_record_links_v1.py). Frozen inputs keep what they recorded: this applies to what the hub
serves."""
from __future__ import annotations

import json
import re
from pathlib import Path

from removed_record_links_v1 import rehome_removed_record_links, removed_record_successor

ROOT = Path(__file__).resolve().parents[1]
REMOVED_RECORD_EVIDENCE_READBACK = "backend/authority/removed-record-evidence-readback-20261212.json"
_READBACK = json.loads((ROOT / REMOVED_RECORD_EVIDENCE_READBACK).read_text(encoding="utf-8"))
assert _READBACK["schema"] == "removed-record-evidence-readback/1"
assert _READBACK["state"] == "pass"
_ASSETS: dict[str, list] = {}
_PAGES: dict[str, dict] = {}
for _index, _row in enumerate(_READBACK["rows"]):
    if _row["http_status"] != 200:
        continue
    _entry = dict(_row, pointer=f"/rows/{_index}")
    if _row["kind"] == "release_asset":
        if _row.get("matches_earlier_verification") is not True:
            continue
        _ASSETS.setdefault(_row["sha256"], []).append(_entry)
    else:
        _PAGES[_row["url"]] = _entry
for _rows in _ASSETS.values():
    _rows.sort(key=lambda r: r["url"])

RECEIPT_BOUND = "receipt_bound_anonymous_public_readback"
CLP_ROUTE_INPUT = "backend/course-capsule-v1/authority/clp-family-v231/clp-learner-route-input-v1.json"
_CLP_ROUTE_INPUT = None


def _receipt_bound_earlier(evidence: dict, sha256: str, size) -> dict:
    global _CLP_ROUTE_INPUT
    if _CLP_ROUTE_INPUT is None:
        _CLP_ROUTE_INPUT = json.loads((ROOT / CLP_ROUTE_INPUT).read_text(encoding="utf-8"))
    match = re.fullmatch(r"/routes/(\d+)", evidence.get("source_json_pointer") or "")
    assert match, f"Receipt-bound evidence without a route pointer: {evidence}"
    routes = _CLP_ROUTE_INPUT["routes"]
    index = int(match.group(1))
    assert index < len(routes), f"No route {evidence['source_json_pointer']} in {CLP_ROUTE_INPUT}"
    route = routes[index]
    assert route["sha256"] == sha256, f"{CLP_ROUTE_INPUT}{evidence['source_json_pointer']}: SHA-256"
    assert route["bytes"] == size, f"{CLP_ROUTE_INPUT}{evidence['source_json_pointer']}: bytes"
    assert str(route["record_id"]) == str(evidence.get("record_id")), f"{CLP_ROUTE_INPUT}{evidence['source_json_pointer']}: record"
    return {
        "kind": RECEIPT_BOUND,
        "verified_date": _CLP_ROUTE_INPUT["sealed_authority"]["generated_utc"][:10],
        "sha256": sha256,
        "bytes": size,
        "source": CLP_ROUTE_INPUT,
        "source_json_pointer": evidence["source_json_pointer"],
        "status": evidence.get("status"),
    }


def _is_ours(value) -> bool:
    return isinstance(value, str) and removed_record_successor(value) is not None


def _asset_for(sha256: str, preferred_url, dead_locator: str) -> dict:
    rows = _ASSETS.get(sha256)
    assert rows, f"No 12 Dec readback of a GitHub asset with SHA-256 {sha256} ({dead_locator})"
    for row in rows:
        if row["url"] == preferred_url:
            return row
    for row in rows:
        if dead_locator in row["replaces_locators"]:
            return row
    return rows[0]


def _relocate(evidence: dict, parent) -> dict:
    parent = parent if isinstance(parent, dict) else {}
    dead = evidence["locator"]
    sha256 = evidence["sha256"] if evidence.get("sha256") is not None else parent.get("sha256")
    if evidence.get("bytes") is not None:
        size = evidence["bytes"]
    elif evidence.get("sha256") is None:
        size = parent.get("bytes")
    else:
        size = None
    preferred = parent.get("url") if isinstance(parent.get("url"), str) else None
    if evidence.get("kind") == RECEIPT_BOUND and "verified_date" not in evidence:
        assert sha256, f"Receipt-bound evidence without a SHA-256: {dead}"
        earlier = _receipt_bound_earlier(evidence, sha256, size)
        row = _asset_for(sha256, preferred, dead)
        return {
            "kind": RECEIPT_BOUND,
            "locator": row["url"],
            "source": REMOVED_RECORD_EVIDENCE_READBACK,
            "source_json_pointer": row["pointer"],
            "status": evidence.get("status"),
            "verified_date": _READBACK["date"],
            "sha256": sha256,
            "earlier_verification": earlier,
        }
    assert isinstance(evidence.get("verified_date"), str), f"Evidence without a date: {evidence}"
    earlier = {"verified_date": evidence["verified_date"]}
    if sha256:
        earlier["sha256"] = sha256
    if size is not None:
        earlier["bytes"] = size
    if sha256:
        locator = _asset_for(sha256, preferred, dead)["url"]
    else:
        locator = removed_record_successor(dead)
        assert locator and locator in _PAGES, f"No 12 Dec readback for the successor of {dead}"
    out = dict(evidence)
    out["locator"] = locator
    out["verified_date"] = _READBACK["date"]
    if sha256 and "sha256" not in out:
        out["sha256"] = sha256
    out["earlier_verification"] = earlier
    return out


def _walk(value, parent):
    if isinstance(value, list):
        return [_walk(item, parent) for item in value]
    if isinstance(value, dict):
        out = {}
        for key, item in value.items():
            if isinstance(item, str):
                out[key] = item if key == "locator" else rehome_removed_record_links(item)
            else:
                out[key] = _walk(item, value)
        evidence_like = isinstance(out.get("verified_date"), str) or (
            out.get("kind") == RECEIPT_BOUND and "verified_date" not in out)
        if _is_ours(out.get("locator")) and evidence_like:
            return _relocate(out, parent)
        return out
    if isinstance(value, str):
        return rehome_removed_record_links(value)
    return value


def relocate_removed_record_evidence(value):
    return _walk(value, None)
