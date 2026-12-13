import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Curriculum authority 0.64.0 -> 0.64.1 (13 December 2026): the seed is deterministic, the promotion reproduces the
// committed authority byte for byte, counts that differ from the validated federation v0.4.6 are refused, and the
// supersession record of educational-access v0.1.0, federation v0.4.5 and authority 0.64.0 is bound.
const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const script = resolve(project, 'scripts/advance-curriculum-authority-v0641.mjs');
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const federationPath = 'backend/v2/program-matematika-indonesia-federation-v0.4.6';
const manifest = JSON.parse(await readFile(resolve(project, federationPath, 'manifest.json'), 'utf8'));
const c = manifest.record_counts;
const counts = [
  '--record-count', String(manifest.record_count),
  '--dataset-count', String(c.datasets),
  '--course-count', String(c.courses),
  '--reader-surfaces', String(c.reader_surfaces),
  '--web-routes', String(c.web_routes),
  '--identity-crosswalks', String(c.identity_crosswalks),
  '--publication-events', String(c.publication_events),
  '--qa-events', String(c.qa_events),
];
const federation = ['--federation-relative', federationPath];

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

const seedPath = 'backend/authority/catalogs/program-matematika-indonesia-catalog-v0.64.1.json';
const [seedBytes, authorityBytes, supersessionBytes] = await Promise.all([
  readFile(resolve(project, seedPath)),
  readFile(resolve(project, 'backend/authority/curriculum-authority-v1.json')),
  readFile(resolve(project, 'backend/authority/supersessions-20261213.json')),
]);

const first = await run(['seed', ...counts, '--dry-run']);
const second = await run(['seed', ...counts, '--dry-run']);
assert.equal(first.code, 0, first.stderr);
assert.equal(second.code, 0, second.stderr);
const firstResult = JSON.parse(first.stdout);
assert.deepEqual(JSON.parse(second.stdout), firstResult, 'Repeated v0.64.1 seed dry-runs differ.');
assert.deepEqual(firstResult, {
  mode: 'seed', dry_run: true, path: seedPath, bytes: seedBytes.length, sha256: sha256(seedBytes),
}, 'The committed v0.64.1 seed is not the transition output.');

const promoted = await run(['promote', ...counts, ...federation, '--dry-run']);
assert.equal(promoted.code, 0, promoted.stderr);
const promotedResult = JSON.parse(promoted.stdout);
assert.equal(promotedResult.bytes, authorityBytes.length, 'Promotion output byte count differs from the committed authority.');
assert.equal(promotedResult.sha256, sha256(authorityBytes), 'Promotion output differs from the committed authority.');

const wrongCounts = [...counts];
wrongCounts[wrongCounts.indexOf('--publication-events') + 1] = String(c.publication_events + 1);
const rejected = await run(['promote', ...wrongCounts, ...federation, '--dry-run']);
assert.notEqual(rejected.code, 0, 'A publication-event count that differs from the validated federation was accepted.');
assert.match(rejected.stderr, /publication_events count differs|Seed catalog differs/);

const authority = JSON.parse(authorityBytes.toString('utf8'));
assert.equal(authority.catalog.program.version, '0.64.1');
assert.equal(authority.lineage.transition.from_version, '0.64.0');
assert.equal(authority.catalog.program.backend.federationV2.version, '0.4.6');
assert.deepEqual(authority.lineage.transition.supersession_record, {
  path: 'backend/authority/supersessions-20261213.json', bytes: supersessionBytes.length, sha256: sha256(supersessionBytes),
});
const history = await readFile(resolve(project, authority.lineage.predecessor_authority.path));
assert.equal(sha256(history), authority.lineage.predecessor_authority.sha256, 'The 0.64.0 history copy changed.');
assert.ok(!/zenodo\.org|doi\.org\/10\.5281/i.test(authorityBytes.toString('utf8')), 'The authority links Zenodo.');

console.log(JSON.stringify({
  result: 'pass',
  deterministic_seed_runs: 2,
  seed_sha256: firstResult.sha256,
  promotion_reproduces_authority: true,
  authority_sha256: sha256(authorityBytes),
  wrong_count_rejected: true,
}, null, 2));
