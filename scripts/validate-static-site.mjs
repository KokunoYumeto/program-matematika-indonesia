import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { basename, dirname, relative, resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { courses, nextCourseIdsById, program, topics } from '../docs/courses.js';
import { learnerDeliveryByCourseId, learnerDeliveryRows } from '../docs/learner-delivery.js';
import { learnerToolsByCourseId, learnerToolsRows } from '../docs/learner-tools.js';
import { countRemovedRecordLinks } from './removed-record-links-v1.mjs';
import {
  deriveNextCourseIdsById,
  liveCoursePublications,
  materializeLiveCourses,
} from '../docs/live-course-publications.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = async (relative) => JSON.parse(await readFile(resolve(root, relative), 'utf8'));
const readOptionalJson = async (relative) => {
  try {
    return JSON.parse(await readFile(resolve(root, relative), 'utf8'));
  } catch (error) {
    if (error?.code === 'ENOENT') return null;
    throw error;
  }
};
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const centralNavigationOverlay = await readJson('backend/authority/central-course-surface-navigation-overlay-v1.json');
assert.equal(centralNavigationOverlay.schema, 'central-course-surface-navigation-overlay-v1');
assert.equal(centralNavigationOverlay.status, 'pass');
const centralNavigationOverlayByPath = new Map(centralNavigationOverlay.files.map(row => [row.document, row]));
const assertBaseOrCentralNavigationIdentity = async (identity, message) => {
  const bytes = await readFile(resolve(root, identity.path));
  if (bytes.length === identity.bytes && sha256(bytes) === identity.sha256) return;
  const row = centralNavigationOverlayByPath.get(identity.path);
  assert.ok(row, `${message}: ${identity.path} changed outside the central navigation overlay.`);
  assert.deepEqual(row.source_body, identity, `${message}: ${identity.path} source-body identity drift.`);
  assert.deepEqual(
    row.hosted_surface,
    {path: identity.path, bytes: bytes.length, sha256: sha256(bytes)},
    `${message}: ${identity.path} hosted-overlay identity drift.`,
  );
  assert.equal(row.source_body_replay_exact, true, `${message}: ${identity.path} overlay is not reversible.`);
};
const assertMirrorOrCentralNavigationIdentity = async (mirrorPath, documentPath, message) => {
  const [documentBytes, mirrorBytes] = await Promise.all([
    readFile(resolve(root, documentPath)),
    readFile(resolve(root, mirrorPath)),
  ]);
  if (mirrorBytes.equals(documentBytes)) return;
  const row = centralNavigationOverlayByPath.get(documentPath);
  assert.ok(row, `${message}: ${documentPath} changed outside the central navigation overlay.`);
  const documentFact = {path: documentPath, bytes: documentBytes.length, sha256: sha256(documentBytes)};
  const mirrorFact = {path: documentPath, bytes: mirrorBytes.length, sha256: sha256(mirrorBytes)};
  const sameFact = (left, right) => (
    left.path === right.path && left.bytes === right.bytes && left.sha256 === right.sha256
  );
  const docsAreHosted = (
    sameFact(row.source_body, mirrorFact)
    && sameFact(row.hosted_surface, documentFact)
  );
  const mirrorIsHosted = (
    sameFact(row.source_body, documentFact)
    && sameFact(row.hosted_surface, mirrorFact)
  );
  assert.ok(
    docsAreHosted || mirrorIsHosted,
    `${message}: ${documentPath} does not match either side of the reversible overlay.`,
  );
  assert.equal(row.source_body_replay_exact, true, `${message}: ${documentPath} overlay is not reversible.`);
};
const effectiveCourses = materializeLiveCourses(courses);
const effectiveCoursesById = new Map(effectiveCourses.map((course) => [course.id, course]));
const effectiveNextCourseIdsById = deriveNextCourseIdsById(effectiveCourses);
const effectivePublishedCourses = effectiveCourses.filter(({ state }) => state === 'published');

const [
  html,
  app,
  livePublicationsModule,
  learnerStateModule,
  catalogSchema,
  authorityBytes,
  publicAuthorityBytes,
  learnerReadModelBytes,
  educationalAccess,
  educationalAccessSchemaBytes,
  learnerStateSchemaBytes,
  publicLearnerStateSchemaBytes,
  b95Landing,
  d40ReaderIndexBytes,
  d30Landing,
  d40Landing,
  c100Landing,
  c100ReaderBytes,
  c100ReaderStyleBytes,
  c100SolutionBytes,
  c100RouteManifest,
  d20RouteManifest,
  legacyD20RouteBytes,
  d20RouteBytes,
  routeManifestV21,
  rootReadme,
  backendV23Readme,
  schemaV23Index,
] = await Promise.all([
  readFile(resolve(root, 'docs/index.html'), 'utf8'),
  readFile(resolve(root, 'docs/app.js'), 'utf8'),
  readFile(resolve(root, 'docs/live-course-publications.js'), 'utf8'),
  readFile(resolve(root, 'docs/learner-state.js'), 'utf8'),
  readJson('schemas/catalog-v1.schema.json'),
  readFile(resolve(root, 'backend/authority/curriculum-authority-v1.json')),
  readFile(resolve(root, 'docs/data/curriculum-authority-v1.json')),
  readFile(resolve(root, 'docs/data/learner-read-model.json')),
  readJson('docs/data/educational-access.json'),
  readFile(resolve(root, 'docs/schema/educational-access-federation-v1.schema.json')),
  readFile(resolve(root, 'schemas/v1/learner-state-v1.schema.json')),
  readFile(resolve(root, 'docs/schema/v1/learner-state-v1.schema.json')),
  readFile(resolve(root, 'docs/id-ID/courses/B95/index.html'), 'utf8'),
  readFile(resolve(root, 'docs/readers/d40/unit14/index.html')),
  readFile(resolve(root, 'docs/id-ID/courses/D30/index.html'), 'utf8'),
  readFile(resolve(root, 'docs/id-ID/courses/D40/index.html'), 'utf8'),
  readFile(resolve(root, 'docs/id-ID/courses/C100/index.html'), 'utf8'),
  readFile(resolve(root, 'docs/id-ID/courses/C100/reader/index.html')),
  readFile(resolve(root, 'docs/id-ID/courses/C100/reader/style.css')),
  readFile(resolve(root, 'docs/id-ID/courses/C100/solutions/SOLUSI_DAN_PENGUASAAN_ID_BAB01_20.pdf')),
  readJson('docs/data/unit-route-C100-v2.1.json'),
  readJson('docs/data/unit-route-D20-v2.1.json'),
  readFile(resolve(root, 'docs/data/unit-route-v2.1.json')),
  readFile(resolve(root, 'docs/data/unit-route-D20-v2.1.json')),
  readJson('docs/data/unit-routes-v2.1.json'),
  readFile(resolve(root, 'README.md'), 'utf8'),
  readFile(resolve(root, 'backend/v2.3/README.md'), 'utf8'),
  readFile(resolve(root, 'docs/schema/v2.3/index.html'), 'utf8'),
]);

const [
  stylesBytes,
  coursesModuleBytes,
  deliveryModuleBytes,
  learnerToolsModuleBytes,
  learnerDeliveryAuthorityBytes,
  learnerDeliveryPublicBytes,
  learnerDeliverySchemaBytes,
  publicLearnerDeliverySchemaBytes,
  learnerToolsAuthorityBytes,
  learnerToolsPublicBytes,
  learnerToolsSchemaBytes,
  publicLearnerToolsSchemaBytes,
  designPolicyAuthorityBytes,
  designPolicyPublicBytes,
  designPolicySchemaBytes,
  designPolicyPublicSchemaBytes,
  publicBaselineAuthorityBytes,
  publicBaselinePublicBytes,
  publicBaselineSchemaBytes,
  publicBaselinePublicSchemaBytes,
  a00AssessmentMapBytes,
  a00AnchorAuditBytes,
  a00AssessmentHtmlBytes,
  a00AssessmentStyleBytes,
  a00AssessmentScriptBytes,
  a00AssessmentSchemaBytes,
  modularBackendPatternAuthorityBytes,
  modularBackendPatternPublicBytes,
  v23AdapterIndexAuthorityBytes,
  v23AdapterIndexPublicBytes,
  v23AdapterIndexSchemaBytes,
  v23AdapterIndexPublicSchemaBytes,
  standaloneBytes,
] = await Promise.all([
  readFile(resolve(root, 'docs/styles.css')),
  readFile(resolve(root, 'docs/courses.js')),
  readFile(resolve(root, 'docs/learner-delivery.js')),
  readFile(resolve(root, 'docs/learner-tools.js')),
  readFile(resolve(root, 'backend/authority/learner-delivery-v1.json')),
  readFile(resolve(root, 'docs/data/learner-delivery-v1.json')),
  readFile(resolve(root, 'schemas/v1/learner-delivery-v1.schema.json')),
  readFile(resolve(root, 'docs/schema/v1/learner-delivery-v1.schema.json')),
  readFile(resolve(root, 'backend/authority/learner-tools-v1.json')),
  readFile(resolve(root, 'docs/data/learner-tools-v1.json')),
  readFile(resolve(root, 'schemas/v1/learner-tools-v1.schema.json')),
  readFile(resolve(root, 'docs/schema/v1/learner-tools-v1.schema.json')),
  readFile(resolve(root, 'backend/course-capsule-v1/authority/backend-design-policy-v1.json')),
  readFile(resolve(root, 'docs/data/course-capsule-v1/backend-design-policy-v1.json')),
  readFile(resolve(root, 'schemas/course-capsule-v1/backend-design-policy-v1.schema.json')),
  readFile(resolve(root, 'docs/schema/course-capsule-v1/backend-design-policy-v1.schema.json')),
  readFile(resolve(root, 'backend/course-capsule-v1/authority/public-baseline-v0.62.12.json')),
  readFile(resolve(root, 'docs/data/course-capsule-v1/public-baseline-v0.62.12.json')),
  readFile(resolve(root, 'schemas/course-capsule-v1/public-baseline-v1.schema.json')),
  readFile(resolve(root, 'docs/schema/course-capsule-v1/public-baseline-v1.schema.json')),
  readFile(resolve(root, 'docs/id-ID/courses/A00/latihan/assessment-map-v1.json')),
  readFile(resolve(root, 'docs/id-ID/courses/A00/latihan/anchor-audit-v1.json')),
  readFile(resolve(root, 'docs/id-ID/courses/A00/latihan/index.html')),
  readFile(resolve(root, 'docs/id-ID/courses/A00/latihan/latihan.css')),
  readFile(resolve(root, 'docs/id-ID/courses/A00/latihan/latihan.js')),
  readFile(resolve(root, 'schemas/v1/a00-assessment-map-v1.schema.json')),
  readFile(resolve(root, 'backend/authority/modular-backend-pattern-index-v1.json')),
  readFile(resolve(root, 'docs/data/modular-backend-pattern-index-v1.json')),
  readFile(resolve(root, 'backend/authority/v23-adapter-index-v1.json')),
  readFile(resolve(root, 'docs/data/v23-adapter-index-v1.json')),
  readFile(resolve(root, 'schemas/v1/v23-adapter-index-v1.schema.json')),
  readFile(resolve(root, 'docs/schema/v1/v23-adapter-index-v1.schema.json')),
  readFile(resolve(root, 'docs/peta-belajar-luring.html')),
]);

const authority = JSON.parse(authorityBytes.toString('utf8'));
const catalog = authority.catalog;
const learnerReadModel = JSON.parse(learnerReadModelBytes.toString('utf8'));
const learnerDelivery = JSON.parse(learnerDeliveryAuthorityBytes.toString('utf8'));
const learnerTools = JSON.parse(learnerToolsAuthorityBytes.toString('utf8'));
const designPolicy = JSON.parse(designPolicyAuthorityBytes.toString('utf8'));
const publicBaseline = JSON.parse(publicBaselineAuthorityBytes.toString('utf8'));
const a00AssessmentMap = JSON.parse(a00AssessmentMapBytes.toString('utf8'));
const a00AnchorAudit = JSON.parse(a00AnchorAuditBytes.toString('utf8'));
const modularBackendPatternIndex = JSON.parse(modularBackendPatternAuthorityBytes.toString('utf8'));
const v23AdapterIndex = JSON.parse(v23AdapterIndexAuthorityBytes.toString('utf8'));
const [
  integrationOverrideBytes,
  courseCapsulePublicBytes,
  v23AdapterIndexV2AuthorityBytes,
  v23AdapterIndexV2PublicBytes,
  modularBackendPatternV2AuthorityBytes,
  modularBackendPatternV2PublicBytes,
  featureAdoptionAuthorityBytes,
  featureAdoptionPublicBytes,
  comparisonEvidenceAuthorityBytes,
  comparisonEvidencePublicBytes,
  snapshotV2ReceiptAuthorityBytes,
  snapshotV2ReceiptPublicBytes,
  v23AdapterIndexV2SchemaBytes,
  v23AdapterIndexV2PublicSchemaBytes,
  modularBackendPatternV2SchemaBytes,
  modularBackendPatternV2PublicSchemaBytes,
  featureAdoptionSchemaBytes,
  featureAdoptionPublicSchemaBytes,
  comparisonEvidenceSchemaBytes,
  comparisonEvidencePublicSchemaBytes,
  openLogicHtmlBytes,
  openLogicRouteBytes,
  openLogicValidationBytes,
  c130HtmlBytes,
  c130RouteBytes,
  c130ValidationBytes,
  terminologyReadmeAuthorityBytes,
  terminologyReadmePublicBytes,
  terminologyConcordanceAuthorityBytes,
  terminologyConcordancePublicBytes,
  terminologyChecksumsAuthorityBytes,
  terminologyChecksumsPublicBytes,
  terminologyPolicyReadmeAuthorityBytes,
  terminologyPolicyReadmePublicBytes,
  terminologyPolicyAuthorityBytes,
  terminologyPolicyPublicBytes,
  terminologyPolicyChecksumsAuthorityBytes,
  terminologyPolicyChecksumsPublicBytes,
  terminologyPolicySchemaBytes,
  terminologyPolicyPublicSchemaBytes,
  terminologyConceptSchemaBytes,
  terminologyConceptPublicSchemaBytes,
] = await Promise.all([
  readFile(resolve(root, 'backend/course-capsule-v1/authority/integration-overrides-v1.json')),
  readFile(resolve(root, 'docs/data/course-capsule-v1/course-capsules.json')),
  readFile(resolve(root, 'backend/course-capsule-v1/authority/v23-adapter-index-v2.json')),
  readFile(resolve(root, 'docs/data/v23-adapter-index-v2.json')),
  readFile(resolve(root, 'backend/course-capsule-v1/authority/modular-backend-pattern-index-v2.json')),
  readFile(resolve(root, 'docs/data/modular-backend-pattern-index-v2.json')),
  readFile(resolve(root, 'backend/course-capsule-v1/authority/feature-adoption-provenance-v1.json')),
  readFile(resolve(root, 'docs/data/feature-adoption-provenance-v1.json')),
  readFile(resolve(root, 'backend/course-capsule-v1/authority/comparison-evidence-manifest-v1.json')),
  readFile(resolve(root, 'docs/data/comparison-evidence-manifest-v1.json')),
  readFile(resolve(root, 'backend/course-capsule-v1/validation/MODULAR_BACKEND_SNAPSHOT_V2_RECEIPT.json')),
  readFile(resolve(root, 'docs/data/modular-backend-snapshot-v2-validation-receipt.json')),
  readFile(resolve(root, 'schemas/course-capsule-v1/v2/v23-adapter-index-v2.schema.json')),
  readFile(resolve(root, 'docs/schema/v2/v23-adapter-index-v2.schema.json')),
  readFile(resolve(root, 'schemas/course-capsule-v1/v2/modular-backend-pattern-index-v2.schema.json')),
  readFile(resolve(root, 'docs/schema/v2/modular-backend-pattern-index-v2.schema.json')),
  readFile(resolve(root, 'schemas/course-capsule-v1/v2/feature-adoption-provenance-v1.schema.json')),
  readFile(resolve(root, 'docs/schema/v2/feature-adoption-provenance-v1.schema.json')),
  readFile(resolve(root, 'schemas/course-capsule-v1/v2/comparison-evidence-manifest-v1.schema.json')),
  readFile(resolve(root, 'docs/schema/v2/comparison-evidence-manifest-v1.schema.json')),
  readFile(resolve(root, 'docs/backend/openlogic/C80.html')),
  readFile(resolve(root, 'docs/backend/openlogic/learner-route.json')),
  readFile(resolve(root, 'docs/backend/openlogic/validation.json')),
  readFile(resolve(root, 'docs/backend/c130/C130.html')),
  readFile(resolve(root, 'docs/backend/c130/learner-route.json')),
  readFile(resolve(root, 'docs/backend/c130/validation.json')),
  readFile(resolve(root, 'backend/course-capsule-v1/authority/native-terminology-qa/unib-teori-bilangan-20260831/README.md')),
  readFile(resolve(root, 'docs/data/course-capsule-v1/native-terminology-qa/unib-teori-bilangan-20260831/README.md')),
  readFile(resolve(root, 'backend/course-capsule-v1/authority/native-terminology-qa/unib-teori-bilangan-20260831/terminology_concordance.json')),
  readFile(resolve(root, 'docs/data/course-capsule-v1/native-terminology-qa/unib-teori-bilangan-20260831/terminology_concordance.json')),
  readFile(resolve(root, 'backend/course-capsule-v1/authority/native-terminology-qa/unib-teori-bilangan-20260831/checksums.sha256')),
  readFile(resolve(root, 'docs/data/course-capsule-v1/native-terminology-qa/unib-teori-bilangan-20260831/checksums.sha256')),
  readFile(resolve(root, 'backend/course-capsule-v1/authority/terminology-policy-v1/README.md')),
  readFile(resolve(root, 'docs/data/course-capsule-v1/terminology-policy-v1/README.md')),
  readFile(resolve(root, 'backend/course-capsule-v1/authority/terminology-policy-v1/canonical-register-policy.json')),
  readFile(resolve(root, 'docs/data/course-capsule-v1/terminology-policy-v1/canonical-register-policy.json')),
  readFile(resolve(root, 'backend/course-capsule-v1/authority/terminology-policy-v1/checksums.sha256')),
  readFile(resolve(root, 'docs/data/course-capsule-v1/terminology-policy-v1/checksums.sha256')),
  readFile(resolve(root, 'schemas/course-capsule-v1/v2/canonical-terminology-register-policy-v1.schema.json')),
  readFile(resolve(root, 'docs/schema/course-capsule-v1/v2/canonical-terminology-register-policy-v1.schema.json')),
  readFile(resolve(root, 'schemas/course-capsule-v1/v2/terminology-concept-record-v1.schema.json')),
  readFile(resolve(root, 'docs/schema/course-capsule-v1/v2/terminology-concept-record-v1.schema.json')),
]);
const integrationOverrides = JSON.parse(integrationOverrideBytes.toString('utf8'));
const courseCapsules = JSON.parse(courseCapsulePublicBytes.toString('utf8'));
const v23AdapterIndexV2 = JSON.parse(v23AdapterIndexV2AuthorityBytes.toString('utf8'));
const modularBackendPatternV2 = JSON.parse(modularBackendPatternV2AuthorityBytes.toString('utf8'));
const featureAdoption = JSON.parse(featureAdoptionAuthorityBytes.toString('utf8'));
const comparisonEvidence = JSON.parse(comparisonEvidenceAuthorityBytes.toString('utf8'));
const snapshotV2Receipt = JSON.parse(snapshotV2ReceiptAuthorityBytes.toString('utf8'));
const openLogicRoute = JSON.parse(openLogicRouteBytes.toString('utf8'));
const openLogicValidation = JSON.parse(openLogicValidationBytes.toString('utf8'));
const c130Route = JSON.parse(c130RouteBytes.toString('utf8'));
const c130Validation = JSON.parse(c130ValidationBytes.toString('utf8'));
const terminologyConcordance = JSON.parse(terminologyConcordanceAuthorityBytes.toString('utf8'));
const terminologyPolicy = JSON.parse(terminologyPolicyAuthorityBytes.toString('utf8'));
const publicationReceipts = (await Promise.all([
  readJson('PUBLICATION_RECEIPT_v0.62.12.json'),
  readOptionalJson('PUBLICATION_RECEIPT_v0.62.13.json'),
])).filter(Boolean);
assert.ok(catalog && typeof catalog === 'object', 'Otoritas tidak memuat katalog kanonik.');
assert.deepEqual(publicAuthorityBytes, authorityBytes, 'Salinan otoritas publik harus identik byte demi byte.');
assert.deepEqual(courses, catalog.courses, 'Proyeksi courses.js berbeda dari katalog otoritas.');
assert.deepEqual(topics, catalog.topics, 'Topik courses.js berbeda dari katalog otoritas.');
assert.deepEqual(program, catalog.program, 'Metadata program courses.js berbeda dari katalog otoritas.');
assert.deepEqual(
  learnerReadModel.courses.map(({ federation, ...course }) => course),
  catalog.courses,
  'Model baca pelajar berbeda dari katalog otoritas.',
);
assert.deepEqual(learnerReadModel.program, catalog.program, 'Program model baca berbeda dari otoritas.');
assert.deepEqual(learnerReadModel.topics, catalog.topics, 'Topik model baca berbeda dari otoritas.');
assert.equal(learnerReadModel.provenance.authority_sha256, sha256(authorityBytes));
assert.deepEqual(learnerDeliveryPublicBytes, learnerDeliveryAuthorityBytes, 'Salinan publik learner-delivery harus identik byte demi byte.');
assert.deepEqual(publicLearnerDeliverySchemaBytes, learnerDeliverySchemaBytes, 'Salinan skema learner-delivery harus identik byte demi byte.');
assert.deepEqual(learnerToolsPublicBytes, learnerToolsAuthorityBytes, 'Salinan publik learner-tools harus identik byte demi byte.');
assert.deepEqual(publicLearnerToolsSchemaBytes, learnerToolsSchemaBytes, 'Salinan skema learner-tools harus identik byte demi byte.');
assert.deepEqual(modularBackendPatternPublicBytes, modularBackendPatternAuthorityBytes, 'Snapshot backend v1 publik harus identik dengan otoritas immutable.');
assert.deepEqual(v23AdapterIndexPublicBytes, v23AdapterIndexAuthorityBytes, 'Indeks adapter v1 publik harus identik dengan otoritas immutable.');
assert.deepEqual(v23AdapterIndexV2PublicBytes, v23AdapterIndexV2AuthorityBytes, 'Indeks adapter v2 publik harus identik dengan otoritas.');
assert.deepEqual(modularBackendPatternV2PublicBytes, modularBackendPatternV2AuthorityBytes, 'Pola backend v2 publik harus identik dengan otoritas.');
assert.deepEqual(featureAdoptionPublicBytes, featureAdoptionAuthorityBytes, 'Ledger adopsi fitur publik harus identik dengan otoritas.');
assert.deepEqual(comparisonEvidencePublicBytes, comparisonEvidenceAuthorityBytes, 'Manifest bukti perbandingan publik harus identik dengan otoritas.');
assert.deepEqual(snapshotV2ReceiptPublicBytes, snapshotV2ReceiptAuthorityBytes, 'Receipt snapshot v2 publik harus identik dengan receipt validasi.');
assert.deepEqual(v23AdapterIndexV2PublicSchemaBytes, v23AdapterIndexV2SchemaBytes, 'Skema adapter v2 publik harus identik.');
assert.deepEqual(modularBackendPatternV2PublicSchemaBytes, modularBackendPatternV2SchemaBytes, 'Skema pola backend v2 publik harus identik.');
assert.deepEqual(featureAdoptionPublicSchemaBytes, featureAdoptionSchemaBytes, 'Skema adopsi fitur publik harus identik.');
assert.deepEqual(comparisonEvidencePublicSchemaBytes, comparisonEvidenceSchemaBytes, 'Skema bukti perbandingan publik harus identik.');
assert.deepEqual(terminologyReadmePublicBytes, terminologyReadmeAuthorityBytes, 'README terminologi publik harus identik.');
assert.deepEqual(terminologyConcordancePublicBytes, terminologyConcordanceAuthorityBytes, 'Konkordansi terminologi publik harus identik.');
assert.deepEqual(terminologyChecksumsPublicBytes, terminologyChecksumsAuthorityBytes, 'Checksum terminologi publik harus identik.');
assert.deepEqual(terminologyPolicyReadmePublicBytes, terminologyPolicyReadmeAuthorityBytes, 'README kebijakan terminologi publik harus identik.');
assert.deepEqual(terminologyPolicyPublicBytes, terminologyPolicyAuthorityBytes, 'Kebijakan terminologi publik harus identik.');
assert.deepEqual(terminologyPolicyChecksumsPublicBytes, terminologyPolicyChecksumsAuthorityBytes, 'Checksum kebijakan terminologi publik harus identik.');
assert.deepEqual(terminologyPolicyPublicSchemaBytes, terminologyPolicySchemaBytes, 'Skema kebijakan terminologi publik harus identik.');
assert.deepEqual(terminologyConceptPublicSchemaBytes, terminologyConceptSchemaBytes, 'Skema rekaman konsep terminologi publik harus identik.');
assert.equal(v23AdapterIndex.adapters.length, 5);
assert.equal(v23AdapterIndex.summary.proof_roles, 5);
assert.deepEqual(v23AdapterIndexV2.summary, {
  curriculum_roles: 40,
  role_bindings: 9,
  published_role_bindings: 9,
  pending_role_bindings: 0,
  distinct_adapter_packages: 8,
  published_adapter_packages: 8,
  pending_adapter_packages: 0,
  represented_native_families: 8,
  unbound_roles: 31,
  families_without_local_adapter: 25,
  families_without_public_replay_complete_adapter: 25,
  package_deduplicated_canonical_records: 285829,
});
assert.equal(modularBackendPatternV2.families.length, 33);
assert.equal(featureAdoption.layers.length, 7);
assert.equal(featureAdoption.snapshot_id, v23AdapterIndexV2.snapshot.snapshot_id);
assert.equal(comparisonEvidence.snapshot_id, v23AdapterIndexV2.snapshot.snapshot_id);
assert.equal(snapshotV2Receipt.status, 'pass');
assert.deepEqual(snapshotV2Receipt.summary, v23AdapterIndexV2.summary);
assert.equal(openLogicRoute.course_id, 'C80');
assert.equal(openLogicRoute.primary_learner_action.kind, 'linked_pdf');
assert.equal(openLogicRoute.primary_learner_action.pages, 1255);
assert.equal(openLogicRoute.predecessor_learner_action.pages, 1116);
assert.equal(openLogicRoute.current_reader_coverage.combined_units, 722);
assert.equal(openLogicRoute.current_reader_evidence.ordered_page_text_equal, 1255);
assert.equal(openLogicRoute.current_reader_evidence.exercise_alignment_complete, false);
assert.equal(openLogicValidation.state, 'pass');
assert.equal(openLogicValidation.semantic_counts.native_units, 722);
assert.equal(openLogicValidation.native_html_claimed, false);
assert.doesNotMatch(openLogicHtmlBytes.toString('utf8'), /<script\b/i);
assert.equal(c130Route.course_id, 'C130');
assert.equal(c130Route.primary_learner_action.kind, 'pages_learner_landing');
assert.equal(c130Route.primary_reader.format, 'linked_pdf');
assert.equal(c130Route.primary_reader.pages, 666);
assert.equal(c130Route.routes.length, 7);
assert.equal(c130Route.adapter.canonical_records, 51704);
assert.equal(c130Route.adapter.units, 1993);
assert.equal(c130Route.adapter.relations, 9545);
assert.equal(c130Route.adapter.rights_assignments, 7634);
assert.equal(c130Route.adapter.identity_crosswalks, 17273);
assert.equal(c130Route.adapter.machine_data_is_primary_learner_destination, false);
assert.equal(c130Validation.state, 'pass');
assert.equal(c130Validation.imported_package.admitted_inputs, 65);
assert.equal(c130Validation.imported_package.archive.members_verified, 65);
assert.equal(c130Validation.semantic_counts.canonical_records, 51704);
assert.equal(c130Validation.learner_routes.count, 7);
assert.equal(c130Validation.learner_routes.pages_landing_is_priority_one, true);
assert.equal(c130Validation.learner_routes.linked_pdf_is_only_primary_reader, true);
assert.equal(c130Validation.claim_boundaries.native_html_claimed, false);
assert.equal(c130Validation.claim_boundaries.pdf_ua_claimed, false);
assert.doesNotMatch(c130HtmlBytes.toString('utf8'), /<script\b/i);
assert.equal(terminologyConcordance.qa_result.result, 'complete_with_manager_correction_queue');
assert.equal(terminologyPolicy.schema_id, 'interlanguage/program-matematika-indonesia-canonical-terminology-register-policy/v1');
assert.equal(terminologyPolicy.decision_procedure.length, 9);
assert.deepEqual(terminologyPolicy.decision_procedure.map(({ sequence }) => sequence), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
assert.equal(terminologyPolicy.termbase_contract.schema_id, 'interlanguage/program-matematika-indonesia-terminology-concept/v1');
assert.equal(terminologyPolicy.probability_family_audit.status, 'evidence_required');
assert.equal(terminologyPolicy.probability_family_audit.automatic_replacement_allowed, false);
assert.equal(terminologyPolicy.probability_family_audit.concepts.length, 9);
assert.equal(terminologyPolicy.probability_family_audit.concepts.every(({ decision_state }) => decision_state === 'evidence_required'), true);
assert.match(terminologyPolicy.scope.methodology_boundary, /program's explicit synthesis/);
const terminologyPolicyChecksums = Object.fromEntries(terminologyPolicyChecksumsAuthorityBytes.toString('utf8').trim().split(/\r?\n/).map((line) => {
  const match = /^([a-f0-9]{64})  (.+)$/.exec(line);
  assert.ok(match, `Baris checksum kebijakan terminologi tidak sah: ${line}`);
  return [match[2], match[1]];
}));
assert.deepEqual(Object.keys(terminologyPolicyChecksums).sort(), ['README.md', 'canonical-register-policy.json']);
assert.equal(terminologyPolicyChecksums['README.md'], sha256(terminologyPolicyReadmeAuthorityBytes));
assert.equal(terminologyPolicyChecksums['canonical-register-policy.json'], sha256(terminologyPolicyAuthorityBytes));
assert.equal(integrationOverrides.native_capabilities.A10.terminology.status, 'in_progress');
assert.equal(integrationOverrides.native_capabilities.A20.terminology.status, 'verified');
assert.equal(integrationOverrides.native_capabilities.A30.terminology.status, 'verified');
assert.equal(integrationOverrides.native_capabilities.B95.terminology.status, 'verified');
assert.equal(integrationOverrides.native_capabilities.D100.terminology.status, 'verified');
const c80Capsule = courseCapsules.find(({ course_id }) => course_id === 'C80');
assert.ok(c80Capsule, 'Kapsul C80 harus tersedia.');
assert.equal(c80Capsule.layers.interoperability.semantic_adapter.status, 'verified');
assert.deepEqual(c80Capsule.layers.learner.tools.map(({ tool_id }) => tool_id).sort(), ['c80-openlogic-course-map-v1', 'c80.openlogic_assignment_planner']);
const c80Planner = c80Capsule.layers.learner.tools.find(tool => tool.tool_id === 'c80.openlogic_assignment_planner');
assert.equal(c80Planner.href, 'backend/openlogic-teacher/C80.teacher.html');
assert.equal(c80Planner.primary, false);
assert.equal(c80Capsule.layers.educator.status, 'verified');
assert.equal(c80Capsule.layers.educator.unit_alignment_status, 'verified');
assert.equal(openLogicRoute.teacher_assignment_action.counts.printed_occurrences, 442);
assert.equal(openLogicRoute.teacher_assignment_action.solutions_audited, false);
for (const lang of ['id', 'en']) {
  assert.ok(openLogicHtmlBytes.toString('utf8').includes(openLogicRoute.teacher_assignment_action[lang]));
}
const c130Capsule = courseCapsules.find(({ course_id }) => course_id === 'C130');
assert.ok(c130Capsule, 'Kapsul C130 harus tersedia.');
assert.equal(c130Capsule.layers.interoperability.semantic_adapter.status, 'verified');
assert.deepEqual(c130Capsule.layers.learner.tools.map(({ tool_id }) => tool_id).sort(), ['c130-operations-research-course-map-v1','c130.assignment_planner','c130.native_ledger']);
assert.equal(c130Capsule.layers.learner.tools.find(t=>t.tool_id==='c130.native_ledger').href,'backend/c130-native/ledger.html');
for(const field of ['ledger_status','terminology_status','corrections_status'])assert.equal(c130Capsule.layers.translation[field],'available_unverified');
assert.equal(c130Capsule.layers.learner.tools.find(t=>t.tool_id==='c130.assignment_planner').href,'backend/c130-teacher/C130.teacher.html');
assert.equal(c130Capsule.layers.educator.status,'verified');
for(const lang of ['id','en'])assert.ok(c130Capsule.layers.educator.resources.some(r=>r.id==='C130:teacher-'+lang&&r.status==='verified'));
for(const name of ['C130.teacher.en.html','C130.teacher.html','c130-teacher-source-v1.zip','mapping.json','planner-model.json','teacher-validation.json','teacher.css','teacher.js']){
  assert.deepEqual(await readFile(resolve(root,'public/hub/backend/c130-teacher',name)),await readFile(resolve(root,'docs/backend/c130-teacher',name)),`C130 mirror differs: ${name}`);
}
for (const courseId of ['A10']) {
  const capsule = courseCapsules.find(({ course_id }) => course_id === courseId);
  assert.equal(capsule.layers.translation.terminology_status, 'in_progress');
  assert.equal(capsule.layers.translation.corrections_status, 'in_progress');
}
const a20Capsule = courseCapsules.find(({ course_id }) => course_id === 'A20');
assert.equal(a20Capsule.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.deepEqual(a20Capsule.layers.learner.tools.map(({ tool_id }) => tool_id), ['a20.open_learner_hub']);
assert.equal(a20Capsule.layers.curriculum.unit_identity_status, 'verified');
assert.equal(a20Capsule.layers.translation.ledger_status, 'verified');
assert.equal(a20Capsule.layers.translation.terminology_status, 'verified');
assert.equal(a20Capsule.layers.educator.unit_alignment_status, 'verified');
assert.equal(a20Capsule.layers.learner.capabilities.semantic_html, 'not_yet_produced');
assert.equal(a20Capsule.layers.learner.capabilities.mathml, 'not_yet_produced');
const a30Capsule = courseCapsules.find(({ course_id }) => course_id === 'A30');
assert.equal(a30Capsule.course.state, 'published');
assert.equal(a30Capsule.course_native.version, '1.0.0');
assert.equal(a30Capsule.course_native.zenodo, '');
assert.equal(a30Capsule.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.deepEqual(a30Capsule.layers.learner.tools.map(({ tool_id }) => tool_id), ['a30.open_learner_hub']);
assert.equal(a30Capsule.layers.curriculum.unit_identity_status, 'verified');
assert.equal(a30Capsule.layers.translation.ledger_status, 'verified');
assert.equal(a30Capsule.layers.translation.terminology_status, 'verified');
assert.equal(a30Capsule.layers.translation.corrections_status, 'verified');
assert.equal(a30Capsule.layers.educator.unit_alignment_status, 'verified');
assert.equal(a30Capsule.layers.learner.pdf.sha256, '3cfd5294b91252cc766992f158b6601e80aa31b719b0b8bf69e1ff6d08a4fa3e');
assert.equal(a30Capsule.layers.learner.capabilities.semantic_html, 'not_yet_produced');
assert.equal(a30Capsule.layers.learner.capabilities.mathml, 'not_yet_produced');
const b95Capsule = courseCapsules.find(({ course_id }) => course_id === 'B95');
assert.equal(b95Capsule.course.state, 'published');
assert.equal(b95Capsule.course_native.version, '2026.09.01.2-R011-B039');
assert.equal(b95Capsule.course_native.zenodo, '');
assert.equal(b95Capsule.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.match(b95Capsule.layers.interoperability.semantic_adapter.mapping_scope, /21746_native_records/);
assert.match(b95Capsule.layers.interoperability.semantic_adapter.mapping_scope, /105_o001_gap_identities/);
assert.deepEqual(b95Capsule.layers.learner.tools.map(({ tool_id }) => tool_id), ['b95.open_learner_hub']);
assert.equal(b95Capsule.layers.curriculum.unit_identity_status, 'verified');
assert.equal(b95Capsule.layers.translation.ledger_status, 'verified');
assert.equal(b95Capsule.layers.translation.terminology_status, 'verified');
assert.equal(b95Capsule.layers.translation.corrections_status, 'verified');
assert.equal(b95Capsule.layers.educator.unit_alignment_status, 'verified');
assert.equal(b95Capsule.layers.learner.pdf.bytes, 57049904);
assert.equal(b95Capsule.layers.learner.pdf.sha256, '7ef1ed4390cd846cc636345d34a1ba3765f8afc32eb9446fd60c7862b7fde049');
assert.equal(b95Capsule.layers.learner.capabilities.semantic_html, 'not_yet_produced');
assert.equal(b95Capsule.layers.learner.capabilities.mathml, 'available_unverified');
const d100Capsule = courseCapsules.find(({ course_id }) => course_id === 'D100');
assert.equal(d100Capsule.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.deepEqual(d100Capsule.layers.learner.tools.map(({ tool_id }) => tool_id), ['d100.open_learner_hub']);
assert.equal(d100Capsule.layers.translation.terminology_status, 'verified');
assert.equal(d100Capsule.layers.translation.corrections_status, 'verified');
assert.ok(!d100Capsule.evidence.some(({ locator }) => locator.includes('unib-teori-bilangan')));
const d120Capsule = courseCapsules.find(({ course_id }) => course_id === 'D120');
assert.equal(d120Capsule.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.deepEqual(d120Capsule.layers.learner.tools.map(({ tool_id }) => tool_id), ['d120.open_learner_hub']);
assert.equal(d120Capsule.layers.translation.ledger_status, 'not_applicable');
assert.equal(d120Capsule.layers.educator.unit_alignment_status, 'verified');
assert.equal(d120Capsule.layers.learner.capabilities.semantic_html, 'verified');
const c120Capsule = courseCapsules.find(({ course_id }) => course_id === 'C120');
assert.equal(c120Capsule.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.deepEqual(c120Capsule.layers.learner.tools.map(({ tool_id }) => tool_id), ['c120.open_learner_hub']);
assert.equal(c120Capsule.layers.translation.ledger_status, 'verified');
assert.equal(c120Capsule.layers.educator.unit_alignment_status, 'verified');
assert.equal(c120Capsule.layers.learner.capabilities.semantic_html, 'verified');
assert.equal(c120Capsule.layers.learner.capabilities.mathml, 'verified');
assert.equal(c120Capsule.layers.learner.primary.sha256, 'ed9ed31275cdac9e6054a5a6dcefbb0a12bd0ab899f461af9dfe9b7821c5b558');
assert.deepEqual(designPolicyPublicBytes, designPolicyAuthorityBytes, 'Salinan publik kebijakan desain backend harus identik byte demi byte.');
assert.deepEqual(designPolicyPublicSchemaBytes, designPolicySchemaBytes, 'Salinan publik skema kebijakan desain backend harus identik byte demi byte.');
assert.deepEqual(publicBaselinePublicBytes, publicBaselineAuthorityBytes, 'Salinan publik baseline v0.62.12 harus identik byte demi byte.');
assert.deepEqual(publicBaselinePublicSchemaBytes, publicBaselineSchemaBytes, 'Salinan publik skema baseline harus identik byte demi byte.');
assert.equal(designPolicy.$schema, JSON.parse(designPolicySchemaBytes.toString('utf8')).$id);
assert.equal(publicBaseline.$schema, JSON.parse(publicBaselineSchemaBytes.toString('utf8')).$id);
assert.equal(designPolicy.profile, 'thin_format_neutral_zero_copy');
assert.equal(designPolicy.authority.course_native_authoritative, true);
assert.equal(designPolicy.authority.capsule_additive, true);
assert.equal(designPolicy.authority.native_identity_preserved, true);
assert.equal(designPolicy.authority.full_corpus_copied_into_capsule, false);
assert.equal(designPolicy.exchange.generated_json_projection_authoritative, false);
assert.equal(designPolicy.exchange.course_native_formats_constrained, false);
assert.deepEqual(designPolicy.adapters.optional, ['myst', 'quarto', 'xliff']);
assert.equal(designPolicy.adapters.activation_condition, 'concrete_consumer_and_verified_round_trip');
assert.equal(designPolicy.adapters.absence_blocks_release, false);
assert.deepEqual(designPolicy.nonrequirements, {
  universal_normalized_master: false,
  program_wide_source_rewrite: false,
  mandatory_myst_or_quarto: false,
  mandatory_xliff: false,
});
assert.equal(publicBaseline.release.tag, 'v0.62.12');
assert.equal(publicBaseline.repository.public, true);
assert.equal(publicBaseline.release.draft, false);
assert.equal(publicBaseline.release.prerelease, false);
assert.equal(publicBaseline.release.asset_count, 100);
assert.equal(publicBaseline.zenodo.record_id, 22182000);
assert.equal(publicBaseline.zenodo.status, 'published');
assert.equal(publicBaseline.zenodo.access, 'open');
assert.equal(publicBaseline.zenodo.file_count, 100);
assert.deepEqual(publicBaseline.artifacts.map(({ name }) => name), [
  '194_GLOBAL_MODULAR_BACKEND_LEARNER_DELIVERY_INTEGRATION_20260831.json',
  'modular-backend-pattern-index-v1.json',
  'course-capsule-v1.schema.json',
  'course-capsules-v1.jsonl',
  'program-matematika-indonesia-course-capsule-v1.zip',
]);
assert.deepEqual(publicBaseline.successor, {
  version: 'v0.62.13',
  exact_ancestor_required: true,
  nonduplicate_release_required: true,
});
assert.equal(learnerTools.$schema, JSON.parse(learnerToolsSchemaBytes.toString('utf8')).$id);
assert.deepEqual(learnerTools.courses, learnerToolsRows);
assert.deepEqual(Object.keys(learnerToolsByCourseId), ['A00', 'C30', 'C40', 'C80', 'C130', 'B95', 'C140', 'B10']);
assert.equal(learnerTools.courses.length, 8);
const a00LearnerTool = learnerToolsByCourseId.A00?.[0];
assert.ok(a00LearnerTool, 'A00 harus memiliki alat latihan pelajar.');
assert.equal(a00LearnerTool.tool_id, 'a00-assessment-map-v1');
assert.equal(a00LearnerTool.label, 'Latihan & diagnosis');
assert.equal(a00LearnerTool.href, 'id-ID/courses/A00/latihan/index.html');
assert.equal(a00LearnerTool.state, 'verified');
assert.equal(a00LearnerTool.primary, false);
assert.equal(a00LearnerTool.machine_data_is_learner_destination, false);
for (const identity of [a00LearnerTool.page, a00LearnerTool.resource, a00LearnerTool.evidence]) {
  await assertBaseOrCentralNavigationIdentity(identity, 'Identitas learner-tool berubah');
}
for (const [courseId, toolId, href] of [
  ['C30', 'judson-c30-chapter-map-v1', 'backend/judson/C30.html'],
  ['C40', 'judson-c40-chapter-map-v1', 'backend/judson/C40.html'],
  ['C80', 'c80-openlogic-course-map-v1', 'backend/openlogic/C80.html'],
  ['C130', 'c130-operations-research-course-map-v1', 'backend/c130/C130.html'],
  ['B95', 'b95.open_learner_hub', 'backend/b95/B95.html'],
  ['C140', 'c140.open_learner_hub', 'backend/c140/C140.html'],
  ['B10', 'b10-selection-v1', 'backend/b10/B10.html'],
]) {
  const tool = learnerToolsByCourseId[courseId]?.[0];
  assert.ok(tool, `${courseId} harus memiliki alat belajar terverifikasi.`);
  assert.equal(tool.tool_id, toolId);
  assert.equal(tool.href, href);
  assert.equal(tool.state, 'verified');
  assert.equal(tool.machine_data_is_learner_destination, false);
  for (const identity of [tool.page, tool.resource, tool.evidence]) {
    await assertBaseOrCentralNavigationIdentity(identity, 'Identitas learner-tool berubah');
  }
}
assert.equal(a00AssessmentMap.$schema, JSON.parse(a00AssessmentSchemaBytes.toString('utf8')).$id);
assert.equal(a00AssessmentMap.course_id, 'A00');
assert.equal(a00AssessmentMap.locale, 'id-ID');
assert.deepEqual(a00AssessmentMap.counts, {
  modules: 75,
  modules_with_assessments: 60,
  assessments: 8105,
  components: 13345,
  explicit_solutions: 5240,
  without_explicit_solution: 2865,
});
assert.equal(a00AssessmentMap.modules.length, 75);
assert.equal(a00AssessmentMap.modules.flatMap(({ assessments }) => assessments).length, 8105);
assert.equal(a00AnchorAudit.status, 'PASS');
assert.deepEqual(a00AnchorAudit.counts, {
  modules: 75,
  assessment_anchors: 8105,
  component_anchors: 13345,
  expected_anchors: 21450,
  matched_exactly_once: 21450,
  missing: 0,
  duplicate: 0,
});
const a00AssessmentHtml = a00AssessmentHtmlBytes.toString('utf8');
const a00AssessmentStyle = a00AssessmentStyleBytes.toString('utf8');
const a00AssessmentScript = a00AssessmentScriptBytes.toString('utf8');
assert.match(a00AssessmentHtml, /<h1>Latihan &amp; diagnosis<\/h1>/);
assert.match(a00AssessmentHtml, /8\.105/);
assert.match(a00AssessmentHtml, /tanpa solusi eksplisit dalam sumber/i);
assert.doesNotMatch(a00AssessmentHtml, /href="[^"]*\.(?:json|jsonl|csv)(?:[?#"])/i);
assert.match(a00AssessmentStyle, /:focus-visible\s*\{[^}]*outline:\s*3px solid #82ad5b/s);
assert.match(a00AssessmentScript, /assessment-map-v1\.json/);
assert.deepEqual(modularBackendPatternPublicBytes, modularBackendPatternAuthorityBytes, 'Salinan publik indeks pola backend harus identik byte demi byte.');
assert.equal(modularBackendPatternIndex.methodology.denominator.native_implementation_families, 33);
assert.equal(modularBackendPatternIndex.methodology.denominator.program_roles, 40);
assert.equal(modularBackendPatternIndex.post_audit_updates.d20_adapter.canonical_records, 138894);
assert.deepEqual(v23AdapterIndexPublicBytes, v23AdapterIndexAuthorityBytes, 'Salinan publik indeks adapter v2.3 harus identik byte demi byte.');
assert.deepEqual(v23AdapterIndexPublicSchemaBytes, v23AdapterIndexSchemaBytes, 'Salinan publik skema indeks adapter v2.3 harus identik byte demi byte.');
assert.equal(v23AdapterIndex.$schema, JSON.parse(v23AdapterIndexSchemaBytes.toString('utf8')).$id);
assert.deepEqual(v23AdapterIndex.summary, {
  curriculum_roles: 40,
  proof_roles: 5,
  legacy_proofs: 0,
  contract_2_3_1_adapters: 5,
  unbound_roles: 35,
});
assert.deepEqual(v23AdapterIndex.adapters.map(({ role_id }) => role_id), ['A00', 'B10', 'D20', 'D60', 'D110']);
assert.equal(new Set(v23AdapterIndex.adapters.map(({ archive }) => `${archive.bytes}:${archive.sha256}`)).size, 5);
assert.equal(v23AdapterIndex.adapters.find(({ role_id }) => role_id === 'A00').learner_runtime_relationship, 'directly_consumes_adapter_outputs');
for (const adapter of v23AdapterIndex.adapters) {
  assert.ok(adapter.adopted_capabilities.length > 0, `${adapter.role_id}: capability adoption must be explicit.`);
  assert.ok(adapter.known_limitations.length > 0, `${adapter.role_id}: limitations must remain explicit.`);
  assert.equal(basename(new URL(adapter.public_asset_url).pathname), basename(adapter.archive.path), `${adapter.role_id}: public asset URL filename drift.`);
  if (adapter.admission_state === 'published') {
    assert.equal(adapter.public_replay_status, 'published_public_asset_readback_verified', `${adapter.role_id}: published adapter lacks public replay status.`);
  }
  if (adapter.learner_runtime_relationship === 'course_link_only_no_adapter_consumption_claim') {
    assert.notEqual(adapter.role_id, 'A00');
  }
}
let locallyVerifiedAdapterFiles = 0;
let releasedArchiveReferences = 0;
for (const adapter of v23AdapterIndex.adapters) {
  for (const identity of [adapter.archive, adapter.manifest].filter(Boolean)) {
    try {
      const bytes = await readFile(resolve(root, identity.path));
      assert.equal(bytes.length, identity.bytes, `${adapter.role_id}: byte count indeks adapter berubah untuk ${identity.path}.`);
      assert.equal(sha256(bytes), identity.sha256, `${adapter.role_id}: SHA-256 indeks adapter berubah untuk ${identity.path}.`);
      locallyVerifiedAdapterFiles += 1;
    } catch (error) {
      if (error?.code !== 'ENOENT' || identity !== adapter.archive) throw error;
      assert.equal(adapter.admission_state, 'published', `${adapter.role_id}: arsip yang tidak ada di pohon sumber harus sudah diterbitkan.`);
      const released = publicationReceipts
        .flatMap(({ payload_inventory = [] }) => payload_inventory)
        .find((item) => item.name === basename(identity.path)
          && item.bytes === identity.bytes
          && item.sha256 === identity.sha256
          && item.anonymous_byte_identity === true);
      assert.ok(released, `${adapter.role_id}: arsip tanpa byte lokal tidak terikat oleh tanda terima publik pendahulu.`);
      assert.equal(released.anonymous_byte_identity, true, `${adapter.role_id}: readback anonim arsip tidak PASS.`);
      assert.equal(released.bytes, identity.bytes, `${adapter.role_id}: byte arsip publik berbeda dari indeks.`);
      assert.equal(released.sha256, identity.sha256, `${adapter.role_id}: SHA-256 arsip publik berbeda dari indeks.`);
      assert.match(released.anonymous_url, /^https:\/\/zenodo\.org\/api\/records\/\d+\/files\//);
      releasedArchiveReferences += 1;
    }
  }
}
assert.equal(learnerDelivery.$schema, JSON.parse(learnerDeliverySchemaBytes.toString('utf8')).$id);
assert.equal(learnerDelivery.courses.length, 40);
assert.equal(new Set(learnerDelivery.courses.map(({ course_id }) => course_id)).size, 40);
assert.deepEqual(learnerDelivery.courses.map(({ course_id }) => course_id), courses.map(({ id }) => id));
const expectedLearnerDeliveryRows = learnerDelivery.courses.map((row) => ({
  course_id: row.course_id,
  online_html: { status: row.online_html.status },
  epub: row.epub,
  portable_html: row.portable_html,
  capabilities: { mathml: { status: row.capabilities.mathml.status } },
}));
assert.deepEqual(learnerDeliveryRows, expectedLearnerDeliveryRows, 'Proyeksi runtime learner-delivery berbeda dari otoritas.');
assert.deepEqual(Object.keys(learnerDeliveryByCourseId), courses.map(({ id }) => id));

const ids = courses.map(({ id }) => id);
const idSet = new Set(ids);
assert.equal(ids.length, idSet.size, 'Kode mata kuliah harus unik.');
assert.equal(catalog.counts.courseRoles, courses.length, 'Jumlah peran katalog tidak cocok.');
assert.equal(program.totalCourseRoles, courses.length, 'Jumlah peran program tidak cocok.');
const selectedIds = courses.filter(({ state }) => state !== 'unresolved').map(({ id }) => id);
const unresolvedIds = courses.filter(({ state }) => state === 'unresolved').map(({ id }) => id);
const publishedIds = courses.filter(({ state }) => state === 'published').map(({ id }) => id);
if (program.version === '0.62.0') {
  assert.equal(publishedIds.length, 21, 'v0.62 must expose exactly 21 completed roles.');
  assert.equal(program.completedPublicRecordDois.length, 20, 'v0.62 must expose exactly 20 distinct completed records.');
  assert.ok(publishedIds.includes('B20') && publishedIds.includes('D90'));
  assert.equal(courses.find(({ id }) => id === 'A10').zenodo, '');  // record 22143518 deleted (410)
  assert.equal(courses.find(({ id }) => id === 'A30').repository, 'https://github.com/KokunoYumeto/openstax-precalculus-2e-id');
  assert.equal(courses.find(({ id }) => id === 'B20').supplements.length, 1);
  assert.equal(courses.find(({ id }) => id === 'B40').supplements.length, 2);
  assert.equal(courses.find(({ id }) => id === 'D90').zenodo, '');  // record 22142120 deleted (410)
  assert.equal(program.backend.learnerStateV1.storage, 'browser-local');
  assert.equal(program.backend.learnerStateV1.derivedEligibilityPersisted, false);
}
if (program.version === '0.64.0' || program.version === '0.64.1') {  // 0.64.1 (13 Dec 2026): the courses of 0.64.0
  // 12 Dec 2026: the completed roles of 0.62.0; Zenodo deleted the records on 3 Nov 2026, so the catalogue lists no
  // record DOIs and its DOI-archive fields, the concept DOI included, are empty.
  assert.equal(publishedIds.length, 21, 'v0.64 must expose exactly 21 completed roles.');
  assert.deepEqual(program.completedPublicRecordDois, [], 'v0.64 lists no record DOIs.');
  assert.equal(program.zenodoConcept, '');
  assert.ok(publishedIds.includes('B20') && publishedIds.includes('D90'));
  assert.equal(courses.find(({ id }) => id === 'A30').repository, 'https://github.com/KokunoYumeto/openstax-precalculus-2e-id');
  assert.equal(courses.find(({ id }) => id === 'B20').supplements.length, 1);
  assert.equal(courses.find(({ id }) => id === 'B40').supplements.length, 2);
  assert.equal(program.backend.learnerStateV1.storage, 'browser-local');
  assert.equal(program.backend.learnerStateV1.derivedEligibilityPersisted, false);
}
const publishedHtmlReaderIds = courses.filter(({ reader }) => reader).map(({ id }) => id);
assert.equal(catalog.counts.selectedCorpusRoles, selectedIds.length);
assert.equal(catalog.counts.unresolvedRoles, unresolvedIds.length);
assert.equal(catalog.counts.completedPublicCourseRoles, publishedIds.length);
assert.equal(catalog.counts.completedPublicRecords, program.completedPublicRecordDois.length);
assert.deepEqual(program.unresolvedRoleIds, unresolvedIds);
assert.deepEqual(program.completedPublicCourseRoleIds, publishedIds);
assert.equal(new Set(program.completedPublicRecordDois).size, program.completedPublicRecordDois.length);
assert.equal(program.website, 'https://kokunoyumeto.github.io/program-matematika-indonesia/');
// 11 Dec 2026: our Zenodo records are deleted; the catalogue's DOI-archive fields are empty. The concept DOI stayed as an
// identifier that no page links until catalogue 0.64.0 (12 Dec 2026), which empties it too.
assert.equal(program.zenodo, '');
for (const course of courses) {
  assert.equal(course.zenodo ?? '', '', `${course.id}: DOI-archive field of a deleted record.`);
  for (const supplement of course.supplements ?? []) {
    assert.equal(supplement.zenodo ?? '', '', `${course.id}: DOI-archive field of a deleted record (supplement).`);
  }
}
if (program.version === '0.62.0') assert.match(program.zenodoConcept, /^https:\/\/doi\.org\/10\.5281\/zenodo\.\d+$/);
else assert.equal(program.zenodoConcept, '');
const centralRecordId = '22150264';  // the programme's deleted central record (program.zenodo until 11 Dec 2026)
// 11 Dec 2026: our Zenodo records are deleted (410 Gone). A link to a file of one of them goes to the GitHub release
// asset with the same SHA-256 (backend/authority/removed-record-successors-20261211.json); a file without such a copy
// keeps the Zenodo URL it recorded, as data that no page draws.
const removedRecordSuccessors = await readJson('backend/authority/removed-record-successors-20261211.json');
const removedRecordFileUrls = new Set(removedRecordSuccessors.file_successors.flatMap((row) => row.from));
const boundToRecordFile = (url, recordId) => {
  if (new RegExp(`^https://zenodo\\.org/records/${recordId ?? '\\d+'}/files/`).test(url)) return !removedRecordFileUrls.has(url);
  return removedRecordSuccessors.file_successors.some((row) => row.to === url && (!recordId || row.record === recordId));
};
// 12 Dec 2026 (catalogue 0.64.0): the GitHub copies that replaced files of deleted records in the catalogue were read back
// anonymously; the authority binds that readback by hash, and each row names the record its file came from.
const successorReadbackBinding = authority.lineage.transition.successor_readback ?? null;
let successorReadbackRows = [];
if (successorReadbackBinding) {
  const successorReadbackBytes = await readFile(resolve(root, successorReadbackBinding.path));
  assert.equal(successorReadbackBytes.length, successorReadbackBinding.bytes, 'Successor readback byte count changed.');
  assert.equal(createHash('sha256').update(successorReadbackBytes).digest('hex'), successorReadbackBinding.sha256, 'Successor readback SHA-256 changed.');
  successorReadbackRows = JSON.parse(successorReadbackBytes.toString('utf8')).rows;
}
const boundBySuccessorReadback = (url, recordId) => successorReadbackRows.some((row) => row.url === url && row.http_status === 200
  && (!recordId || row.replaces?.zenodo_record === recordId));
assert.equal(program.provenance.model, program.version === '0.62.0'
  ? 'OpenAI Codex gpt-5.6-sol, Ultra'
  : program.version === '0.64.1'
    ? 'OpenAI Codex gpt-5.6-sol (reasoning effort ultra) hingga v0.62.0; Claude Opus 5.5 (Anthropic, effort max) untuk v0.64.0 dan v0.64.1'
    : 'OpenAI Codex gpt-5.6-sol (reasoning effort ultra) hingga v0.62.0; Claude Opus 5.5 (Anthropic, effort max) untuk v0.64.0');
assert.equal(program.backend.status, 'validated');
assert.equal(program.repositories.github.status, 'available');
assert.equal(catalogSchema.$id, catalog.$schema, 'Identitas schema katalog berbeda dari rujukan katalog.');

const allowedStates = new Set(['published', 'near', 'production', 'unresolved']);
for (const course of courses) {
  assert.ok(allowedStates.has(course.state), `${course.id}: status tidak dikenal.`);
  assert.ok(topics.includes(course.topic), `${course.id}: bidang tidak tercantum.`);
  assert.equal(course.level, course.id[0], `${course.id}: tingkat tidak cocok dengan kode.`);
  assert.ok(typeof course.ownerLane === 'string' && course.ownerLane.trim(), `${course.id}: pemilik kosong.`);
  for (const prerequisite of course.prerequisites) {
    assert.ok(idSet.has(prerequisite), `${course.id}: prasyarat ${prerequisite} tidak ditemukan.`);
    assert.notEqual(prerequisite, course.id, `${course.id}: prasyarat tidak boleh menunjuk dirinya sendiri.`);
  }
  for (const field of ['title', 'purpose', 'outcome', 'corpus', 'note']) {
    assert.ok(typeof course[field] === 'string' && course[field].trim(), `${course.id}: ${field} kosong.`);
  }
  for (const field of ['reader', 'edition', 'repository', 'zenodo']) {
    if (course[field]) assert.match(course[field], /^https:\/\//, `${course.id}: ${field} harus memakai HTTPS.`);
  }
  if (course.state === 'published') {
    assert.ok(course.edition, `${course.id}: edisi selesai tidak memiliki rute baca/unduh.`);
  }
}

const liveOverlayRequiredRoleIds = ['A10', 'A20', 'A30', 'B20', 'B30', 'B50', 'B70', 'B95', 'C10', 'C20', 'C50', 'C90', 'C100', 'C140', 'D10', 'D20', 'D30', 'D40', 'D50', 'D60', 'D70', 'D100', 'D120'];
for (const id of liveOverlayRequiredRoleIds) {
  assert.ok(liveCoursePublications[id], `${id}: baris lama belum memiliki overlay publikasi langsung.`);
}
assert.deepEqual(effectiveCourses.map(({ id }) => id), courses.map(({ id }) => id), 'Overlay mengubah urutan atau identitas mata kuliah.');
assert.equal(effectiveCourses.length, courses.length, 'Overlay mengubah jumlah mata kuliah.');
assert.equal(effectivePublishedCourses.length, 40, 'Overlay harus menampilkan tepat 40 peran dengan edisi selesai.');
// Edition records (19 Nov 2026, replacing the Zenodo-era rule of exactly 36 distinct edition DOI records):
// every published role's edition is a file in a GitHub release of ours, or a GitHub Pages reader of ours,
// and that exact URL is bound to a readback: bytes and SHA-256 from an anonymous read, or a verified
// hosted-reader audit row. No edition may point at Zenodo.
const editionReadbackFacts = new Map();
const collectEditionFacts = (value) => {
  if (Array.isArray(value)) { value.forEach(collectEditionFacts); return; }
  if (!value || typeof value !== 'object') return;
  const url = value.url ?? value.href ?? value.locator;
  const digest = value.sha256 ?? value.actual_sha256;
  if (typeof url === 'string' && url.startsWith('https://') && /^[0-9a-f]{64}$/.test(digest ?? '') && Number.isInteger(value.bytes) && value.bytes > 0) {
    editionReadbackFacts.set(url, { bytes: value.bytes, sha256: digest });
  }
  Object.values(value).forEach(collectEditionFacts);
};
const editionEvidenceFiles = [
  'backend/authority/learner-delivery-overrides-v1.json',
  'backend/authority/restored-github-releases-readback-20261119.json',
  'backend/authority/edition-release-readback-20261119.json',
  'docs/interface/final-editions.json',
  ...(await readdir(resolve(root, 'docs/interface/evidence'))).filter((name) => name.endsWith('.json')).map((name) => `docs/interface/evidence/${name}`),
];
for (const adapter of await readdir(resolve(root, 'backend/course-capsule-v1/adapters'))) {
  const candidate = `backend/course-capsule-v1/adapters/${adapter}/data/public-evidence.json`;
  try { await readFile(resolve(root, candidate)); editionEvidenceFiles.push(candidate); } catch { /* adapter without public evidence */ }
}
for (const path of editionEvidenceFiles) collectEditionFacts(await readJson(path));
const hostedReaderAudit = await readJson('backend/authority/federated-hosted-reader-navigation-v1.json');
const verifiedHostedReaders = new Set(hostedReaderAudit.rows.filter((row) => row.state === 'verified').map((row) => row.url));
const editionReleaseRecords = new Set();
for (const course of effectivePublishedCourses) {
  const edition = course.edition ?? '';
  assert.doesNotMatch(edition, /zenodo\.org|10\.5281\/zenodo/, `${course.id}: edisi tidak boleh menunjuk ke Zenodo.`);
  const release = /^https:\/\/github\.com\/KokunoYumeto\/([\w.-]+)\/releases\/download\/([^/]+)\/[^/]+$/.exec(edition);
  const hostedReader = /^https:\/\/kokunoyumeto\.github\.io\//.test(edition);
  assert.ok(release || hostedReader, `${course.id}: edisi harus berupa berkas rilis GitHub atau pembaca GitHub Pages.`);
  if (release) {
    assert.ok(editionReadbackFacts.has(edition), `${course.id}: berkas edisi belum terikat pada pembacaan ulang (byte dan SHA-256).`);
    editionReleaseRecords.add(`${release[1]}@${release[2]}`);
  } else {
    assert.ok(verifiedHostedReaders.has(edition) || editionReadbackFacts.has(edition), `${course.id}: pembaca edisi belum terverifikasi oleh audit pembaca.`);
  }
}
assert.equal(
  effectiveCourses.filter(({ state }) => state === 'production').length,
  0,
  'Overlay tidak boleh menampilkan peran yang masih diproduksi setelah B95 dan C140 selesai.',
);
assert.deepEqual(
  effectiveCourses.filter(({ state }) => state === 'production').map(({ id }) => id),
  [],
  'Daftar peran produksi harus kosong.',
);
const progressStageKeys = ['translationBearingUnits', 'integrationReadyUnits', 'canonicalUnits', 'publicUnits'];
for (const course of effectiveCourses) {
  assert.ok(allowedStates.has(course.state), `${course.id}: status efektif tidak dikenal.`);
  for (const prerequisite of course.prerequisites) {
    assert.ok(idSet.has(prerequisite), `${course.id}: prasyarat efektif ${prerequisite} tidak ditemukan.`);
  }
  for (const field of ['learner', 'reader', 'edition', 'repository', 'zenodo', 'release']) {
    if (course[field] !== undefined && course[field] !== null && course[field] !== '') { // '' = no link (removed Zenodo record, 15 Nov 2026)
      assert.match(course[field], /^https:\/\//, `${course.id}: ${field} efektif harus memakai HTTPS atau null.`);
    }
  }
  assert.ok(!Object.hasOwn(course, 'additionalSupplements'), `${course.id}: additionalSupplements bocor ke baris efektif.`);
  for (const supplement of course.supplements ?? []) {
    assert.ok(typeof supplement.title === 'string' && supplement.title.trim(), `${course.id}: judul suplemen kosong.`);
    assert.match(supplement.url, /^https:\/\//, `${course.id}: URL suplemen harus memakai HTTPS.`);
  }
  if (!course.progress) continue;
  const progress = course.progress;
  assert.ok(typeof progress.unitLabel === 'string' && progress.unitLabel.trim(), `${course.id}: unitLabel progres kosong.`);
  assert.ok(!Number.isNaN(Date.parse(progress.updatedAt)), `${course.id}: updatedAt progres tidak valid.`);
  for (const key of [...progressStageKeys, 'totalUnits', 'totalPages', 'publicPages']) {
    if (progress[key] === undefined) continue;
    assert.ok(Number.isInteger(progress[key]) && progress[key] >= 0, `${course.id}: ${key} harus bilangan bulat nonnegatif.`);
    if (key.endsWith('Units') && key !== 'totalUnits' && progress.totalUnits !== undefined) {
      assert.ok(progress[key] <= progress.totalUnits, `${course.id}: ${key} melebihi totalUnits.`);
    }
  }
  const stages = progressStageKeys.map((key) => progress[key]).filter(Number.isInteger);
  for (let index = 1; index < stages.length; index += 1) {
    assert.ok(stages[index - 1] >= stages[index], `${course.id}: urutan tahap progres tidak monoton.`);
  }
}
assert.deepEqual(
  effectiveNextCourseIdsById,
  Object.fromEntries(effectiveCourses.map(({ id }) => [id, effectiveCourses.filter(({ prerequisites }) => prerequisites.includes(id)).map(({ id: nextId }) => nextId)])),
  'Peta lanjut efektif bukan pembalikan prasyarat efektif.',
);

const syntheticAuthority = [
  { id: 'A00', state: 'production', prerequisites: [], supplements: [{ title: 'lama', url: 'https://example.org/old' }] },
  { id: 'A10', state: 'production', prerequisites: ['A00'] },
];
const syntheticBefore = JSON.stringify(syntheticAuthority);
const syntheticEffective = materializeLiveCourses(syntheticAuthority, {
  A00: { state: 'published', edition: null, supplements: [] },
  A10: { prerequisites: [], additionalSupplements: [{ title: 'baru', url: 'https://example.org/new' }] },
});
assert.equal(syntheticEffective[0].state, 'published');
assert.equal(syntheticEffective[0].edition, null, 'Null eksplisit harus membersihkan URL lama.');
assert.deepEqual(syntheticEffective[0].supplements, [], 'Daftar suplemen eksplisit harus menggantikan daftar lama.');
assert.deepEqual(syntheticEffective[1].supplements.map(({ title }) => title), ['baru'], 'Suplemen tambahan tidak digabungkan.');
assert.deepEqual(deriveNextCourseIdsById(syntheticEffective), { A00: [], A10: [] }, 'Prasyarat efektif tidak mengubah peta lanjut.');
assert.equal(JSON.stringify(syntheticAuthority), syntheticBefore, 'Materialisasi memutasi otoritas masukan.');

assert.equal(effectiveCoursesById.get('A10').progress.translationBearingUnits, 82);
assert.equal(effectiveCoursesById.get('A10').progress.canonicalUnits, 82);
assert.equal(effectiveCoursesById.get('A10').progress.publicUnits, 82);
assert.equal(effectiveCoursesById.get('A10').progress.publicPages, 1627);
assert.equal(effectiveCoursesById.get('A10').state, 'published');
assert.equal(effectiveCoursesById.get('A10').zenodo, '');
assert.equal(effectiveCoursesById.get('A20').progress.translationBearingUnits, 83);
assert.equal(effectiveCoursesById.get('A10').supplements.length, 2);
assert.equal(effectiveCoursesById.get('A20').progress.integrationReadyUnits, 83);
assert.equal(effectiveCoursesById.get('A20').progress.canonicalUnits, 83);
assert.equal(effectiveCoursesById.get('A20').progress.publicUnits, 83);
assert.equal(effectiveCoursesById.get('A20').progress.publicPages, 3438);
assert.equal(effectiveCoursesById.get('A20').state, 'published');
assert.equal(effectiveCoursesById.get('A20').version, '1.0.0');
assert.equal(effectiveCoursesById.get('A20').zenodo, '');
assert.equal(effectiveCoursesById.get('A30').progress.translationBearingUnits, 87);
assert.equal(effectiveCoursesById.get('A30').progress.integrationReadyUnits, 87);
assert.equal(effectiveCoursesById.get('A30').progress.canonicalUnits, 87);
assert.equal(effectiveCoursesById.get('A30').progress.publicUnits, 87);
assert.equal(effectiveCoursesById.get('A30').progress.publicPages, 3165);
assert.equal(effectiveCoursesById.get('A30').state, 'published');
assert.equal(effectiveCoursesById.get('A30').version, '1.0.0');
assert.equal(effectiveCoursesById.get('A30').zenodo, '');
assert.equal(effectiveCoursesById.get('B20').progress.publicUnits, 5178);
assert.equal(effectiveCoursesById.get('B20').supplements.length, 2);
assert.equal(effectiveCoursesById.get('B20').zenodo, '');
assert.equal(effectiveCoursesById.get('B30').state, 'published');
assert.equal(effectiveCoursesById.get('B30').version, '2026.08.31');
assert.equal(effectiveCoursesById.get('B30').progress.publicPages, 1243);
assert.equal(effectiveCoursesById.get('B30').zenodo, '');
assert.match(effectiveCoursesById.get('B30').edition, /CLP-2_Kalkulus_Integral_Bahasa_Indonesia_edisi_lengkap_2026-08-30\.pdf$/);
assert.equal(effectiveCoursesById.get('B50').progress.publicUnits, 138);
assert.equal(effectiveCoursesById.get('B50').supplements.length, 2);
assert.equal(effectiveCoursesById.get('B50').zenodo, '');
assert.equal(effectiveCoursesById.get('B95').zenodo, '');
assert.equal(effectiveCoursesById.get('B95').version, '2026.09.01.2-R011-B039');
assert.equal(effectiveCoursesById.get('B95').state, 'published');
assert.match(effectiveCoursesById.get('B95').release, /r011-b039-2026\.09\.01\.2$/);
assert.equal(effectiveCoursesById.get('B95').progress.publicPages, 462);
assert.equal(effectiveCoursesById.get('B95').progress.publicUnits, 1245);
assert.equal(effectiveCoursesById.get('B95').progress.publicBoundary, 'R011-B039 — seluruh korpus yang dapat didistribusikan');
assert.match(effectiveCoursesById.get('B95').edition, /00_STATISTIKA_BERBASIS_DATA_ID_R011-B039_WORKING_READER\.pdf$/);
assert.deepEqual(effectiveCoursesById.get('B95').verification, {
  anonymousReadback: true,
  readerBytes: 57049904,
  readerSha256: '7ef1ed4390cd846cc636345d34a1ba3765f8afc32eb9446fd60c7862b7fde049',
  backendRecords: 21746,
  publicAssets: 9,
});
assert.equal(effectiveCoursesById.get('C90').state, 'published');
assert.equal(effectiveCoursesById.get('C90').progress.publicUnits, 20);
assert.equal(effectiveCoursesById.get('C90').progress.publicPages, 645);
assert.equal(effectiveCoursesById.get('C90').zenodo, '');
const leblPublicationExpectations = {
  B70: { pages: 502, bytes: 5135134, sha256: '1c18dfc1572d22ef7fc5d8ad25be18f3b91f1bffea5b9f9d521ff4e56ca969d4', file: 'Catatan_tentang_Diffy_Qs_Bahasa_Indonesia_v6.11.pdf' },
  C10: { pages: 334, bytes: 2870909, sha256: '38743ea0e7ce52bdadf5233fc9d6e79e00717f9ba55a393f2bf46ea21c65ef56', file: 'Analisis_Dasar_I_Bahasa_Indonesia_v6.3.pdf' },
  C20: { pages: 241, bytes: 2427379, sha256: 'e70c74bb7edc466a7cb6ff0eff0de33dfcc7b3bc63010d018aff758a14d2dea3', file: 'Analisis_Dasar_II_Bahasa_Indonesia_v6.3.pdf' },
  C50: { pages: 338, bytes: 2822132, sha256: '87e4810abdedbdd8121995a8e53936891135037f03054dce76a06beebc3cfaae', file: 'Panduan_Mengolah_Analisis_Kompleks_Bahasa_Indonesia_v1.9.pdf' },
};
for (const [id, expected] of Object.entries(leblPublicationExpectations)) {
  const course = effectiveCoursesById.get(id);
  assert.equal(course.state, 'published');
  assert.equal(course.version, 'lebl-family-id-complete.2026.08.30');
  assert.equal(course.progress.publicPages, expected.pages);
  assert.equal(course.zenodo, '');
  assert.match(course.edition, new RegExp(`\/releases\/download\/[^/]+\/${expected.file.replaceAll('.', '\\.')}\$`));
  assert.match(course.release, /lebl-family-id\.2026\.08\.30\.complete$/);
  assert.deepEqual(course.verification, {
    readerBytes: expected.bytes,
    readerSha256: expected.sha256,
    publicReadback: 'pass',
  });
}
assert.equal(effectiveCoursesById.get('B50').progress.publicPages, 410);
assert.equal(effectiveCoursesById.get('B50').state, 'published');
assert.equal(effectiveCoursesById.get('C100').supplements.length, 1);
assert.equal(effectiveCoursesById.get('C100').supplements[0].id, 'clemens-snapp-workbook-u022');
assert.equal(effectiveCoursesById.get('C140').state, 'published');
assert.equal(effectiveCoursesById.get('C140').version, '2026.12.11.c140-companion-c5');
assert.equal(effectiveCoursesById.get('C140').zenodo, '');
assert.match(effectiveCoursesById.get('C140').release, /v2026\.12\.11\.c140-companion-c5$/);
assert.equal(effectiveCoursesById.get('C140').progress.publicUnits, 54);
assert.equal(effectiveCoursesById.get('C140').supplements[0].id, 'c140-companion-reader');
assert.equal(effectiveCoursesById.get('D10').progress.translationBearingUnits, 672);
assert.equal(effectiveCoursesById.get('D10').progress.integrationReadyUnits, 672);
assert.equal(effectiveCoursesById.get('D10').progress.canonicalUnits, 672);
assert.equal(effectiveCoursesById.get('D10').progress.publicUnits, 672);
assert.equal(effectiveCoursesById.get('D10').progress.publicPages, 715);
assert.equal(effectiveCoursesById.get('D10').zenodo, '');
assert.equal(effectiveCoursesById.get('D20').state, 'published');
assert.equal(effectiveCoursesById.get('D20').progress.publicUnits, 17);
assert.equal(effectiveCoursesById.get('D20').zenodo, '');
assert.equal(effectiveCoursesById.get('D30').state, 'published');
assert.equal(effectiveCoursesById.get('D30').progress.publicPages, 447);
assert.equal(effectiveCoursesById.get('D30').zenodo, '');
assert.equal(effectiveCoursesById.get('D30').version, '2026.08.30-checkpoint.38');
assert.match(effectiveCoursesById.get('D30').edition, /READER_CHECKPOINT_38\.pdf$/);
assert.equal(effectiveCoursesById.get('D40').state, 'published');
assert.equal(effectiveCoursesById.get('D40').progress.totalUnits, 18);
assert.equal(effectiveCoursesById.get('D40').progress.translationBearingUnits, 18);
assert.equal(effectiveCoursesById.get('D40').progress.integrationReadyUnits, 18);
assert.equal(effectiveCoursesById.get('D40').progress.canonicalUnits, 18);
assert.equal(effectiveCoursesById.get('D40').progress.publicUnits, 18);
assert.equal(effectiveCoursesById.get('D40').progress.publicPages, 679);
assert.match(effectiveCoursesById.get('D40').reader, /readers\/d40\/unit14\/$/);
assert.match(effectiveCoursesById.get('D40').edition, /PERSAMAAN_DIFERENSIAL_PARSIAL_DIONNE_ID_LENGKAP\.pdf$/);
assert.equal(effectiveCoursesById.get('D40').zenodo, '');
assert.equal(effectiveCoursesById.get('D40').repository, undefined, 'D40 belum memiliki repositori GitHub edisi Indonesia.');
assert.equal(effectiveCoursesById.get('D40').supplements.length, 2);
assert.equal(effectiveCoursesById.get('D40').supplements[0].id, 'd40-complete-package');
assert.equal(effectiveCoursesById.get('D40').supplements[0].bytes, 9436983);
assert.equal(effectiveCoursesById.get('D40').supplements[0].sha256, 'a370bba5ddb54081387a484a304b24af92691c3bc167db964c486625a79add59');
assert.equal(effectiveCoursesById.get('D40').supplements[1].id, 'dionne-unit14-source');
assert.equal(effectiveCoursesById.get('D40').supplements[1].bytes, 12141309);
assert.equal(effectiveCoursesById.get('D40').supplements[1].sha256, '248b65a225e96f0a342ab2f6288aa303d28bfd2a8e108db14f7e125ef5401f0e');
await assertBaseOrCentralNavigationIdentity(
  {
    path: 'docs/readers/d40/unit14/index.html',
    bytes: 6544,
    sha256: 'a7059a30fa4b991a4a1580e5bf7892d3e508619e5e66f507a13be0c51674bad7',
  },
  'D40 current reader index identity',
);
assert.match(d40Landing, /edisi lengkap publik/);
assert.match(d40Landing, /679 halaman/);
assert.match(d40Landing, /releases\/download\/d40-complete-2026\.08\.31\//);  // record 22184259 deleted (410); its files are in this release
assert.match(d40Landing, /D40_COMPLETE_ID_20260831\.zip/);
assert.match(d40Landing, /repositori GitHub khusus edisi D40 belum diproduksi/i);
assert.doesNotMatch(d40Landing, /kursus tetap diproduksi|bukan klaim bahwa seluruh kursus selesai/i);
assert.equal(effectiveCoursesById.get('D50').state, 'published');
assert.equal(effectiveCoursesById.get('D50').zenodo, '');
assert.equal(effectiveCoursesById.get('D60').state, 'published');
assert.equal(effectiveCoursesById.get('D60').progress.publicUnits, 4);
assert.equal(effectiveCoursesById.get('D60').progress.publicPages, 564);
assert.match(effectiveCoursesById.get('D60').reader, /lab01-lab02-lab03-lab04-capstone\/$/);
assert.match(effectiveCoursesById.get('D60').edition, /\/releases\/download\/[^/]+\/00_TOPOLOGI_ALJABAR_ID_.*_CAPSTONE_READER\.pdf$/);
assert.equal(effectiveCoursesById.get('D60').zenodo, '');
assert.equal(effectiveCoursesById.get('D60').version, '0.31.7');
assert.match(effectiveCoursesById.get('D60').note, /108\/108 butir penguasaan bersolusi/);
assert.match(effectiveCoursesById.get('D60').note, /empat graf perbaikan bukti/);
assert.match(effectiveCoursesById.get('D60').note, /capstone D60/);
assert.match(effectiveCoursesById.get('D60').note, /Pembaca PDF berjumlah 564 halaman\./);
assert.match(effectiveCoursesById.get('D60').note, /27\.642 rekaman kanonik/);
assert.match(effectiveCoursesById.get('D60').note, /2\.204 unit/);
assert.match(effectiveCoursesById.get('D60').note, /6\.279 pemetaan reversibel/);
assert.match(effectiveCoursesById.get('D60').note, /19 tabel JSONL\/CSV/);
assert.match(effectiveCoursesById.get('D60').note, /8\.338 rekaman native/);
assert.equal(effectiveCoursesById.get('D60').supplements.length, 1);
assert.equal(effectiveCoursesById.get('D60').supplements[0].id, 'd60-editable-source-backend-complete');
assert.equal(effectiveCoursesById.get('D60').supplements[0].resourceType, 'reference');
assert.match(effectiveCoursesById.get('D60').supplements[0].scope, /bukan pembaca utama/i);
assert.equal(effectiveCoursesById.get('D60').supplements[0].bytes, 8407407);
assert.equal(effectiveCoursesById.get('D60').supplements[0].sha256, '8414b8750a3b73b6366675a7907ba289f180bca6815798f2ecbc16c6c208b441');
assert.match(effectiveCoursesById.get('D60').supplements[0].url, /\/releases\/download\/[^/]+\/TOPOLOGI_ALJABAR_ID_.*_CAPSTONE_EDITABLE_SOURCE_BACKEND\.zip$/);
assert.doesNotMatch(effectiveCoursesById.get('D60').reader, /\.(?:json|jsonl|csv|zip)(?:[?#]|$)/i, 'Rute utama D60 harus tetap pembaca HTML.');
assert.equal(effectiveCoursesById.get('D70').state, 'published');
assert.equal(effectiveCoursesById.get('D70').progress.publicUnits, 4);
assert.equal(effectiveCoursesById.get('D70').progress.publicPages, 716);
assert.equal(effectiveCoursesById.get('D70').zenodo, '');
assert.equal(effectiveCoursesById.get('D80').state, 'published');
assert.equal(effectiveCoursesById.get('D80').progress.totalUnits, 146);
assert.equal(effectiveCoursesById.get('D80').progress.translationBearingUnits, 146);
assert.equal(effectiveCoursesById.get('D80').progress.integrationReadyUnits, 146);
assert.equal(effectiveCoursesById.get('D80').progress.canonicalUnits, 146);
assert.equal(effectiveCoursesById.get('D80').progress.publicUnits, 146);
assert.equal(effectiveCoursesById.get('D80').progress.publicPages, 864);
assert.equal(effectiveCoursesById.get('D80').reader, 'https://kokunoyumeto.github.io/metode-aljabar-jilid-2-id/');
assert.match(effectiveCoursesById.get('D80').edition, /\/releases\/download\/[^/]+\/00_metode-dalam-aljabar-jilid-2-edisi-bahasa-indonesia\.pdf$/);
assert.equal(effectiveCoursesById.get('D80').zenodo, '');
assert.equal(effectiveCoursesById.get('D80').version, 'complete-edition-html-reader-correction-2026-08-30');
assert.equal(effectiveCoursesById.get('D80').supplements.length, 2);
assert.equal(effectiveCoursesById.get('D80').supplements[0].id, 'metode-aljabar-jilid-2-backend');
assert.match(effectiveCoursesById.get('D80').supplements[0].url, /\/releases\/download\/[^/]+\/02_backend-semantik\.zip$/);
assert.equal(effectiveCoursesById.get('D80').supplements[1].id, 'metode-aljabar-jilid-2-html-offline-corrected');
assert.equal(effectiveCoursesById.get('D80').supplements[1].bytes, 1373063);
assert.equal(effectiveCoursesById.get('D80').supplements[1].sha256, '064dc97e9ae58217622a768f1a989eb316892a607d219211f4be17e6cf44d03c');
assert.match(effectiveCoursesById.get('D80').supplements[1].url, /\/releases\/download\/[^/]+\/03_pembaca-html-offline\.zip$/);
assert.match(effectiveCoursesById.get('D80').note, /27\.308 formula/);
assert.match(effectiveCoursesById.get('D80').note, /nol kesalahan MathJax/);
assert.match(effectiveCoursesById.get('D80').note, /Paket HTML luring tersedia sebagai unduhan tambahan dalam rilis GitHub complete-2026\.08\.31\./);
for (const [id, course] of effectiveCoursesById) {
  assert.doesNotMatch(JSON.stringify({ note: course.note, progress: course.progress }), /Zenodo/, `${id}: catatan masih menyebut Zenodo.`);
}
assert.equal(effectiveCoursesById.get('D100').progress.totalUnits, 60);
assert.equal(effectiveCoursesById.get('D100').state, 'published');
assert.equal(effectiveCoursesById.get('D100').version, 'en-v1.0.0+program-nav-2026.09.06');
assert.equal(effectiveCoursesById.get('D100').progress.translationBearingUnits, 60);
assert.equal(effectiveCoursesById.get('D100').progress.integrationReadyUnits, 60);
assert.equal(effectiveCoursesById.get('D100').progress.canonicalUnits, 60);
assert.equal(effectiveCoursesById.get('D100').progress.publicUnits, 60);
assert.equal(effectiveCoursesById.get('D100').progress.publicPages, 975);
assert.equal(effectiveCoursesById.get('D100').zenodo, '');
assert.equal(effectiveCoursesById.get('D100').supplements.length, 2);
assert.equal(effectiveCoursesById.get('D100').supplements[0].id, 'bgk-units-01-30-corr1');
assert.equal(effectiveCoursesById.get('D100').supplements[1].id, 'original-bridge-corr1');
assert.equal(effectiveCoursesById.get('D100').supplements[0].pages, 380);
assert.equal(effectiveCoursesById.get('D100').supplements[0].sha256, 'cc696a7f41fc4f7fb89a9e7b9ad261b08bfa91285b1fa29205e51888d806a945');
assert.equal(effectiveCoursesById.get('D100').supplements[1].pages, 90);
assert.equal(effectiveCoursesById.get('D100').supplements[1].sha256, 'ff24af0ebd8b0775b50d004b84d555a1be90ee89dcb3e33fd520b106ba51000f');

const expectedNextCourseIdsById = Object.fromEntries(
  courses.map(({ id }) => [
    id,
    courses.filter(({ prerequisites }) => prerequisites.includes(id)).map(({ id: nextId }) => nextId),
  ]),
);
assert.deepEqual(nextCourseIdsById, expectedNextCourseIdsById, 'Peta “Lanjut ke” bukan pembalikan deterministik prasyarat.');
assert.deepEqual(learnerReadModel.nextCourseIdsById, expectedNextCourseIdsById);
const prerequisiteEdgeCount = Object.values(expectedNextCourseIdsById).flat().length;
if (['0.62.0', '0.64.0', '0.64.1'].includes(program.version)) {
  assert.equal(prerequisiteEdgeCount, 83);
  assert.deepEqual([...courses.find(({ id }) => id === 'D80').prerequisites].sort(), ['C30', 'C80', 'D70']);
}
assert.equal(learnerReadModel.summary.course_count, courses.length);
assert.equal(learnerReadModel.summary.published_course_count, publishedIds.length);
assert.equal(learnerReadModel.summary.readback_overlay_count, authority.public_readback_overlays.length);
assert.equal(program.backend.learnerReadModelV1.courseCount, courses.length);
assert.equal(program.backend.learnerReadModelV1.prerequisiteEdgeCount, prerequisiteEdgeCount);

const visiting = new Set();
const visited = new Set();
function visitCourse(id) {
  assert.ok(!visiting.has(id), `Siklus prasyarat terdeteksi pada ${id}.`);
  if (visited.has(id)) return;
  visiting.add(id);
  for (const nextId of nextCourseIdsById[id]) visitCourse(nextId);
  visiting.delete(id);
  visited.add(id);
}
for (const id of ids) visitCourse(id);

const federationManifest = await readJson(`${authority.federation.package_path}/manifest.json`);
const v2 = program.backend.federationV2;
assert.equal(v2.status, 'validated');
assert.equal(v2.recordCount, federationManifest.record_count);
assert.equal(v2.datasetCount, federationManifest.record_counts.datasets);
assert.equal(v2.courseCount, federationManifest.record_counts.courses);
assert.equal(v2.learnerSurfaceCount, federationManifest.record_counts.reader_surfaces);
assert.equal(v2.webRouteCount, federationManifest.record_counts.web_routes);
assert.equal(v2.identityCrosswalkCount, federationManifest.record_counts.identity_crosswalks);
assert.equal(v2.publicationEventCount, federationManifest.record_counts.publication_events);
assert.equal(v2.qaEventCount, federationManifest.record_counts.qa_events);
assert.equal(federationManifest.record_count, Object.values(federationManifest.record_counts).reduce((sum, value) => sum + value, 0));
// From catalogue 0.64.0 (12 Dec 2026; no central release archive): the package and its validation report are the
// repository files that the authority binds by hash, and the two schemas are the served copies of schemas/v2.
const repositoryFile = (url, kind, relative) => url === `${program.repositories.github.url}/${kind}/main/${relative}`;
const servedSchema = async (url, name) => url === `${program.website}schema/v2/${name}`
  && Buffer.compare(await readFile(resolve(root, `docs/schema/v2/${name}`)), await readFile(resolve(root, `schemas/v2/${name}`))) === 0;
const boundFederationV2 = {
  package: async (url) => repositoryFile(url, 'tree', authority.federation.package_path),
  validationReceipt: async (url) => repositoryFile(url, 'blob', authority.federation.validation_report_path),
  packageSchema: (url) => servedSchema(url, 'federation-package-v2.schema.json'),
  recordSchema: (url) => servedSchema(url, 'federation-record-v2.schema.json'),
};
for (const field of ['package', 'packageSchema', 'recordSchema', 'validationReceipt']) {
  assert.ok(boundToRecordFile(v2[field]) || boundBySuccessorReadback(v2[field]) || await boundFederationV2[field](v2[field]),
    `federationV2.${field} tidak terikat ke arsip.`);
}
if (program.backend.federationV22) {
  assert.match(String(program.backend.federationV22.status), /validated/);
  for (const field of ['package', 'validationReceipt', 'archiveReceipt']) {
    if (program.backend.federationV22[field]) {
      assert.ok(
        boundToRecordFile(program.backend.federationV22[field], centralRecordId)
          || boundBySuccessorReadback(program.backend.federationV22[field], centralRecordId),
        `federationV22.${field} tidak terikat ke arsip.`,
      );
    }
  }
}

const v21 = program.backend.federationV21;
assert.equal(v21.status, 'pilot_validated');
assert.deepEqual(
  [...v21.route_wrapper_courses].sort(),
  routeManifestV21.courses.map(({ course_id }) => course_id).sort(),
);
assert.ok(v21.pilot_units >= routeManifestV21.courses.reduce((sum, course) => sum + course.units.length, 0));
assert.equal(v21.pilot_courses.length >= routeManifestV21.courses.length, true);
assert.equal(routeManifestV21.summary.course_count, routeManifestV21.courses.length);
assert.equal(routeManifestV21.summary.unit_count, routeManifestV21.courses.reduce((sum, course) => sum + course.units.length, 0));
assert.deepEqual(routeManifestV21.courses, [d20RouteManifest, c100RouteManifest]);
assert.deepEqual(legacyD20RouteBytes, d20RouteBytes, 'Alias rute D20 lama tidak identik dengan manifest kanonik.');

assert.equal(educationalAccess.datasetVersion, program.backend.educationalAccessResearch.version);
assert.equal(educationalAccess.summary.curriculum_resources, courses.length);
assert.equal(
  JSON.parse(educationalAccessSchemaBytes.toString('utf8')).$id,
  program.backend.educationalAccessResearch.schema,
);

assert.match(html, /<html lang="id">/);
assert.match(html, /href="styles\.css"/);
assert.match(html, /src="app\.js"/);
assert.match(html, /href="peta-belajar-luring\.html"/);
assert.match(html, /Unduh peta belajar — HTML satu berkas/);
assert.match(html, /STATIC-COURSE-FALLBACK:START/);
assert.match(html, /STATIC-COURSE-FALLBACK:END/);
const staticCourseIds = [...html.matchAll(/data-static-course-id="([A-D]\d{2,3})"/g)].map((match) => match[1]);
assert.equal(staticCourseIds.length, 40, 'Fallback tanpa JavaScript harus memuat tepat 40 mata kuliah.');
assert.deepEqual(staticCourseIds, effectiveCourses.map(({ id }) => id));
assert.match(html, /<noscript><section class="static-catalog"/);
assert.match(html, /id="progres"/);
assert.match(html, /id="learner-summary"/);
assert.match(html, /id="learner-storage-status"/);
assert.match(html, /Data ini tetap di browser ini dan tidak dikirim\./);
assert.match(html, /class="english-note" lang="en"/);
assert.match(html, new RegExp(escapeRegex(program.website)));
// The learner-facing page points at the current concept/landing archive, while
// `program.zenodo` may remain the immutable backend-authority record.  Require
// the public concept link (or the authority link for older snapshots) without
// coupling the static reader to one historical record number.
// 19 Nov 2026: the programme's Zenodo records answer 410 Gone, so the page must not link them any more.
assert.ok(
  [program.zenodoConcept, program.zenodo].filter(Boolean).every((link) => !html.includes(link))
    && !html.includes(`zenodo.${centralRecordId}`) && !html.includes(`records/${centralRecordId}`),
  'Halaman siswa tidak boleh menautkan arsip Zenodo program yang sudah dihapus.',
);
assert.match(html, new RegExp(`${courses.length} korpus terpilih`));
assert.match(html, /lapisan mesin agar mahasiswa tidak diarahkan ke JSON sebagai pintu masuk/i);
assert.match(html, new RegExp(`<strong id="live-completed-role-count">${effectiveCourses.filter(({ state }) => state === 'published').length}<\\/strong><span>peran dengan edisi selesai<\\/span>`));
assert.match(html, /Keempat puluh peran kini memiliki edisi publik lengkap dalam rilis GitHub atau pembaca GitHub Pages, masing-masing terikat pada pembacaan ulang anonim/);
assert.doesNotMatch(html, /rekaman DOI berbeda/);
assert.match(html, /40 dari 40 peran/);
assert.match(html, /seluruh 33 keluarga backend native/);
assert.match(html, /identitas unit telah terbukti untuk 26 peran/);
assert.match(html, /build\/replay native untuk 15 peran/);
assert.match(html, /HTML adalah pintu belajar; JSON, CSV, skema, dan ZIP adalah lapisan mesin atau suplemen/);
assert.match(rootReadme, /D60 kini merupakan edisi komposit lengkap v0\.31\.7/);
assert.match(rootReadme, /Adapter kapsul pertukaran bersama yang tervalidasi \| 40\/40/);
assert.match(rootReadme, /15 × `2\.3\.1`; 19 × `course-learning-capability\/1`; 4 × Lebl; 1 × topologi; 1 × geometri/);
assert.equal(v23AdapterIndex.adapters.find(({ role_id }) => role_id === 'D60').release_url, 'https://github.com/KokunoYumeto/program-matematika-indonesia/releases/tag/v0.62.10');
assert.equal(v23AdapterIndex.adapters.find(({ role_id }) => role_id === 'D110').canonical_records, 41460);
assert.equal(v23AdapterIndex.adapters.find(({ role_id }) => role_id === 'D110').release_url, 'https://github.com/KokunoYumeto/program-matematika-indonesia/releases/tag/v0.62.11');
assert.match(backendV23Readme, /27,642 canonical records/);
assert.match(backendV23Readme, /2,204 stable units/);
assert.match(backendV23Readme, /6,279 reversible materialized-native/);
assert.match(backendV23Readme, /8,338 native backend records/);
assert.match(backendV23Readme, /41,460 canonical records/);
assert.match(backendV23Readme, /10,978 native/);
assert.match(backendV23Readme, /138,894 canonical records/);
assert.match(backendV23Readme, /32,383 native records/);
assert.match(backendV23Readme, /40 course\s+roles across all 33 owner-native backend families/);
assert.match(backendV23Readme, /15 primary `2\.3\.1` role bindings/);
assert.match(schemaV23Index, /A00, B10, C30, C40, C80, C130, D20, D60, dan D110/);
assert.match(schemaV23Index, /sembilan ikatan peran melalui delapan paket/);
assert.match(schemaV23Index, /722\/722 identitas sumber-terjemahan Open Logic/);
assert.match(schemaV23Index, /51\.704 rekaman kanonis dan tujuh rute publik/);
assert.match(schemaV23Index, /27\.642 rekaman kanonik/);
assert.match(schemaV23Index, /41\.460 rekaman kanonik/);
assert.match(schemaV23Index, /D110 pada v0\.62\.11/);
assert.match(html, new RegExp(`Mulai belajar — buka ${courses.length} mata kuliah`));
assert.match(html, new RegExp(escapeRegex(program.repositories.github.url)));
assert.match(html, /melanjutkan ke mana/);
assert.match(html, /“Lanjut ke”.*prasyarat langsung.*prasyarat lain/s);
assert.match(app, /Mulai belajar — HTML/);
assert.match(app, /Buka pembaca kerja — HTML/);
assert.match(app, /stateLabels\[nextCourse\.state\]/);
assert.match(app, /from '\.\/learner-delivery\.js'/);
assert.match(app, /from '\.\/learner-tools\.js'/);
assert.match(app, /learnerToolsByCourseId\[course\.id\]/);
assert.match(app, /Unduh HTML luring/);
assert.match(app, /statusSelect\.value === 'offline'/);
assert.match(app, /course\.repository/);
assert.match(app, /course\.supplements/);
assert.match(app, /nextCourseIdsById/);
assert.match(app, /Lanjut ke/);
assert.match(app, /data-course-link/);
assert.match(app, /from '\.\/learner-state\.js'/);
assert.deepEqual(publicLearnerStateSchemaBytes, learnerStateSchemaBytes, 'Salinan schema keadaan pelajar harus identik byte demi byte.');
assert.match(learnerStateModule, /program-matematika-indonesia\/learner-state\/v1/);
assert.doesNotMatch(learnerStateModule, /\bfetch\s*\(/);

assert.match(app, /courses as authorityCourses/);
assert.match(app, /materializeLiveCourses\(authorityCourses\)/);
assert.match(app, /deriveNextCourseIdsById\(courses\)/);
assert.match(app, /publicationProgress\(course\)/);
assert.match(app, /effectivePublishedCourses/);
// 11 Dec 2026: the count of distinct edition records counted Zenodo records; the page keeps its own summary sentence.
assert.doesNotMatch(app, /effectiveCompletedRecordCount/);
assert.doesNotMatch(app, /liveCoursePublications\[/);

const deliveryById = new Map(learnerDelivery.courses.map((row) => [row.course_id, row]));
for (const row of learnerDelivery.courses) {
  assert.ok(['verified', 'available_unverified', 'not_yet_produced', 'absent', 'not_applicable'].includes(row.portable_html.status));
  if (row.portable_html.status === 'verified') {
    assert.match(row.portable_html.format, /zip\+html/);
    assert.equal(row.portable_html.dependency_free, true);
    assert.ok(Number.isInteger(row.portable_html.bytes) && row.portable_html.bytes > 0);
    assert.match(row.portable_html.sha256, /^[0-9a-f]{64}$/);
    assert.ok(row.portable_html.entry_point && Number.isInteger(row.portable_html.inventory_count));
    assert.doesNotMatch(row.portable_html.format, /pdf/i, `${row.course_id}: PDF tidak boleh dihitung sebagai HTML luring.`);
  }
}
const liveHtmlCandidatesRejectedByDeliveryAuthority = effectiveCourses
  .filter((course) => (course.reader || course.learner) && deliveryById.get(course.id)?.online_html.status === 'absent')
  .map(({ id }) => id);
assert.deepEqual(liveHtmlCandidatesRejectedByDeliveryAuthority, []);
assert.equal(
  learnerDelivery.summary.online_html_available,
  effectiveCourses.filter((course) => course.reader || course.learner).length - liveHtmlCandidatesRejectedByDeliveryAuthority.length,
);
assert.equal(learnerDelivery.summary.course_count, learnerDelivery.courses.length);
assert.equal(
  learnerDelivery.summary.online_html_available,
  learnerDelivery.courses.filter(({ online_html }) => ['verified', 'available_unverified'].includes(online_html.status)).length,
);
assert.equal(learnerDelivery.summary.verified_portable_html, learnerDelivery.courses.filter(({ portable_html }) => portable_html.status === 'verified').length);
assert.equal(learnerDelivery.summary.verified_epub, learnerDelivery.courses.filter(({ epub }) => epub.status === 'verified').length);
assert.equal(learnerDelivery.summary.online_html_available, 27);
// D50's complete native reader is published, but its MathJax runtime uses a CDN.
const d50Delivery = deliveryById.get('D50');
assert.equal(d50Delivery.online_html.status, 'verified');
assert.equal(d50Delivery.online_html.url,
  'https://kokunoyumeto.github.io/program-matematika-indonesia/backend/d50/reader/index.html');
assert.equal(effectiveCourses.find(course => course.id === 'D50').reader, d50Delivery.online_html.url);
assert.equal(d50Delivery.online_html.dependency_free, false);
assert.equal(d50Delivery.portable_html.status, 'available_unverified');
assert.equal(d50Delivery.portable_html.dependency_free, false);
assert.equal(d50Delivery.pdf.status, 'verified');
// A10 is an admitted, portable projection, not a PDF mislabeled as HTML.
const a10Mirror = await readJson('docs/id-ID/courses/A10/A10_READER_MIRROR_MANIFEST_V1.json');
assert.equal(a10Mirror.course_id, 'A10');
assert.equal(a10Mirror.validation.modules, 82);
assert.equal(a10Mirror.validation.mathml_regions_preserved, 20979);
assert.equal(a10Mirror.validation.stable_ids_preserved, 55690);
assert.equal(a10Mirror.validation.external_runtime_dependencies, 0);
assert.equal(deliveryById.get('A10').online_html.url,
  'https://kokunoyumeto.github.io/program-matematika-indonesia/id-ID/courses/A10/reader/index.html');
assert.equal(deliveryById.get('A10').pdf.format, 'application/pdf');
for (const row of a10Mirror.files) {
  assert.ok(!row.path.startsWith('/') && !row.path.includes('\\') && !row.path.split('/').includes('..'));
  await assertBaseOrCentralNavigationIdentity({
    path: `docs/id-ID/courses/A10/reader/${row.path}`, bytes: row.bytes, sha256: row.sha256,
  }, 'A10 source-bound reader');
}
assert.equal(learnerDelivery.summary.verified_portable_html, 6);
assert.equal(learnerDelivery.summary.verified_epub, 3);
assert.equal(deliveryById.get('B95').online_html.status, 'available_unverified');
assert.equal(deliveryById.get('B95').pdf.status, 'verified');
assert.deepEqual(
  [...learnerDelivery.courses.filter(({ epub }) => epub.status === 'verified').map(({ course_id }) => course_id)].sort(),
  ['C100', 'C140', 'D90'],
);
assert.deepEqual(
  [...learnerDelivery.courses.filter(({ portable_html }) => portable_html.status === 'verified').map(({ course_id }) => course_id)].sort(),
  ['C100', 'D10', 'D30', 'D40', 'D120', 'D80'].sort(),
);
assert.equal(deliveryById.get('C100').portable_html.sha256, 'c0d86973a4c9550b8da800014213e657982195294823910866b154ea5e74d362');
assert.equal(deliveryById.get('C100').epub.sha256, '4330375c19572ad93bc282a9f3be327a7ea7f446a6034e3355b601c4813a9ac0');
assert.equal(deliveryById.get('C100').online_html.status, 'available_unverified');
assert.equal(deliveryById.get('C100').online_html.url, 'https://kokunoyumeto.github.io/program-matematika-indonesia/id-ID/courses/C100/reader/');
assert.equal(deliveryById.get('C100').online_html.bytes, 3_994_925);
assert.equal(deliveryById.get('C100').online_html.sha256, '287d69ebb3662cb2c4d03d67396ab4678c4bb108c2589bcc179d9f9dc7de6c5f');
assert.equal(deliveryById.get('C100').online_html.entry_point, 'index.html');
assert.equal(deliveryById.get('C100').online_html.inventory_count, 2);
assert.equal(deliveryById.get('C100').online_html.scope, 'whole_course');
assert.equal(deliveryById.get('C100').online_html.dependency_free, true);
const a20Delivery = deliveryById.get('A20');
assert.equal(a20Delivery.primary.status, 'verified');
assert.equal(a20Delivery.primary.format, 'application/pdf');
assert.equal(a20Delivery.primary.bytes, 412_049_461);
assert.equal(a20Delivery.primary.sha256, '76276eeab590cd8181fd531378c4b4860bf30289a5e8093c9af5788d1eca3a9c');
assert.equal(a20Delivery.pdf.status, 'verified');
assert.equal(a20Delivery.online_html.status, 'not_yet_produced');
assert.equal(a20Delivery.portable_html.status, 'not_yet_produced');
assert.equal(a20Delivery.epub.status, 'not_yet_produced');
const a30Delivery = deliveryById.get('A30');
assert.equal(a30Delivery.primary.status, 'verified');
assert.equal(a30Delivery.primary.format, 'application/pdf');
assert.equal(a30Delivery.primary.bytes, 305_654_938);
assert.equal(a30Delivery.primary.sha256, '3cfd5294b91252cc766992f158b6601e80aa31b719b0b8bf69e1ff6d08a4fa3e');
assert.equal(a30Delivery.pdf.status, 'verified');
assert.equal(a30Delivery.online_html.status, 'not_yet_produced');
assert.equal(a30Delivery.portable_html.status, 'not_yet_produced');
assert.equal(a30Delivery.epub.status, 'not_yet_produced');
assert.equal(deliveryById.get('D10').portable_html.sha256, 'a0333dca723085e93d472b945a03758b133b05cbe5be3022133088e5c1f5ab00');
const d10Delivery = deliveryById.get('D10');
assert.equal(d10Delivery.online_html.status, 'available_unverified');
assert.equal(d10Delivery.online_html.url, 'https://kokunoyumeto.github.io/program-matematika-indonesia/id-ID/courses/D10/reader/');
assert.equal(d10Delivery.online_html.bytes, 9125);
assert.equal(d10Delivery.online_html.sha256, 'fae1f5c9cd051c57235702014e789e22f17d3d3a6ed5226886f0fd0a7c196989');
assert.equal(d10Delivery.online_html.entry_point, 'index.html');
assert.equal(d10Delivery.online_html.inventory_count, 138);
assert.equal(d10Delivery.online_html.scope, 'whole_course');
assert.equal(d10Delivery.online_html.dependency_free, true);
assert.equal(deliveryById.get('D30').pdf.sha256, 'dda34267df928672e03e04b4c8a36d768aab2d33bc1194b269074da0d2d24e40');
assert.equal(deliveryById.get('D30').portable_html.sha256, 'e32dba5a896fb847192bbe944e7fd3db4d95f61ee57e33751bbff3108fca214a');
assert.equal(deliveryById.get('D30').portable_html.entry_point, 'reader/index.html');
const d40Delivery = deliveryById.get('D40');
assert.equal(d40Delivery.primary.status, 'verified');
assert.equal(d40Delivery.primary.url, 'https://github.com/KokunoYumeto/program-matematika-indonesia/releases/download/d40-complete-2026.08.31/PERSAMAAN_DIFERENSIAL_PARSIAL_DIONNE_ID_LENGKAP.pdf');
assert.deepEqual(d40Delivery.primary, d40Delivery.pdf);
assert.equal(d40Delivery.online_html.status, 'available_unverified');
assert.equal(d40Delivery.online_html.url, 'https://kokunoyumeto.github.io/program-matematika-indonesia/readers/d40/unit14/');
assert.equal(d40Delivery.pdf.status, 'verified');
assert.equal(d40Delivery.pdf.bytes, 4393637);
assert.equal(d40Delivery.pdf.url, 'https://github.com/KokunoYumeto/program-matematika-indonesia/releases/download/d40-complete-2026.08.31/PERSAMAAN_DIFERENSIAL_PARSIAL_DIONNE_ID_LENGKAP.pdf');
assert.equal(d40Delivery.pdf.sha256, 'c4e4f470eeb096129e7bf7306422d316c93aaeed99d2b12890e08f15777ac13f');
assert.equal(d40Delivery.portable_html.status, 'verified');
assert.equal(d40Delivery.portable_html.bytes, 9436983);
assert.equal(d40Delivery.portable_html.url, 'https://github.com/KokunoYumeto/program-matematika-indonesia/releases/download/d40-complete-2026.08.31/D40_COMPLETE_ID_20260831.zip');
assert.equal(d40Delivery.portable_html.sha256, 'a370bba5ddb54081387a484a304b24af92691c3bc167db964c486625a79add59');
assert.equal(d40Delivery.portable_html.entry_point, 'reader/html/index.html');
assert.equal(d40Delivery.portable_html.inventory_count, 273);
const d90Delivery = deliveryById.get('D90');
assert.equal(d90Delivery.online_html.status, 'available_unverified');
assert.equal(d90Delivery.online_html.url, 'https://kokunoyumeto.github.io/program-matematika-indonesia/readers/d90/original-02/');
assert.equal(d90Delivery.online_html.bytes, 190_680);
assert.equal(d90Delivery.online_html.sha256, 'd867f4551cf05e531cc6f53336a55b9ba3ee0dfffbc4acede425e1bceae82a24');
assert.equal(d90Delivery.online_html.inventory_count, 1);
assert.equal(d90Delivery.online_html.scope, 'other');
assert.equal(deliveryById.get('D80').portable_html.sha256, '064dc97e9ae58217622a768f1a989eb316892a607d219211f4be17e6cf44d03c');
const d120Delivery = deliveryById.get('D120');
assert.equal(d120Delivery.online_html.status, 'available_unverified');
assert.equal(d120Delivery.online_html.url, 'https://kokunoyumeto.github.io/program-matematika-indonesia/id-ID/courses/D120/reader/');
assert.equal(d120Delivery.online_html.bytes, 36_446);
assert.equal(d120Delivery.online_html.sha256, 'b155007b0be1b39417cfcbe95282bf8155f984d8bc493f972f2fefdd74979a61');
assert.equal(d120Delivery.online_html.entry_point, 'index.html');
assert.equal(d120Delivery.online_html.inventory_count, 60);
assert.equal(d120Delivery.online_html.scope, 'whole_course');
assert.equal(d120Delivery.online_html.dependency_free, true);
assert.equal(d120Delivery.portable_html.sha256, 'ef7add12189be4be8a28cc2f6b9fceeba4e0efbd3306debbf15782394ca59aa9');
assert.equal(effectiveCoursesById.get('D120').reader, d120Delivery.online_html.url);
assert.ok(effectiveCoursesById.get('D120').supplements.some(({ id, url }) => id === 'd120-owner-html-reader' && url === 'https://kokunoyumeto.github.io/kerja-matematika-yang-dapat-ditelusuri-id/'));

const styles = stylesBytes.toString('utf8');
assert.match(styles, /\.card-action \{[^}]*min-height: 44px/s);
assert.match(styles, /@media print/);
assert.doesNotMatch(styles, /@media \(max-width: 820px\)[\s\S]{0,300}nav \{ display: none;/);
assert.match(styles, /p a:not\(\.button\):not\(\.card-action\)/);
const shellFiles = [Buffer.from(html), stylesBytes, Buffer.from(app), coursesModuleBytes, Buffer.from(livePublicationsModule), Buffer.from(learnerStateModule), deliveryModuleBytes, learnerToolsModuleBytes];
const shellRawBytes = shellFiles.reduce((sum, bytes) => sum + bytes.length, 0);
const SHELL_GZIP_BUDGET = 56_160; // measured 55,902 on 19 Nov 2026 + 256 bytes headroom
const shellGzipBytes = shellFiles.reduce((sum, bytes) => sum + gzipSync(bytes, { level: 9 }).length, 0);
// Legacy entry gained two language links, fragment-preserving handoff, and the
// hash-bound B90, D100, C110, C70, D90, A20, B95, and C140 learner/educator
// capability links. Each language route has its own separately measured
// offline/closure budget.
// A00 adds one explicit concept/teacher tool with page, model and QA hashes.
// The current bilingual/Library entry measures 214,089 raw bytes. Reserve a
// further 2 KB for explicit navigation. The additive Chinese chooser raises
// the observed gzip size from 53,955 to 54,030 bytes; reserve 256 bytes of
// compressed navigation headroom without removing any existing content.
// D50's verified reader/PDF/source identities and explicit CDN limitation bring
// the measured compressed shell to 54,500 bytes. Keep 256 bytes of headroom;
// retain the independent raw-size and zero-remote-runtime requirements.
// 19 Nov 2026: the editions and supplements restored from the removed Zenodo records to GitHub releases
// (B30, B50, B60, C90, D20, D30, D40, D60, D70, D80, D90, D100) and the edition-record wording measure
// 221,649 raw and 55,902 gzip bytes; keep about 2 KB raw and 256 bytes compressed headroom as before.
assert.ok(shellRawBytes <= 224_000, `Shell melewati 224.000 byte: ${shellRawBytes}.`);
assert.ok(shellGzipBytes <= SHELL_GZIP_BUDGET, `Shell gzip melewati ${SHELL_GZIP_BUDGET} byte: ${shellGzipBytes}.`);
const runtimeAssetUrls = [
  ...[...html.matchAll(/<script\b[^>]*src="([^"]+)"[^>]*>/g)].map((match) => match[1]),
  ...[...html.matchAll(/<link\b(?=[^>]*rel="stylesheet")[^>]*href="([^"]+)"[^>]*>/g)].map((match) => match[1]),
].filter((url) => /^(?:https?:)?\/\//.test(url));
assert.deepEqual(runtimeAssetUrls, [], 'Shell tidak boleh memerlukan CSS atau JavaScript jarak jauh.');
const standalone = standaloneBytes.toString('utf8');
assert.equal((standalone.match(/data-static-course-id=/g) ?? []).length, 40);
assert.doesNotMatch(standalone, /href="styles\.css"|src="app\.js"|^\s*import\s/m);
assert.match(standalone, /const learnerDeliveryByCourseId = Object\.freeze\(/);
assert.match(standalone, /const learnerToolsByCourseId = Object\.freeze\(/);
assert.match(standalone, /Latihan & diagnosis/);
assert.match(standalone, /Peta bab & edisi arsip/);
assert.match(standalone, /"href":"https:\/\/kokunoyumeto\.github\.io\/program-matematika-indonesia\/id-ID\/courses\/A00\/latihan\/index\.html"/);
assert.doesNotMatch(standalone, /"href":"id-ID\/courses\/A00\/latihan\/index\.html"/);
for (const courseId of ['C30', 'C40']) {
  const escapedAbsolute = `https:\/\/kokunoyumeto\\.github\\.io\/program-matematika-indonesia\/backend\/judson\/${courseId}\\.html`;
  assert.match(standalone, new RegExp(`"href":"${escapedAbsolute}"`));
  assert.match(standalone, new RegExp(`href="${escapedAbsolute}"`));
  assert.doesNotMatch(standalone, new RegExp(`(?:"href":"|href=")backend/judson/${courseId}\\.html"`));
}
assert.match(standalone, /href="#katalog">Unduh peta belajar — HTML satu berkas/);
assert.match(standalone, new RegExp(`<strong id="live-completed-role-count">${effectivePublishedCourses.length}<\\/strong>`));
assert.doesNotMatch(standalone, /zenodo\.org\/records\/22184259|10\.5281\/zenodo\.22184259/);  // D40 record removed (410); the files are on GitHub
assert.equal(countRemovedRecordLinks(standalone), 0, 'Peta luring masih menautkan rekaman Zenodo yang dihapus.');
assert.match(standalone, /PERSAMAAN_DIFERENSIAL_PARSIAL_DIONNE_ID_LENGKAP\.pdf/);
assert.match(standalone, /D40_COMPLETE_ID_20260831\.zip/);
for (const name of ['index.html', 'styles.css', 'app.js', 'courses.js', 'live-course-publications.js', 'learner-state.js', 'learner-delivery.js', 'learner-tools.js', 'peta-belajar-luring.html', 'data/learner-delivery-v1.json', 'data/learner-tools-v1.json', 'data/course-capsule-v1/backend-design-policy-v1.json', 'data/course-capsule-v1/public-baseline-v0.62.12.json', 'data/course-capsule-v1/terminology-policy-v1/README.md', 'data/course-capsule-v1/terminology-policy-v1/canonical-register-policy.json', 'data/course-capsule-v1/terminology-policy-v1/checksums.sha256', 'data/v23-adapter-index-v2.json', 'data/modular-backend-pattern-index-v2.json', 'data/feature-adoption-provenance-v1.json', 'data/comparison-evidence-manifest-v1.json', 'data/modular-backend-snapshot-v2-validation-receipt.json', 'schema/v1/learner-delivery-v1.schema.json', 'schema/v1/learner-tools-v1.schema.json', 'schema/v1/v23-adapter-index-v1.schema.json', 'schema/v1/a00-assessment-map-v1.schema.json', 'schema/v2/v23-adapter-index-v2.schema.json', 'schema/v2/modular-backend-pattern-index-v2.schema.json', 'schema/v2/feature-adoption-provenance-v1.schema.json', 'schema/v2/comparison-evidence-manifest-v1.schema.json', 'schema/course-capsule-v1/backend-design-policy-v1.schema.json', 'schema/course-capsule-v1/public-baseline-v1.schema.json', 'schema/course-capsule-v1/v2/canonical-terminology-register-policy-v1.schema.json', 'schema/course-capsule-v1/v2/terminology-concept-record-v1.schema.json', 'id-ID/courses/A00/latihan/index.html', 'id-ID/courses/A00/latihan/latihan.css', 'id-ID/courses/A00/latihan/latihan.js', 'id-ID/courses/A00/latihan/assessment-map-v1.json', 'id-ID/courses/A00/latihan/anchor-audit-v1.json', 'id-ID/courses/D40/index.html', 'id-ID/courses/D120/D120_READER_MIRROR_MANIFEST_V1.json', 'id-ID/courses/D120/D120_READER_MIRROR_RECEIPT_V1.json', 'id-ID/courses/D120/README.md', 'id-ID/courses/D120/RIGHTS_AND_ATTRIBUTION.md', 'en/courses/D100/D100_ENGLISH_READER_MIRROR_MANIFEST_V1.json', 'en/courses/D100/D100_ENGLISH_READER_MIRROR_RECEIPT_V1.json', 'en/courses/D100/D100_ENGLISH_READER_PUBLIC_READBACK_V1.json', 'en/courses/D100/README.md', 'en/courses/D100/RIGHTS_AND_ATTRIBUTION.md', 'readers/d40/unit14/index.html', 'backend/judson/C30.html', 'backend/judson/C40.html', 'backend/judson/chapters.json', 'backend/judson/route-evidence.json', 'backend/judson/contribution.md', 'backend/judson/validation.json', 'backend/openlogic/C80.html', 'backend/openlogic/learner-route.json', 'backend/openlogic/validation.json', 'backend/c130/C130.html', 'backend/c130/learner-route.json', 'backend/c130/validation.json', 'backend/c120/C120.html', 'backend/c120/C120-pengajar.html', 'backend/c120/learning-map.json', 'backend/c120/educator-map.json', 'backend/c120/rights-and-terms.json', 'backend/c120/ledger-references.json', 'backend/c120/validation.json', 'backend/d10/D10.html', 'backend/d10/D10-pengajar.html', 'backend/d10/learning-map.json', 'backend/d10/educator-map.json', 'backend/d10/rights-and-terms.json', 'backend/d10/ledger-references.json', 'backend/d10/validation.json', 'backend/d100/D100.html', 'backend/d100/D100-pengajar.html', 'backend/d100/learning-map.json', 'backend/d100/validation.json', 'backend/d120/D120.html', 'backend/d120/D120-pengajar.html', 'backend/d120/learning-map.json', 'backend/d120/educator-map.json', 'backend/d120/validation.json']) {
  const [docsBytes, hostedBytes] = await Promise.all([
    readFile(resolve(root, 'docs', name)),
    readFile(resolve(root, 'public/hub', name)),
  ]);
  assert.deepEqual(hostedBytes, docsBytes, `${name}: mirror Sites berbeda dari docs.`);
}

for (const name of [
  'backend/b90/B90.html',
  'backend/b90/B90-pengajar.html',
  'backend/b90/capabilities.json',
  'backend/b90/learning-map.json',
  'backend/b90/educator-map.json',
  'backend/b90/public-evidence.json',
  'backend/b90/claim-boundary.json',
  'backend/b90/data/unit-index.jsonl',
  'backend/b90/data/concept-index.jsonl',
  'backend/b90/data/relation-index.jsonl',
  'backend/b90/data/terms-index.jsonl',
  'backend/b90/data/corrections-index.jsonl',
  'backend/b90/data/rights-index.jsonl',
  'backend/b90/source-lock.json',
  'backend/b90/public-native-readback.json',
  'backend/b90/validation.json',
]) {
  const [docsBytes, hostedBytes] = await Promise.all([
    readFile(resolve(root, 'docs', name)),
    readFile(resolve(root, 'public/hub', name)),
  ]);
  assert.deepEqual(hostedBytes, docsBytes, `${name}: mirror B90 Sites berbeda dari docs.`);
}

const d30PublicSurfacePaths = [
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
];
for (const name of d30PublicSurfacePaths) {
  await assertMirrorOrCentralNavigationIdentity(
    `public/hub/${name}`,
    `docs/${name}`,
    `${name}: D30 Sites mirror differs from docs`,
  );
}

const b95PublicSurfacePaths = [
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
];
for (const name of b95PublicSurfacePaths) {
  await assertMirrorOrCentralNavigationIdentity(
    `public/hub/${name}`,
    `docs/${name}`,
    `${name}: B95 Sites mirror differs from docs`,
  );
}

const [
  d30LearnerHub,
  d30EducatorHub,
  d30Capabilities,
  d30LearningMap,
  d30LearnerMap,
  d30EducatorMap,
  d30PublicEvidence,
  d30ClaimBoundary,
  d30Validation,
] = await Promise.all([
  readFile(resolve(root, 'docs/backend/d30/D30.html'), 'utf8'),
  readFile(resolve(root, 'docs/backend/d30/D30-pengajar.html'), 'utf8'),
  readJson('docs/backend/d30/capabilities.json'),
  readJson('docs/backend/d30/learning-map.json'),
  readJson('docs/backend/d30/learner-map.json'),
  readJson('docs/backend/d30/educator-map.json'),
  readJson('docs/backend/d30/public-evidence.json'),
  readJson('docs/backend/d30/claim-boundary.json'),
  readJson('docs/backend/d30/validation.json'),
]);
const d30NativeReader = 'https://kokunoyumeto.github.io/measure-theoretic-probability-stochastic-processes-id/';
const d30OriginalSources = [
  'https://www.randomservices.org/random/',
  'https://continuous-time-mcs.quantecon.org/',
  'https://gordanz.github.io/stochastic-book/',
];
assert.match(d30LearnerHub, /href="D30-pengajar\.html"/);
assert.match(d30EducatorHub, /href="D30\.html"/);
for (const surface of [d30LearnerHub, d30EducatorHub]) {
  assert.match(surface, new RegExp(escapeRegex(d30NativeReader)));
  for (const source of d30OriginalSources) assert.match(surface, new RegExp(escapeRegex(source)));
}
assert.equal(d30Capabilities.course_id, 'D30');
assert.equal(d30Capabilities.contract, 'course-learning-capability/1');
assert.equal(d30Capabilities.zero_copy.native_bodies_embedded, false);
assert.equal(d30Capabilities.access.public_reader, d30NativeReader);
assert.deepEqual(d30Capabilities.access.authoritative_originals.map(({url}) => url), d30OriginalSources);
assert.equal(d30LearningMap.units.length, 57);
assert.equal(d30LearnerMap.units.length, 57);
assert.equal(d30EducatorMap.units.length, 57);
for (const unit of d30LearnerMap.units) {
  assert.equal(unit.body_embedded, false, `${unit.native_id}: D30 learner projection copied a native body.`);
  assert.match(unit.reader_url, /^https:\/\/kokunoyumeto\.github\.io\/measure-theoretic-probability-stochastic-processes-id\//);
  assert.match(unit.original_url, /^https:\/\//);
}
assert.equal(d30PublicEvidence.reader, d30NativeReader);
assert.deepEqual(d30PublicEvidence.authoritative_originals.map(({url}) => url), d30OriginalSources);
assert.ok(d30ClaimBoundary.admitted.includes('public reader and original-source routes'));
assert.equal(d30Validation.result, 'PASS');
assert.equal(d30Validation.checks.public_reader_original_links, true);
assert.equal(d30Validation.checks.authoritative_originals_visible, true);

for (const name of [
  'backend/a20/A20.html',
  'backend/a20/A20-pengajar.html',
  'backend/a20/capabilities.json',
  'backend/a20/claim-boundary.json',
  'backend/a20/data/concept-index.jsonl',
  'backend/a20/data/corrections-index.jsonl',
  'backend/a20/data/exercise-index.jsonl',
  'backend/a20/data/module-index.jsonl',
  'backend/a20/data/native-record-ledger.json',
  'backend/a20/data/pedagogical-relation-index.jsonl',
  'backend/a20/data/rights-index.jsonl',
  'backend/a20/data/terms-index.jsonl',
  'backend/a20/educator-map.json',
  'backend/a20/learning-map.json',
  'backend/a20/public-evidence.json',
  'backend/a20/public-native-readback.json',
  'backend/a20/source-lock.json',
  'backend/a20/validation.json',
]) {
  const [docsBytes, hostedBytes] = await Promise.all([
    readFile(resolve(root, 'docs', name)),
    readFile(resolve(root, 'public/hub', name)),
  ]);
  assert.deepEqual(hostedBytes, docsBytes, `${name}: mirror A20 Sites berbeda dari docs.`);
}

for (const name of [
  'backend/b80-en/B80.html',
  'backend/b80-en/B80-educator.html',
  'backend/b80-en/learning-map.json',
  'backend/b80-en/educator-map.json',
  'backend/b80-en/validation.json',
  'backend/b80-en/publication-state.json',
  'backend/b80/publication-state.json',
  'backend/d120-en/D120.html',
  'backend/d120-en/D120-educator.html',
  'backend/d120-en/learning-map.json',
  'backend/d120-en/educator-map.json',
  'backend/d120-en/validation.json',
]) {
  await assertMirrorOrCentralNavigationIdentity(
    `public/hub/${name}`,
    `docs/${name}`,
    `${name}: English original-course backend mirror differs from docs`,
  );
}

for (const name of ['backend/c110/C110.html', 'backend/c110/C110-pengajar.html', 'backend/c110/learning-map.json', 'backend/c110/educator-map.json', 'backend/c110/translation-alignments.json', 'backend/c110/rights-and-terms.json', 'backend/c110/ledger-references.json', 'backend/c110/validation.json']) {
  const [docsBytes, hostedBytes] = await Promise.all([
    readFile(resolve(root, 'docs', name)),
    readFile(resolve(root, 'public/hub', name)),
  ]);
  assert.deepEqual(hostedBytes, docsBytes, `${name}: mirror C110 Sites berbeda dari docs.`);
}
for (const name of [
  'id-ID/courses/D10/D10_READER_MIRROR_MANIFEST_V1.json',
  'id-ID/courses/D10/D10_READER_MIRROR_RECEIPT_V1.json',
  'id-ID/courses/D10/README.md',
  'id-ID/courses/D10/RIGHTS_AND_ATTRIBUTION.md',
  'id-ID/courses/D10/licenses/CC0-1.0.txt',
  'id-ID/courses/D10/licenses/Design-Science-License.txt',
  'id-ID/courses/D10/licenses/MathJax-3.2.2-Apache-2.0.txt',
]) {
  const [docsBytes, hostedBytes] = await Promise.all([
    readFile(resolve(root, 'docs', name)),
    readFile(resolve(root, 'public/hub', name)),
  ]);
  assert.deepEqual(hostedBytes, docsBytes, `${name}: mirror Sites berbeda dari docs.`);
}
const d10MirrorManifest = await readJson('docs/id-ID/courses/D10/D10_READER_MIRROR_MANIFEST_V1.json');
assert.equal(d10MirrorManifest.schema, 'd10-reader-mirror-manifest-v1');
assert.equal(d10MirrorManifest.course_id, 'D10');
assert.equal(d10MirrorManifest.reader.file_count, 138);
assert.equal(d10MirrorManifest.reader.files.length, 138);
assert.equal(d10MirrorManifest.reader.bytes, 15_200_659);
assert.equal(d10MirrorManifest.reader.aggregate_sha256, 'fd696ff163ab6fae09bfaafc33e7d764829d39d9b997524c99d0aaf0ac55ab97');
let d10MirrorBytes = 0;
const d10MirrorAggregate = createHash('sha256');
for (const row of d10MirrorManifest.reader.files) {
  assert.ok(!row.path.includes('\\') && !row.path.split('/').includes('..') && !row.path.startsWith('/'), `D10: jalur tidak aman ${row.path}`);
  const logical = `id-ID/courses/D10/reader/${row.path}`;
  const [docsBytes, hostedBytes] = await Promise.all([
    readFile(resolve(root, 'docs', logical)),
    readFile(resolve(root, 'public/hub', logical)),
  ]);
  await assertBaseOrCentralNavigationIdentity(
    {path:`docs/${logical}`, bytes:row.bytes, sha256:row.sha256},
    `${logical}: identitas manifest berbeda`,
  );
  assert.deepEqual(hostedBytes, docsBytes, `${logical}: mirror Sites berbeda dari docs.`);
  d10MirrorBytes += row.bytes;
  d10MirrorAggregate.update(`${row.sha256}\t${row.bytes}\t${row.path}\n`, 'utf8');
}
assert.equal(d10MirrorBytes, d10MirrorManifest.reader.bytes);
assert.equal(d10MirrorAggregate.digest('hex'), d10MirrorManifest.reader.aggregate_sha256);
const d120MirrorManifest = await readJson('docs/id-ID/courses/D120/D120_READER_MIRROR_MANIFEST_V1.json');
assert.equal(d120MirrorManifest.schema, 'd120-reader-mirror-manifest-v1');
assert.equal(d120MirrorManifest.course_id, 'D120');
assert.equal(d120MirrorManifest.reader.file_count, 60);
assert.equal(d120MirrorManifest.reader.files.length, 60);
assert.equal(d120MirrorManifest.reader.bytes, 2_848_560);  // 13 Dec 2026: as staged by stage_d120_public_html_v1.py (source bodies; the central overlay is checked page by page)
assert.equal(d120MirrorManifest.reader.aggregate_sha256, '147bf21b634a96db7186795e3d76bf5a9d4333ddb94b5c9ea5c521f7d266b0c5');
let d120MirrorBytes = 0;
const d120MirrorAggregate = createHash('sha256');
for (const row of d120MirrorManifest.reader.files) {
  assert.ok(!row.path.includes('\\') && !row.path.split('/').includes('..') && !row.path.startsWith('/'), `D120: jalur tidak aman ${row.path}`);
  const logical = `id-ID/courses/D120/reader/${row.path}`;
  const [docsBytes, hostedBytes] = await Promise.all([
    readFile(resolve(root, 'docs', logical)),
    readFile(resolve(root, 'public/hub', logical)),
  ]);
  await assertBaseOrCentralNavigationIdentity(
    {path:`docs/${logical}`, bytes:row.bytes, sha256:row.sha256},
    `${logical}: identitas manifest berbeda`,
  );
  assert.deepEqual(hostedBytes, docsBytes, `${logical}: mirror Sites berbeda dari docs.`);
  d120MirrorBytes += row.bytes;
  d120MirrorAggregate.update(`${row.sha256}\t${row.bytes}\t${row.path}\n`, 'utf8');
}
assert.equal(d120MirrorBytes, d120MirrorManifest.reader.bytes);
assert.equal(d120MirrorAggregate.digest('hex'), d120MirrorManifest.reader.aggregate_sha256);
const d120MirrorReceipt = await readJson('docs/id-ID/courses/D120/D120_READER_MIRROR_RECEIPT_V1.json');
assert.equal(d120MirrorReceipt.schema, 'd120-reader-mirror-receipt-v1');
assert.equal(d120MirrorReceipt.status, 'pass');
assert.equal(d120MirrorReceipt.course_id, 'D120');
assert.equal(d120MirrorReceipt.destination.file_count, d120MirrorManifest.reader.file_count);
assert.equal(d120MirrorReceipt.destination.bytes, d120MirrorManifest.reader.bytes);
assert.equal(d120MirrorReceipt.destination.aggregate_sha256, d120MirrorManifest.reader.aggregate_sha256);
const d120ManifestBytes = await readFile(resolve(root, 'docs/id-ID/courses/D120/D120_READER_MIRROR_MANIFEST_V1.json'));
assert.equal(d120MirrorReceipt.manifest.bytes, d120ManifestBytes.length);
assert.equal(d120MirrorReceipt.manifest.sha256, sha256(d120ManifestBytes));
assert.equal(d120MirrorReceipt.source.archive_bytes, 790_068);
assert.equal(d120MirrorReceipt.source.archive_sha256, 'ef7add12189be4be8a28cc2f6b9fceeba4e0efbd3306debbf15782394ca59aa9');
assert.equal(d120MirrorReceipt.validation.links.external_runtime_dependencies, 0);
assert.equal(d120MirrorReceipt.invariants.local_render_dependencies_complete, true);
assert.equal(d120MirrorReceipt.invariants.semantic_body_rewritten, false);
for (const row of d120MirrorReceipt.scripts) {
  const scriptBytes = await readFile(resolve(root, row.path));
  assert.equal(scriptBytes.length, row.bytes, `${row.path}: byte receipt berbeda.`);
  assert.equal(sha256(scriptBytes), row.sha256, `${row.path}: hash receipt berbeda.`);
}
const d100EnglishMirrorManifest = await readJson('docs/en/courses/D100/D100_ENGLISH_READER_MIRROR_MANIFEST_V1.json');
assert.equal(d100EnglishMirrorManifest.schema, 'd100-english-reader-mirror-manifest-v1');
assert.equal(d100EnglishMirrorManifest.course_id, 'D100');
assert.equal(d100EnglishMirrorManifest.locale, 'en');
assert.equal(d100EnglishMirrorManifest.reader.file_count, 474);
assert.equal(d100EnglishMirrorManifest.reader.files.length, 474);
assert.equal(d100EnglishMirrorManifest.reader.bytes, 50_800_704);  // 13 Dec 2026: staged from release en-v1.0.1 (stage_d100_english_public_html_v1.py)
assert.equal(d100EnglishMirrorManifest.reader.aggregate_sha256, '2687197e89faae9d7b0b44ca8965e257bc95345bc62decbd249c155cba86e4dc');
let d100EnglishMirrorBytes = 0;
const d100EnglishMirrorAggregate = createHash('sha256');
for (const row of d100EnglishMirrorManifest.reader.files) {
  assert.ok(!row.path.includes('\\') && !row.path.split('/').includes('..') && !row.path.startsWith('/'), `D100 English: jalur tidak aman ${row.path}`);
  const logical = `en/courses/D100/reader/${row.path}`;
  const [docsBytes, hostedBytes] = await Promise.all([
    readFile(resolve(root, 'docs', logical)),
    readFile(resolve(root, 'public/hub', logical)),
  ]);
  await assertBaseOrCentralNavigationIdentity(
    {path:`docs/${logical}`, bytes:row.bytes, sha256:row.sha256},
    `${logical}: identitas manifest berbeda`,
  );
  assert.deepEqual(hostedBytes, docsBytes, `${logical}: mirror Sites berbeda dari docs.`);
  d100EnglishMirrorBytes += row.bytes;
  d100EnglishMirrorAggregate.update(`${row.sha256}\t${row.bytes}\t${row.path}\n`, 'utf8');
}
assert.equal(d100EnglishMirrorBytes, d100EnglishMirrorManifest.reader.bytes);
assert.equal(d100EnglishMirrorAggregate.digest('hex'), d100EnglishMirrorManifest.reader.aggregate_sha256);
const d100EnglishMirrorReceipt = await readJson('docs/en/courses/D100/D100_ENGLISH_READER_MIRROR_RECEIPT_V1.json');
assert.equal(d100EnglishMirrorReceipt.schema, 'd100-english-reader-mirror-receipt-v1');
assert.equal(d100EnglishMirrorReceipt.status, 'pass');
assert.equal(d100EnglishMirrorReceipt.course_id, 'D100');
assert.equal(d100EnglishMirrorReceipt.locale, 'en');
assert.equal(d100EnglishMirrorReceipt.destination.file_count, d100EnglishMirrorManifest.reader.file_count);
assert.equal(d100EnglishMirrorReceipt.destination.bytes, d100EnglishMirrorManifest.reader.bytes);
assert.equal(d100EnglishMirrorReceipt.destination.aggregate_sha256, d100EnglishMirrorManifest.reader.aggregate_sha256);
const d100EnglishManifestBytes = await readFile(resolve(root, 'docs/en/courses/D100/D100_ENGLISH_READER_MIRROR_MANIFEST_V1.json'));
assert.equal(d100EnglishMirrorReceipt.manifest.bytes, d100EnglishManifestBytes.length);
assert.equal(d100EnglishMirrorReceipt.manifest.sha256, sha256(d100EnglishManifestBytes));
assert.equal(d100EnglishMirrorReceipt.source.source_commit, 'e331b0add51a05adf32608c636d9331b773ccc12');  // 13 Dec 2026: release en-v1.0.1 (was 93dbf3b, en-v1.0.0)
assert.equal(d100EnglishMirrorReceipt.source.source_tree, 'c1da1f81ba431941aac59058d42673e40a5b389c');
assert.equal(d100EnglishMirrorReceipt.validation.links.external_runtime_dependencies, 0);
assert.equal(d100EnglishMirrorReceipt.invariants.local_render_dependencies_complete, true);
assert.equal(d100EnglishMirrorReceipt.invariants.semantic_body_rewritten, false);
for (const row of d100EnglishMirrorReceipt.scripts) {
  const scriptBytes = await readFile(resolve(root, row.path));
  assert.equal(scriptBytes.length, row.bytes, `${row.path}: byte receipt berbeda.`);
  assert.equal(sha256(scriptBytes), row.sha256, `${row.path}: hash receipt berbeda.`);
}
const d100EnglishLanding = await readFile(resolve(root, 'docs/en/index.html'), 'utf8');
assert.match(d100EnglishLanding, /program-matematika-indonesia\/en\/courses\/D100\/reader\//);
assert.match(d100EnglishLanding, /algebraic-geometry-bridge-id\/en\//);
const d100EnglishReadback = await readJson('docs/en/courses/D100/D100_ENGLISH_READER_PUBLIC_READBACK_V1.json');
assert.equal(d100EnglishReadback.schema, 'd100-english-reader-public-readback-v1');
assert.equal(d100EnglishReadback.status, 'pass');
assert.equal(d100EnglishReadback.authentication, 'anonymous');
assert.equal(d100EnglishReadback.deployment.commit, 'a241226a492c69af94fd4668a7016da25be935c8');
assert.equal(d100EnglishReadback.deployment.tree, 'e58481d10abcdb23cdd786d42d44de27b9480a40');
assert.equal(d100EnglishReadback.scope.files_checked, 478);
assert.equal(d100EnglishReadback.scope.exact_files, 478);
assert.equal(d100EnglishReadback.scope.failures, 0);
assert.equal(d100EnglishReadback.invariants.every_course_file_http_200, true);
assert.equal(d100EnglishReadback.invariants.every_course_file_byte_and_sha256_exact, true);
assert.equal(d100EnglishReadback.invariants.central_reader_is_primary_on_english_landing, true);
assert.equal(d100EnglishReadback.invariants.owner_host_is_retained_as_alternate, true);
assert.match(livePublicationsModule, /id-ID\/courses\/B95\//);
assert.match(livePublicationsModule, /id-ID\/courses\/D10\/reader\//);
assert.match(livePublicationsModule, /id-ID\/courses\/D120\/reader\//);
assert.match(livePublicationsModule, /kerja-matematika-yang-dapat-ditelusuri-id\//);
assert.doesNotMatch(livePublicationsModule, /(?:zenodo\.org\/records\/|zenodo\.)22261912/);
assert.doesNotMatch(livePublicationsModule, /(?:zenodo\.org\/records\/|zenodo\.)22161412/);
assert.doesNotMatch(livePublicationsModule, /(?:zenodo\.org\/records\/|zenodo\.)22184259/);
assert.match(livePublicationsModule, /PERSAMAAN_DIFERENSIAL_PARSIAL_DIONNE_ID_LENGKAP/);
assert.match(livePublicationsModule, /D40_COMPLETE_ID_20260831/);
assert.doesNotMatch(livePublicationsModule, /22164552/);
assert.doesNotMatch(livePublicationsModule, /(?:zenodo\.org\/records\/|zenodo\.)22543825/);
assert.doesNotMatch(livePublicationsModule, /(?:zenodo\.org\/records\/|zenodo\.)22161090/);
assert.doesNotMatch(livePublicationsModule, /(?:zenodo\.org\/records\/|zenodo\.)22164668/);
assert.doesNotMatch(livePublicationsModule, /(?:zenodo\.org\/records\/|zenodo\.)22236314/);
assert.doesNotMatch(livePublicationsModule, /(?:zenodo\.org\/records\/|zenodo\.)(?:22164136|22183943)/);
assert.doesNotMatch(livePublicationsModule, /(?:zenodo\.org\/records\/|zenodo\.)(?:22163372|22184443)/);
assert.match(livePublicationsModule, /clemens-snapp-workbook-u022/);
assert.match(b95Landing, /Statistika Berbasis Data/);
assert.match(b95Landing, /releases\/download\/r011-b039-2026\.09\.01\.2\//);  // record 22261912 deleted (410); its files are in this release
assert.match(b95Landing, /statistika-berbasis-data-id/);
assert.match(b95Landing, /462 halaman/);
assert.match(b95Landing, /GitHub \(edisi lengkap\)/);
assert.match(b95Landing, /berkas publiknya di GitHub telah dibaca kembali secara anonim/);
assert.match(b95Landing, /seluruh korpus yang dapat didistribusikan/i);
assert.doesNotMatch(b95Landing, /href="[^"]+\.(?:json|jsonl|csv)(?:[?#"])/i);

assert.match(livePublicationsModule, /id-ID\/courses\/D30\//);
assert.doesNotMatch(livePublicationsModule, /(?:zenodo\.org\/records\/|zenodo\.)22182655/);
assert.match(livePublicationsModule, /CHECKPOINT_38/);
assert.doesNotMatch(livePublicationsModule, /(?:zenodo\.org\/records\/|zenodo\.)22168033/);
assert.match(livePublicationsModule, /laboratorium komputasi 4\/4/);
assert.match(livePublicationsModule, /capstone D60/);
assert.doesNotMatch(livePublicationsModule, /(?:zenodo\.org\/records\/|zenodo\.)22076539/);
assert.match(d30Landing, /Probabilitas Teoretis-Ukuran dan Proses Stokastik/);
assert.match(d30Landing, /447 halaman/);
assert.match(d30Landing, /36\/36 masalah penguasaan/);
assert.match(d30Landing, /2 formulir asesmen/);
assert.match(d30Landing, /14 unit penguasaan/);
assert.match(d30Landing, /5 laboratorium/);
assert.match(d30Landing, /Mulai belajar — HTML/);
assert.match(d30Landing, /Unduh PDF 447 halaman/);
assert.match(d30Landing, /Unduh HTML luring \(3,0 MB\)/);
assert.match(d30Landing, /PROBABILITAS_TEORI_UKURAN_PROSES_STOKASTIK_ID_READER_CHECKPOINT_38\.zip/);
assert.doesNotMatch(d30Landing, /4 laboratorium publik|2 irisan laboratorium/);
assert.match(d30Landing, /releases\/download\/checkpoint-38-2026\.08\.31\//);  // record 22182655 deleted (410); its files are in this release
assert.match(d30Landing, /measure-theoretic-probability-stochastic-processes-id/);
assert.doesNotMatch(d30Landing, /href="[^"]+\.(?:json|jsonl|csv)(?:[?#"])/i);

await assertBaseOrCentralNavigationIdentity(
  {
    path: 'docs/id-ID/courses/C100/reader/index.html',
    ...c100RouteManifest.reader.hosted_html,
  },
  'C100 hosted reader identity',
);
assert.equal(c100ReaderStyleBytes.length, c100RouteManifest.reader.source_style.bytes);
assert.equal(sha256(c100ReaderStyleBytes), c100RouteManifest.reader.source_style.sha256);
assert.equal(c100SolutionBytes.length, c100RouteManifest.reader.solution_pdf.bytes);
assert.equal(sha256(c100SolutionBytes), c100RouteManifest.reader.solution_pdf.sha256);
assert.match(c100Landing, /Mulai membaca HTML/);
assert.doesNotMatch(c100Landing, /href="[^"]+\.(?:json|jsonl|csv)(?:[?#"])/i);

for (const unit of d20RouteManifest.units) {
  const wrapper = await readFile(resolve(root, `docs/id-ID/courses/D20/units/${unit.slug}/index.html`), 'utf8');
  assert.ok(wrapper.includes(`rel="canonical" href="${unit.central_url}"`), `${unit.id}: URL kanonis D20 tidak cocok.`);
  assert.ok(wrapper.includes(`href="${unit.native_html_url}"`), `${unit.id}: tautan pembaca D20 tidak cocok.`);
}
for (const unit of c100RouteManifest.units.filter(({ kind }) => kind === 'chapter')) {
  const chapter = unit.id.match(/\.ch(\d{2})$/)?.[1];
  if (!chapter) continue;
  const wrapper = await readFile(resolve(root, `docs/id-ID/courses/C100/units/bab-${chapter}/index.html`), 'utf8');
  assert.ok(wrapper.includes(`rel="canonical" href="${unit.central_url}"`), `${unit.id}: URL kanonis C100 tidak cocok.`);
  assert.ok(wrapper.includes(`reader/#${unit.id}`), `${unit.id}: fragmen pembaca C100 hilang.`);
}

const centralNavigation = await readJson('backend/authority/central-reader-navigation-v1.json');
assert.equal(centralNavigation.schema, 'central-reader-navigation-v1');
// Current admitted D80/D20 ledger surfaces and the B40 reader/download pages
// are already in the authority contract. These are document/root counts, not
// additional curriculum roles. The independent navigation validator checks
// every document and link, including the generic reader pages.
assert.equal(centralNavigation.summary.course_surface_roots, 42);
assert.equal(centralNavigation.summary.course_surface_html_documents, 130);
assert.equal(centralNavigation.summary.navigation_overlay_documents, 1883);
// 19 Nov 2026: +2 source-evidence views (registered earlier, pins not updated) and +93 hand-built companion and
// edition pages registered with their own programme links (companion-native-programme-links-v1).
assert.equal(centralNavigation.summary.classified_html_documents, 2027);
assert.equal(centralNavigation.summary.generic_html_documents, 157);
assert.equal(centralNavigation.course_surfaces.length,42);
assert.equal(centralNavigation.course_surfaces.reduce((n,r)=>n+r.documents.length,0),130);
for(const code of ['d80','d20']) {
  const surface=centralNavigation.course_surfaces.find(r=>r.root===`docs/backend/${code}/native-ledger`);
  assert.equal(surface.documents.length,2);
  assert.deepEqual(surface.documents.map(d=>d.locale).sort(),['en','id']);
  assert.ok(surface.documents.every(d=>d.course_ids.includes(code.toUpperCase())));
}
for(const locale of ['id','en'])assert.ok(centralNavigation.generic_surfaces.some(row=>
  row.document===`docs/${locale}/programme/index.html` && row.navigation_required===true && row.locale===locale));
const d60NativeSurface=centralNavigation.course_surfaces.find(r=>r.root==='docs/backend/d60/native-ledger');
assert.deepEqual(d60NativeSurface.documents,[
  {path:'ledger.html',locale:'id',course_ids:['D60'],contents_paths:['ledger-en.html'],related_course_surface_paths:['docs/backend/d60/D60.html','docs/backend/d60/D60-pengajar.html']},
  {path:'ledger-en.html',locale:'en',course_ids:['D60'],contents_paths:['ledger.html'],related_course_surface_paths:['docs/backend/d60/D60.en.html','docs/backend/d60/D60-pengajar.en.html']},
]);
for(const doc of centralNavigation.course_surfaces.find(r=>r.root==='docs/backend/d60').documents){
  const page=doc.locale==='en'?'ledger-en.html':'ledger.html';
  assert.ok(doc.related_course_surface_paths.includes('docs/backend/d60/native-ledger/'+page));
}
// D70 adds two metadata-replay guides and a bounded localization review,
// not three additional translated books or a full-native production claim.
const d70ReplaySurface=centralNavigation.course_surfaces.find(r=>r.root==='docs/backend/d70-replay');
assert.deepEqual(d70ReplaySurface.documents,[
  {path:'index.html',locale:'id',course_ids:['D70'],contents_paths:['index.en.html'],related_course_surface_paths:['docs/backend/d70/D70-pengajar.html']},
  {path:'index.en.html',locale:'en',course_ids:['D70'],contents_paths:['index.html'],related_course_surface_paths:['docs/backend/d70/D70-pengajar.html']},
  {path:'limitations-review.id.html',locale:'id',course_ids:['D70'],contents_paths:['index.html'],related_course_surface_paths:['docs/backend/d70/D70-pengajar.html','docs/backend/d70/D70.html']},
]);
const d70CentralSurface=centralNavigation.course_surfaces.find(r=>r.root==='docs/backend/d70');
assert.ok(d70CentralSurface.documents.find(r=>r.path==='D70.html').related_course_surface_paths.includes('docs/backend/d70-replay/limitations-review.id.html'));
for(const related of ['index.html','index.en.html','limitations-review.id.html'])
  assert.ok(d70CentralSurface.documents.find(r=>r.path==='D70-pengajar.html').related_course_surface_paths.includes('docs/backend/d70-replay/'+related));
// The two added pages expose native metadata, not new translated book bodies.
const a00LedgerSurface = centralNavigation.course_surfaces.find(row => row.root === 'docs/backend/a00');
assert.equal(a00LedgerSurface.documents.length, 6);
for (const [path, locale, learner, teacher, other] of [
  ['ledger.html', 'id', 'A00.html', 'A00-pengajar.html', 'ledger-en.html'],
  ['ledger-en.html', 'en', 'A00-en.html', 'A00-pengajar-en.html', 'ledger.html'],
]) {
  assert.deepEqual(a00LedgerSurface.documents.find(row => row.path === path),
    {path, locale, course_ids: ['A00'], contents_paths: [learner, teacher, other]});
  for (const parent of [learner, teacher]) {
    assert.ok(a00LedgerSurface.documents.find(row => row.path === parent).contents_paths.includes(path));
  }
}
const c130TeacherSurface=centralNavigation.course_surfaces.find(r=>r.root==='docs/backend/c130-teacher');
assert.deepEqual(c130TeacherSurface.documents,[
  {path:'C130.teacher.html',locale:'id',course_ids:['C130'],contents_paths:['C130.teacher.en.html'],related_course_surface_paths:['docs/backend/c130-native/ledger.html']},
  {path:'C130.teacher.en.html',locale:'en',course_ids:['C130'],contents_paths:['C130.teacher.html'],related_course_surface_paths:['docs/backend/c130-native/ledger.en.html']},
]);
const c130LedgerSurface=centralNavigation.course_surfaces.find(r=>r.root==='docs/backend/c130-native');
assert.deepEqual(c130LedgerSurface.documents,[
  {path:'ledger.html',locale:'id',course_ids:['C130'],contents_paths:['ledger.en.html'],related_course_surface_paths:['docs/backend/c130/C130.html','docs/backend/c130-teacher/C130.teacher.html']},
  {path:'ledger.en.html',locale:'en',course_ids:['C130'],contents_paths:['ledger.html'],related_course_surface_paths:['docs/backend/c130/C130.html','docs/backend/c130-teacher/C130.teacher.en.html']},
]);
assert.ok(centralNavigation.course_surfaces.find(r=>r.root==='docs/backend/c130').documents.find(r=>r.path==='C130.html').related_course_surface_paths.includes('docs/backend/c130-native/ledger.html'));
const openLogicTeacherSurface = centralNavigation.course_surfaces.find(row => row.root === 'docs/backend/openlogic-teacher');
assert.deepEqual(openLogicTeacherSurface.documents, [
  {path: 'C80.teacher.html', locale: 'id', course_ids: ['C80'], contents_paths: ['C80.teacher.en.html']},
  {path: 'C80.teacher.en.html', locale: 'en', course_ids: ['C80'], contents_paths: ['C80.teacher.html']},
]);
const judsonSurface = centralNavigation.course_surfaces.find(row => row.root === 'docs/backend/judson');
assert.deepEqual(judsonSurface.documents.map(row => row.path).sort(),
  ['C30','C40'].flatMap(role => [role+'.html',role+'.teacher.html',role+'.teacher.en.html']).sort());
for (const role of ['C30','C40']) {
  for (const [suffix, locale] of [['teacher.html','id'],['teacher.en.html','en']]) {
    const page = judsonSurface.documents.find(row => row.path === role+'.'+suffix);
    assert.equal(page.locale, locale);
    assert.deepEqual(page.course_ids, [role]);
    assert.ok(page.contents_paths.includes(role+'.html'));
    assert.ok(page.contents_paths.includes(role+(locale==='id'?'.teacher.en.html':'.teacher.html')));
  }
}
const clpSurface = centralNavigation.course_surfaces.find(row => row.root === 'docs/backend/clp');
assert.deepEqual(clpSurface.documents.map(row => row.path).sort(), [
  'B20.terms.html','B20.terms.en.html',
  'CLP.html', ...['B20','B30','B50','B60'].flatMap(role => [role+'.html',role+'.teacher.html',role+'.teacher.en.html']),
].sort());
for(const [suffix,locale] of [['','id'],['.en','en']]){
  const name=`B20.terms${suffix}.html`;
  const entry=clpSurface.documents.find(d=>d.path===name);
  assert.equal(entry.locale,locale);assert.deepEqual(entry.course_ids,['B20']);
  assert.ok(entry.contents_paths.includes(`B20.teacher${suffix}.html`));
  assert.ok(clpSurface.documents.find(d=>d.path===`B20.teacher${suffix}.html`).contents_paths.includes(name));
  const text=await readFile(resolve(root,'docs/backend/clp',name),'utf8');
  assert.ok(text.includes('clp1.term.absolute_maximum')&&text.includes('maksimum absolut'));
  assert.ok(text.includes('clp1.term.down')&&text.includes('cekung ke bawah'));
  assert.deepEqual(await readFile(resolve(root,'public/hub/backend/clp',name)),Buffer.from(text));
}
const clpTerms=await readJson('docs/backend/clp/B20.terms.validation.json');
assert.equal(clpTerms.terms,24);assert.equal(clpTerms.corrected_terms,3);
assert.equal(clpTerms.semantic_canon_review,false);assert.equal(clpTerms.book_modified,false);
for (const role of ['B20','B30','B50','B60']) {
  for (const [suffix, locale] of [['teacher.html','id'],['teacher.en.html','en']]) {
    const page = clpSurface.documents.find(row => row.path === role+'.'+suffix);
    assert.equal(page.locale, locale);
    assert.deepEqual(page.course_ids, [role]);
    assert.ok(page.contents_paths.includes(role+'.html'));
    assert.ok(page.contents_paths.includes(role+(locale==='id'?'.teacher.en.html':'.teacher.html')));
  }
}
for (const course of ['d20','d50','d60','d110']) {
  const surface=centralNavigation.course_surfaces.find(row=>row.root===`docs/backend/${course}`);
  assert.equal(surface.documents.length,4);
  assert.ok(surface.documents.every(row=>row.course_ids.includes(course.toUpperCase())));
}
const d50Reader=centralNavigation.readers.find(row=>row.course_id==='D50');
assert.equal(d50Reader.root,'docs/backend/d50/reader');
assert.equal(d50Reader.html_documents,1);
assert.deepEqual(d50Reader.related_course_surface_paths,['docs/backend/d50/index.html','docs/backend/d50/teacher.html']);
const b30Reader = centralNavigation.readers.find(row => row.course_id === 'B30' && row.locale === 'en');
assert.equal(b30Reader.root, 'docs/en/courses/B30/reader');
assert.equal(b30Reader.html_documents, 424);
assert.equal(b30Reader.standalone_reader_pages, 68);
assert.equal(b30Reader.embedded_fragment_paths.length, 356);
assert.equal(b30Reader.fragment_url_base_marker, 'b30-fragment-url-base');
const b30EnglishAdmission = await readJson('docs/en/courses/B30/B30_ORIGINAL_ENGLISH_ADMISSION_V1.json');
assert.equal(b30EnglishAdmission.translation_performed, false);
assert.deepEqual(b30EnglishAdmission.coverage, {chapter:3, section:48, exercise:737, hint:721, answer:737, solution:737, proof:31, theorem:46, definition:35, example:253});
assert.equal(b30EnglishAdmission.source_revision, 'd84ac1a86f71a7cac4946c53df9ed19e32a8c28e');
assert.equal(b30EnglishAdmission.source_unit_routes, 53501);
const b20Reader = centralNavigation.readers.find(row => row.course_id === 'B20' && row.locale === 'en');
assert.equal(b20Reader.root, 'docs/en/courses/B20/reader');
assert.equal(b20Reader.html_documents, 406);
assert.equal(b20Reader.standalone_reader_pages, 83);
assert.equal(b20Reader.embedded_fragment_paths.length, 323);
const b20EnglishAdmission = await readJson('docs/en/courses/B20/B20_ORIGINAL_ENGLISH_ADMISSION_V1.json');
assert.equal(b20EnglishAdmission.translation_performed, false);
assert.deepEqual(b20EnglishAdmission.coverage, {chapter:5, section:62, exercise:695, hint:620, answer:695, solution:695, proof:15, theorem:41, definition:43, example:208});
assert.equal(b20EnglishAdmission.source_revision, '9f0295936d395bec68dab7915057135a2c7f0414');
assert.equal(b20EnglishAdmission.source_unit_routes, 45821);
const b10Reader = centralNavigation.readers.find(row => row.course_id === 'B10' && row.locale === 'en');
assert.equal(b10Reader.root, 'docs/en/courses/B10/reader');
assert.equal(b10Reader.html_documents, 553);
assert.equal(b10Reader.standalone_reader_pages, 83);
assert.equal(b10Reader.embedded_fragment_paths.length, 470);
const b10EnglishAdmission = await readJson('docs/en/courses/B10/B10_ORIGINAL_ENGLISH_ADMISSION_V1.json');
assert.equal(b10EnglishAdmission.translation_performed, false);
assert.equal(b10EnglishAdmission.coverage.selected_exercises, 768);
assert.equal(b10EnglishAdmission.coverage.source_provided_solutions, 520);
assert.equal(b10EnglishAdmission.source_revision, '82336dc87d77c3f18d2cdbc8ec1e74eb3ba38799');
assert.deepEqual(Object.fromEntries(centralNavigation.course_surfaces.find(({root: surfaceRoot}) => surfaceRoot === 'docs/backend/a10')
  .documents.map(({path, locale}) => [path, locale])), {
  'A10.html': 'id', 'A10-en.html': 'en', 'A10-pengajar.html': 'id', 'A10-pengajar-en.html': 'en',
});
assert.equal(centralNavigation.readers.find(row => row.course_id === 'A30' && row.locale === 'en').root,
  'docs/en/courses/A30/reader');
assert.equal(centralNavigation.readers.find(row => row.course_id === 'A30' && row.locale === 'en').html_documents, 89);
const a30EnglishAdmission = await readJson('docs/en/courses/A30/A30_ORIGINAL_ENGLISH_ADMISSION_V1.json');
assert.equal(a30EnglishAdmission.module_count, 87);
assert.equal(a30EnglishAdmission.native_ids, 46359);
assert.equal(a30EnglishAdmission.assets, 1873);
assert.equal(a30EnglishAdmission.translation_performed, false);
assert.equal(centralNavigation.readers.find(row => row.course_id === 'A10').root,
  'docs/id-ID/courses/A10/reader');
assert.deepEqual(
  centralNavigation.course_surfaces.find(({root: surfaceRoot}) => surfaceRoot === 'docs/backend/d30'),
  {
    root: 'docs/backend/d30',
    locale: 'id',
    state: 'current-course-capability',
    documents: [
      {path: 'D30.html', course_ids: ['D30'], contents_paths: ['D30-pengajar.html']},
      {path: 'D30-pengajar.html', course_ids: ['D30'], contents_paths: ['D30.html']},
    ],
  },
);
const docsRoot = resolve(root, 'docs');
const collectHtml = async (directory, exclusions = [], current = directory) => {
  const excluded = exclusions.map((value) => resolve(directory, ...value.split('/')));
  const rows = [];
  for (const entry of await readdir(current, { withFileTypes: true })) {
    const path = resolve(current, entry.name);
    if (excluded.some((item) => path === item || path.startsWith(`${item}${sep}`))) continue;
    if (entry.isDirectory()) rows.push(...await collectHtml(directory, exclusions, path));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.html')) rows.push(path);
  }
  return rows;
};
const allDocsHtml = await collectHtml(docsRoot);
assert.equal(allDocsHtml.length, centralNavigation.summary.classified_html_documents, 'Penutupan HTML docs berubah dari kontrak navigasi.');
for (const path of allDocsHtml) {
  const logical = relative(docsRoot, path).split(sep).join('/');
  await assertMirrorOrCentralNavigationIdentity(
    `public/hub/${logical}`,
    `docs/${logical}`,
    `${logical}: HTML Sites berbeda dari docs`,
  );
}

const blankTargets = [...html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)].map(([tag]) => tag);
for (const tag of blankTargets) assert.match(tag, /rel="[^"]*noreferrer[^"]*"/);

console.log(JSON.stringify({
  status: 'pass',
  version: program.version,
  zenodo: program.zenodo,
  courses: courses.length,
  selected: selectedIds.length,
  unresolved: unresolvedIds.length,
  publishedCanonRoles: publishedIds.length,
  effectivePublishedRoles: effectivePublishedCourses.length,
  effectiveEditionReleaseRecords: editionReleaseRecords.size,
  liveOverlayRows: Object.keys(liveCoursePublications).length,
  completedPublicCourseRoles: publishedIds.length,
  completedPublicRecords: program.completedPublicRecordDois.length,
  publishedHtmlReaders: publishedHtmlReaderIds.length,
  effectiveHtmlLearnerEntries: learnerDelivery.summary.online_html_available,
  verifiedPortableHtmlPackages: learnerDelivery.summary.verified_portable_html,
  verifiedEpubPackages: learnerDelivery.summary.verified_epub,
  learnerToolCourses: learnerTools.courses.length,
  learnerTools: learnerToolsRows.reduce((sum, row) => sum + row.tools.length, 0),
  a00Assessments: a00AssessmentMap.counts.assessments,
  a00ResolvedAnchors: a00AnchorAudit.counts.matched_exactly_once,
  staticNoJsCourseEntries: staticCourseIds.length,
  shellRawBytes,
  shellGzipBytes,
  prerequisiteEdges: prerequisiteEdgeCount,
  federationV2Records: federationManifest.record_count,
  locallyVerifiedAdapterFiles,
  releasedArchiveReferences,
  publicReadbackOverlays: authority.public_readback_overlays.length,
  topics: topics.length,
  levelCounts: Object.fromEntries([...new Set(courses.map(({ level }) => level))].map((level) => [level, courses.filter((course) => course.level === level).length])),
}, null, 2));
