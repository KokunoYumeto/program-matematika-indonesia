import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { courses as authorityCourses } from '../docs/courses.js';
import { materializeLiveCourses } from '../docs/live-course-publications.js';
import {loadClp1Evidence,validateClp1Evidence} from './clp1-navigation-evidence-v1.mjs';
import {loadC120Delivery,validateC120DeliveryOverride} from './c120-delivery-evidence-v1.mjs';
import {loadD100IndonesianEvidence,validateD100TranslationClaims,d100TranslationVerification} from './d100-indonesian-evidence-v1.mjs';
import {validateLocalEvidenceIdentities} from './local-evidence-identities-v1.mjs';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const clp1Evidence=await loadClp1Evidence(project);
validateClp1Evidence(clp1Evidence.data,clp1Evidence.bytes,
  JSON.parse(await readFile(resolve(project,'docs/backend/clp/teacher-validation.json'))),
  JSON.parse(await readFile(resolve(project,'backend/course-capsule-v1/adapters/clp-teacher-v1/tests.json'))));
const valueOf = (name, fallback = null) => process.argv.find((value) => value.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const resolveArgument = (value) => isAbsolute(value) ? value : resolve(project, value);
const outputRoot = resolveArgument(valueOf('output-root', 'backend/course-capsule-v1'));
const peerRootValue = valueOf('peer-output-root');
const peerRoot = peerRootValue ? resolveArgument(peerRootValue) : null;
assert.ok(peerRoot, '--peer-output-root is required; a single build cannot certify deterministic replay.');
assert.notEqual(resolve(peerRoot), resolve(outputRoot), 'Peer replay root must be distinct from the output root.');
const paths = {
  schema: resolve(project, 'schemas/course-capsule-v1/course-capsule-v1.schema.json'),
  designPolicySchema: resolve(project, 'schemas/course-capsule-v1/backend-design-policy-v1.schema.json'),
  publicBaselineSchema: resolve(project, 'schemas/course-capsule-v1/public-baseline-v1.schema.json'),
  terminologyPolicySchema: resolve(project, 'schemas/course-capsule-v1/v2/canonical-terminology-register-policy-v1.schema.json'),
  terminologyConceptSchema: resolve(project, 'schemas/course-capsule-v1/v2/terminology-concept-record-v1.schema.json'),
  designPolicy: resolve(project, 'backend/course-capsule-v1/authority/backend-design-policy-v1.json'),
  publicBaseline: resolve(project, 'backend/course-capsule-v1/authority/public-baseline-v0.62.12.json'),
  terminologyPolicy: resolve(project, 'backend/course-capsule-v1/authority/terminology-policy-v1/canonical-register-policy.json'),
  d40Readback: resolve(project, 'backend/course-capsule-v1/validation/D40_O010_INDEPENDENT_ANONYMOUS_READBACK.json'),
  overrides: resolve(project, 'backend/course-capsule-v1/authority/integration-overrides-v1.json'),
  nativePackages: resolve(project, 'backend/course-capsule-v1/authority/native-package-references-v1.json'),
  learnerDelivery: resolve(project, 'backend/authority/learner-delivery-v1.json'),
  learnerTools: resolve(project, 'backend/authority/learner-tools-v1.json'),
  jsonl: resolve(outputRoot, 'generated/course-capsules.jsonl'),
  json: resolve(outputRoot, 'generated/course-capsules.json'),
  manifest: resolve(outputRoot, 'generated/manifest.json'),
  receipt: resolve(outputRoot, 'validation/VALIDATION_RECEIPT.json'),
};
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const identity = (path, bytes) => ({ path, bytes: bytes.length, sha256: sha256(bytes) });
const sortValue = (value) => {
  if (Array.isArray(value)) return value.map(sortValue);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map((key) => [key, sortValue(value[key])]));
  return value;
};
const canonicalLine = (value) => JSON.stringify(sortValue(value));
const canonicalJson = (value) => `${JSON.stringify(sortValue(value), null, 2)}\n`;
const courseSort = (left, right) => left.id.localeCompare(right.id, 'en', { numeric: true });
const statusValues = new Set(['verified', 'legacy_verified', 'available_unverified', 'in_progress', 'not_yet_produced', 'not_applicable', 'unknown']);
const layerNames = ['curriculum', 'translation', 'production', 'learner', 'educator', 'federation', 'interoperability'];

const [schemaBytes, designPolicySchemaBytes, publicBaselineSchemaBytes, terminologyPolicySchemaBytes, terminologyConceptSchemaBytes, designPolicyBytes, publicBaselineBytes, terminologyPolicyBytes, d40ReadbackBytes, overrideBytes, learnerToolsBytes, jsonlBytes, jsonBytes, manifestBytes] = await Promise.all([
  readFile(paths.schema),
  readFile(paths.designPolicySchema),
  readFile(paths.publicBaselineSchema),
  readFile(paths.terminologyPolicySchema),
  readFile(paths.terminologyConceptSchema),
  readFile(paths.designPolicy),
  readFile(paths.publicBaseline),
  readFile(paths.terminologyPolicy),
  readFile(paths.d40Readback),
  readFile(paths.overrides),
  readFile(paths.learnerTools),
  readFile(paths.jsonl),
  readFile(paths.json),
  readFile(paths.manifest),
]);
const overrides = JSON.parse(overrideBytes.toString('utf8'));
const designPolicy = JSON.parse(designPolicyBytes.toString('utf8'));
const publicBaseline = JSON.parse(publicBaselineBytes.toString('utf8'));
const terminologyPolicy = JSON.parse(terminologyPolicyBytes.toString('utf8'));
const d40Readback = JSON.parse(d40ReadbackBytes.toString('utf8'));
const learnerTools = JSON.parse(learnerToolsBytes.toString('utf8'));
const learnerDelivery = JSON.parse(await readFile(paths.learnerDelivery, 'utf8'));
const deliveryById = Object.fromEntries(learnerDelivery.courses.map((row) => [row.course_id, row]));
if (deliveryById.C120.primary.status === 'verified') {
  validateC120DeliveryOverride(deliveryById.C120, await loadC120Delivery(project));
}
assert.equal(Object.keys(deliveryById).length, 40, 'Learner delivery must contain forty unique courses.');
const nativePackages = JSON.parse(await readFile(paths.nativePackages, 'utf8'));
const nativePackageEvidence = await readFile(resolve(project, 'backend/course-capsule-v1/validation', nativePackages.evidence.name));
assert.equal(nativePackageEvidence.length, nativePackages.evidence.bytes, 'Native package evidence byte drift.');
assert.equal(sha256(nativePackageEvidence), nativePackages.evidence.sha256, 'Native package evidence hash drift.');
const packageAddendum = JSON.parse(nativePackageEvidence);
const restoredReleaseReadback = JSON.parse(await readFile(resolve(project, 'backend/authority/restored-github-releases-readback-20261119.json'), 'utf8'));
const pointer = (value, path) => path.split('/').slice(1).reduce((at, key) => at?.[key.replaceAll('~1', '/').replaceAll('~0', '~')], value);
// A claim keeps the recorded evidence location, or moves to a new public location only with a
// recorded byte-and-hash check against that same evidence, or (former record removed and no public
// copy) carries no location at all.
function assertClaimLocation(operation, evidenceForm, evidenceUrl, fact) {
  const claimed = operation.expected_component.url;
  if (operation.hosting_state === 'former_public_record_removed_privacy_repaired_successor_public') {
    // The evidenced bytes named a local profile folder; the public successor replaces that folder name and changes
    // nothing else. The component points at the successor with the successor's own identity; the operation keeps
    // the evidenced identity (artifact_sha256), so the claim is never moved onto bytes it does not describe.
    const successor = operation.privacy_repaired_successor;
    const files = restoredReleaseReadback.releases.flatMap((release) => release.files);
    const readback = files.find((file) => file.url === successor?.url);
    assert.ok(readback, 'Privacy-repaired successor lacks an anonymous readback.');
    assert.equal(successor.bytes, readback.bytes, 'Privacy-repaired successor size differs from its readback.');
    assert.equal(successor.sha256, readback.sha256, 'Privacy-repaired successor hash differs from its readback.');
    assert.notEqual(successor.sha256, fact.sha256, 'Privacy-repaired successor cannot carry the evidenced identity.');
    const record = files.find((file) => file.url === successor.repair_record_url);
    assert.ok(record && record.sha256 === successor.repair_record_sha256, 'Privacy-repaired successor lacks its repair record.');
    assert.equal(claimed, successor.url, 'Privacy-repaired component must point at its successor.');
    assert.equal(operation.expected_component.sha256, successor.sha256, 'Privacy-repaired component must carry the successor identity.');
    assert.equal(operation.expected_component.access, 'public');
    return 'successor';
  }
  if (claimed && claimed.startsWith('https://zenodo.org/')) {
    assert.equal(evidenceUrl, evidenceForm(claimed), 'Native package claim/evidence URL mismatch.');
    return 'evidence';
  }
  if (claimed) {
    const check = operation.current_location_check;
    assert.ok(check && check.url === claimed, 'Native package moved location lacks a recorded check.');
    assert.equal(check.sha256, fact.sha256, 'Native package moved location hash differs from its evidence.');
    assert.equal(check.bytes, fact.bytes, 'Native package moved location size differs from its evidence.');
    return 'moved';
  }
  assert.equal(operation.hosting_state, 'former_public_record_removed_no_public_copy', 'Native package without location lacks its hosting state.');
  assert.equal(operation.expected_component.access, 'unknown', 'Native package without location claims access.');
  return 'absent';
}
for (const operation of nativePackages.operations) {
  let fact;
  if (operation.evidence_file) {
    const bytes = await readFile(resolve(project, 'backend/course-capsule-v1/validation', operation.evidence_file));
    assert.equal(bytes.length, operation.evidence_bytes, 'Native package extra evidence byte drift.');
    assert.equal(sha256(bytes), operation.evidence_sha256, 'Native package extra evidence hash drift.');
    fact = pointer(JSON.parse(bytes), operation.evidence_package_pointer);
    assert.ok(fact, 'Native package evidence pointer missing.');
    assert.ok(new URL(fact.url).origin === 'https://zenodo.org', 'Native package evidence origin differs.');
    const location = assertClaimLocation(operation, (url) => {
      const parsed = new URL(url);
      return parsed.origin + '/api' + parsed.pathname + '/content';
    }, fact.url, fact);
    if (location !== 'successor') assert.equal(fact.sha256, operation.expected_component.sha256, 'Native package claim/evidence hash mismatch.');
    assert.equal(fact.bytes, operation.artifact_bytes, 'Native package claim/evidence byte mismatch.');
  } else {
    fact = pointer(packageAddendum, operation.evidence_addendum_pointer);
    assert.ok(fact, 'Native package evidence pointer missing.');
    assert.equal(fact.role, operation.artifact_role, 'Native package evidence role mismatch.');
    const location = assertClaimLocation(operation, (url) => url, fact.public_record_file_url, fact);
    if (location !== 'successor') assert.equal(fact.sha256, operation.expected_component.sha256, 'Native package claim/evidence hash mismatch.');
    assert.equal(fact.bytes, operation.artifact_bytes, 'Native package claim/evidence byte mismatch.');
  }
  assert.equal(fact.sha256, operation.artifact_sha256, 'Native package artifact/evidence hash mismatch.');
}
const normalizedStatus = (status) => ({ absent: 'not_yet_produced', verified: 'verified', available_unverified: 'available_unverified', not_yet_produced: 'not_yet_produced', not_applicable: 'not_applicable', in_progress: 'in_progress', unknown: 'unknown' }[status] ?? 'unknown');
const clean = (value) => Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined && item !== null));
const manifest = JSON.parse(manifestBytes.toString('utf8'));
assert.equal(learnerTools.schema_id, 'interlanguage/program-matematika-indonesia/learner-tools/v1');
assert.equal(learnerTools.schema_version, '1.0.0');
assert.equal(new Set(learnerTools.courses.map(({ course_id }) => course_id)).size, learnerTools.courses.length, 'Learner-tool authority contains duplicate course IDs.');
const authorityToolsByCourse = Object.fromEntries(learnerTools.courses.map(({ course_id, tools }) => [course_id, structuredClone(tools)]));
for (const [courseId, tools] of Object.entries(overrides.learner_tools ?? {}).sort(([left], [right]) => left.localeCompare(right))) {
  authorityToolsByCourse[courseId] ??= [];
  authorityToolsByCourse[courseId].push(...structuredClone(tools));
  authorityToolsByCourse[courseId].sort((left, right) => left.tool_id.localeCompare(right.tool_id));
}
const authorityToolIds = Object.values(authorityToolsByCourse).flatMap((tools) => tools.map(({ tool_id }) => tool_id));
assert.equal(new Set(authorityToolIds).size, authorityToolIds.length, 'Learner-tool authority contains duplicate tool IDs.');
const text = jsonlBytes.toString('utf8');
assert.ok(text.endsWith('\n'), 'JSONL must end with LF.');
const lines = text.trimEnd().split('\n');
assert.equal(text, `${lines.join('\n')}\n`, 'JSONL must contain exactly one terminal LF and no trailing whitespace.');
const capsules = lines.map((line, index) => {
  const capsule = JSON.parse(line);
  assert.equal(line, canonicalLine(capsule), `Line ${index + 1} is not canonical JSON.`);
  return capsule;
});
assert.equal(jsonBytes.toString('utf8'), canonicalJson(capsules), 'JSON projection is not the canonical capsule array.');
assert.deepEqual(JSON.parse(jsonBytes.toString('utf8')), capsules, 'JSON projection differs from canonical JSONL.');

const pythonValidation = String.raw`
import json, sys
from jsonschema import Draft202012Validator, FormatChecker
schema_path, jsonl_path = sys.argv[1], sys.argv[2]
with open(schema_path, encoding='utf-8') as handle:
    schema = json.load(handle)
Draft202012Validator.check_schema(schema)
validator = Draft202012Validator(schema, format_checker=FormatChecker())
errors = []
with open(jsonl_path, encoding='utf-8') as handle:
    for line_number, line in enumerate(handle, 1):
        if not line.strip():
            continue
        value = json.loads(line)
        for error in validator.iter_errors(value):
            errors.append({'line': line_number, 'path': list(error.absolute_path), 'message': error.message})
if errors:
    print(json.dumps(errors[:50], ensure_ascii=False, indent=2))
    raise SystemExit(1)
print(json.dumps({'status': 'pass', 'instances': line_number}, sort_keys=True))
`;
const schemaRun = spawnSync('python', ['-B', '-c', pythonValidation, paths.schema, paths.jsonl], { encoding: 'utf8' });
assert.equal(schemaRun.status, 0, `JSON Schema validation failed:\n${schemaRun.stdout}\n${schemaRun.stderr}`);

const documentValidation = String.raw`
import json, sys
from jsonschema import Draft202012Validator, FormatChecker
schema_path, document_path = sys.argv[1], sys.argv[2]
with open(schema_path, encoding='utf-8') as handle:
    schema = json.load(handle)
with open(document_path, encoding='utf-8') as handle:
    document = json.load(handle)
Draft202012Validator.check_schema(schema)
validator = Draft202012Validator(schema, format_checker=FormatChecker())
errors = list(validator.iter_errors(document))
if errors:
    print(json.dumps([{'path': list(error.absolute_path), 'message': error.message} for error in errors[:50]], ensure_ascii=False, indent=2))
    raise SystemExit(1)
print(json.dumps({'status': 'pass', 'document': document_path}, sort_keys=True))
`;
for (const [schemaPath, documentPath, label] of [
  [paths.designPolicySchema, paths.designPolicy, 'backend design policy'],
  [paths.publicBaselineSchema, paths.publicBaseline, 'public baseline'],
  [paths.terminologyPolicySchema, paths.terminologyPolicy, 'canonical terminology and register policy'],
]) {
  const run = spawnSync('python', ['-B', '-c', documentValidation, schemaPath, documentPath], { encoding: 'utf8' });
  assert.equal(run.status, 0, `${label} schema validation failed:\n${run.stdout}\n${run.stderr}`);
}
const schemaOnlyValidation = String.raw`
import json, sys
from jsonschema import Draft202012Validator
with open(sys.argv[1], encoding='utf-8') as handle:
    schema = json.load(handle)
Draft202012Validator.check_schema(schema)
print(json.dumps({'status': 'pass', 'schema': sys.argv[1]}, sort_keys=True))
`;
const terminologyConceptSchemaRun = spawnSync('python', ['-B', '-c', schemaOnlyValidation, paths.terminologyConceptSchema], { encoding: 'utf8' });
assert.equal(terminologyConceptSchemaRun.status, 0, `Terminology concept-record schema validation failed:\n${terminologyConceptSchemaRun.stdout}\n${terminologyConceptSchemaRun.stderr}`);

assert.equal(designPolicy.profile, 'thin_format_neutral_zero_copy');
assert.deepEqual(designPolicy.required_layers, layerNames);
assert.equal(designPolicy.authority.course_native_authoritative, true);
assert.equal(designPolicy.authority.capsule_additive, true);
assert.equal(designPolicy.authority.native_identity_preserved, true);
assert.equal(designPolicy.authority.full_corpus_copied_into_capsule, false);
assert.equal(designPolicy.exchange.canonical_capsule_format, 'application/x-ndjson');
assert.equal(designPolicy.exchange.course_native_formats_constrained, false);
assert.deepEqual(designPolicy.adapters.optional, ['myst', 'quarto', 'xliff']);
assert.equal(designPolicy.adapters.absence_blocks_release, false);
assert.equal(designPolicy.render_targets.length, 4);
assert.equal(designPolicy.evidence.length, 2);
assert.equal(publicBaseline.repository.commit, '15d37eea2f84ea7c4e856e81af0c4411828713b4');
assert.equal(publicBaseline.release.tag, 'v0.62.12');
assert.equal(publicBaseline.release.asset_count, 100);
assert.equal(publicBaseline.zenodo.record_id, 22182000);
assert.equal(publicBaseline.zenodo.access, 'open');
assert.equal(publicBaseline.zenodo.file_count, 100);
assert.equal(publicBaseline.zenodo.payload_bytes, 131739644);
assert.equal(publicBaseline.artifacts.length, 5);
assert.equal(terminologyPolicy.schema_id, 'interlanguage/program-matematika-indonesia-canonical-terminology-register-policy/v1');
assert.equal(terminologyPolicy.decision_procedure.length, 9);
assert.deepEqual(terminologyPolicy.decision_procedure.map(({ sequence }) => sequence), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
assert.equal(terminologyPolicy.termbase_contract.schema_id, 'interlanguage/program-matematika-indonesia-terminology-concept/v1');
assert.equal(terminologyPolicy.probability_family_audit.status, 'evidence_required');
assert.equal(terminologyPolicy.probability_family_audit.automatic_replacement_allowed, false);
assert.equal(terminologyPolicy.probability_family_audit.concepts.length, 9);
assert.equal(terminologyPolicy.probability_family_audit.concepts.every(({ decision_state }) => decision_state === 'evidence_required'), true);
const expectedDesignPolicyRef = {
  profile: 'thin_format_neutral_zero_copy',
  course_native_authoritative: true,
  capsule_additive: true,
  native_identity_preserved: true,
  content_copied_into_capsule: false,
  canonical_capsule_format: 'application/x-ndjson',
  optional_adapters: ['myst', 'quarto', 'xliff'],
  adapter_absence_blocks_release: false,
  policy: {
    locator: 'https://kokunoyumeto.github.io/program-matematika-indonesia/data/course-capsule-v1/backend-design-policy-v1.json',
    bytes: designPolicyBytes.length,
    sha256: sha256(designPolicyBytes),
  },
  public_baseline: {
    locator: 'https://kokunoyumeto.github.io/program-matematika-indonesia/data/course-capsule-v1/public-baseline-v0.62.12.json',
    bytes: publicBaselineBytes.length,
    sha256: sha256(publicBaselineBytes),
  },
};

assert.equal(capsules.length, 40, 'Exactly forty course capsules required.');
assert.equal(new Set(capsules.map(({ course_id }) => course_id)).size, 40, 'Course IDs must be unique.');
const sortedIds = capsules.map(({ course_id }) => course_id).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
assert.deepEqual(capsules.map(({ course_id }) => course_id), sortedIds, 'Capsules must be course-sorted.');

const effective = materializeLiveCourses(authorityCourses)
  .map((course) => {
    const truth = overrides.course_truth[course.id];
    if (!truth) return structuredClone(course);
    const { publication_evidence: _publicationEvidence, ...fields } = truth;
    return { ...structuredClone(course), ...fields };
  })
  .sort(courseSort);
assert.deepEqual(capsules.map(({ course_id }) => course_id), effective.map(({ id }) => id));

const byId = Object.fromEntries(capsules.map((capsule) => [capsule.course_id, capsule]));
for (const courseId of Object.keys(authorityToolsByCourse)) assert.ok(byId[courseId], `Learner-tool authority refers to unknown course ${courseId}.`);
for (const [index, capsule] of capsules.entries()) {
  const source = effective[index];
  assert.equal(capsule.course.title, source.title);
  assert.equal(capsule.course.state, source.state);
  assert.equal(capsule.course.level, source.level);
  assert.equal(capsule.course.topic, source.topic);
  assert.equal(capsule.course.purpose, source.purpose);
  assert.equal(capsule.course.outcome, source.outcome);
  assert.deepEqual(capsule.course.prerequisites, source.prerequisites);
  assert.equal(capsule.learner_directed, true);
  assert.deepEqual(Object.keys(capsule.layers).sort(), [...layerNames].sort());
  assert.ok(Object.values(capsule.open_access_policy).every((value) => value === true), `${capsule.course_id}: open policy must be all true.`);
  assert.equal(capsule.layers.curriculum.course_identity, capsule.course_id);
  assert.equal(capsule.layers.curriculum.route_id, `route:${capsule.course_id}`);
  assert.deepEqual(capsule.layers.curriculum.prerequisites, capsule.course.prerequisites);
  assert.deepEqual(capsule.layers.curriculum.outcomes, [capsule.course.outcome]);
  assert.equal(capsule.layers.production.repository, capsule.course_native.repository);
  assert.equal(capsule.layers.production.zenodo, capsule.course_native.zenodo);
  assert.equal(capsule.layers.production.edition, capsule.course_native.edition);
  assert.equal(capsule.layers.educator.shared_identity_scope, 'learner_and_educator_views_share_course_unit_concept_exercise_ids');
  const educator = capsule.layers.educator;
  for (const expected of overrides.educator_evidence[capsule.course_id]?.resources ?? []) {
    const matches = educator.resources.filter(row=>row.id===expected.id);
    assert.equal(matches.length,1,`${capsule.course_id}: missing/duplicate educator resource.`);
    assert.deepEqual(matches[0],expected,`${capsule.course_id}: educator resource evidence drift.`);
  }
  const declaredEducatorStatus = overrides.educator_evidence[capsule.course_id]?.status;
  const expectedEducatorStatus = declaredEducatorStatus
    ?? (educator.features.length || educator.resources.length ? 'available_unverified' : 'unknown');
  assert.equal(educator.status, expectedEducatorStatus, `${capsule.course_id}: educator status must preserve authority or honest indexing uncertainty.`);
  const adapter = overrides.semantic_adapters[capsule.course_id];
  const nativeClaims = overrides.native_capabilities?.[capsule.course_id] ?? {};
  for (const [key, actual] of Object.entries({
    unit_identity: capsule.layers.curriculum.unit_identity_status,
    translation_ledger: capsule.layers.translation.ledger_status,
    terminology: capsule.layers.translation.terminology_status,
    translation_rights: capsule.layers.translation.rights_status,
    corrections: capsule.layers.translation.corrections_status,
    build: capsule.layers.production.build_status,
    deterministic_replay: capsule.layers.production.deterministic_replay_status,
    educator_unit_alignment: educator.unit_alignment_status,
  })) {
    const claim = nativeClaims[key];
    if (claim) assert.ok(statusValues.has(claim.status), `${capsule.course_id}/${key}: invalid native capability status.`);
    assert.equal(actual, claim?.status ?? 'unknown', `${capsule.course_id}/${key}: native status needs capability-specific evidence, not adapter status.`);
    if (actual !== 'unknown') assert.ok(claim.evidence?.length, `${capsule.course_id}/${key}: native evidence is missing.`);
    for (const evidence of claim?.evidence ?? []) assert.ok(capsule.evidence.some((entry) => canonicalLine(entry) === canonicalLine(evidence)), `${capsule.course_id}/${key}: native evidence not exposed.`);
  }
  assert.equal(educator.unlisted_features_status, 'unknown', `${capsule.course_id}: unlisted educator features must remain unknown.`);
  const declaredDelivery = deliveryById[capsule.course_id];
  const expectedDelivery = Object.fromEntries(['primary', 'online_html', 'pdf', 'epub', 'portable_html'].map((key) => {
    const resource = declaredDelivery[key];
    return [key, resource ? clean({ ...structuredClone(resource), status: normalizedStatus(resource.status) }) : { status: 'not_yet_produced' }];
  }));
  const publication = overrides.course_truth[capsule.course_id];
  if (publication?.publication_evidence) {
    const pdf = { status: 'verified', format: 'application/pdf', url: publication.edition, bytes: publication.publication_evidence.bytes, sha256: publication.publication_evidence.sha256, scope: 'whole_course', evidence: clean(structuredClone(publication.publication_evidence)) };
    if (expectedDelivery.primary.status !== 'verified') expectedDelivery.primary = structuredClone(pdf);
    expectedDelivery.pdf = pdf;
  }
  for (const [key, expected] of Object.entries(expectedDelivery)) assert.deepEqual(capsule.layers.learner[key], expected, `${capsule.course_id}/${key}: learner delivery authority drift.`);
  const deliveryStates = Object.values(expectedDelivery).map((entry) => entry.status);
  const aggregateDelivery = deliveryStates.includes('verified') ? 'verified' : deliveryStates.includes('available_unverified') ? 'available_unverified' : capsule.course.state === 'production' ? 'in_progress' : 'not_yet_produced';
  assert.equal(capsule.layers.learner.status, aggregateDelivery, `${capsule.course_id}: aggregate learner authority drift.`);
  assert.deepEqual(capsule.layers.learner.capabilities, Object.fromEntries(Object.entries(declaredDelivery.capabilities).map(([key, value]) => [key, normalizedStatus(value.status)])), `${capsule.course_id}: learner capability authority drift.`);
  assert.equal(capsule.layers.federation.zero_copy, true);
  assert.equal(capsule.layers.interoperability.status, 'verified');
  assert.equal(capsule.layers.interoperability.native_identity_preserved, true);
  assert.deepEqual(capsule.layers.interoperability.design_policy, expectedDesignPolicyRef, `${capsule.course_id}: design-policy binding drift.`);
  assert.deepEqual(capsule.layers.learner.tools, authorityToolsByCourse[capsule.course_id] ?? [], `${capsule.course_id}: learner tools drift from authority.`);
  for (const tool of capsule.layers.learner.tools) {
    assert.equal(tool.machine_data_is_learner_destination, false, `${capsule.course_id}/${tool.tool_id}: machine JSON cannot be the learner destination.`);
    assert.doesNotMatch(tool.href, /\.json(?:$|[?#])/i, `${capsule.course_id}/${tool.tool_id}: learner destination cannot be raw JSON.`);
    assert.match(tool.href, /(?:\/|\.html)$/, `${capsule.course_id}/${tool.tool_id}: learner route must be directory- or HTML-addressable.`);
    for (const [kind, fact] of Object.entries({ page: tool.page, resource: tool.resource, evidence: tool.evidence })) {
      const bytes = await readFile(resolve(project, fact.path));
      assert.equal(bytes.length, fact.bytes, `${capsule.course_id}/${tool.tool_id}/${kind}: byte-count drift.`);
      assert.equal(sha256(bytes), fact.sha256, `${capsule.course_id}/${tool.tool_id}/${kind}: SHA-256 drift.`);
    }
  }
  for (const layer of layerNames) assert.ok(statusValues.has(capsule.layers[layer].status), `${capsule.course_id}/${layer}: invalid status.`);
  const components = capsule.layers.federation.components;
  assert.equal(new Set(components.map(({ id }) => id)).size, components.length, `${capsule.course_id}: duplicate component identity.`);
  for (const component of components) {
    assert.ok(['public', 'unknown'].includes(component.access));
    assert.equal(component.rights_status, component.license ? 'available_unverified' : 'unknown', `${component.id}: component rights uncertainty missing or overstated.`);
    assert.deepEqual(component.provenance, component.url ? [{ kind: 'course_native_component_reference', locator: component.url, note: 'Reference provenance; independent rights verification is not implied.' }] : [], `${component.id}: component provenance reference drift.`);
  }
  for (const operation of nativePackages.operations.filter((entry) => entry.course_id === capsule.course_id)) {
    const actual = components.find((entry) => entry.id === operation.expected_component.id);
    assert.ok(actual, `${capsule.course_id}: native package reference missing.`);
    const { rights_status: _rights, provenance: _provenance, ...identity } = actual;
    assert.deepEqual(identity, operation.expected_component, `${capsule.course_id}: native package reference drift.`);
  }
  for (const resource of capsule.layers.educator.resources) {
    assert.match(resource.url, /^https:\/\//);
    assert.ok(statusValues.has(resource.status));
  }
  assert.equal(new Set(capsule.layers.educator.features).size, capsule.layers.educator.features.length);
}

const edges = [];
const indegree = Object.fromEntries(sortedIds.map((id) => [id, 0]));
const outgoing = Object.fromEntries(sortedIds.map((id) => [id, []]));
for (const capsule of capsules) {
  for (const prerequisite of capsule.course.prerequisites) {
    assert.ok(byId[prerequisite], `${capsule.course_id}: missing prerequisite ${prerequisite}.`);
    assert.notEqual(prerequisite, capsule.course_id, `${capsule.course_id}: self prerequisite.`);
    edges.push([prerequisite, capsule.course_id]);
    outgoing[prerequisite].push(capsule.course_id);
    indegree[capsule.course_id] += 1;
  }
}
assert.equal(edges.length, 83, 'Expected exact 83-edge curriculum DAG.');
const queue = sortedIds.filter((id) => indegree[id] === 0);
let visited = 0;
while (queue.length) {
  const id = queue.shift();
  visited += 1;
  for (const next of outgoing[id]) {
    indegree[next] -= 1;
    if (indegree[next] === 0) queue.push(next);
  }
}
assert.equal(visited, 40, 'Prerequisite graph contains a cycle.');

const publishedCount = capsules.filter(({ course }) => course.state === 'published').length;
const productionIds = capsules.filter(({ course }) => course.state === 'production').map(({ course_id }) => course_id);
assert.equal(publishedCount, 40, 'The reconciled central authority must publish all 40 course roles.');
assert.deepEqual(productionIds, [], 'No course may remain in the temporary production state after admission.');
const a30 = byId.A30;
assert.equal(a30.course.state, 'published');
// The merged authority carries explicit anonymous publication evidence for A30.
// Promote the native-course status only when that evidence is present; otherwise
// retain the conservative published-course fallback used by the historical line.
assert.equal(a30.course_native.status, overrides.course_truth?.A30?.publication_evidence ? 'verified' : 'available_unverified');
assert.equal(a30.course_native.version, '1.0.0');
assert.equal(a30.course_native.repository, 'https://github.com/KokunoYumeto/openstax-precalculus-2e-id');
assert.equal(a30.course_native.zenodo, ''); // record removed (410); the edition is on GitHub
const a30Adapter = a30.layers.interoperability.semantic_adapter;
assert.equal(a30Adapter.status, 'verified');
assert.equal(a30Adapter.contract_version, 'course-learning-capability/1');
assert.equal(a30Adapter.mapping_scope, 'zero_copy_projection_of_220680_native_records_87_modules_7250_exercise_problem_identities_4183_solution_identities_497_concepts_513_terms_703_corrections_1875_component_rights_and_segment_state_asymmetry_with_3067_unsupported_solution_cases_preserved');
assert.deepEqual(a30Adapter.evidence.map(({ kind }) => kind), [
  'central_adapter_manifest',
  'deterministic_validation_receipt',
  'native_source_lock',
  'anonymous_native_public_readback',
  'verified_native_public_release',
  'native_record_ledger',
  'chapter_identity_index',
  'module_identity_index',
  'exercise_solution_identity_index',
  'concept_index',
  'pedagogical_relation_index',
  'component_rights_index',
  'correction_index',
  'terminology_index',
  'segment_state_summary',
]);
for (const evidence of a30Adapter.evidence) {
  const bytes = await readFile(resolve(project, evidence.locator));
  assert.equal(bytes.length, evidence.bytes, `A30 ${evidence.kind} byte-count drift.`);
  assert.equal(sha256(bytes), evidence.sha256, `A30 ${evidence.kind} SHA-256 drift.`);
}
const a30AdapterManifest = JSON.parse(await readFile(resolve(project, a30Adapter.evidence[0].locator), 'utf8'));
const a30AdapterValidation = JSON.parse(await readFile(resolve(project, a30Adapter.evidence[1].locator), 'utf8'));
assert.equal(a30AdapterManifest.schema, 'a30-capability-manifest/1');
assert.equal(a30AdapterManifest.course_id, 'A30');
assert.equal(a30AdapterManifest.contract, 'course-learning-capability/1');
assert.equal(a30AdapterManifest.projection.native_ids_preserved, true);
assert.equal(a30AdapterManifest.projection.source_or_target_text_copied, false);
assert.equal(a30AdapterManifest.projection.native_bodies_copied, false);
assert.equal(a30AdapterManifest.outputs.length, 48);
assert.equal(a30AdapterManifest.canonical_jsonl_sha256, '4f2f51457adde0516c17b1633327a3bfbbf273a67925514bbb6c390f5e58a054');
assert.equal(a30AdapterManifest.counts.native_records, 220680);
assert.equal(a30AdapterManifest.counts.modules, 87);
assert.equal(a30AdapterManifest.counts.exercises, 7250);
assert.equal(a30AdapterManifest.counts.solution_identities, 4183);
assert.equal(a30AdapterManifest.counts.unsupported_exercises, 3067);
assert.equal(a30AdapterManifest.counts.component_rights, 1875);
assert.equal(a30AdapterManifest.public_release.complete, true);
assert.equal(a30AdapterManifest.public_release.tag, 'v1.0.0');
assert.equal(a30AdapterManifest.public_release.final_derivative_revision_proved, false);
assert.equal(a30AdapterValidation.schema, 'a30-capability-validation/1');
assert.equal(a30AdapterValidation.result, 'pass');
assert.equal(a30AdapterValidation.negative_fixtures.length, 27);
assert.ok(a30AdapterValidation.negative_fixtures.every(({ result }) => result === 'rejected'));
assert.equal(a30AdapterValidation.checks.two_run_build_identity.file_count, 49);
assert.equal(a30AdapterValidation.checks.two_run_build_identity.tree_sha256, '577523b1a66520878eaff8d63aaa9ee3957fed2dedeecbee33f777d7cbc3c4aa');
assert.equal(a30.layers.learner.tools.length, 1);
assert.equal(a30.layers.learner.tools[0].tool_id, 'a30.open_learner_hub');
assert.equal(a30.layers.learner.tools[0].href, 'backend/a30/A30.html');
assert.deepEqual(a30.layers.learner.tools[0].page, overrides.learner_tools.A30[0].page);
assert.equal(a30.layers.learner.pdf.status, 'verified');
assert.equal(a30.layers.learner.pdf.bytes, 305654938);
assert.equal(a30.layers.learner.pdf.sha256, '3cfd5294b91252cc766992f158b6601e80aa31b719b0b8bf69e1ff6d08a4fa3e');
assert.equal(a30.layers.learner.capabilities.semantic_html, 'not_yet_produced');
assert.equal(a30.layers.learner.capabilities.mathml, 'not_yet_produced');
assert.equal(a30.layers.learner.capabilities.print_profile, 'verified');
assert.equal(a30.layers.curriculum.unit_identity_status, 'verified');
assert.equal(a30.layers.translation.ledger_status, 'verified');
assert.equal(a30.layers.translation.terminology_status, 'verified');
assert.equal(a30.layers.translation.rights_status, 'verified');
assert.equal(a30.layers.translation.corrections_status, 'verified');
assert.equal(a30.layers.production.build_status, 'verified');
assert.equal(a30.layers.production.deterministic_replay_status, 'verified');
assert.equal(a30.layers.educator.status, 'verified');
assert.equal(a30.layers.educator.unit_alignment_status, 'verified');
assert.equal(a30.layers.educator.resources.length, 12);
assert.equal(a30.layers.federation.zero_copy, true);
assert.equal(a30.layers.interoperability.native_identity_preserved, true);
assert.equal(a30.layers.interoperability.mapping_scope, 'course_level_without_content_copy');
const d30 = byId.D30;
assert.equal(d30.course.state, 'published');
assert.equal(d30.course_native.status, 'verified');
assert.equal(d30.course_native.version, '2026.08.30-checkpoint.38');
assert.equal(d30.course_native.zenodo, ''); // record removed (410); the edition is on GitHub
assert.match(d30.course_native.corpus, /5 laboratorium/);
assert.doesNotMatch(d30.course_native.corpus, /2 irisan/);
const d30PublicationEvidence = d30.evidence.filter(({ sha256: hash }) => hash === 'dda34267df928672e03e04b4c8a36d768aab2d33bc1194b269074da0d2d24e40');
assert.equal(d30PublicationEvidence.length, 1, 'D30 must preserve exactly one course-publication evidence row.');
assert.equal(d30PublicationEvidence[0].bytes, 39843697);
assert.equal(d30.layers.learner.primary.status, 'verified');
assert.equal(d30.layers.learner.primary.format, 'text/html');
assert.equal(d30.layers.learner.primary.sha256, '417e580082b32178e99a9923c8d0fa13ae21fdb767edb8eb85a38d6b6a9f7bc9');
assert.deepEqual(d30.layers.learner.primary, d30.layers.learner.online_html);
assert.equal(d30.layers.learner.pdf.status, 'verified');
assert.equal(d30.layers.learner.pdf.bytes, 39843697);
assert.equal(d30.layers.learner.pdf.sha256, 'dda34267df928672e03e04b4c8a36d768aab2d33bc1194b269074da0d2d24e40');
assert.equal(d30.layers.learner.portable_html.status, 'verified');
assert.equal(d30.layers.learner.portable_html.bytes, 3029582);
assert.equal(d30.layers.learner.portable_html.sha256, 'e32dba5a896fb847192bbe944e7fd3db4d95f61ee57e33751bbff3108fca214a');
assert.equal(d30.layers.learner.portable_html.entry_point, 'reader/index.html');
assert.equal(d30.layers.learner.portable_html.inventory_count, 163);
assert.equal(d30.layers.learner.portable_html.dependency_free, true);
assert.equal(d30.layers.production.release_status, 'verified');
assert.equal(d30.layers.federation.components[0].status, 'verified');
const d30Adapter = d30.layers.interoperability.semantic_adapter;
assert.equal(d30Adapter.status, 'verified');
assert.equal(d30Adapter.contract_version, 'course-learning-capability/1');
assert.match(d30Adapter.mapping_scope, /^zero_copy_projection_of_/);
assert.deepEqual(
  d30Adapter.evidence.map(({ kind }) => kind),
  [
    'central_adapter_manifest',
    'deterministic_validation_receipt',
    'native_metadata_intake',
    'verified_native_public_release',
  ],
);
for (const evidence of d30Adapter.evidence) {
  const bytes = await readFile(resolve(project, evidence.locator));
  assert.equal(bytes.length, evidence.bytes, `D30 ${evidence.kind} byte-count drift.`);
  assert.equal(sha256(bytes), evidence.sha256, `D30 ${evidence.kind} SHA-256 drift.`);
}
const d30AdapterManifest = JSON.parse(await readFile(resolve(project, d30Adapter.evidence[0].locator), 'utf8'));
assert.equal(d30AdapterManifest.contract, 'course-learning-capability/1');
assert.equal(d30AdapterManifest.zero_copy, true);
assert.equal(d30AdapterManifest.native_bodies_copied, false);
assert.equal(d30.layers.federation.zero_copy, true);
assert.equal(d30.layers.interoperability.native_identity_preserved, true);
assert.equal(d30.layers.interoperability.mapping_scope, 'course_level_without_content_copy');

assert.equal(d30.layers.learner.tools.length, 1);
const d30Tool = d30.layers.learner.tools[0];
assert.equal(d30Tool.tool_id, 'd30.open_learner_hub');
assert.equal(d30Tool.href, 'backend/d30/D30.html');
assert.deepEqual(
  d30Tool.page,
  overrides.learner_tools.D30[0].page,
  'D30 learner page must match the current hosted-page authority rather than an adapter intermediate.',
);
const d30CommonMap = JSON.parse(await readFile(resolve(project, d30Tool.resource.path), 'utf8'));
assert.equal(d30CommonMap.contract, 'course-learning-capability/1');
assert.equal(d30CommonMap.course_id, 'D30');

assert.equal(d30.layers.curriculum.unit_identity_status, 'verified');
assert.equal(d30.layers.translation.ledger_status, 'verified');
assert.equal(d30.layers.translation.terminology_status, 'verified');
assert.equal(d30.layers.translation.rights_status, 'verified');
assert.equal(d30.layers.translation.corrections_status, 'verified');
assert.equal(d30.layers.production.build_status, 'verified');
assert.equal(d30.layers.production.deterministic_replay_status, 'verified');
assert.equal(d30.layers.educator.status, 'verified');
assert.equal(d30.layers.educator.unit_alignment_status, 'verified');
assert.equal(d30.layers.educator.evidence[0].locator, overrides.educator_evidence.D30.locator);
const d30EducatorResources = Object.fromEntries(d30.layers.educator.resources.map((resource) => [resource.id, resource]));
assert.equal(Object.keys(d30EducatorResources).length, d30.layers.educator.resources.length, 'D30 educator resources must have unique IDs.');
const d30NativeEducatorObservation = d30EducatorResources['D30:native-educator-observation'];
assert.ok(d30NativeEducatorObservation, 'D30 native educator observation must survive shared admission.');
assert.equal(d30NativeEducatorObservation.status, 'available_unverified');
assert.equal(d30NativeEducatorObservation.url, 'https://github.com/KokunoYumeto/measure-theoretic-probability-stochastic-processes-id');
for (const resourceId of [
  'D30:educator-hub-v1',
  'D30:educator-map-v1',
  'D30:terms-index-v1',
  'D30:rights-index-v1',
  'D30:corrections-index-v1',
  'D30:relations-index-v1',
]) {
  assert.equal(d30EducatorResources[resourceId]?.status, 'verified', `D30 admitted educator resource ${resourceId} is missing or unverified.`);
}
const d40 = byId.D40;
assert.equal(d40.course.state, 'published');
assert.equal(d40.course_native.status, 'verified');
assert.equal(d40.course_native.version, '2026.08.31-d40-complete');
assert.equal(d40.course_native.repository, undefined, 'D40 must not invent a producer GitHub repository.');
assert.equal(d40.evidence.length, 4, 'D40 course evidence must deduplicate one publication receipt and three shared native-capability receipts.');
assert.equal(d40.layers.production.repository, undefined, 'D40 production layer must retain the GitHub-not-yet-produced truth.');
assert.equal(d40.layers.production.release_status, 'verified');
assert.equal(d40.layers.learner.primary.status, 'verified');
assert.equal(d40.layers.learner.primary.format, 'application/pdf');
assert.equal(d40.layers.learner.pdf.status, 'verified');
assert.equal(d40.layers.learner.portable_html.status, 'verified');
assert.equal(d40.layers.learner.portable_html.entry_point, 'reader/html/index.html');
assert.equal(d40.layers.learner.portable_html.inventory_count, 273);
assert.equal(d40.layers.learner.portable_html.dependency_free, true);
assert.equal(d40.layers.interoperability.semantic_adapter.status, 'verified');
assert.equal(d40.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.equal(d40.layers.interoperability.semantic_adapter.mapping_scope, 'zero_copy_68_root_pde_mastery_projection_with_14_theory_chapters_130_many_to_many_supports_108_prerequisites_and_execution_evidence');
assert.deepEqual(
  identity('backend/course-capsule-v1/validation/D40_O010_INDEPENDENT_ANONYMOUS_READBACK.json', d40ReadbackBytes),
  {
    path: 'backend/course-capsule-v1/validation/D40_O010_INDEPENDENT_ANONYMOUS_READBACK.json',
    bytes: 7570,
    sha256: 'a34f5532208ad45c27d5c4b4108e51f5d3b76e8ded0ef5d334f31465f61e33f9',
  },
  'D40 independent public-readback receipt identity drifted.',
);
assert.equal(d40Readback.schema, 'o010-d40-complete-independent-anonymous-readback-v1');
assert.equal(d40Readback.authentication, 'none');
assert.equal(d40Readback.credential_material_recorded, false);
assert.equal(d40Readback.verdict, 'PASS_INDEPENDENT_ANONYMOUS_PUBLIC_READBACK');
assert.equal(d40Readback.record_id, 22184259);
assert.equal(d40Readback.doi, '10.5281/zenodo.22184259');
assert.equal(d40Readback.conceptdoi, '10.5281/zenodo.22059503');
assert.equal(d40Readback.public_api_url, `https://zenodo.org/api/records/${d40Readback.record_id}`);
assert.equal(d40Readback.public_record_url, `https://zenodo.org/records/${d40Readback.record_id}`);
assert.equal(d40Readback.doi, `10.5281/zenodo.${d40Readback.record_id}`);
assert.equal(d40Readback.file_count, 7);
assert.deepEqual(d40Readback.checks, {
  access_right_open: true,
  all_byte_counts_match: true,
  all_files_publicly_downloadable: true,
  all_md5_match: true,
  concept_alias_resolves_latest: true,
  concept_doi: true,
  concept_record_id: true,
  credential_recorded: false,
  credential_used: false,
  doi: true,
  exact_inventory: true,
  inventory_count: true,
  is_published_not_contradictory: true,
  latest_version_endpoint: true,
  local_vs_stream_sha256_match: true,
  primary_pdf_public_with_pdf_signature: true,
  published_status: true,
  record_id: true,
  submitted_flag: true,
  version_relation_parent: true,
});
const expectedD40Files = {
  'COMPONENT_LICENSE_BOUNDARIES.json': [2131, 'e95f98d79d5105e24d5c5808548b890dc8b14abd102bac2872a8d1519e85af4a'],
  'D40_COMPLETE_ID_20260831.zip': [9436983, 'a370bba5ddb54081387a484a304b24af92691c3bc167db964c486625a79add59'],
  'PERSAMAAN_DIFERENSIAL_PARSIAL_DIONNE_ID_LENGKAP.pdf': [4393637, 'c4e4f470eeb096129e7bf7306422d316c93aaeed99d2b12890e08f15777ac13f'],
  'RELEASE_MANIFEST.json': [92798, '3991fd2234e263134090c3686b93553dcab1215d86144509fd7937d5a4065a97'],
  'RELEASE_NOTES.md': [1233, 'b3e6678c75aced1badfe1469d9b6618cfe12899ecace14473f3acd3d2ef85da3'],
  'RELEASE_RECEIPT.json': [32377, '33287e8eefff35b7cc7362d77350e19f0ae99ed94cce5f1540c854a6f9c5df81'],
  'SHA256SUMS.txt': [30839, '14043e5c57e0e402ff2233fac9b40853fba65d30fb0962e6c964c7b38c4861c2'],
};
assert.equal(d40Readback.files.length, 7);
const d40ReadbackFiles = Object.fromEntries(d40Readback.files.map((entry) => [entry.filename, entry]));
assert.deepEqual(Object.keys(d40ReadbackFiles).sort(), Object.keys(expectedD40Files).sort());
for (const [name, [bytes, digest]] of Object.entries(expectedD40Files)) {
  const entry = d40ReadbackFiles[name];
  assert.equal(entry.verdict, 'PASS_EXACT_PUBLIC_BYTES', `${name}: D40 public-byte verdict drifted.`);
  assert.equal(
    entry.canonical_anonymous_download_url,
    `${d40Readback.public_api_url}/files/${encodeURIComponent(name)}/content`,
    `${name}: D40 canonical anonymous-download URL drifted.`,
  );
  assert.equal(entry.anonymous_download.bytes, bytes, `${name}: D40 public byte count drifted.`);
  assert.equal(entry.anonymous_download.sha256, digest, `${name}: D40 public SHA-256 drifted.`);
  assert.equal(entry.local.bytes, bytes, `${name}: D40 local byte count drifted.`);
  assert.equal(entry.local.sha256, digest, `${name}: D40 local SHA-256 drifted.`);
  assert.equal(entry.public_api_inventory.bytes, bytes, `${name}: D40 API byte count drifted.`);
  assert.equal(entry.anonymous_download.md5, entry.local.md5, `${name}: D40 public/local MD5 binding drifted.`);
  assert.equal(entry.anonymous_download.md5, entry.public_api_inventory.md5, `${name}: D40 public/API MD5 binding drifted.`);
}
assert.equal(
  d40Readback.files.reduce((total, entry) => total + entry.anonymous_download.bytes, 0),
  13989998,
  'D40 public-readback aggregate byte count drifted.',
);
// The record behind this readback answers 410 since Nov 2026. Learners get the same files (bytes and
// SHA-256 checked against this readback) from the GitHub release d40-complete-2026.08.31; the record and
// its DOI stay only as evidence.
const d40DoiUrl = '';
// Main's rule of 12 Dec 2026: evidence that named the deleted record names the 12 Dec anonymous readback of the GitHub
// file with the SHA-256 this readback checked; this readback stays beside it as earlier_verification (date, SHA-256).
const removedRecordEvidenceReadback = JSON.parse(await readFile(resolve(project, 'backend/authority/removed-record-evidence-readback-20261212.json'), 'utf8'));
const assertD40Relocated = (evidence, readbackFile, url, label) => {
  assert.equal(evidence.locator, url, `D40 ${label} evidence locator is not the GitHub copy of the verified file.`);
  assert.equal(evidence.verified_date, removedRecordEvidenceReadback.date, `D40 ${label} evidence date drifted.`);
  assert.equal(evidence.earlier_verification?.verified_date, d40Readback.generated_utc.slice(0, 10), `D40 ${label} earlier verification date drifted.`);
  assert.equal(evidence.earlier_verification?.sha256, readbackFile.anonymous_download.sha256, `D40 ${label} earlier verification SHA-256 drifted.`);
  const row = removedRecordEvidenceReadback.rows.find((candidate) => candidate.url === url);
  assert.ok(row && row.http_status === 200 && row.matches_earlier_verification === true
    && row.sha256 === readbackFile.anonymous_download.sha256, `D40 ${label}: no 12 Dec readback of ${url} with the verified bytes.`);
};
const d40RecordFileUrl = (fileName) => `https://github.com/KokunoYumeto/program-matematika-indonesia/releases/download/d40-complete-2026.08.31/${encodeURIComponent(fileName)}`;
const d40PdfReadback = d40ReadbackFiles['PERSAMAAN_DIFERENSIAL_PARSIAL_DIONNE_ID_LENGKAP.pdf'];
const d40ZipReadback = d40ReadbackFiles['D40_COMPLETE_ID_20260831.zip'];
const d40ManifestReadback = d40ReadbackFiles['RELEASE_MANIFEST.json'];
const d40PdfUrl = d40RecordFileUrl(d40PdfReadback.filename);
const d40ZipUrl = d40RecordFileUrl(d40ZipReadback.filename);
const d40ManifestUrl = d40RecordFileUrl(d40ManifestReadback.filename);
const d40FederationById = Object.fromEntries(d40.layers.federation.components.map((component) => [component.id, component]));

assert.equal(d40.course_native.zenodo, d40DoiUrl, 'D40 native DOI URL drifted from independent readback.');
assert.equal(d40.layers.production.zenodo, d40DoiUrl, 'D40 production DOI URL drifted from independent readback.');
assert.equal(d40.course_native.edition, d40PdfUrl, 'D40 native-edition URL drifted from independent PDF readback.');
assert.equal(d40.layers.production.edition, d40PdfUrl, 'D40 production-edition URL drifted from independent PDF readback.');

assert.equal(d40.evidence[0].file_name, d40PdfReadback.filename);
assert.equal(d40.evidence[0].bytes, d40PdfReadback.anonymous_download.bytes);
assert.equal(d40.evidence[0].sha256, d40PdfReadback.anonymous_download.sha256);
assert.equal(d40.layers.learner.primary.bytes, d40PdfReadback.anonymous_download.bytes);
assert.equal(d40.layers.learner.primary.sha256, d40PdfReadback.anonymous_download.sha256);
assert.equal(d40.layers.learner.primary.url, d40PdfUrl);
assert.equal(d40.layers.learner.pdf.evidence.file_name, d40PdfReadback.filename);
assert.equal(d40.layers.learner.pdf.evidence.bytes, d40PdfReadback.anonymous_download.bytes);
assert.equal(d40.layers.learner.pdf.evidence.sha256, d40PdfReadback.anonymous_download.sha256);
assert.equal(d40.layers.learner.pdf.bytes, d40PdfReadback.anonymous_download.bytes);
assert.equal(d40.layers.learner.pdf.sha256, d40PdfReadback.anonymous_download.sha256);
assert.equal(d40.layers.learner.pdf.url, d40PdfUrl);
assert.equal(d40FederationById['D40:primary'].url, d40PdfUrl);

assert.equal(d40.layers.learner.portable_html.bytes, d40ZipReadback.anonymous_download.bytes);
assert.equal(d40.layers.learner.portable_html.sha256, d40ZipReadback.anonymous_download.sha256);
assert.equal(d40.layers.learner.portable_html.url, d40ZipUrl);
assert.equal(d40FederationById['D40:d40-complete-package'].sha256, d40ZipReadback.anonymous_download.sha256);
assert.equal(d40FederationById['D40:d40-complete-package'].url, d40ZipUrl);

const d40AdapterEvidenceByKind = Object.fromEntries(
  d40.layers.interoperability.semantic_adapter.evidence.map((row) => [row.kind, row]),
);
assert.equal(Object.keys(d40AdapterEvidenceByKind).length, 4);
assert.equal(d40AdapterEvidenceByKind.course_native_release_manifest.file_name, d40ManifestReadback.filename);
assert.equal(d40AdapterEvidenceByKind.course_native_release_manifest.bytes, d40ManifestReadback.anonymous_download.bytes);
assert.equal(d40AdapterEvidenceByKind.course_native_release_manifest.sha256, d40ManifestReadback.anonymous_download.sha256);
assertD40Relocated(d40AdapterEvidenceByKind.course_native_release_manifest, d40ManifestReadback, d40ManifestUrl, 'release manifest');
for (const [kind, relativePath] of Object.entries({
  central_adapter_manifest: 'backend/course-capsule-v1/adapters/d40-capability-v1/manifest.json',
  deterministic_validation_receipt: 'backend/course-capsule-v1/adapters/d40-capability-v1/validation.json',
  native_metadata_intake: 'backend/course-capsule-v1/adapters/d40-capability-v1/input/source-lock.json',
})) {
  const bytes = await readFile(resolve(project, relativePath));
  assert.deepEqual(
    d40AdapterEvidenceByKind[kind],
    {kind, locator: relativePath, bytes: bytes.length, sha256: sha256(bytes), verified_date: '2026-09-04'},
  );
}

for (const [label, evidence, readbackFile, url] of [
  ['course', d40.evidence[0], d40PdfReadback, d40PdfUrl],
  ['learner primary', d40.layers.learner.primary.evidence, d40PdfReadback, d40PdfUrl],
  ['learner PDF', d40.layers.learner.pdf.evidence, d40PdfReadback, d40PdfUrl],
  ['learner portable HTML', d40.layers.learner.portable_html.evidence, d40ZipReadback, d40ZipUrl],
]) {
  assertD40Relocated(evidence, readbackFile, url, label);
}
assert.equal(d40.layers.educator.evidence[0].locator, 'https://kokunoyumeto.github.io/program-matematika-indonesia/backend/d40/D40-pengajar.html');
assert.equal(d40.layers.educator.evidence[0].bytes, d40.layers.educator.resources.find((row) => row.id === 'D40:educator-hub-v1').bytes);
assert.equal(d40.layers.educator.evidence[0].sha256, d40.layers.educator.resources.find((row) => row.id === 'D40:educator-hub-v1').sha256);
const leblFamily = {
  B70: { bytes: 5135134, sha256: '1c18dfc1572d22ef7fc5d8ad25be18f3b91f1bffea5b9f9d521ff4e56ca969d4' },
  C10: { bytes: 2870909, sha256: '38743ea0e7ce52bdadf5233fc9d6e79e00717f9ba55a393f2bf46ea21c65ef56' },
  C20: { bytes: 2427379, sha256: 'e70c74bb7edc466a7cb6ff0eff0de33dfcc7b3bc63010d018aff758a14d2dea3' },
  C50: { bytes: 2822132, sha256: '87e4810abdedbdd8121995a8e53936891135037f03054dce76a06beebc3cfaae' },
};
for (const [id, expected] of Object.entries(leblFamily)) {
  const capsule = byId[id];
  assert.equal(capsule.course.state, 'published');
  assert.equal(capsule.course_native.zenodo, ''); // record removed (410); the edition is on GitHub
  assert.equal(capsule.layers.learner.pdf.status, 'verified');
  assert.equal(capsule.layers.learner.pdf.bytes, expected.bytes);
  assert.equal(capsule.layers.learner.pdf.sha256, expected.sha256);
}
for (const id of ['A00', 'A10', 'B10', 'C30', 'C40', 'C80', 'C130', 'D20', 'D60', 'D110']) {
  assert.equal(byId[id].layers.interoperability.semantic_adapter.status, 'verified');
  assert.equal(byId[id].layers.interoperability.semantic_adapter.contract_version, '2.3.1');
}
const a10Adapter = byId.A10.layers.interoperability.semantic_adapter;
assert.equal(a10Adapter.mapping_scope, 'existing_v231_capsule_plus_native_module_exercise_terminology_correction_rights_and_translation_metadata_consumer');
assert.deepEqual(
  a10Adapter.evidence.slice(0, 5),
  [
    {
      kind: 'central_adapter_manifest',
      locator: 'backend/v2.3/extensions/a10-elementary-algebra-v0.1.0/manifest.json',
      verified_date: '2026-09-06',
      bytes: 17637,
      sha256: '1c093469693cd25bafd33e5ddcf0d43db415de6632baa6c823769b7777a1f9d6',
    },
    {
      kind: 'package_seal',
      locator: 'backend/v2.3/extensions/a10-elementary-algebra-v0.1.0/seal.json',
      verified_date: '2026-09-06',
      bytes: 13518,
      sha256: '9634b05ffaa0d4d68502cbea88fc2dd5da999bff38a6e2cf69c71f7f8a3ae63e',
    },
    {
      kind: 'deterministic_generic_validation_receipt',
      locator: 'backend/v2.3/builds/a10-elementary-algebra-v0.1.0/GENERIC_VALIDATION_REPORT.json',
      verified_date: '2026-09-06',
      bytes: 2082,
      sha256: 'cdee34977fbd9240394249a35cf1ad3fcd80979824d916f807da75aee52c84ba',
    },
    {
      kind: 'a10_semantic_validation_receipt',
      locator: 'backend/v2.3/builds/a10-elementary-algebra-v0.1.0/VALIDATION_REPORT.json',
      verified_date: '2026-09-06',
      bytes: 5597,
      sha256: '73da48ae51fb43410668e833ebe540171371ad7d1d3c01df2072c90a5e72ba23',
    },
    {
      kind: 'public_release_authority',
      locator: 'backend/v2.3/authorities/A10_ELEMENTARY_ALGEBRA_PUBLIC_RELEASE_AUTHORITY_20260906.json',
      verified_date: '2026-09-06',
      bytes: 50883,
      sha256: '5ae589b75842923a0ebc530d649498bec9bb962ae0d14ab1cb44a9aedb573678',
    },
  ],
);
assert.deepEqual(a10Adapter.evidence.slice(5).map(({kind})=>kind), [
  'a10_learning_capability_manifest', 'a10_independent_capability_validation',
  'a10_native_record_ledger', 'a10_terminology_history',
]);
for (const evidence of a10Adapter.evidence) {
  const bytes = await readFile(resolve(project, evidence.locator));
  assert.equal(bytes.length, evidence.bytes, `A10/${evidence.kind}: evidence byte-count drift.`);
  assert.equal(sha256(bytes), evidence.sha256, `A10/${evidence.kind}: evidence SHA-256 drift.`);
}
assert.equal(byId.A10.layers.curriculum.unit_identity_status, 'verified');
assert.equal(byId.A10.layers.translation.ledger_status, 'verified');
assert.equal(byId.A10.layers.translation.terminology_status, 'in_progress');
assert.equal(byId.A10.layers.translation.rights_status, 'unknown');
assert.equal(byId.A10.layers.translation.corrections_status, 'in_progress');
assert.equal(byId.A10.layers.production.build_status, 'unknown');
assert.equal(byId.A10.layers.production.deterministic_replay_status, 'unknown');
assert.equal(byId.A10.layers.educator.unit_alignment_status, 'verified');
assert.ok(byId.A10.layers.learner.tools.some(tool=>tool.tool_id==='a10.open_learner_hub'
  && tool.href==='backend/a10/A10.html'));
const a10CapabilityCheck=JSON.parse(await readFile(resolve(project,'backend/course-capsule-v1/adapters/a10-capability-v1/validation.json'),'utf8'));
assert.equal(a10CapabilityCheck.result,'pass');
assert.equal(a10CapabilityCheck.checks.independent_second_build_byte_identical,true);
assert.equal(a10CapabilityCheck.counts.exercises,9406);
assert.equal(a10CapabilityCheck.counts.solutions,6106);
assert.equal(a10CapabilityCheck.counts.missing_solutions,3300);
assert.equal(a10CapabilityCheck.navigation_tests.module_filter_cases,984);
for (const id of ['C30', 'C40']) {
  const adapter = byId[id].layers.interoperability.semantic_adapter;
  assert.equal(adapter.mapping_scope, 'reversible_native_two_course_chapter_route_adapter');
  assert.deepEqual(adapter.evidence.map(({ kind }) => kind), ['central_adapter_manifest', 'canonical_admission_receipt']);
  assert.equal(adapter.evidence[0].sha256, '00b80a3f7406c96b375ddb390981dbd0a1f1e3d41e0d240c93b194694521c28a');
  assert.equal(adapter.evidence[1].sha256, '0c73d1be90d3a0318b70293eccf7b5ec58b41f323fbb2639b5c12b4451783e74');
  assert.equal(
    byId[id].layers.learner.portable_html.evidence.locator,
    'https://kokunoyumeto.github.io/program-matematika-indonesia/backend/judson/route-evidence.json',
  );
}
const c80Adapter = byId.C80.layers.interoperability.semantic_adapter;
assert.equal(c80Adapter.mapping_scope, 'reversible_native_course_route_adapter');
assert.deepEqual(c80Adapter.evidence.map(({ kind }) => kind), ['central_adapter_manifest', 'canonical_admission_receipt', 'learner_route_validation']);
assert.equal(c80Adapter.evidence[0].sha256, '01974670c902a50d3e0166214f665286e0030a270a781a56413976be52ca4b01');
assert.equal(c80Adapter.evidence[1].sha256, '2a86c41e92f9c9ef7e215448967998504bd4c16e7ba8e680d795d155aebef9a7');
assert.equal(c80Adapter.evidence[2].sha256, 'cb52b920c9be4b018539bd5174dfeebee6ab03e16201f01bb3e47b0120eb1473');
assert.equal(byId.C80.layers.learner.tools.length, 2);
const c80Reader=byId.C80.layers.learner.tools.find(tool=>tool.href==='backend/openlogic/C80.html');
assert.equal(c80Reader.primary, true);
assert.equal(c80Reader.resource.sha256, 'c4fa91d5c68f4f8d9fb55f0c44a8cefd2eb42d04762560643b69cc611c502fbc');
const c80Route=JSON.parse(await readFile(resolve(project,c80Reader.resource.path),'utf8'));
assert.equal(c80Route.teacher_assignment_action.id,'../openlogic-teacher/C80.teacher.html');
assert.equal(c80Route.teacher_assignment_action.en,'../openlogic-teacher/C80.teacher.en.html');
assert.equal(c80Route.teacher_assignment_action.counts.printed_occurrences,442);
assert.equal(c80Route.teacher_assignment_action.solutions_audited,false);
const c80Planner=byId.C80.layers.learner.tools.find(tool=>tool.tool_id==='c80.openlogic_assignment_planner');
assert.equal(c80Planner.href,'backend/openlogic-teacher/C80.teacher.html');
assert.equal(c80Planner.resource.sha256,'cd3b3e225109d9d65388f378f94f10f3d7c134d813a66faefb4e59dcae1bc2ac');
assert.equal(byId.C80.layers.educator.status,'verified');
assert.equal(byId.C80.layers.educator.unit_alignment_status,'verified');
for(const locale of ['id','en'])assert.ok(byId.C80.layers.educator.resources.some(resource=>resource.id==='C80:openlogic-teacher-'+locale&&resource.status==='verified'));
const c130Adapter = byId.C130.layers.interoperability.semantic_adapter;
assert.equal(c130Adapter.mapping_scope, 'reversible_native_course_route_adapter');
assert.deepEqual(c130Adapter.evidence.map(({ kind }) => kind), ['central_adapter_manifest', 'canonical_admission_receipt', 'learner_route_validation', 'c130_native_metadata_audit', 'c130_native_ledger_validation', 'c130_native_metadata_lock']);
assert.equal(c130Adapter.evidence[0].sha256, 'cad2922d9bd1facb33cc9d54a9836bb168fe0b8d996d9d4ef2e5d8c26053f239');
assert.equal(c130Adapter.evidence[1].sha256, 'b311ab7d2a6a86af40174d051fbd8ef273a8536b34f0af77b76e5a1ce9b3397e');
assert.equal(c130Adapter.evidence[2].sha256, '752b8b5e15a21eddcfa270c67d3bef05fed4df214825a113cc63a801a618e070');
assert.equal(byId.C130.layers.learner.tools.length, 3);
assert.equal(byId.C130.layers.learner.tools[0].href, 'backend/c130/C130.html');
assert.equal(byId.C130.layers.learner.tools[0].primary, true);
assert.equal(byId.C130.layers.learner.tools[0].resource.sha256, '8fcbc09d817e9a1c60e73658f2a5d6a0d1ab6ea4f24fb42d6bc53ac4a519cc57');
const c130Planner=byId.C130.layers.learner.tools.find(t=>t.tool_id==='c130.assignment_planner');
assert.equal(c130Planner.href,'backend/c130-teacher/C130.teacher.html');
assert.equal(c130Planner.resource.sha256,'157e2ed93e4f262ee006a83ec732be438ffa64c521440cb790bedf2566ee09ca');
assert.equal(byId.C130.layers.educator.status,'verified');
assert.equal(byId.C130.layers.educator.unit_alignment_status,'verified');
for(const locale of ['id','en'])assert.ok(byId.C130.layers.educator.resources.some(r=>r.id==='C130:teacher-'+locale&&r.status==='verified'));
const c130Ledger=byId.C130.layers.learner.tools.find(t=>t.tool_id==='c130.native_ledger');
assert.equal(c130Ledger.href,'backend/c130-native/ledger.html');
assert.equal(c130Ledger.resource.sha256,'a7be6b4961dc4aa53081c579cd5f2cdfd5a48db206ae5334ce2cbe966c4206d4');
for(const locale of ['id','en'])assert.ok(byId.C130.layers.educator.resources.some(r=>r.id==='C130:native-ledger-'+locale&&r.status==='verified'));
for(const field of ['ledger_status','terminology_status','corrections_status'])assert.equal(byId.C130.layers.translation[field],'available_unverified','C130 native records are not a fresh semantic canon review');
for(const [kind,path] of [['c130_native_metadata_audit','audit.json'],['c130_native_ledger_validation','validation.json'],['c130_native_metadata_lock','input/source-lock.json']]){
  const evidence=c130Adapter.evidence.find(row=>row.kind===kind);
  const locator=`backend/course-capsule-v1/adapters/c130-native-ledger-v1/${path}`;
  assert.equal(evidence.locator,locator);
  const payload=await readFile(resolve(project,locator));
  assert.equal(evidence.bytes,payload.length);
  assert.equal(evidence.sha256,sha256(payload));
}
const c130LedgerCheck=JSON.parse(await readFile(resolve(project,'docs/backend/c130-native/validation.json'),'utf8'));
assert.equal(c130LedgerCheck.state,'pass');
assert.equal(c130LedgerCheck.consumer_negative_cases,19);
assert.equal(c130LedgerCheck.semantic_canon_review,false);
assert.equal(c130LedgerCheck.unresolved_target_locations,0);
assert.equal(c130LedgerCheck.native_alignment_whole_file_guard_mismatches,1);
assert.equal(c130LedgerCheck.review_records,21);
assert.equal(c130LedgerCheck.segment_identities,5525);
assert.equal(c130LedgerCheck.unit_identities,1993);
for (const id of ['A10']) {
  assert.equal(byId[id].layers.translation.terminology_status, 'in_progress');
  assert.equal(byId[id].layers.translation.corrections_status, 'in_progress');
  const evidence = byId[id].evidence.filter(({ sha256 }) => sha256 === 'd36a33be7b2dbd5d3a921f32f2b2f5dff81bc8e98d9ff66781314d9251167aa8');
  assert.ok(evidence.length >= 1, `${id}: native terminology witness is missing.`);
}
const d100 = byId.D100;
validateD100TranslationClaims(overrides.native_capabilities.D100,(await loadD100IndonesianEvidence(project)).evidence);
assert.deepEqual(d100.layers.translation.verification,d100TranslationVerification,'D100 translation verification scope must not disappear or overclaim');
assert.equal(d100.layers.interoperability.semantic_adapter.status, 'verified');
assert.equal(d100.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.equal(
  d100.layers.interoperability.semantic_adapter.mapping_scope,
  'english_en_v1_release_zero_copy_projection_of_92_navigation_units_1201_exercises_57_mastery_items_and_native_ledgers_without_rewriting_central_id_id_truth',
);
assert.deepEqual(
  d100.layers.interoperability.semantic_adapter.evidence.map(({ kind }) => kind),
  ['central_adapter_manifest', 'deterministic_validation_receipt', 'native_metadata_intake', 'verified_english_public_release'],
);
assert.equal(d100.layers.interoperability.semantic_adapter.evidence[0].sha256, '366be8e27f2b543353b7705b8a03a5137fbfbe95e2f465b1726e30325dc935ca');
assert.equal(d100.layers.interoperability.semantic_adapter.evidence[1].sha256, '1927526a963058115ff6356cccd1ef358c5103c653b393de2cb5610578db3d42');
assert.equal(d100.layers.interoperability.semantic_adapter.evidence[2].sha256, '0f4e4a84eec9078164c4195b6e920ec9d31b54704806ef5e4add18f88aee963c');
assert.equal(d100.layers.interoperability.semantic_adapter.evidence[3].sha256, 'f7f36ad8ac8a003816060685d39dca45d977dbc10cc4e6c6b6de07b9707bbdbe');
assert.equal(d100.layers.learner.tools.length, 1);
assert.equal(d100.layers.learner.tools[0].tool_id, 'd100.open_learner_hub');
assert.equal(d100.layers.learner.tools[0].href, 'backend/d100/D100.html');
assert.deepEqual(
  d100.layers.learner.tools[0].page,
  overrides.learner_tools.D100[0].page,
  'D100 learner page must match the current hosted-page authority rather than a raw adapter intermediate.',
);
assert.equal(d100.layers.learner.tools[0].resource.sha256, '0d18bd6ee321c95c6263b27928038461c0e6f87300b643604ffdc9e1e6f3774f');
assert.equal(d100.layers.learner.tools[0].evidence.sha256, '1927526a963058115ff6356cccd1ef358c5103c653b393de2cb5610578db3d42');
assert.equal(d100.layers.curriculum.unit_identity_status, 'verified');
assert.equal(d100.layers.translation.ledger_status, 'verified');
assert.equal(d100.layers.translation.terminology_status, 'verified');
assert.equal(d100.layers.translation.rights_status, 'verified');
assert.equal(d100.layers.translation.corrections_status, 'verified');
assert.equal(d100.layers.production.build_status, 'available_unverified');
assert.equal(d100.layers.production.deterministic_replay_status, 'available_unverified');
assert.equal(d100.layers.educator.status, 'verified');
assert.equal(d100.layers.educator.unit_alignment_status, 'verified');
assert.ok(d100.layers.educator.resources.some(resource => resource.id === 'D100:educator-hub-en-v1' && resource.status === 'verified'));
assert.ok(!d100.evidence.some(({ locator }) => locator.includes('unib-teori-bilangan')));

const c60 = byId.C60;
assert.equal(c60.layers.interoperability.semantic_adapter.status, 'verified');
assert.equal(c60.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.equal(c60.layers.interoperability.semantic_adapter.evidence[0].sha256, 'f0f9eae897f65c9c3815de5bc8200b1896dc6adbe44e94993b39291b460501d3');
assert.equal(c60.layers.interoperability.semantic_adapter.evidence[1].sha256, 'f6e68b03f77adb2e7c9b51eca9adb1a5d7a0e55a1d0a90befc00ee48e5c83273');
assert.equal(c60.layers.learner.tools.length, 1);
assert.equal(c60.layers.learner.tools[0].tool_id, 'c60.open_learner_hub');
assert.equal(c60.layers.learner.tools[0].href, 'backend/c60/C60.html');
assert.deepEqual(c60.layers.learner.tools[0].page, overrides.learner_tools.C60[0].page);
assert.equal(c60.layers.curriculum.unit_identity_status, 'verified');
assert.equal(c60.layers.translation.ledger_status, 'verified');
assert.equal(c60.layers.translation.terminology_status, 'verified');
assert.equal(c60.layers.translation.rights_status, 'verified');
assert.equal(c60.layers.translation.corrections_status, 'verified');
assert.equal(c60.layers.production.build_status, 'verified');
assert.equal(c60.layers.production.deterministic_replay_status, 'verified');
assert.equal(c60.layers.educator.status, 'verified');
assert.equal(c60.layers.educator.unit_alignment_status, 'verified');
assert.equal(c60.layers.educator.resources.length, 7);
assert.ok(c60.layers.educator.resources.some(resource => resource.id === 'C60:educator-hub-v1' && resource.status === 'verified'));
assert.ok(c60.layers.educator.resources.some(resource => resource.id === 'C60:native-id-index-v1' && resource.status === 'verified'));
assert.equal(c60.layers.learner.pdf.sha256, '1ded3c6844b656347259b464bf21526fdc32dc2246c73ac58ab76ed28688eefc');
assert.equal(c60.layers.learner.epub.status, 'not_yet_produced');
assert.equal(c60.layers.learner.portable_html.status, 'not_yet_produced');
assert.equal(c60.layers.learner.capabilities.semantic_html, 'verified');
assert.equal(c60.layers.learner.capabilities.mathml, 'verified');

const b90 = byId.B90;
assert.equal(b90.layers.interoperability.semantic_adapter.status, 'verified');
assert.equal(b90.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.equal(
  b90.layers.interoperability.semantic_adapter.mapping_scope,
  'zero_copy_projection_of_4716_public_native_records_800_units_711_exercises_91_concepts_119_terms_152_corrections_and_4_component_rights_with_explicit_answer_supplement_exclusion',
);
assert.equal(b90.layers.interoperability.semantic_adapter.evidence[0].sha256, '4aeea44fb4e13074fc82d40e33cb90d73e6dba6bdf2f1d0f71bc1b15e5f0574c');
assert.equal(b90.layers.interoperability.semantic_adapter.evidence[1].sha256, '7008b23bf3f30f0f6d9b196c5d68f18c551bfcd259c8f6f45031cb693d1cbe29');
assert.equal(b90.layers.learner.tools.length, 1);
assert.equal(b90.layers.learner.tools[0].tool_id, 'b90.open_learner_hub');
assert.equal(b90.layers.learner.tools[0].href, 'backend/b90/B90.html');
assert.deepEqual(b90.layers.learner.tools[0].page, overrides.learner_tools.B90[0].page);
assert.equal(b90.layers.curriculum.unit_identity_status, 'verified');
assert.equal(b90.layers.translation.ledger_status, 'verified');
assert.equal(b90.layers.translation.terminology_status, 'verified');
assert.equal(b90.layers.translation.rights_status, 'verified');
assert.equal(b90.layers.translation.corrections_status, 'verified');
assert.equal(b90.layers.production.build_status, 'verified');
assert.equal(b90.layers.production.deterministic_replay_status, 'verified');
assert.equal(b90.layers.educator.status, 'verified');
assert.equal(b90.layers.educator.unit_alignment_status, 'verified');
assert.equal(b90.layers.educator.resources.length, 8);
assert.ok(b90.layers.educator.resources.some(resource => resource.id === 'B90:educator-hub-v1' && resource.status === 'verified'));
assert.ok(b90.layers.educator.resources.some(resource => resource.id === 'B90:unit-index-v1' && resource.status === 'verified'));
assert.equal(b90.layers.learner.primary.format, 'text/html');
assert.equal(b90.layers.learner.primary.sha256, '1f07fc866cdeb52653984d9237d3ce7fc67473061d63861fdebfaf66bec1faed');
assert.deepEqual(b90.layers.learner.primary, b90.layers.learner.online_html);
assert.equal(b90.layers.learner.pdf.sha256, 'f4921540bb47b09bb938bb18a5a6f78fd5340835fb834fe865f1eb0930b8b2b8');
assert.equal(b90.layers.learner.epub.status, 'not_yet_produced');
assert.equal(b90.layers.learner.portable_html.status, 'not_yet_produced');
assert.equal(b90.layers.learner.capabilities.semantic_html, 'not_yet_produced');
assert.equal(b90.layers.learner.capabilities.mathml, 'not_yet_produced');
assert.equal(b90.layers.learner.capabilities.print_profile, 'verified');
assert.ok(!b90.layers.educator.resources.some(resource => /answer|solution/i.test(resource.id)));

const d90 = byId.D90;
assert.equal(d90.layers.interoperability.semantic_adapter.status, 'verified');
assert.equal(d90.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.equal(d90.layers.interoperability.semantic_adapter.evidence[0].sha256, 'e4454adf7605f1511f595719dc58847fb4cd0cb0948af4c76b0de3f47dd21c46');
assert.equal(d90.layers.interoperability.semantic_adapter.evidence[1].sha256, 'edf2eba1f761768ae07530945867e729163e56246071df5e1dca7d7ff35c56d1');
assert.equal(d90.layers.learner.tools.length, 1);
assert.equal(d90.layers.learner.tools[0].tool_id, 'd90.open_learner_hub');
assert.equal(d90.layers.learner.tools[0].href, 'backend/d90/D90.html');
assert.deepEqual(d90.layers.learner.tools[0].page, overrides.learner_tools.D90[0].page);
assert.equal(d90.layers.curriculum.unit_identity_status, 'verified');
assert.equal(d90.layers.translation.ledger_status, 'verified');
assert.equal(d90.layers.translation.terminology_status, 'verified');
assert.equal(d90.layers.translation.rights_status, 'verified');
assert.equal(d90.layers.translation.corrections_status, 'verified');
assert.equal(d90.layers.production.build_status, 'verified');
assert.equal(d90.layers.production.deterministic_replay_status, 'verified');
assert.equal(d90.layers.educator.status, 'verified');
assert.equal(d90.layers.educator.unit_alignment_status, 'verified');
assert.ok(d90.layers.educator.resources.some(resource => resource.id === 'D90:educator-hub-v1' && resource.status === 'verified'));
assert.ok(d90.layers.educator.resources.some(resource => resource.id === 'D90:educator-map-v1' && resource.status === 'verified'));
assert.equal(d90.layers.learner.pdf.sha256, '9deefecf469c9f2aace26bc8ccdedc552debbe9874ae035badaf5cffee0f80e5');
assert.equal(d90.layers.learner.epub.sha256, '1bb882a75209adb220de4ee6c6cf92355b5402538c88050e807dc161fa5d9321');
assert.equal(d90.layers.learner.capabilities.semantic_html, 'verified');
assert.equal(d90.layers.learner.capabilities.mathml, 'verified');

assert.equal(manifest.schema_version, '1.0.0');
assert.deepEqual(manifest.output, identity('generated/course-capsules.jsonl', jsonlBytes));
assert.deepEqual(manifest.projections.course_capsules_json, identity('generated/course-capsules.json', jsonBytes));
assert.equal(manifest.summary.course_count, 40);
assert.equal(manifest.summary.published_count, publishedCount);
assert.equal(manifest.summary.production_count, productionIds.length);
assert.equal(manifest.summary.prerequisite_edge_count, 83);
assert.equal(manifest.summary.learner_tool_course_count, Object.keys(authorityToolsByCourse).length);
assert.equal(manifest.summary.learner_tool_count, authorityToolIds.length);
assert.equal(manifest.design_policy.profile, 'thin_format_neutral_zero_copy');
assert.deepEqual(manifest.design_policy.authority, identity('backend/course-capsule-v1/authority/backend-design-policy-v1.json', designPolicyBytes));
assert.deepEqual(manifest.design_policy.schema, identity('schemas/course-capsule-v1/backend-design-policy-v1.schema.json', designPolicySchemaBytes));
assert.deepEqual(manifest.design_policy.public_projection, expectedDesignPolicyRef.policy);
assert.equal(manifest.public_baseline.version, 'v0.62.12');
assert.deepEqual(manifest.public_baseline.authority, identity('backend/course-capsule-v1/authority/public-baseline-v0.62.12.json', publicBaselineBytes));
assert.deepEqual(manifest.public_baseline.schema, identity('schemas/course-capsule-v1/public-baseline-v1.schema.json', publicBaselineSchemaBytes));
assert.deepEqual(manifest.public_baseline.public_projection, expectedDesignPolicyRef.public_baseline);
assert.equal(manifest.terminology_policy.status, 'normative_for_central_integration');
assert.deepEqual(manifest.terminology_policy.authority, identity('backend/course-capsule-v1/authority/terminology-policy-v1/canonical-register-policy.json', terminologyPolicyBytes));
assert.deepEqual(manifest.terminology_policy.policy_schema, identity('schemas/course-capsule-v1/v2/canonical-terminology-register-policy-v1.schema.json', terminologyPolicySchemaBytes));
assert.deepEqual(manifest.terminology_policy.concept_schema, identity('schemas/course-capsule-v1/v2/terminology-concept-record-v1.schema.json', terminologyConceptSchemaBytes));
assert.deepEqual(manifest.terminology_policy.public_projection, {
  locator: 'https://kokunoyumeto.github.io/program-matematika-indonesia/data/course-capsule-v1/terminology-policy-v1/canonical-register-policy.json',
  bytes: terminologyPolicyBytes.length,
  sha256: sha256(terminologyPolicyBytes),
});
assert.equal(manifest.terminology_policy.probability_family_state, 'evidence_required');
assert.equal(manifest.terminology_policy.probability_family_concept_count, 9);
for (const input of manifest.inputs) {
  const bytes = await readFile(resolve(project, input.path));
  assert.deepEqual(input, { key: input.key, ...identity(input.path, bytes) }, `${input.path}: manifest identity drift.`);
}

await validateLocalEvidenceIdentities(project, capsules);

const forbiddenPatterns = [
  /C:\\\\Users\\\\/i,
  /Authorization:\s*Bearer/i,
  /access[_-]?token/i,
  /api[_-]?token/i,
  /"access"\s*:\s*"(?:private|restricted|embargoed|blocked)"/i,
];
for (const pattern of forbiddenPatterns) {
  assert.doesNotMatch(text, pattern, `Forbidden public-capsule content: ${pattern}.`);
  assert.doesNotMatch(d40ReadbackBytes.toString('utf8'), pattern, `Forbidden D40 readback-receipt content: ${pattern}.`);
}
assert.doesNotMatch(text, /"owner(?:ship)?"\s*:/i, 'Capsule must not encode owner-control semantics.');

const [peerJsonl, peerJson, peerManifest] = await Promise.all([
  readFile(resolve(peerRoot, 'generated/course-capsules.jsonl')),
  readFile(resolve(peerRoot, 'generated/course-capsules.json')),
  readFile(resolve(peerRoot, 'generated/manifest.json')),
]);
assert.deepEqual(peerJsonl, jsonlBytes, 'Peer JSONL build differs.');
assert.deepEqual(peerJson, jsonBytes, 'Peer JSON projection differs.');
assert.deepEqual(peerManifest, manifestBytes, 'Peer manifest build differs.');
const peerReplay = { compared: true, byte_identical: true };

const educatorCourses = capsules.filter((capsule) => capsule.layers.educator.features.length || capsule.layers.educator.resources.length);
const learnerToolCourses = capsules.filter((capsule) => capsule.layers.learner.tools.length);
const receipt = {
  schema_id: 'interlanguage/open-course-capsule-validation-receipt/v1',
  schema_version: '1.0.0',
  state: 'pass',
  checks: {
    schema_instances: 40,
    unique_course_ids: 40,
    seven_layer_rows: 40,
    prerequisite_edges: edges.length,
    prerequisite_dag_visited: visited,
    published_count: publishedCount,
    production_count: productionIds.length,
    public_access_policy_rows: 40,
    educator_course_count: educatorCourses.length,
    educator_resource_count: capsules.reduce((count, capsule) => count + capsule.layers.educator.resources.length, 0),
    learner_tool_course_count: learnerToolCourses.length,
    learner_tool_count: capsules.reduce((count, capsule) => count + capsule.layers.learner.tools.length, 0),
    learner_tool_authority_equality: 'pass',
    learner_delivery_authority_equality: 'pass',
    native_capability_specific_evidence: 'pass',
    component_rights_and_provenance: 'pass',
    native_package_evidence_bindings: nativePackages.operations.length,
    learner_tool_file_identity_replay: 'pass',
    learner_tool_html_destination_gate: 'pass',
    lebl_family_truth_overrides: 'pass',
    semantic_adapter_truth: 'pass',
    b90_zero_copy_adapter: 'pass',
    d40_completion_truth: 'pass',
    d40_independent_anonymous_readback: 'pass_7_of_7',
    design_policy_schema: 'pass',
    design_policy_bindings: 40,
    public_baseline_schema: 'pass',
    public_baseline_binding: 'pass',
    canonical_jsonl: 'pass',
    manifest_input_replay: 'pass',
    credential_profile_scan: 'pass',
  },
  artifacts: {
    native_package_references: identity('backend/course-capsule-v1/authority/native-package-references-v1.json', await readFile(paths.nativePackages)),
    course_capsules_jsonl: identity('generated/course-capsules.jsonl', jsonlBytes),
    course_capsules_json: identity('generated/course-capsules.json', jsonBytes),
    manifest_json: identity('generated/manifest.json', manifestBytes),
    schema_json: identity('schemas/course-capsule-v1/course-capsule-v1.schema.json', schemaBytes),
    design_policy_json: identity('backend/course-capsule-v1/authority/backend-design-policy-v1.json', designPolicyBytes),
    design_policy_schema_json: identity('schemas/course-capsule-v1/backend-design-policy-v1.schema.json', designPolicySchemaBytes),
    public_baseline_json: identity('backend/course-capsule-v1/authority/public-baseline-v0.62.12.json', publicBaselineBytes),
    public_baseline_schema_json: identity('schemas/course-capsule-v1/public-baseline-v1.schema.json', publicBaselineSchemaBytes),
    learner_tools_authority: identity('backend/authority/learner-tools-v1.json', learnerToolsBytes),
    d40_independent_anonymous_readback: identity('backend/course-capsule-v1/validation/D40_O010_INDEPENDENT_ANONYMOUS_READBACK.json', d40ReadbackBytes),
  },
  peer_replay: peerReplay,
};
const receiptBytes = Buffer.from(canonicalJson(receipt));
await mkdir(dirname(paths.receipt), { recursive: true });
await writeFile(paths.receipt, receiptBytes);
console.log(JSON.stringify({ status: 'pass', output_root: outputRoot, receipt: identity('validation/VALIDATION_RECEIPT.json', receiptBytes), ...receipt.checks, peer_replay: peerReplay }, null, 2));
