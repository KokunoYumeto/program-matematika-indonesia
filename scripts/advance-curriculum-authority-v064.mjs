import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Curriculum authority 0.62.0 -> 0.64.0 (12 December 2026). Zenodo deleted every record of this programme on 3 November
// 2026. This transition empties the DOI-archive fields and replaces each remaining link to a deleted record: a file whose
// SHA-256 was recorded goes to the GitHub release asset with the same SHA-256; a course link without such a copy takes the
// value that the live overlay (docs/live-course-publications.js) already serves for the same field. Course states and notes
// are otherwise those of 0.62.0. Version 0.63 is not used for the catalogue: the hub's release tags v0.63.0-v0.63.51
// (September-October 2026) carried catalogue 0.62.0.

const defaultProject = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const version = '0.64.0';
const federationVersion = '0.4.5';
const snapshotDate = '2026-12-12';
const sourceCommit = 'f0264fb377b5d689a691e2abbc74f875ac98f050';
const authorityRelative = 'backend/authority/curriculum-authority-v1.json';
const historyRelative = 'backend/authority/history/curriculum-authority-v0.62.0.json';
const predecessorSeedRelative = 'backend/authority/catalogs/program-matematika-indonesia-catalog-v0.62.0.json';
const seedRelative = `backend/authority/catalogs/program-matematika-indonesia-catalog-v${version}.json`;
const readbackRelative = 'backend/authority/successor-public-readback-20261212.json';
const site = 'https://kokunoyumeto.github.io/program-matematika-indonesia/';
const repository = 'https://github.com/KokunoYumeto/program-matematika-indonesia';
const release06217 = `${repository}/releases/download/v0.62.17/`;

const predecessorIdentity = Object.freeze({
  bytes: 85511,
  sha256: '0bd476930465942dca86040fa91f963045729f2cbddda73e023c74cc5c748b98',
  version: '0.62.0',
});

const judsonPdf = 'https://github.com/KokunoYumeto/abstract-algebra-theory-and-applications-id/releases/download/v2026.09.01.1/ALJABAR_ABSTRAK_TEORI_DAN_PENERAPAN_ID_2026.09.01.1.pdf';

// Course links to deleted records without a GitHub copy of the same file: the value the live overlay serves for the field
// (for C30/C40 the edition PDF of the release that the overlay's reader belongs to).
const courseSuccessors = Object.freeze([
  ['B30', 'edition', 'https://zenodo.org/records/22105615/',
    `${repository}/releases/download/b30-clp2-2026.08.31/CLP-2_Kalkulus_Integral_Bahasa_Indonesia_edisi_lengkap_2026-08-30.pdf`],
  // The live overlay serves C30/C40's HTML reader as their edition; a catalogue edition must differ from the reader, so
  // the edition is the PDF of release v2026.09.01.1 (the complete edition; its PDF unchanged from the release before).
  ['C30', 'edition', 'https://zenodo.org/records/22062449/', `${judsonPdf}`],
  ['C40', 'edition', 'https://zenodo.org/records/22062449/', `${judsonPdf}`],
  ['D30', 'edition', 'https://zenodo.org/records/22106121/',
    'https://github.com/KokunoYumeto/measure-theoretic-probability-stochastic-processes-id/releases/download/checkpoint-38-2026.08.31/00_PROBABILITAS_TEORI_UKURAN_PROSES_STOKASTIK_ID_READER_CHECKPOINT_38.pdf'],
  ['D40', 'edition', 'https://zenodo.org/records/22132688/',
    `${repository}/releases/download/d40-complete-2026.08.31/PERSAMAAN_DIFERENSIAL_PARSIAL_DIONNE_ID_LENGKAP.pdf`],
  ['D60', 'edition', 'https://zenodo.org/records/22147224/',
    'https://github.com/KokunoYumeto/algebraic-topology-id/releases/download/2026.12.11-roberts-001-030-fomberg-001-007-capstone/00_TOPOLOGI_ALJABAR_ID_ROBERTS_001_030_FOMBERG_001_007_CA01_HINTS_R01_R06_CA02_CA03_LAB01_LAB02_LAB03_LAB04_CAPSTONE_READER.pdf'],
  ['D80', 'edition', 'https://zenodo.org/records/22143171/',
    'https://github.com/KokunoYumeto/metode-aljabar-jilid-2-id/releases/download/complete-2026.08.31/00_metode-dalam-aljabar-jilid-2-edisi-bahasa-indonesia.pdf'],
  ['D90', 'reader', 'https://zenodo.org/records/22142120/', 'https://kokunoyumeto.github.io/advanced-optimization-convex-analysis-id/'],
]);

// C100's workbook supplement: the record of Units 001-011 (Zenodo 22106155) has no GitHub copy; the complete workbook that
// the live overlay serves takes its place.
const c100Workbook = Object.freeze({
  id: 'clemens-snapp-workbook-u022',
  title: 'Buku kerja geometri dua dimensi — lengkap 22/22 unit',
  resourceType: 'workbook',
  state: 'complete',
  scope: 'Seluruh 22 unit, pembaca 276 halaman; lini lisensi terpisah dari kursus utama.',
  license: 'CC BY-NC-SA 4.0',
  pages: 276,
  url: 'https://github.com/KokunoYumeto/bidang-euklides-dan-kerabatnya-id/releases/download/2026.12.11-unit001-022/buku-kerja-geometri-dua-dimensi-id-unit001-022.pdf',
  zenodo: '',
  conceptDoi: '',
  bytes: 1143531,
  sha256: '436239ee2918f2ea43538c665aa9241ea207474e9c9ffcfc599121115ed1a90b',
});

// Notes whose sentence about Zenodo is no longer true.
const noteEdits = Object.freeze([
  ['A00', 'Item Figshare opsional tetap diblokir oleh akun layanan yang tidak aktif; Zenodo dan GitHub tidak terpengaruh.',
    'Item Figshare opsional tetap diblokir oleh akun layanan yang tidak aktif; GitHub tidak terpengaruh.'],
  ['D20', 'dipertahankan di GitHub dan Zenodo.', 'dipertahankan di GitHub.'],
]);

// Files of Zenodo record 22150264 (central release 0.62.0). PUBLICATION_RECEIPT_v0.62.0.json records each with its
// SHA-256; release v0.62.17 holds the same bytes.
const receiptFiles = Object.freeze([
  ['federationV2', 'validationReceipt', 'GLOBAL_BACKEND_V2_PHASE1_VALIDATION_RECEIPT_v0.62.0.json'],
  ['learnerReadModelV1', 'validationReceipt', 'LOCAL_RELEASE_VALIDATION_v0.62.0.json'],
  ['federationV22', 'validationReceipt', 'GLOBAL_BACKEND_V22_VALIDATION_RECEIPT_v0.62.0.json'],
  ['federationV22', 'archiveReceipt', 'GLOBAL_BACKEND_V22_ARCHIVE_RECEIPT_v0.62.0.json'],
]);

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

function byCourse(catalog, courseId) {
  const course = catalog.courses.find((row) => row.id === courseId);
  assert.ok(course, `Missing course ${courseId}.`);
  return course;
}

function strings(value, path = []) {
  if (typeof value === 'string') return [[path.join('.'), value]];
  if (Array.isArray(value)) return value.flatMap((item, index) => strings(item, [...path, String(index)]));
  if (value && typeof value === 'object') return Object.entries(value).flatMap(([key, item]) => strings(item, [...path, key]));
  return [];
}

function buildCatalog(predecessor, counts) {
  const catalog = structuredClone(predecessor.catalog);
  catalog.$schema = `${site}schema/v1/program-matematika-indonesia-catalog-v1.schema.json`;
  catalog.snapshotDate = snapshotDate;
  catalog.sourceCommit = sourceCommit;

  const program = catalog.program;
  program.version = version;
  program.snapshotDate = snapshotDate;
  program.zenodo = '';
  program.zenodoConcept = '';
  program.completedPublicRecordDois = [];
  catalog.counts.completedPublicRecords = 0;
  program.repositories.github.lastConfirmedAt = snapshotDate;
  program.provenance.model = 'OpenAI Codex gpt-5.6-sol (reasoning effort ultra) hingga v0.62.0; Claude Opus 5.5 (Anthropic, effort max) untuk v0.64.0';
  for (const [block, key, name] of receiptFiles) {
    assert.equal(program.backend[block][key], `https://zenodo.org/records/22150264/files/${name}?download=1`, `${block}.${key}`);
    program.backend[block][key] = `${release06217}${name}`;
  }
  Object.assign(program.backend.federationV2, {
    version: federationVersion,
    recordCount: counts.recordCount,
    datasetCount: counts.datasetCount,
    courseCount: counts.courseCount,
    learnerSurfaceCount: counts.readerSurfaces,
    webRouteCount: counts.webRoutes,
    identityCrosswalkCount: counts.identityCrosswalks,
    // No central release archive for 0.64.0: the package is the repository folder the authority binds by hash, and the
    // schemas are the served copies (their $id) of schemas/v2; the record schema of v0.62.17 no longer matches.
    package: `${repository}/tree/main/backend/v2/program-matematika-indonesia-federation-v${federationVersion}`,
    packageSchema: `${site}schema/v2/federation-package-v2.schema.json`,
    recordSchema: `${site}schema/v2/federation-record-v2.schema.json`,
    validationReceipt: `${repository}/blob/main/backend/v2/program-matematika-indonesia-federation-v${federationVersion}/validation_report.json`,
    publicationEventCount: counts.publicationEvents,
    qaEventCount: counts.qaEvents,
  });
  Object.assign(program.backend.learnerReadModelV1, {
    authority: `${site}data/curriculum-authority-v1.json`,
    authoritySchema: `${site}schema/v1/curriculum-authority-v1.schema.json`,
    readModel: `${site}data/learner-read-model.json`,
    readModelSchema: `${site}schema/v1/learner-read-model-v1.schema.json`,
  });

  for (const [courseId, field, deadPrefix, successor] of courseSuccessors) {
    const course = byCourse(catalog, courseId);
    assert.ok(course[field]?.startsWith(deadPrefix), `${courseId}.${field} is not the expected deleted-record link.`);
    course[field] = successor;
  }
  const c100 = byCourse(catalog, 'C100');
  assert.deepEqual(c100.supplements.map((row) => row.id), ['clemens-snapp-workbook-u011']);
  assert.ok(c100.supplements[0].url.startsWith('https://zenodo.org/records/22106155/'));
  c100.supplements = [structuredClone(c100Workbook)];
  for (const [courseId, oldText, newText] of noteEdits) {
    const course = byCourse(catalog, courseId);
    assert.equal(course.note.split(oldText).length, 2, `${courseId}: note sentence not found exactly once.`);
    course.note = course.note.replace(oldText, newText);
  }
  for (const course of catalog.courses) {
    if (Object.hasOwn(course, 'zenodo')) course.zenodo = '';
    for (const supplement of course.supplements ?? []) {
      if (Object.hasOwn(supplement, 'zenodo')) supplement.zenodo = '';
      if (Object.hasOwn(supplement, 'conceptDoi')) supplement.conceptDoi = '';
    }
  }
  const named = strings(catalog).filter(([, value]) => /zenodo|10\.5281/i.test(value));
  assert.deepEqual(named, [], `Catalogue values still name Zenodo: ${named.map(([path]) => path).join(', ')}`);
  return catalog;
}

// URLs that the new catalogue names for learners and that the August readbacks did not cover: every reader, edition and
// supplement URL of 0.64.0 that the 0.62.0 seed did not name, and the replaced receipt files.
function newLearnerUrls(predecessorSeed, catalog) {
  const old = new Set(predecessorSeed.courses.flatMap((course) => [
    course.reader, course.edition, ...(course.supplements ?? []).map((row) => row.url),
  ]).filter(Boolean));
  const rows = [];
  for (const course of catalog.courses) {
    for (const field of ['reader', 'edition']) {
      if (course[field] && !old.has(course[field])) rows.push({ course_id: course.id, field, url: course[field] });
    }
    for (const supplement of course.supplements ?? []) {
      if (!old.has(supplement.url)) rows.push({ course_id: course.id, field: `supplement:${supplement.id}`, url: supplement.url });
    }
  }
  for (const [block, key, name] of receiptFiles) rows.push({ course_id: null, field: `program.backend.${block}.${key}`, url: `${release06217}${name}` });
  return rows;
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

async function urls(project) {
  const { predecessor } = await loadPredecessor(project);
  const predecessorSeed = JSON.parse(await readFile(resolve(project, predecessorSeedRelative), 'utf8'));
  const placeholder = {
    recordCount: 1, datasetCount: 1, courseCount: 40, readerSurfaces: 1, webRoutes: 1,
    identityCrosswalks: 1, publicationEvents: 1, qaEvents: 1,
  };
  console.log(JSON.stringify(newLearnerUrls(predecessorSeed, buildCatalog(predecessor, placeholder)), null, 2));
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
  const { predecessor, bytes: predecessorBytes } = await loadPredecessor(project);
  const predecessorSeed = JSON.parse(await readFile(resolve(project, predecessorSeedRelative), 'utf8'));
  const seedBytes = await readFile(resolve(project, seedRelative));
  const catalog = buildCatalog(predecessor, counts);
  assert.deepEqual(JSON.parse(seedBytes.toString('utf8')), catalog, 'Seed catalog differs from deterministic transition output.');

  const readbackBytes = await readFile(resolve(project, readbackRelative));
  const readback = JSON.parse(readbackBytes.toString('utf8'));
  assert.equal(readback.schema_id, 'program-matematika-indonesia/successor-public-readback/v1');
  assert.equal(readback.result, 'pass');
  const readbackByUrl = new Map(readback.rows.map((row) => [row.url, row]));
  for (const row of newLearnerUrls(predecessorSeed, catalog)) {
    const evidence = readbackByUrl.get(row.url);
    assert.ok(evidence, `No successor readback for ${row.field} ${row.url}`);
    assert.equal(evidence.http_status, 200, `${row.url} was not read back with HTTP 200.`);
  }
  assert.equal(readbackByUrl.get(c100Workbook.url).sha256, c100Workbook.sha256, 'C100 workbook SHA-256 differs from its readback.');
  assert.equal(readbackByUrl.get(c100Workbook.url).bytes, c100Workbook.bytes, 'C100 workbook bytes differ from its readback.');

  const recordsRelative = `${federationRelative}/records.jsonl`;
  const validationRelative = `${federationRelative}/validation_report.json`;
  const [recordsBytes, manifestBytes, validationBytes] = await Promise.all([
    readFile(resolve(project, recordsRelative)),
    readFile(resolve(project, `${federationRelative}/manifest.json`)),
    readFile(resolve(project, validationRelative)),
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
  assert.ok(!recordsBytes.toString('utf8').toLowerCase().includes('zenodo.org'), 'Federation records still link Zenodo.');

  // Readback overlays of 0.62.0 stay as they were, except an overlay that read back a file of a deleted Zenodo record: it
  // goes with that link (the successor is bound by the successor readback inside the federation). A kept overlay whose
  // surface is in the new federation must still match it; one whose surface is absent (D60's site root, absent from
  // v0.4.4 too) stays as the record it was and is not consulted.
  const surfaces = new Map(records.filter((record) => record.record_type === 'reader_surface').map((record) => [record.id, record]));
  const kept = [];
  const dropped = [];
  for (const overlay of predecessor.public_readback_overlays) {
    if (/zenodo/i.test(overlay.url)) { dropped.push(overlay); continue; }
    const surface = surfaces.get(overlay.surface_id);
    if (surface) {
      assert.equal(surface.payload.url, overlay.url, `${overlay.surface_id}: kept overlay URL differs from its surface.`);
      assert.equal(surface.payload.publication_state, overlay.source_publication_state, `${overlay.surface_id}: kept overlay state differs.`);
    }
    kept.push(overlay);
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
      successor_readback: { path: readbackRelative, bytes: readbackBytes.length, sha256: sha256(readbackBytes) },
      method: 'deleted_zenodo_records_replaced_by_github_successors_and_doi_archive_fields_emptied',
    },
  };
  authority.public_readback_overlays = kept;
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
    kept_overlays: kept.length, dropped_overlays: dropped.map((row) => `${row.course_id}:${row.url}`),
  }, null, 2));
}

const mode = process.argv[2];
const project = resolve(optionalOption('--project-root') ?? defaultProject);
if (mode === 'urls') await urls(project);
else if (mode === 'seed') await seed(project);
else if (mode === 'promote') await promote(project);
else throw new Error('Usage: node scripts/advance-curriculum-authority-v064.mjs <urls|seed|promote> --record-count N --dataset-count N --course-count N --reader-surfaces N --web-routes N --identity-crosswalks N --publication-events N --qa-events N [--federation-relative PATH] [--dry-run] [--project-root PATH]');
