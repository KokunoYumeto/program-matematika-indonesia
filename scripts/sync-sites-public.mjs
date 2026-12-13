import assert from 'node:assert/strict';
import { cp, mkdir, readFile, readdir, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, relative, resolve, sep } from 'node:path';
import { localeMetadata } from '../docs/interface/locales.js';
import {d100IdFiles} from './d100-indonesian-evidence-v1.mjs';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(project, 'docs');
const publicRoot = resolve(project, 'public');
const target = resolve(publicRoot, 'hub');
assert.ok(target.startsWith(`${publicRoot}${sep}`), 'Target sinkronisasi keluar dari public/.');
const approvedInterfaceRoots = new Set([
  'interface',
  'zh', // Chinese starter, not a complete supported interface locale.
  ...Object.values(localeMetadata).map(({ routeSegment }) => routeSegment),
]);
const libraryAuthority=JSON.parse(await readFile(resolve(project,'backend/authority/library-handoff-v1.json'),'utf8'));
assert.deepEqual(libraryAuthority.deploy_only.map(row=>row.path).sort(),['index.html','library.js','registry.json','styles.css']);
const approvedLibraryFiles=new Set(libraryAuthority.deploy_only.map(row=>'library/'+row.path));
for (const [locale, { routeSegment }] of Object.entries(localeMetadata)) {
  const localeRoot = resolve(source, routeSegment);
  assert.equal(dirname(localeRoot).toLowerCase(), source.toLowerCase(), `Rute locale keluar atau bersarang: ${locale}`);
}

// This is an additive public mirror. Preserve existing payloads and avoid
// deleting/rebuilding the full generated tree for a bounded reader increment.
await mkdir(target, { recursive: true });
const approvedTopLevelFiles = new Set([
  'app.js',
  'courses.js',
  'index.html',
  'learner-delivery.js',
  'learner-tools.js',
  'learner-state.js',
  'live-course-publications.js',
  'og.png',
  'robots.txt',
  'styles.css',
  'peta-belajar-luring.html',
]);
const approvedDataFiles = new Set([
  'data/cross-programme-v1',
  'data/cross-programme-v1/bridge.json',
  'data/course-capsule-v1/d100-indonesian-evidence-v1',
  ...d100IdFiles.map(name=>`data/course-capsule-v1/d100-indonesian-evidence-v1/${name}`),
  'data/course-capsule-v1',
  'data/curriculum-authority-v1.json',
  'data/educational-access.json',
  'data/learner-read-model.json',
  'data/learner-delivery-v1.json',
  'data/learner-tools-v1.json',
  'data/CENTRAL_READER_NAVIGATION_PUBLIC_READBACK_V1.json',
  'data/modular-backend-pattern-index-v1.json',
  'data/modular-backend-pattern-index-v2.json',
  // The successor projection is intentionally confined to this versioned
  // subtree; allowing its parents lets the recursive copier reach the exact
  // files listed in the byte-check manifest below.
  'data/clp-successor',
  'data/clp-successor/v0.62.17',
  'data/clp-successor/v0.62.17/evidence',
  'data/modular-backend-pattern-index-v2.1.json',
  'data/v23-adapter-index-v1.json',
  'data/v23-adapter-index-v2.json',
  'data/feature-adoption-provenance-v1.json',
  'data/comparison-evidence-manifest-v1.json',
  'data/clp-successor/v0.62.17/v23-adapter-index-v2.json',
  'data/clp-successor/v0.62.17/feature-adoption-provenance-v1.json',
  'data/clp-successor/v0.62.17/comparison-evidence-manifest-v1.json',
  'data/clp-successor/v0.62.17/learner-reader-actions-v1.json',
  'data/clp-successor/v0.62.17/clp-learner-route-input-v1.json',
  'data/clp-successor/v0.62.17/evidence/HANDOFF_FILE_INVENTORY.identity.json',
  'data/clp-successor/v0.62.17/evidence/CLP_PACKAGE_MANIFEST.identity.json',
  'data/clp-successor/v0.62.17/evidence/CLP_LEARNER_ROUTE_EVIDENCE.identity.json',
  'data/clp-successor/v0.62.17/evidence/CLP_NATIVE_PROFILE_DESIGN.identity.json',
  'data/modular-backend-snapshot-v2-validation-receipt.json',
  'data/educational-access.json',
  'schema/educational-access-federation-v1.schema.json',
  'data/unit-route-C100-v2.1.json',
  'data/unit-route-D20-v2.1.json',
  'data/unit-route-v2.1.json',
  'data/unit-routes-v2.1.json',
  'data/course-capsule-v1/course-capsules.jsonl',
  'data/course-capsule-v1/course-capsules.json',
  'data/course-capsule-v1/manifest.json',
  'data/course-capsule-v1/validation-receipt.json',
  'data/course-capsule-v1/README.md',
  'data/course-capsule-v1/learner-reader-actions-v1.json',
  'data/course-capsule-v1/backend-design-policy-v1.json',
  'data/course-capsule-v1/public-baseline-v0.62.12.json',
  'data/course-capsule-v1/native-package-references-v1.json',
  'data/course-capsule-v1/native-family-public-evidence-v1.json',
  'data/course-capsule-v1/native-family-public-evidence-note-v1.md',
  'data/course-capsule-v1/native-terminology-qa',
  'data/course-capsule-v1/native-terminology-qa/unib-teori-bilangan-20260831',
  'data/course-capsule-v1/native-terminology-qa/unib-teori-bilangan-20260831/README.md',
  'data/course-capsule-v1/native-terminology-qa/unib-teori-bilangan-20260831/terminology_concordance.json',
  'data/course-capsule-v1/native-terminology-qa/unib-teori-bilangan-20260831/checksums.sha256',
  'data/course-capsule-v1/terminology-policy-v1',
  'data/course-capsule-v1/terminology-policy-v1/README.md',
  'data/course-capsule-v1/terminology-policy-v1/canonical-register-policy.json',
  'data/course-capsule-v1/terminology-policy-v1/checksums.sha256',
]);
const approvedReaderRoots = [
  'readers/d40/unit13',
  'readers/d40/unit14',
  'readers/d90/original-02',
];
const approvedReaderParents = new Set([
  'readers',
  'readers/d40',
  'readers/d40/unit13',
  'readers/d40/unit14',
  'readers/d90',
  'readers/d90/original-02',
]);
const approvedReaderPrefixes = approvedReaderRoots.map((root) => `${root}/`);
await cp(source, target, {
  recursive: true,
  filter: async (path) => {
    if (path === source) return true;
    const name = relative(source, path).split(sep).join('/');
    if ((await stat(path)).isFile()) {
      try {
        const [left, right] = await Promise.all([readFile(path), readFile(resolve(target, name))]);
        if (left.equals(right)) return false;
      } catch (error) { if (error.code !== 'ENOENT') throw error; }
    }
    if (name === 'data' || name === 'schema' || name.startsWith('schema/')) return true;
    if (name === 'backend' || name.startsWith('backend/')) return true;
    if (name === 'library' || approvedLibraryFiles.has(name)) return true;
    // Hand-built companion books and portable edition pages (6-25 Oct 2026) are public on Pages; the mirror carries
    // them too, so that every classified docs page has its mirror copy.
    if (['editions', 'human'].some((part) => name === part || name.startsWith(part + '/'))) return true;
    // Preserve central learner route wrappers for the hosted mirror.  These
    // pages contain navigation and links only; owner-native prose remains on
    // the canonical course reader.
    if (name === 'id-ID' || name.startsWith('id-ID/')) return true;
    if ([...approvedInterfaceRoots].some((part) => name === part || name.startsWith(part + '/'))) return true;
    // Preserve the exact registered central checkpoint/companion closures.
    // Other owner-native reader trees remain outside this generated Sites mirror.
    if (approvedReaderParents.has(name) || approvedReaderPrefixes.some((prefix) => name.startsWith(prefix))) return true;
    return approvedTopLevelFiles.has(name) || approvedDataFiles.has(name);
  },
});

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
for (const [locale, { routeSegment }] of Object.entries(localeMetadata)) {
  for (const file of ['index.html', 'learning-map.html', 'learning-map-paired.html']) {
    const logical = `${routeSegment}/${file}`;
    const [left, right] = await Promise.all([
      readFile(resolve(source, logical)),
      readFile(resolve(target, logical)),
    ]);
    assert.equal(right.length, left.length, `${locale}/${file}: jumlah byte locale berbeda.`);
    assert.equal(sha256(right), sha256(left), `${locale}/${file}: hash locale berbeda.`);
  }
}
const centralNavigationOverlay = JSON.parse(await readFile(
  resolve(project, 'backend/authority/central-course-surface-navigation-overlay-v1.json'),
  'utf8',
));
assert.equal(centralNavigationOverlay.schema, 'central-course-surface-navigation-overlay-v1');
assert.equal(centralNavigationOverlay.status, 'pass');
const centralNavigationOverlayByPath = new Map(
  centralNavigationOverlay.files.map((row) => [row.document, row]),
);
const assertManifestBoundHostedIdentity = (logical, manifestRow, docsBytes, hostedBytes, label) => {
  const fullPath = `docs/${logical}`;
  if (docsBytes.length === manifestRow.bytes && sha256(docsBytes) === manifestRow.sha256) {
    assert.deepEqual(hostedBytes, docsBytes, `${label}: mirror Sites berbeda dari docs.`);
    return;
  }
  const overlayRow = centralNavigationOverlayByPath.get(fullPath);
  assert.ok(overlayRow, `${label}: berubah di luar overlay navigasi pusat.`);
  assert.deepEqual(
    overlayRow.source_body,
    {path:fullPath, bytes:manifestRow.bytes, sha256:manifestRow.sha256},
    `${label}: identitas badan sumber overlay berbeda.`,
  );
  assert.deepEqual(
    overlayRow.hosted_surface,
    {path:fullPath, bytes:docsBytes.length, sha256:sha256(docsBytes)},
    `${label}: identitas permukaan terhosting berbeda.`,
  );
  assert.equal(overlayRow.source_body_replay_exact, true, `${label}: overlay tidak reversibel.`);
  assert.deepEqual(hostedBytes, docsBytes, `${label}: mirror Sites berbeda dari docs.`);
};
for (const name of [
  'index.html',
  'styles.css',
  'app.js',
  'learner-delivery.js',
  'learner-tools.js',
  'learner-state.js',
  'live-course-publications.js',
  'courses.js',
  'data/curriculum-authority-v1.json',
  'data/learner-read-model.json',
  'data/learner-delivery-v1.json',
  'data/learner-tools-v1.json',
  'data/modular-backend-pattern-index-v1.json',
  'data/modular-backend-pattern-index-v2.json',
  'data/v23-adapter-index-v1.json',
  'data/v23-adapter-index-v2.json',
  'data/feature-adoption-provenance-v1.json',
  'data/comparison-evidence-manifest-v1.json',
  'data/modular-backend-snapshot-v2-validation-receipt.json',
  'peta-belajar-luring.html',
  'schema/v1/curriculum-authority-v1.schema.json',
  'schema/v1/learner-read-model-v1.schema.json',
  'schema/v1/learner-delivery-v1.schema.json',
  'schema/v1/learner-tools-v1.schema.json',
  'schema/v1/v23-adapter-index-v1.schema.json',
  'schema/v1/a00-assessment-map-v1.schema.json',
  'schema/v1/learner-state-v1.schema.json',
  'schema/v2/federation-package-v2.schema.json',
  'schema/v2/federation-record-v2.schema.json',
  'schema/v2/v23-adapter-index-v2.schema.json',
  'schema/v2/modular-backend-pattern-index-v2.schema.json',
  'schema/v2.1/modular-backend-pattern-index-v2.1.schema.json',
  'schema/v2/feature-adoption-provenance-v1.schema.json',
  'schema/v2/comparison-evidence-manifest-v1.schema.json',
  'data/clp-successor/v0.62.17/v23-adapter-index-v2.json',
  'data/clp-successor/v0.62.17/feature-adoption-provenance-v1.json',
  'data/clp-successor/v0.62.17/comparison-evidence-manifest-v1.json',
  'data/clp-successor/v0.62.17/learner-reader-actions-v1.json',
  'data/clp-successor/v0.62.17/clp-learner-route-input-v1.json',
  'data/clp-successor/v0.62.17/evidence/HANDOFF_FILE_INVENTORY.identity.json',
  'data/clp-successor/v0.62.17/evidence/CLP_PACKAGE_MANIFEST.identity.json',
  'data/clp-successor/v0.62.17/evidence/CLP_LEARNER_ROUTE_EVIDENCE.identity.json',
  'data/clp-successor/v0.62.17/evidence/CLP_NATIVE_PROFILE_DESIGN.identity.json',
  'og.png',
  'robots.txt',
  'id-ID/courses/D20/index.html',
  'id-ID/courses/D20/units/bab-01/index.html',
  'id-ID/courses/D20/units/bab-17/index.html',
  'id-ID/courses/B95/index.html',
  'id-ID/courses/A00/latihan/index.html',
  'id-ID/courses/A00/latihan/latihan.css',
  'id-ID/courses/A00/latihan/latihan.js',
  'id-ID/courses/A00/latihan/assessment-map-v1.json',
  'id-ID/courses/A00/latihan/anchor-audit-v1.json',
  'id-ID/courses/D30/index.html',
  'id-ID/courses/D40/index.html',
  'id-ID/courses/D10/D10_READER_MIRROR_MANIFEST_V1.json',
  'id-ID/courses/D10/D10_READER_MIRROR_RECEIPT_V1.json',
  'id-ID/courses/D10/README.md',
  'id-ID/courses/D10/RIGHTS_AND_ATTRIBUTION.md',
  'id-ID/courses/D10/licenses/CC0-1.0.txt',
  'id-ID/courses/D10/licenses/Design-Science-License.txt',
  'id-ID/courses/D10/licenses/MathJax-3.2.2-Apache-2.0.txt',
  'id-ID/courses/D120/D120_READER_MIRROR_MANIFEST_V1.json',
  'id-ID/courses/D120/D120_READER_MIRROR_RECEIPT_V1.json',
  'id-ID/courses/D120/README.md',
  'id-ID/courses/D120/RIGHTS_AND_ATTRIBUTION.md',
  'backend/clp/CLP.html',
  'backend/clp/B20.html',
  'backend/clp/B30.html',
  'backend/clp/B50.html',
  'backend/clp/B60.html',
  'backend/clp/learning-map.json',
  'backend/clp/validation.json',
  'backend/d30/D30.html',
  'backend/d30/D30-pengajar.html',
  'backend/d30/capabilities.json',
  'backend/d30/learning-map.json',
  'backend/d30/learner-map.json',
  'backend/d30/educator-map.json',
  'backend/d30/public-evidence.json',
  'backend/d30/claim-boundary.json',
  'backend/d30/data/rights-index.jsonl',
  'backend/d30/data/corrections-index.jsonl',
  'backend/d30/data/terms-index.jsonl',
  'backend/d30/data/relations-index.jsonl',
  'backend/d30/validation.json',
  'backend/b95/manifest.json',
  'backend/b95/B95.html',
  'backend/b95/B95-pengajar.html',
  'backend/b95/capabilities.json',
  'backend/b95/learning-map.json',
  'backend/b95/educator-map.json',
  'backend/b95/public-evidence.json',
  'backend/b95/claim-boundary.json',
  'backend/b95/data/release-inventory.json',
  'backend/b95/data/native-record-index.jsonl',
  'backend/b95/data/unit-index.jsonl',
  'backend/b95/data/exercise-index.jsonl',
  'backend/b95/data/concept-index.jsonl',
  'backend/b95/data/relation-index.jsonl',
  'backend/b95/data/terms-index.jsonl',
  'backend/b95/data/corrections-index.jsonl',
  'backend/b95/data/rights-index.jsonl',
  'backend/b95/data/segment-index.jsonl',
  'backend/b95/data/localization-index.jsonl',
  'backend/b95/data/evidence-index.jsonl',
  'backend/b95/source-lock.json',
  'backend/b95/public-native-readback.json',
  'backend/b95/validation.json',
  'en/courses/D100/D100_ENGLISH_READER_MIRROR_MANIFEST_V1.json',
  'en/courses/D100/D100_ENGLISH_READER_MIRROR_RECEIPT_V1.json',
  'en/courses/D100/D100_ENGLISH_READER_PUBLIC_READBACK_V1.json',
  'en/courses/D100/README.md',
  'en/courses/D100/RIGHTS_AND_ATTRIBUTION.md',
  'readers/d40/unit14/index.html',
  'readers/d40/unit13/index.html',
  'readers/d90/original-02/index.html',
  'interface/evidence/d90-central-original-02.json',
  'id-ID/courses/C100/index.html',
  'id-ID/courses/C100/reader/index.html',
  'id-ID/courses/C100/reader/style.css',
  'id-ID/courses/C100/solutions/SOLUSI_DAN_PENGUASAAN_ID_BAB01_20.pdf',
  'id-ID/courses/C100/units/bab-01/index.html',
  'id-ID/courses/C100/units/bab-20/index.html',
  'data/unit-route-C100-v2.1.json',
  'data/unit-route-D20-v2.1.json',
  'data/unit-route-v2.1.json',
  'data/unit-routes-v2.1.json',
  'backend/index.html',
  'backend/backend.css',
  'backend/backend.js',
  'backend/judson/C30.html',
  'backend/judson/C40.html',
  'backend/judson/chapters.json',
  'backend/judson/route-evidence.json',
  'backend/judson/contribution.md',
  'backend/judson/validation.json',
  'backend/openlogic/C80.html',
  'backend/openlogic/learner-route.json',
  'backend/openlogic/validation.json',
  'backend/c130/C130.html',
  'backend/c130/learner-route.json',
  'backend/c130/validation.json',
  'backend/topology/C90.html',
  'backend/topology/latihan.html',
  'backend/topology/pengajar.html',
  'backend/topology/istilah.html',
  'backend/topology/catatan.html',
  'backend/topology/learning-map.json',
  'backend/topology/topology.js',
  'backend/topology/validation.json',
  'data/course-capsule-v1/course-capsules.jsonl',
  'data/course-capsule-v1/course-capsules.json',
  'data/course-capsule-v1/manifest.json',
  'data/course-capsule-v1/validation-receipt.json',
  'data/course-capsule-v1/README.md',
  'data/course-capsule-v1/backend-design-policy-v1.json',
  'data/course-capsule-v1/public-baseline-v0.62.12.json',
  'data/course-capsule-v1/native-package-references-v1.json',
  'data/course-capsule-v1/native-family-public-evidence-v1.json',
  'data/course-capsule-v1/native-family-public-evidence-note-v1.md',
  'data/course-capsule-v1/native-terminology-qa/unib-teori-bilangan-20260831/README.md',
  'data/course-capsule-v1/native-terminology-qa/unib-teori-bilangan-20260831/terminology_concordance.json',
  'data/course-capsule-v1/native-terminology-qa/unib-teori-bilangan-20260831/checksums.sha256',
  'data/course-capsule-v1/terminology-policy-v1/README.md',
  'data/course-capsule-v1/terminology-policy-v1/canonical-register-policy.json',
  'data/course-capsule-v1/terminology-policy-v1/checksums.sha256',
  'schema/course-capsule-v1/course-capsule-v1.schema.json',
  'schema/course-capsule-v1/backend-design-policy-v1.schema.json',
  'schema/course-capsule-v1/public-baseline-v1.schema.json',
  'schema/course-capsule-v1/v2/canonical-terminology-register-policy-v1.schema.json',
  'schema/course-capsule-v1/v2/terminology-concept-record-v1.schema.json',
  'schema/v1/learner-reader-actions-v1.schema.json',
]) {
  const [left, right] = await Promise.all([
    readFile(resolve(source, name)),
    readFile(resolve(target, name)),
  ]);
  assert.equal(right.length, left.length, `${name}: jumlah byte sinkron berbeda.`);
  assert.equal(sha256(right), sha256(left), `${name}: hash sinkron berbeda.`);
}

const listFiles = async (root, current = root) => {
  const rows = [];
  for (const entry of await readdir(resolve(source, current), { withFileTypes: true })) {
    const logical = `${current}/${entry.name}`;
    if (entry.isDirectory()) rows.push(...await listFiles(root, logical));
    else if (entry.isFile()) rows.push(logical.slice(root.length + 1));
  }
  return rows.sort();
};
for (const { root: readerRoot, fileCount } of [
  { root: 'readers/d40/unit13', fileCount: 57 },
  { root: 'readers/d40/unit14', fileCount: 71 },
  { root: 'readers/d90/original-02', fileCount: 1 },
]) {
  const readerFiles = await listFiles(readerRoot);
  assert.equal(readerFiles.length, fileCount, `${readerRoot}: jumlah berkas penutupan berubah.`);
  for (const name of readerFiles) {
    const logical = `${readerRoot}/${name}`;
    const [left, right] = await Promise.all([
      readFile(resolve(source, logical)),
      readFile(resolve(target, logical)),
    ]);
    assert.equal(right.length, left.length, `${logical}: jumlah byte sinkron berbeda.`);
    assert.equal(sha256(right), sha256(left), `${logical}: hash sinkron berbeda.`);
  }
}

const d10Root = 'id-ID/courses/D10';
const d10Manifest = JSON.parse(await readFile(
  resolve(source, d10Root, 'D10_READER_MIRROR_MANIFEST_V1.json'),
  'utf8',
));
assert.equal(d10Manifest.schema, 'd10-reader-mirror-manifest-v1');
assert.equal(d10Manifest.course_id, 'D10');
assert.equal(d10Manifest.reader.file_count, 138);
assert.equal(d10Manifest.reader.files.length, 138);
assert.equal(d10Manifest.reader.bytes, 15_200_659);
assert.equal(d10Manifest.reader.aggregate_sha256, 'fd696ff163ab6fae09bfaafc33e7d764829d39d9b997524c99d0aaf0ac55ab97');
let d10Bytes = 0;
const d10Aggregate = createHash('sha256');
for (const row of d10Manifest.reader.files) {
  assert.ok(!row.path.includes('\\') && !row.path.split('/').includes('..') && !row.path.startsWith('/'), `D10: jalur tidak aman ${row.path}`);
  const logical = `${d10Root}/reader/${row.path}`;
  const [left, right] = await Promise.all([
    readFile(resolve(source, logical)),
    readFile(resolve(target, logical)),
  ]);
  assertManifestBoundHostedIdentity(logical, row, left, right, logical);
  d10Bytes += row.bytes;
  d10Aggregate.update(`${row.sha256}\t${row.bytes}\t${row.path}\n`, 'utf8');
}
assert.equal(d10Bytes, d10Manifest.reader.bytes, 'D10: jumlah byte penutupan berbeda.');
assert.equal(d10Aggregate.digest('hex'), d10Manifest.reader.aggregate_sha256, 'D10: hash agregat penutupan berbeda.');

const d120Root = 'id-ID/courses/D120';
const d120Manifest = JSON.parse(await readFile(
  resolve(source, d120Root, 'D120_READER_MIRROR_MANIFEST_V1.json'),
  'utf8',
));
assert.equal(d120Manifest.schema, 'd120-reader-mirror-manifest-v1');
assert.equal(d120Manifest.course_id, 'D120');
assert.equal(d120Manifest.reader.file_count, 60);
assert.equal(d120Manifest.reader.files.length, 60);
// 19 Nov 2026: D120 unit 01 restaged (dead archive record rehomed to GitHub, Turing Way links restored).
// 11 Dec 2026: D120 restaged from the corrected release v2026.12.11 (CC0 1.0 for the course's own material).
assert.equal(d120Manifest.reader.bytes, 2_848_560);  // 13 Dec 2026: as staged by stage_d120_public_html_v1.py (source bodies; the central overlay is checked page by page)
assert.equal(d120Manifest.reader.aggregate_sha256, '147bf21b634a96db7186795e3d76bf5a9d4333ddb94b5c9ea5c521f7d266b0c5');
let d120Bytes = 0;
const d120Aggregate = createHash('sha256');
for (const row of d120Manifest.reader.files) {
  assert.ok(!row.path.includes('\\') && !row.path.split('/').includes('..') && !row.path.startsWith('/'), `D120: jalur tidak aman ${row.path}`);
  const logical = `${d120Root}/reader/${row.path}`;
  const [left, right] = await Promise.all([
    readFile(resolve(source, logical)),
    readFile(resolve(target, logical)),
  ]);
  assertManifestBoundHostedIdentity(logical, row, left, right, logical);
  d120Bytes += row.bytes;
  d120Aggregate.update(`${row.sha256}\t${row.bytes}\t${row.path}\n`, 'utf8');
}
assert.equal(d120Bytes, d120Manifest.reader.bytes, 'D120: jumlah byte penutupan berbeda.');
assert.equal(d120Aggregate.digest('hex'), d120Manifest.reader.aggregate_sha256, 'D120: hash agregat penutupan berbeda.');

const d100EnglishRoot = 'en/courses/D100';
const d100EnglishManifest = JSON.parse(await readFile(
  resolve(source, d100EnglishRoot, 'D100_ENGLISH_READER_MIRROR_MANIFEST_V1.json'),
  'utf8',
));
assert.equal(d100EnglishManifest.schema, 'd100-english-reader-mirror-manifest-v1');
assert.equal(d100EnglishManifest.course_id, 'D100');
assert.equal(d100EnglishManifest.locale, 'en');
assert.equal(d100EnglishManifest.reader.file_count, 474);
assert.equal(d100EnglishManifest.reader.files.length, 474);
assert.equal(d100EnglishManifest.reader.bytes, 50_800_704);  // 13 Dec 2026: staged from release en-v1.0.1 (stage_d100_english_public_html_v1.py)
assert.equal(d100EnglishManifest.reader.aggregate_sha256, '2687197e89faae9d7b0b44ca8965e257bc95345bc62decbd249c155cba86e4dc');
let d100EnglishBytes = 0;
const d100EnglishAggregate = createHash('sha256');
for (const row of d100EnglishManifest.reader.files) {
  assert.ok(!row.path.includes('\\') && !row.path.split('/').includes('..') && !row.path.startsWith('/'), `D100 English: jalur tidak aman ${row.path}`);
  const logical = `${d100EnglishRoot}/reader/${row.path}`;
  const [left, right] = await Promise.all([
    readFile(resolve(source, logical)),
    readFile(resolve(target, logical)),
  ]);
  assertManifestBoundHostedIdentity(logical, row, left, right, logical);
  d100EnglishBytes += row.bytes;
  d100EnglishAggregate.update(`${row.sha256}\t${row.bytes}\t${row.path}\n`, 'utf8');
}
assert.equal(d100EnglishBytes, d100EnglishManifest.reader.bytes, 'D100 English: jumlah byte penutupan berbeda.');
assert.equal(d100EnglishAggregate.digest('hex'), d100EnglishManifest.reader.aggregate_sha256, 'D100 English: hash agregat penutupan berbeda.');

for(const row of libraryAuthority.deploy_only){
  const logical='library/'+row.path;
  const left=await readFile(resolve(source,logical)),right=await readFile(resolve(target,logical));
  assert.equal(left.length,row.bytes,logical+': sealed Library byte count changed');
  assert.equal(sha256(left),row.sha256.toLowerCase(),logical+': sealed Library hash changed');
  assert.deepEqual(right,left,logical+': Library mirror differs');
}
for(const logical of ['data/cross-programme-v1/bridge.json','interface/cross-programme-routes.js',
  'en/programme/index.html','id/programme/index.html']) {
  assert.deepEqual(await readFile(resolve(target,logical)),await readFile(resolve(source,logical)),
    'Core/advanced public mirror differs: '+logical);
}
console.log('Static hub synchronized to public/hub with exact bytes.');
