import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Curriculum authority 0.64.0 -> 0.64.1 (13 December 2026). On 11 December 2026 a link pass edited the frozen release
// backend/research/educational-access-v0.1.0 in place; federation v0.4.5 and authority 0.64.0 bound those edited files.
// That release is back to its release bytes, the corrected catalogue is release v0.1.1, federation v0.4.6 binds v0.1.1, and
// this transition promotes authority 0.64.1 over it. Authority 0.64.0 goes to history/ byte for byte; it, v0.4.5 and the
// restored v0.1.0 are recorded as superseded in backend/authority/supersessions-20261213.json. Courses, states, notes and
// readback overlays are those of 0.64.0.

const defaultProject = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const version = '0.64.1';
const federationVersion = '0.4.6';
const snapshotDate = '2026-12-13';
const sourceCommit = '43222b97d817628a37d5d1f81f12ef6e7d143b74';
const authorityRelative = 'backend/authority/curriculum-authority-v1.json';
const historyRelative = 'backend/authority/history/curriculum-authority-v0.64.0.json';
const predecessorSeedRelative = 'backend/authority/catalogs/program-matematika-indonesia-catalog-v0.64.0.json';
const seedRelative = `backend/authority/catalogs/program-matematika-indonesia-catalog-v${version}.json`;
const supersessionRelative = 'backend/authority/supersessions-20261213.json';
const site = 'https://kokunoyumeto.github.io/program-matematika-indonesia/';
const repository = 'https://github.com/KokunoYumeto/program-matematika-indonesia';

const predecessorIdentity = Object.freeze({
  bytes: 70026,
  sha256: '93c6481c3afb790a3803d9464fb0cc54a5753cb18c2ff3a61c9b400d612b1b6e',
  version: '0.64.0',
});

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const canonical = (value) => Buffer.from(`${JSON.stringify(value, null, 2)}\n`, 'utf8');

function optionalOption(name) {
  const index = process.argv.indexOf(name);
  return index === -1 ? null : process.argv[index + 1] ?? null;
}

function option(name) {
  const value = optionalOption(name);
  if (!value) throw new Error(`Missing required option ${name}.`);
  return value;
}

function integerOption(name) {
  const value = Number(option(name));
  assert.ok(Number.isInteger(value) && value > 0, `${name} must be a positive integer.`);
  return value;
}

function flag(name) { return process.argv.includes(name); }

function countOptions() {
  const values = {
    recordCount: integerOption('--record-count'),
    datasetCount: integerOption('--dataset-count'),
    courseCount: integerOption('--course-count'),
    readerSurfaces: integerOption('--reader-surfaces'),
    webRoutes: integerOption('--web-routes'),
    identityCrosswalks: integerOption('--identity-crosswalks'),
    publicationEvents: integerOption('--publication-events'),
    qaEvents: integerOption('--qa-events'),
  };
  assert.equal(values.courseCount, 40, 'The catalogue must retain exactly 40 course roles.');
  return values;
}

function strings(value, path = []) {
  if (typeof value === 'string') return [[path.join('.'), value]];
  if (Array.isArray(value)) return value.flatMap((item, index) => strings(item, [...path, String(index)]));
  if (value && typeof value === 'object') return Object.entries(value).flatMap(([key, item]) => strings(item, [...path, key]));
  return [];
}

function buildCatalog(predecessor, counts) {
  const catalog = structuredClone(predecessor.catalog);
  catalog.snapshotDate = snapshotDate;
  catalog.sourceCommit = sourceCommit;
  const program = catalog.program;
  assert.equal(program.version, predecessorIdentity.version);
  program.version = version;
  program.snapshotDate = snapshotDate;
  program.repositories.github.lastConfirmedAt = snapshotDate;
  assert.ok(program.provenance.model.endsWith('untuk v0.64.0'), 'Unexpected provenance line.');
  program.provenance.model = `${program.provenance.model} dan v${version}`;
  Object.assign(program.backend.federationV2, {
    version: federationVersion,
    recordCount: counts.recordCount,
    datasetCount: counts.datasetCount,
    courseCount: counts.courseCount,
    learnerSurfaceCount: counts.readerSurfaces,
    webRouteCount: counts.webRoutes,
    identityCrosswalkCount: counts.identityCrosswalks,
    package: `${repository}/tree/main/backend/v2/program-matematika-indonesia-federation-v${federationVersion}`,
    validationReceipt: `${repository}/blob/main/backend/v2/program-matematika-indonesia-federation-v${federationVersion}/validation_report.json`,
    publicationEventCount: counts.publicationEvents,
    qaEventCount: counts.qaEvents,
  });
  // The research-support release v0.1.1 (the corrected catalogue); its source package is the repository folder the
  // federation binds by hash, as for the federation package itself.
  assert.equal(program.backend.educationalAccessResearch.version, '0.1.0');
  Object.assign(program.backend.educationalAccessResearch, {
    version: '0.1.1',
    sourcePackage: `${repository}/tree/main/backend/research/educational-access-v0.1.1`,
  });
  const named = strings(catalog).filter(([, value]) => /zenodo|10\.5281/i.test(value));
  assert.deepEqual(named, [], `Catalogue values still name Zenodo: ${named.map(([path]) => path).join(', ')}`);
  return catalog;
}

async function loadPredecessor(project) {
  let bytes = await readFile(resolve(project, authorityRelative));
  if (bytes.length !== predecessorIdentity.bytes || sha256(bytes) !== predecessorIdentity.sha256) {
    const live = JSON.parse(bytes.toString('utf8'));
    assert.equal(live.catalog?.program?.version, version, 'Live authority is neither the bound predecessor nor this transition output.');
    bytes = await readFile(resolve(project, historyRelative));
  }
  assert.equal(bytes.length, predecessorIdentity.bytes, 'Predecessor authority byte count changed.');
  assert.equal(sha256(bytes), predecessorIdentity.sha256, 'Predecessor authority SHA-256 changed.');
  const predecessor = JSON.parse(bytes.toString('utf8'));
  assert.equal(predecessor.catalog.program.version, predecessorIdentity.version);
  return { predecessor, bytes };
}

function portableRelative(project, value, name) {
  const normalized = value.replaceAll('\\', '/');
  const segments = normalized.split('/');
  assert.ok(normalized && normalized !== '.' && !isAbsolute(value) && !normalized.includes(':'), `${name} must be project-relative.`);
  assert.ok(segments.every((segment) => segment && segment !== '.' && segment !== '..'), `${name} contains an unsafe segment.`);
  assert.equal(relative(project, resolve(project, normalized)).replaceAll('\\', '/'), normalized, `${name} escapes the project root.`);
  return normalized;
}

async function seed(project) {
  const counts = countOptions();
  const { predecessor } = await loadPredecessor(project);
  const bytes = canonical(buildCatalog(predecessor, counts));
  if (!flag('--dry-run')) {
    await mkdir(dirname(resolve(project, seedRelative)), { recursive: true });
    await writeFile(resolve(project, seedRelative), bytes);
  }
  console.log(JSON.stringify({ mode: 'seed', dry_run: flag('--dry-run'), path: seedRelative, bytes: bytes.length, sha256: sha256(bytes) }, null, 2));
}

function parseRecords(bytes) {
  const text = bytes.toString('utf8').trimEnd();
  return text ? text.split('\n').map(JSON.parse) : [];
}

async function promote(project) {
  const counts = countOptions();
  const federationRelative = portableRelative(project, option('--federation-relative'), '--federation-relative');
  assert.equal(federationRelative, `backend/v2/program-matematika-indonesia-federation-v${federationVersion}`);
  const { predecessor, bytes: predecessorBytes } = await loadPredecessor(project);
  const seedBytes = await readFile(resolve(project, seedRelative));
  const catalog = buildCatalog(predecessor, counts);
  assert.deepEqual(JSON.parse(seedBytes.toString('utf8')), catalog, 'Seed catalog differs from deterministic transition output.');
  const predecessorSeed = JSON.parse(await readFile(resolve(project, predecessorSeedRelative), 'utf8'));
  assert.deepEqual(predecessorSeed.courses, catalog.courses, 'The courses of 0.64.1 are those of 0.64.0.');

  const recordsRelative = `${federationRelative}/records.jsonl`;
  const validationRelative = `${federationRelative}/validation_report.json`;
  const [recordsBytes, manifestBytes, validationBytes, supersessionBytes] = await Promise.all([
    readFile(resolve(project, recordsRelative)),
    readFile(resolve(project, `${federationRelative}/manifest.json`)),
    readFile(resolve(project, validationRelative)),
    readFile(resolve(project, supersessionRelative)),
  ]);
  const records = parseRecords(recordsBytes);
  const manifest = JSON.parse(manifestBytes);
  const validation = JSON.parse(validationBytes);
  assert.equal(manifest.dataset_version, `program-matematika-indonesia-federation-v${federationVersion}`);
  assert.equal(validation.result, 'pass');
  assert.equal(validation.checks.records_jsonl_sha256, sha256(recordsBytes));
  assert.equal(manifest.record_count, counts.recordCount);
  const expectedCounts = {
    datasets: counts.datasetCount, courses: counts.courseCount, reader_surfaces: counts.readerSurfaces,
    web_routes: counts.webRoutes, identity_crosswalks: counts.identityCrosswalks,
    publication_events: counts.publicationEvents, qa_events: counts.qaEvents,
  };
  for (const [key, value] of Object.entries(expectedCounts)) assert.equal(manifest.record_counts[key], value, `${key} count differs.`);
  const recordsText = recordsBytes.toString('utf8');
  assert.ok(!recordsText.toLowerCase().includes('zenodo.org'), 'Federation records still link Zenodo.');
  assert.ok(recordsText.includes('backend/research/educational-access-v0.1.1/manifest.json'), 'Federation does not bind educational-access v0.1.1.');
  assert.ok(!recordsText.includes('educational-access-v0.1.0'), 'Federation still binds educational-access v0.1.0.');

  const supersession = JSON.parse(supersessionBytes.toString('utf8'));
  assert.equal(supersession.schema_id, 'program-matematika-indonesia/supersession-record/v1');
  assert.deepEqual(supersession.superseded.map((row) => row.path), [
    'backend/research/educational-access-v0.1.0',
    'backend/v2/program-matematika-indonesia-federation-v0.4.5',
    historyRelative,
  ]);
  const historyRow = supersession.superseded[2];
  assert.equal(historyRow.bytes, predecessorBytes.length);
  assert.equal(historyRow.sha256, sha256(predecessorBytes));

  // The readback overlays of 0.64.0 stay; a kept overlay whose surface is in the new federation must still match it.
  const surfaces = new Map(records.filter((record) => record.record_type === 'reader_surface').map((record) => [record.id, record]));
  for (const overlay of predecessor.public_readback_overlays) {
    const surface = surfaces.get(overlay.surface_id);
    if (surface) {
      assert.equal(surface.payload.url, overlay.url, `${overlay.surface_id}: kept overlay URL differs from its surface.`);
      assert.equal(surface.payload.publication_state, overlay.source_publication_state, `${overlay.surface_id}: kept overlay state differs.`);
    }
  }

  const authority = structuredClone(predecessor);
  authority.seed_catalog = { path: seedRelative, bytes: seedBytes.length, sha256: sha256(seedBytes) };
  authority.federation = {
    package_path: federationRelative,
    records_path: recordsRelative,
    records_bytes: recordsBytes.length,
    records_sha256: sha256(recordsBytes),
    validation_report_path: validationRelative,
    validation_report_bytes: validationBytes.length,
    validation_report_sha256: sha256(validationBytes),
    validation_result: validation.result,
  };
  authority.catalog = catalog;
  authority.lineage = {
    bootstrap_release_version: predecessor.lineage.bootstrap_release_version,
    predecessor_authority: { path: historyRelative, bytes: predecessorBytes.length, sha256: sha256(predecessorBytes) },
    transition: {
      from_version: predecessorIdentity.version,
      to_version: version,
      snapshot_date: snapshotDate,
      successor_readback: predecessor.lineage.transition.successor_readback,
      supersession_record: { path: supersessionRelative, bytes: supersessionBytes.length, sha256: sha256(supersessionBytes) },
      method: 'educational_access_successor_release_bound_in_place_of_an_edited_release',
    },
  };
  const named = strings(authority).filter(([, value]) => /zenodo\.org|doi\.org\/10\.5281/i.test(value));
  assert.deepEqual(named, [], `Authority still links Zenodo: ${named.map(([path]) => path).join(', ')}`);
  const outputBytes = canonical(authority);
  if (!flag('--dry-run')) {
    await mkdir(dirname(resolve(project, historyRelative)), { recursive: true });
    await writeFile(resolve(project, historyRelative), predecessorBytes);
    await writeFile(resolve(project, authorityRelative), outputBytes);
  }
  console.log(JSON.stringify({
    mode: 'promote', dry_run: flag('--dry-run'), path: authorityRelative,
    bytes: outputBytes.length, sha256: sha256(outputBytes), federation: federationRelative,
    kept_overlays: authority.public_readback_overlays.length,
  }, null, 2));
}

const mode = process.argv[2];
const project = resolve(optionalOption('--project-root') ?? defaultProject);
if (mode === 'seed') await seed(project);
else if (mode === 'promote') await promote(project);
else throw new Error('Usage: node scripts/advance-curriculum-authority-v0641.mjs <seed|promote> --record-count N --dataset-count N --course-count N --reader-surfaces N --web-routes N --identity-crosswalks N --publication-events N --qa-events N [--federation-relative PATH] [--dry-run] [--project-root PATH]');
