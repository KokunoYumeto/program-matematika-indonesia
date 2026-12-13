import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Curriculum authority 0.62.0 -> 0.64.0 (12 December 2026): the seed is deterministic, the promotion reproduces the
// committed authority byte for byte, and counts that differ from the validated federation v0.4.5 are refused.
const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const script = resolve(project, 'scripts/advance-curriculum-authority-v064.mjs');
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const counts = [
  '--record-count', '2425',
  '--dataset-count', '34',
  '--course-count', '40',
  '--reader-surfaces', '132',
  '--web-routes', '43',
  '--identity-crosswalks', '2122',
  '--publication-events', '36',
  '--qa-events', '17',
];
const federation = ['--federation-relative', 'backend/v2/program-matematika-indonesia-federation-v0.4.5'];

function run(args) {
  return new Promise((accept, reject) => {
    const child = spawn(process.execPath, [script, ...args], { cwd: project, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('error', reject);
    child.on('close', (code) => accept({ code, stdout, stderr }));
  });
}

const seedPath = 'backend/authority/catalogs/program-matematika-indonesia-catalog-v0.64.0.json';
const [seedBytes, liveAuthorityBytes] = await Promise.all([
  readFile(resolve(project, seedPath)),
  readFile(resolve(project, 'backend/authority/curriculum-authority-v1.json')),
]);
// From 13 Dec 2026 the live authority is 0.64.1; this transition's output is then its history copy.
const authorityBytes = JSON.parse(liveAuthorityBytes.toString('utf8')).catalog.program.version === '0.64.0'
  ? liveAuthorityBytes
  : await readFile(resolve(project, 'backend/authority/history/curriculum-authority-v0.64.0.json'));

const first = await run(['seed', ...counts, '--dry-run']);
const second = await run(['seed', ...counts, '--dry-run']);
assert.equal(first.code, 0, first.stderr);
assert.equal(second.code, 0, second.stderr);
const firstResult = JSON.parse(first.stdout);
assert.deepEqual(JSON.parse(second.stdout), firstResult, 'Repeated v0.64 seed dry-runs differ.');
assert.deepEqual(firstResult, {
  mode: 'seed',
  dry_run: true,
  path: seedPath,
  bytes: seedBytes.length,
  sha256: sha256(seedBytes),
}, 'The committed v0.64.0 seed is not the transition output.');

const promoted = await run(['promote', ...counts, ...federation, '--dry-run']);
assert.equal(promoted.code, 0, promoted.stderr);
const promotedResult = JSON.parse(promoted.stdout);
assert.equal(promotedResult.bytes, authorityBytes.length, 'Promotion output byte count differs from the committed authority.');
assert.equal(promotedResult.sha256, sha256(authorityBytes), 'Promotion output differs from the committed authority.');
assert.equal(promotedResult.dropped_overlays.length, 21);
assert.ok(promotedResult.dropped_overlays.every((row) => row.includes('zenodo.org/records/')), 'Only overlays of deleted records are dropped.');

const wrongCounts = [...counts];
wrongCounts[wrongCounts.indexOf('--publication-events') + 1] = '37';
const rejected = await run(['promote', ...wrongCounts, ...federation, '--dry-run']);
assert.notEqual(rejected.code, 0, 'A publication-event count that differs from the validated federation was accepted.');
assert.match(rejected.stderr, /publication_events count differs|Seed catalog differs/);

const authority = JSON.parse(authorityBytes.toString('utf8'));
assert.equal(authority.catalog.program.version, '0.64.0');
assert.equal(authority.lineage.transition.from_version, '0.62.0');
assert.ok(!/zenodo\.org|doi\.org\/10\.5281/i.test(authorityBytes.toString('utf8')), 'The authority links Zenodo.');

console.log(JSON.stringify({
  result: 'pass',
  deterministic_seed_runs: 2,
  seed_sha256: firstResult.sha256,
  promotion_reproduces_authority: true,
  authority_sha256: sha256(authorityBytes),
  wrong_count_rejected: true,
}, null, 2));
