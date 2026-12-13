// Evidence that names one of our deleted Zenodo records (410 Gone since November 2026), in data the hub serves.
// The current locator is the anonymous GitHub readback of 12 Dec 2026 (backend/authority/
// removed-record-evidence-readback-20261212.json): the release asset with the SHA-256 that the earlier verification
// checked, downloaded in full, or, for evidence that named only the record, the record's GitHub release page. The
// evidence then carries that readback's URL, date and SHA-256; the earlier verification stays beside it as a dated entry
// (`earlier_verification`: its date, the SHA-256 it checked and the byte count), without the dead URL or record. The full
// earlier records, URLs included, stay in the dated receipts and history files.
// Any other link to one of our deleted records goes to its GitHub successor or is taken out (removed-record-links-v1.mjs).
// Frozen inputs keep what they recorded: this applies to what the hub serves.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rehomeRemovedRecordLinks, removedRecordSuccessor } from './removed-record-links-v1.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const REMOVED_RECORD_EVIDENCE_READBACK = 'backend/authority/removed-record-evidence-readback-20261212.json';
const readback = JSON.parse(readFileSync(resolve(root, REMOVED_RECORD_EVIDENCE_READBACK), 'utf8'));
assert.equal(readback.schema, 'removed-record-evidence-readback/1');
assert.equal(readback.state, 'pass');
const assetRows = new Map();
const pageRows = new Map();
// Only a copy whose bytes have the SHA-256 the earlier verification checked can carry that evidence forward; the
// readback also records candidates with other bytes (candidates_with_other_bytes), which are not used here.
readback.rows.forEach((row, index) => {
  if (row.http_status !== 200) return;
  const entry = { ...row, pointer: `/rows/${index}` };
  if (row.kind === 'release_asset') {
    if (row.matches_earlier_verification !== true) return;
    if (!assetRows.has(row.sha256)) assetRows.set(row.sha256, []);
    assetRows.get(row.sha256).push(entry);
  } else {
    pageRows.set(row.url, entry);
  }
});
for (const rows of assetRows.values()) rows.sort((a, b) => (a.url < b.url ? -1 : a.url > b.url ? 1 : 0));

// Evidence bound to a receipt instead of carrying a date: the CLP family's reader actions, bound to the sealed learner
// route evidence of 31 Aug 2026 (its sanitized projection keeps the earlier record in full).
const RECEIPT_BOUND = 'receipt_bound_anonymous_public_readback';
const CLP_ROUTE_INPUT = 'backend/course-capsule-v1/authority/clp-family-v231/clp-learner-route-input-v1.json';
let clpRouteInput = null;
function receiptBoundEarlier(evidence, sha256, bytes) {
  clpRouteInput ??= JSON.parse(readFileSync(resolve(root, CLP_ROUTE_INPUT), 'utf8'));
  const match = /^\/routes\/(\d+)$/.exec(evidence.source_json_pointer ?? '');
  assert.ok(match, `Receipt-bound evidence without a route pointer: ${JSON.stringify(evidence)}`);
  const route = clpRouteInput.routes[Number(match[1])];
  assert.ok(route, `No route ${evidence.source_json_pointer} in ${CLP_ROUTE_INPUT}`);
  assert.equal(route.sha256, sha256, `${CLP_ROUTE_INPUT}${evidence.source_json_pointer}: SHA-256`);
  assert.equal(route.bytes, bytes, `${CLP_ROUTE_INPUT}${evidence.source_json_pointer}: bytes`);
  assert.equal(String(route.record_id), String(evidence.record_id), `${CLP_ROUTE_INPUT}${evidence.source_json_pointer}: record`);
  return {
    kind: RECEIPT_BOUND,
    verified_date: clpRouteInput.sealed_authority.generated_utc.slice(0, 10),
    sha256,
    bytes,
    source: CLP_ROUTE_INPUT,
    source_json_pointer: evidence.source_json_pointer,
    status: evidence.status,
  };
}

const isOurs = (value) => typeof value === 'string' && removedRecordSuccessor(value) !== null;

function assetFor(sha256, preferredUrl, deadLocator) {
  const rows = assetRows.get(sha256);
  assert.ok(rows?.length, `No 12 Dec readback of a GitHub asset with SHA-256 ${sha256} (${deadLocator})`);
  return rows.find((row) => row.url === preferredUrl) ?? rows.find((row) => row.replaces_locators.includes(deadLocator)) ?? rows[0];
}

function relocate(evidence, parent) {
  const dead = evidence.locator;
  const sha256 = evidence.sha256 ?? parent?.sha256 ?? null;
  const bytes = evidence.bytes ?? (evidence.sha256 == null ? parent?.bytes ?? null : null);
  const preferredUrl = typeof parent?.url === 'string' ? parent.url : null;
  if (evidence.kind === RECEIPT_BOUND && evidence.verified_date === undefined) {
    assert.ok(sha256, `Receipt-bound evidence without a SHA-256: ${dead}`);
    const earlier = receiptBoundEarlier(evidence, sha256, bytes);
    const row = assetFor(sha256, preferredUrl, dead);
    return {
      kind: RECEIPT_BOUND,
      locator: row.url,
      source: REMOVED_RECORD_EVIDENCE_READBACK,
      source_json_pointer: row.pointer,
      status: evidence.status,
      verified_date: readback.date,
      sha256,
      earlier_verification: earlier,
    };
  }
  assert.equal(typeof evidence.verified_date, 'string', `Evidence without a date: ${JSON.stringify(evidence)}`);
  const earlier = { verified_date: evidence.verified_date };
  if (sha256) earlier.sha256 = sha256;
  if (bytes != null) earlier.bytes = bytes;
  let locator;
  if (sha256) {
    locator = assetFor(sha256, preferredUrl, dead).url;
  } else {
    locator = removedRecordSuccessor(dead);
    assert.ok(locator && pageRows.has(locator), `No 12 Dec readback for the successor of ${dead}`);
  }
  const out = { ...evidence, locator, verified_date: readback.date };
  if (sha256 && out.sha256 === undefined) out.sha256 = sha256;
  out.earlier_verification = earlier;
  return out;
}

function walk(value, parent) {
  if (Array.isArray(value)) return value.map((item) => walk(item, parent));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [key, item] of Object.entries(value)) {
      if (typeof item === 'string') out[key] = key === 'locator' ? item : rehomeRemovedRecordLinks(item);
      else out[key] = walk(item, value);
    }
    const evidenceLike = typeof out.verified_date === 'string' || (out.kind === RECEIPT_BOUND && out.verified_date === undefined);
    return isOurs(out.locator) && evidenceLike ? relocate(out, parent) : out;
  }
  return typeof value === 'string' ? rehomeRemovedRecordLinks(value) : value;
}

export function relocateRemovedRecordEvidence(value) {
  return walk(value, null);
}
