import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {loadClp1Evidence,validateClp1Evidence} from './clp1-navigation-evidence-v1.mjs';
import {d100IdFiles,loadD100IndonesianEvidence} from './d100-indonesian-evidence-v1.mjs';
import { rehomeRemovedRecordLinks } from './removed-record-links-v1.mjs';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const checkPublic = process.argv.includes('--public');
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const identity = (path, bytes) => ({ path, bytes: bytes.length, sha256: sha256(bytes) });
for (const role of ['a20','a30','b90']) {
  const original = await readFile(resolve(project,`backend/course-capsule-v1/adapters/${role}-capability-v1/data/claim-boundary.json`));
  for (const prefix of checkPublic ? ['docs','public/hub'] : ['docs']) {
    const target = `${prefix}/backend/${role}/data/claim-boundary.json`;
    assert.deepEqual(await readFile(resolve(project,target)),original,`${target}: teacher governance-link alias drift`);
    const page = await readFile(resolve(project,`${prefix}/backend/${role}/${role.toUpperCase()}-pengajar.html`),'utf8');
    assert.ok(page.includes('href="data/claim-boundary.json"'),`${role}: expected teacher governance link`);
  }
}
const sortValue = (value) => {
  if (Array.isArray(value)) return value.map(sortValue);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map((key) => [key, sortValue(value[key])]));
  return value;
};
const canonicalJson = (value) => JSON.stringify(sortValue(value), null, 2) + '\n';
const d50HostedValidation = JSON.parse(await readFile(resolve(project, 'docs/backend/d50/validation.json'), 'utf8'));
assert.equal(d50HostedValidation.state, 'pass');
const d50DeliveryFiles = [
  ...d50HostedValidation.files.map(row => row.path),
  ...d50HostedValidation.reader_members.map(row => 'reader/' + row.path),
  'validation.json',
];
assert.equal(d50DeliveryFiles.length, 56);
assert.equal(new Set(d50DeliveryFiles).size, 56);
const d110HostedValidation = JSON.parse(await readFile(resolve(project, 'docs/backend/d110/validation.json'), 'utf8'));
assert.equal(d110HostedValidation.schema, 'd110-hosted-surface/1');
assert.equal(d110HostedValidation.state, 'pass');
const d110DeliveryFiles = [...d110HostedValidation.files.map(row => row.path), 'validation.json'];
assert.equal(new Set(d110DeliveryFiles).size, d110DeliveryFiles.length, 'D110 hosted inventory contains a duplicate or self reference.');
for (const path of ['index.html', 'index.en.html', 'teacher.html', 'teacher.en.html', 'data.js', 'd110-ui.js', 'd110.css', 'learning-map.json']) {
  assert.ok(d110DeliveryFiles.includes(path), `Missing D110 hosted dependency: ${path}`);
}
const d110NavigationOverlay=JSON.parse(await readFile(resolve(project,'backend/authority/central-course-surface-navigation-overlay-v1.json')));
for (const fact of d110HostedValidation.files) {
  assert.match(fact.path, /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/, 'D110 hosted inventory path must be a local filename.');
  const bytes = await readFile(resolve(project, 'docs/backend/d110', fact.path));
  if (bytes.length !== fact.bytes || sha256(bytes) !== fact.sha256) {
    assert.ok(fact.path.endsWith('.html'),'Non-HTML D110 identity drift');
    const path='docs/backend/d110/'+fact.path;
    const overlay=d110NavigationOverlay.files.find(row=>row.document===path);
    assert.ok(overlay,'D110 navigation overlay missing');
    assert.deepEqual(overlay.source_body,{...fact,path});
    assert.deepEqual(overlay.hosted_surface,identity(path,bytes));
    assert.equal(overlay.source_body_replay_exact,true);
  }
}
const clpTeacherValidation = JSON.parse(await readFile(resolve(project, 'docs/backend/clp/teacher-validation.json')));
assert.equal(clpTeacherValidation.schema, 'clp-teacher-hosted/1');
assert.equal(clpTeacherValidation.state, 'pass');
assert.deepEqual(clpTeacherValidation.course_counts, {B20:695,B30:596,B50:497,B60:410});
const clp1Evidence=await loadClp1Evidence(project);
const clpTeacherTests=JSON.parse(await readFile(resolve(project,'backend/course-capsule-v1/adapters/clp-teacher-v1/tests.json')));
validateClp1Evidence(clp1Evidence.data,clp1Evidence.bytes,clpTeacherValidation,clpTeacherTests);
const clpTeacherFiles = [...clpTeacherValidation.files.map(row => row.path), 'teacher-validation.json'];
assert.equal(clpTeacherFiles.length, 17);
assert.equal(new Set(clpTeacherFiles).size, 17);
for (const row of clpTeacherValidation.files) {
  assert.match(row.path, /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/);
  assert.ok(!row.path.includes('..'));
  const path='docs/backend/clp/'+row.path;
  const bytes=await readFile(resolve(project,path));
  if(bytes.length!==row.bytes || sha256(bytes)!==row.sha256) {
    assert.ok(row.path.endsWith('.html'),'Non-HTML CLP planner identity drift');
    const overlay=d110NavigationOverlay.files.find(f=>f.document===path);
    assert.ok(overlay,'CLP planner navigation overlay missing');
    assert.deepEqual(overlay.source_body,{...row,path});
    assert.deepEqual(overlay.hosted_surface,identity(path,bytes));
    assert.equal(overlay.source_body_replay_exact,true);
  }
}
const openLogicTeacherBase = 'backend/course-capsule-v1/adapters/openlogic-teacher-v1';
const openLogicTeacherValidation = JSON.parse(await readFile(resolve(project, 'docs/backend/openlogic-teacher/teacher-validation.json')));
assert.equal(openLogicTeacherValidation.schema, 'openlogic-teacher-hosted/1');
assert.equal(openLogicTeacherValidation.state, 'pass');
assert.equal(openLogicTeacherValidation.precise_rendered_exercise_alignment, true);
assert.equal(openLogicTeacherValidation.all_source_exercises_accounted_for, true);
assert.equal(openLogicTeacherValidation.solutions_audited, false);
assert.deepEqual(openLogicTeacherValidation.interface_locales, ['id', 'en']);
assert.equal(openLogicTeacherValidation.reader_language, 'id');
assert.deepEqual(openLogicTeacherValidation.counts, {
  additional_reused_occurrences: 15, main_occurrences: 411, missing_deferred_flush: 1,
  printed_occurrences: 442, rendered_source_problems: 427, source_problems: 438,
  supplement_occurrences: 31, tag_disabled: 10,
});
const openLogicTeacherFiles = [...openLogicTeacherValidation.files.map(row => row.path), 'teacher-validation.json'];
assert.deepEqual([...openLogicTeacherFiles].sort(), [
  'C80.teacher.en.html', 'C80.teacher.html', 'C80.teacher.json',
  'openlogic-teacher-editable-source-v1.zip', 'teacher-validation.json', 'teacher.css', 'teacher.js',
]);
for (const row of openLogicTeacherValidation.files) {
  assert.match(row.path, /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/);
  const path = 'docs/backend/openlogic-teacher/' + row.path;
  const bytes = await readFile(resolve(project, path));
  if (bytes.length !== row.bytes || sha256(bytes) !== row.sha256) {
    assert.ok(row.path.endsWith('.html'), 'Non-HTML OpenLogic planner identity drift');
    const overlay = d110NavigationOverlay.files.find(f => f.document === path);
    assert.ok(overlay, 'OpenLogic planner navigation overlay missing');
    assert.deepEqual(overlay.source_body, {...row, path});
    assert.deepEqual(overlay.hosted_surface, identity(path, bytes));
    assert.equal(overlay.source_body_replay_exact, true);
  }
}
for (const facts of [openLogicTeacherValidation.input_identities, openLogicTeacherValidation.evidence]) {
  for (const [name, fact] of Object.entries(facts)) {
    assert.match(name, /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/);
    const bytes = await readFile(resolve(project, openLogicTeacherBase, name));
    assert.deepEqual({bytes: bytes.length, sha256: sha256(bytes)}, fact, `OpenLogic evidence drift: ${name}`);
  }
}
const openLogicTeacherModel = JSON.parse(await readFile(resolve(project, 'docs/backend/openlogic-teacher/C80.teacher.json')));
assert.equal(openLogicTeacherModel.edition_binding, openLogicTeacherValidation.edition_binding);
assert.deepEqual(openLogicTeacherModel.counts, openLogicTeacherValidation.counts);
assert.equal(openLogicTeacherModel.questions.length, 442);
assert.equal(openLogicTeacherModel.source_only.length, 11);
const d20Tests = JSON.parse(await readFile(resolve(project,
  'backend/course-capsule-v1/adapters/d20-native-ledger-v1/tests.json')));
assert.equal(d20Tests.state, 'pass');
assert.equal(d20Tests.semantic_canon_review, false);
assert.equal(d20Tests.native_book_rebuilt, false);
assert.equal(d20Tests.summary.segments, 2196);
const d20FileNames = Object.keys(d20Tests.outputs).sort();
assert.deepEqual(d20FileNames, ['data.js','intake-audit.json','ledger-en.html','ledger-ui.js',
  'ledger.css','ledger.html','native-metadata.zip','projection.json','source-lock.json']);
for (const name of d20FileNames) {
  const path = 'docs/backend/d20/native-ledger/' + name;
  const bytes = await readFile(resolve(project, path));
  const expected = d20Tests.outputs[name];
  if (bytes.length !== expected.bytes || sha256(bytes) !== expected.sha256) {
    assert.ok(name.endsWith('.html'), 'Non-HTML D20 ledger identity drift');
    const overlay = d110NavigationOverlay.files.find(f => f.document === path);
    assert.ok(overlay, 'D20 ledger navigation overlay missing');
    assert.deepEqual(overlay.source_body, {path, ...expected});
    assert.deepEqual(overlay.hosted_surface, identity(path, bytes));
    assert.equal(overlay.source_body_replay_exact, true);
  }
}
const logicalFiles = [
  ...d20FileNames.map(name => 'backend/d20/native-ledger/' + name),
  ...await (async()=>{
    const base='docs/backend/c130-native/';
    const v=JSON.parse(await readFile(resolve(project,base+'build-receipt.json')));
    const audit=JSON.parse(await readFile(resolve(project,base+'audit.json')));
    const tested=JSON.parse(await readFile(resolve(project,base+'validation.json')));
    assert.equal(v.schema,'c130-native-ledger-build/1');assert.equal(v.terms,140);assert.equal(v.corrections,94);
    assert.equal(v.semantic_canon_review,false);assert.equal(v.overall_backend_complete,false);
    assert.equal(audit.state,'verified_metadata_with_explicit_gaps');
    assert.equal(audit.native_digest_failures,0);assert.equal(audit.native_manifest_files_verified,30);
    assert.equal(audit.semantic_canon_review,false);assert.equal(audit.whole_native_rebuild,false);
    assert.deepEqual(audit.segment_checks.target,{declared_lines_exact_text:5184,declared_native_alignment_parts_exact_text:2,no_native_text:339});
    assert.equal(audit.unresolved_target_locations,0);assert.equal(audit.native_alignment_whole_file_guard_mismatches,1);
    assert.equal(tested.state,'pass');assert.equal(tested.consumer_negative_cases,19);
    assert.equal(tested.unresolved_target_locations,0);assert.equal(tested.native_alignment_whole_file_guard_mismatches,1);assert.equal(tested.isolated_source_zip_replay,true);
    const reviewBytes=await readFile(resolve(project,base+'location-review.json'));
    assert.deepEqual({bytes:reviewBytes.length,sha256:sha256(reviewBytes)},audit.location_review);
    const review=JSON.parse(reviewBytes);assert.equal(review.records.length,21);
    for(const field of ['native_records_changed','semantic_canon_review','whole_native_rebuild','overall_backend_complete'])assert.equal(review[field],false);
    assert.deepEqual(v.projection,audit.projection);assert.deepEqual(v.files['projection.json'],audit.projection);
    assert.equal(Object.keys(v.source_members).length,14);
    for(const [path,fact] of Object.entries(v.source_members)){
      assert.ok(path.startsWith('scripts/')||path.startsWith('backend/course-capsule-v1/adapters/c130-'),'C130 source path escaped its scope');
      assert.ok(!path.split('/').includes('..'));
      const b=await readFile(resolve(project,path));assert.deepEqual({bytes:b.length,sha256:sha256(b)},fact,'C130 consumer source drift: '+path);
    }
    const files=[...Object.keys(v.files),'build-receipt.json','validation.json','source-lock.json'];
    assert.deepEqual([...files].sort(),['audit.json','build-receipt.json','c130-native-ledger-source-v1.zip','ledger.css','ledger.en.html','ledger.html','ledger.js','location-review.json','projection.json','source-lock.json','validation.json']);
    for(const [name,fact] of Object.entries(v.files)){
      assert.match(name,/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/);assert.ok(!name.includes('..'));
      const path=base+name,b=await readFile(resolve(project,path));
      if(b.length!==fact.bytes||sha256(b)!==fact.sha256){
        assert.ok(name.endsWith('.html'),'Non-HTML C130 ledger identity drift');
        const overlay=d110NavigationOverlay.files.find(f=>f.document===path);
        assert.ok(overlay,'C130 ledger navigation overlay missing');
        assert.deepEqual(overlay.source_body,{path,...fact});
        assert.deepEqual(overlay.hosted_surface,identity(path,b));assert.equal(overlay.source_body_replay_exact,true);
      }
    }
    for(const name of ['validation.json','source-lock.json']){
      const source='backend/course-capsule-v1/adapters/c130-native-ledger-v1/'+(name==='source-lock.json'?'input/':'')+name;
      assert.deepEqual(await readFile(resolve(project,base+name)),await readFile(resolve(project,source)),'C130 ledger evidence copy drift');
    }
    return files.map(name=>'backend/c130-native/'+name);
  })(),
  ...d100IdFiles.map(name=>`data/course-capsule-v1/d100-indonesian-evidence-v1/${name}`),
  ...await (async()=>{
    const base='backend/course-capsule-v1/adapters/c130-teacher-v1';
    const v=JSON.parse(await readFile(resolve(project,'docs/backend/c130-teacher/teacher-validation.json')));
    assert.equal(v.schema,'c130-teacher-hosted/1');assert.equal(v.state,'pass');
    assert.equal(v.precise_selected_exercise_and_activity_alignment,true);
    assert.equal(v.all_native_solution_alignment,false);assert.equal(v.unmapped_other_solution_sources,0);
    assert.equal(v.explicit_solution_heading_mappings,12);
    assert.equal(v.ordered_composite_mappings,14);assert.equal(v.adjacent_example_mappings,2);
    assert.equal(v.solver_results_reexecuted,false);assert.equal(v.reader_language,'id');
    assert.deepEqual(v.interface_locales,['id','en']);
    assert.equal(v.counts.selectable_learning_items,227);assert.equal(v.counts.selectable_reader_exercises,203);
    const files=[...Object.keys(v.files),'teacher-validation.json'];
    assert.deepEqual([...files].sort(),['C130.teacher.en.html','C130.teacher.html','c130-teacher-source-v1.zip','mapping.json','planner-model.json','teacher-validation.json','teacher.css','teacher.js']);
    for(const [name,fact] of Object.entries(v.files)){
      const path='docs/backend/c130-teacher/'+name,b=await readFile(resolve(project,path));
      if(b.length!==fact.bytes||sha256(b)!==fact.sha256){
        assert.ok(name.endsWith('.html'),'Non-HTML C130 planner identity drift');
        const overlay=d110NavigationOverlay.files.find(f=>f.document===path);
        assert.ok(overlay,'C130 planner navigation overlay missing');
        assert.deepEqual(overlay.source_body,{path,...fact});
        assert.deepEqual(overlay.hosted_surface,identity(path,b));
        assert.equal(overlay.source_body_replay_exact,true);
      }
    }
    for(const [name,fact] of Object.entries(v.evidence)){
      const b=await readFile(resolve(project,base,name));
      assert.deepEqual({bytes:b.length,sha256:sha256(b)},fact,`C130 evidence drift: ${name}`);
    }
    const model=JSON.parse(await readFile(resolve(project,'docs/backend/c130-teacher/planner-model.json')));
    assert.equal(model.questions.length,227);
    assert.equal(model.supplementary_solutions.length,132);
    assert.equal(model.supplementary_solutions.filter(r=>r.page===null).length,0);
    return files.map(name=>'backend/c130-teacher/'+name);
  })(),
  ...openLogicTeacherFiles.map(path => 'backend/openlogic-teacher/' + path),
  ...await (async()=>{
    const base='backend/course-capsule-v1/adapters/d80-native-ledger-v1';
    const tests=JSON.parse(await readFile(resolve(project,base,'tests.json')));
    assert.equal(tests.schema,'d80-native-ledger-tests/1');assert.equal(tests.state,'pass');
    assert.equal(tests.semantic_canon_approval,false);assert.equal(tests.native_book_rebuilt,false);
    assert.equal(tests.summary.native_records,8430);assert.equal(tests.summary.visible_records,7760);
    assert.deepEqual(tests.summary.counts,{segments:6347,terms:511,corrections:73,diagrams:829});
    assert.deepEqual(tests.summary.flags,{unit_slice:1736,exact_source_span:4611,provisional:88,term_disagreement:2,reader_override:13,unmapped_unit:11});
    const files=Object.keys(tests.outputs);assert.equal(files.length,8);
    for(const name of files){
      assert.match(name,/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/);
      const path='docs/backend/d80/native-ledger/'+name,bytes=await readFile(resolve(project,path)),fact=tests.outputs[name];
      if(bytes.length!==fact.bytes||sha256(bytes)!==fact.sha256){
        assert.ok(name.endsWith('.html'),'Non-HTML D80 native identity drift');
        const overlay=d110NavigationOverlay.files.find(f=>f.document===path);
        assert.ok(overlay,'D80 native navigation overlay missing');
        assert.deepEqual(overlay.source_body,{path,...fact});
        assert.deepEqual(overlay.hosted_surface,identity(path,bytes));
        assert.equal(overlay.source_body_replay_exact,true);
      }
    }
    return files.map(name=>'backend/d80/native-ledger/'+name);
  })(),
  ...await (async()=>{
    const base='backend/course-capsule-v1/adapters/d60-native-ledger-v1';
    const tests=JSON.parse(await readFile(resolve(project,base,'tests.json')));
    assert.equal(tests.schema,'d60-native-ledger-independent-tests/1'); assert.equal(tests.state,'pass');
    assert.equal(tests.semantic_canon_approval,false); assert.equal(tests.native_book_rebuilt,false);
    assert.equal(tests.summary.all_native_records,8338); assert.equal(tests.summary.current_native_heads,7996);
    assert.deepEqual(tests.summary.counts,{terms:528,segments:2174,corrections:564,rights:96});
    assert.equal(tests.summary.target_file_checks.declared_file_hash_differs,73);
    const files=Object.keys(tests.outputs); assert.equal(files.length,9);
    for(const name of files){
      assert.match(name,/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/);
      const path='docs/backend/d60/native-ledger/'+name,bytes=await readFile(resolve(project,path)),fact=tests.outputs[name];
      if(bytes.length!==fact.bytes||sha256(bytes)!==fact.sha256){
        assert.ok(name.endsWith('.html'),'Non-HTML D60 native identity drift');
        const overlay=d110NavigationOverlay.files.find(f=>f.document===path);
        assert.ok(overlay,'D60 native navigation overlay missing');
        assert.deepEqual(overlay.source_body,{path,...fact});
        assert.deepEqual(overlay.hosted_surface,identity(path,bytes));
        assert.equal(overlay.source_body_replay_exact,true);
      }
    }
    return files.map(name=>'backend/d60/native-ledger/'+name);
  })(),
  ...await (async()=>{
    const v=JSON.parse(await readFile(resolve(project,'docs/backend/judson/teacher-validation.json')));
    assert.equal(v.schema,'judson-teacher-hosted/1');assert.equal(v.state,'pass');
    assert.deepEqual(v.course_counts,{C30:610,C40:303});
    assert.deepEqual(v.support_counts,{supplied_hints:213,empty_response_slots:116,supplied_responses:0,supplied_solutions:0});
    const files=[...v.files.map(f=>f.path),'teacher-validation.json'];
    assert.equal(files.length,13);assert.equal(new Set(files).size,13);
    for(const row of v.files){
      assert.match(row.path,/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/);assert.ok(!row.path.includes('..'));
      const path='docs/backend/judson/'+row.path,bytes=await readFile(resolve(project,path));
      if(bytes.length!==row.bytes||sha256(bytes)!==row.sha256){
        assert.ok(row.path.endsWith('.html'),'Non-HTML Judson identity drift');
        const overlay=d110NavigationOverlay.files.find(f=>f.document===path);
        assert.ok(overlay,'Judson planner navigation overlay missing');
        assert.deepEqual(overlay.source_body,{...row,path});
        assert.deepEqual(overlay.hosted_surface,identity(path,bytes));
        assert.equal(overlay.source_body_replay_exact,true);
      }
    }
    return files.map(f=>'backend/judson/'+f);
  })(),
  ...clpTeacherFiles.map(path => 'backend/clp/' + path),
  ...d110DeliveryFiles.map(path => 'backend/d110/' + path),
  ...d50DeliveryFiles.map(path => 'backend/d50/' + path),
  ...['B10.html','B10-en.html','B10-pengajar.html','B10-pengajar-en.html','b10.css','b10-controls.js','b10-model.js','b10-ui.js','data/model.json','learning-map.json','source-manifest.json','manifest.json','validation.json','package.json','B10-selection-offline.zip'].map(p=>'backend/b10/'+p),
  'backend/a00/A00.html',
  ...['ledger.html','ledger-en.html',...['ledger.json','source.zip','source-lock.json','manifest.json',
      'source-map.csv','choices.csv','native-manifest.json','modules.tsv','source-witnesses.tsv','target-witnesses.tsv',
      'artifacts.jsonl','corrections.jsonl','terms.jsonl','toolchain.json','native-LICENSE.txt','rights.jsonl','resources.jsonl'].map(p=>'native-ledger/'+p)].map(p=>'backend/a00/'+p),
  'backend/a00/A00-en.html',
  'backend/a00/A00-pengajar.html',
  'backend/a00/A00-pengajar-en.html',
  'backend/a00/a00-concept.css',
  'backend/a00/a00-controls.js',
  'backend/a00/a00-ui.js',
  'backend/a00/data/learning-map.json',
  'backend/a00/data/assessment-inventory-v1.js',
  'backend/a00/input/concept-identities.json',
  'backend/a00/input/concept-rights.json',
  'backend/a00/input/localized-terms.json',
  'backend/a00/input/module-crosswalks.json',
  'backend/a00/input/native-curriculum-contract.json',
  'backend/a00/input/neutral-graph.json',
  'backend/a00/input/source-lock.json',
  'backend/a00/learning-map.json',
  'backend/a00/manifest.json',
  'backend/a00/validation.json',
  'backend/a00/package.json',
  'backend/a00/A00-concept-teacher-offline.zip',
  'backend/a10/A10.html',
  'backend/a10/A10-en.html',
  'backend/a10/A10-pengajar.html',
  'backend/a10/A10-pengajar-en.html',
  'backend/a10/capabilities.json',
  'backend/a10/claim-boundary.json',
  'backend/a10/validation.json',
  'backend/a10/manifest.json',
  'backend/a10/source-lock.json',
  'backend/a10/learning-map.json',
  'backend/a10/data/concept-index.jsonl',
  'backend/a10/data/corrections-index.jsonl',
  'backend/a10/data/exercise-index.jsonl',
  'backend/a10/data/module-index.jsonl',
  'backend/a10/data/native-record-ledger.json',
  'backend/a10/data/pedagogical-relation-index.jsonl',
  'backend/a10/data/placement-index.jsonl',
  'backend/a10/data/rights-index.jsonl',
  'backend/a10/data/terms-index.jsonl',
  'backend/a10/data/terminology-history-index.jsonl',
  'backend/a10/data/translation-index.jsonl',
  'backend/a10/data/unit-reference-index.jsonl',
  'backend/a10/data/pdf-route-evidence.json',
  'backend/a10/data/html-route-evidence.json',
  'backend/a10/data/english-source-mirror.json',
  'backend/a10/data/learning-map.json',
  'backend/a10/data/capabilities.json',
  'backend/a10/data/claim-boundary.json',
  'backend/coverage.html',
  'backend/program-backend-coverage.json',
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
  'backend/a30/A30.html',
  'backend/a30/A30-pengajar.html',
  'backend/a30/capabilities.json',
  'backend/a30/claim-boundary.json',
  'backend/a30/data/concept-index.jsonl',
  'backend/a30/data/corrections-index.jsonl',
  'backend/a30/data/exercise-index.jsonl',
  'backend/a30/data/chapter-index.jsonl',
  'backend/a30/data/module-index.jsonl',
  'backend/a30/data/native-record-ledger.json',
  'backend/a30/data/pedagogical-relation-index.jsonl',
  'backend/a30/data/rights-index.jsonl',
  'backend/a30/data/segment-state-summary.json',
  'backend/a30/data/terms-index.jsonl',
  'backend/a30/educator-map.json',
  'backend/a30/learning-map.json',
  'backend/a30/public-evidence.json',
  'backend/a30/public-native-readback.json',
  'backend/a30/source-lock.json',
  'backend/a30/validation.json',
  'backend/b80/B80.html',
  'backend/b80/B80-pengajar.html',
  'backend/b80/learning-map.json',
  'backend/b80/validation.json',
  'backend/b40/B40.html',
  'backend/b40/B40-pengajar.html',
  'backend/b40/learning-map.json',
  'backend/b40/educator-map.json',
  'backend/b40/concept-index.json',
  'backend/b40/relation-index.json',
  'backend/b40/rights-and-terms.json',
  'backend/b40/ledger-references.json',
  'backend/b40/public-evidence.json',
  'backend/b40/manifest.json',
  'backend/b40/validation.json',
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
  'backend/b95/B95.html',
  'backend/b95/B95-pengajar.html',
  'backend/b95/capabilities.json',
  'backend/b95/claim-boundary.json',
  'backend/b95/data/concept-index.jsonl',
  'backend/b95/data/corrections-index.jsonl',
  'backend/b95/data/evidence-index.jsonl',
  'backend/b95/data/exercise-index.jsonl',
  'backend/b95/data/localization-index.jsonl',
  'backend/b95/data/native-record-index.jsonl',
  'backend/b95/data/relation-index.jsonl',
  'backend/b95/data/release-inventory.json',
  'backend/b95/data/rights-index.jsonl',
  'backend/b95/data/segment-index.jsonl',
  'backend/b95/data/terms-index.jsonl',
  'backend/b95/data/unit-index.jsonl',
  'backend/b95/educator-map.json',
  'backend/b95/learning-map.json',
  'backend/b95/manifest.json',
  'backend/b95/public-evidence.json',
  'backend/b95/public-native-readback.json',
  'backend/b95/source-lock.json',
  'backend/b95/validation.json',
  'backend/c60/C60.html',
  'backend/c60/C60-pengajar.html',
  'backend/c60/capabilities.json',
  'backend/c60/learning-map.json',
  'backend/c60/educator-map.json',
  'backend/c60/concept-index.json',
  'backend/c60/relation-index.json',
  'backend/c60/rights-and-terms.json',
  'backend/c60/ledger-references.json',
  'backend/c60/native-id-index.json',
  'backend/c60/public-evidence.json',
  'backend/c60/claim-boundary.json',
  'backend/c60/manifest.json',
  'backend/c60/validation.json',
  'backend/d70/D70.html',
  'backend/d70/D70-pengajar.html',
  'backend/d70/learning-map.json',
  'backend/d70/validation.json',
  'backend/d90/D90.html',
  'backend/d90/D90-pengajar.html',
  'backend/d90/capabilities.json',
  'backend/d90/learning-map.json',
  'backend/d90/educator-map.json',
  'backend/d90/public-evidence.json',
  'backend/d90/claim-boundary.json',
  'backend/d90/data/rights-index.jsonl',
  'backend/d90/data/corrections-index.jsonl',
  'backend/d90/data/terms-index.jsonl',
  'backend/d90/validation.json',
  'backend/d10/D10.html',
  'backend/d10/D10-pengajar.html',
  'backend/d10/learning-map.json',
  'backend/d10/educator-map.json',
  'backend/d10/rights-and-terms.json',
  'backend/d10/ledger-references.json',
  'backend/d10/validation.json',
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
  'backend/d100/D100.html',
  'backend/d100/D100-pengajar.html',
  'backend/d100/learning-map.json',
  'backend/d100/validation.json',
  'backend/d120/D120.html',
  'backend/d120/D120-pengajar.html',
  'backend/d120/learning-map.json',
  'backend/d120/educator-map.json',
  'backend/d120/validation.json',
  'backend/c110/C110.html',
  'backend/c110/C110-pengajar.html',
  'backend/c110/learning-map.json',
  'backend/c110/educator-map.json',
  'backend/c110/translation-alignments.json',
  'backend/c110/rights-and-terms.json',
  'backend/c110/ledger-references.json',
  'backend/c110/validation.json',
  'backend/c120/C120.html',
  'backend/c120/C120-pengajar.html',
  'backend/c120/learning-map.json',
  'backend/c120/educator-map.json',
  'backend/c120/rights-and-terms.json',
  'backend/c120/ledger-references.json',
  'backend/c120/validation.json',
  'backend/c140/C140.html',
  'backend/c140/learning-map.json',
  'backend/c140/validation.json',
  'backend/c70/C70.html',
  'backend/c70/C70-pengajar.html',
  'backend/c70/learning-map.json',
  'backend/c70/educator-map.json',
  'backend/c70/concept-index.json',
  'backend/c70/relation-index.json',
  'backend/c70/rights-and-terms.json',
  'backend/c70/ledger-references.json',
  'backend/c70/public-evidence.json',
  'backend/c70/validation.json',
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
  'data/learner-tools-v1.json',
  'data/modular-backend-pattern-index-v1.json',
  'data/modular-backend-pattern-index-v2.json',
  'data/v23-adapter-index-v1.json',
  'data/v23-adapter-index-v2.json',
  'data/clp-successor/v0.62.17/v23-adapter-index-v2.json',
  'data/feature-adoption-provenance-v1.json',
  'data/comparison-evidence-manifest-v1.json',
  'data/modular-backend-snapshot-v2-validation-receipt.json',
  'schema/course-capsule-v1/course-capsule-v1.schema.json',
  'schema/course-capsule-v1/backend-design-policy-v1.schema.json',
  'schema/course-capsule-v1/public-baseline-v1.schema.json',
  'schema/course-capsule-v1/v2/canonical-terminology-register-policy-v1.schema.json',
  'schema/course-capsule-v1/v2/terminology-concept-record-v1.schema.json',
  'schema/v1/learner-tools-v1.schema.json',
  'schema/v1/v23-adapter-index-v1.schema.json',
  'schema/v2/v23-adapter-index-v2.schema.json',
  'schema/v2/modular-backend-pattern-index-v2.schema.json',
  'schema/v2/feature-adoption-provenance-v1.schema.json',
  'schema/v2/comparison-evidence-manifest-v1.schema.json',
];
const docsBytes = Object.fromEntries(await Promise.all(logicalFiles.map(async (path) => [path, await readFile(resolve(project, 'docs', path))])));
const d100IdEvidence=await loadD100IndonesianEvidence(project);
for(const name of d100IdFiles)assert.deepEqual(docsBytes[`data/course-capsule-v1/d100-indonesian-evidence-v1/${name}`],d100IdEvidence.bytes[name],'D100 hosted Indonesian evidence drift');
const html = docsBytes['backend/index.html'].toString('utf8');
const css = docsBytes['backend/backend.css'].toString('utf8');
const js = docsBytes['backend/backend.js'].toString('utf8');
const rows = JSON.parse(docsBytes['data/course-capsule-v1/course-capsules.json'].toString('utf8'));
const jsonlRows = docsBytes['data/course-capsule-v1/course-capsules.jsonl'].toString('utf8').trimEnd().split('\n').map(JSON.parse);
const manifest = JSON.parse(docsBytes['data/course-capsule-v1/manifest.json'].toString('utf8'));
const validation = JSON.parse(docsBytes['data/course-capsule-v1/validation-receipt.json'].toString('utf8'));
const publicLearnerTools = JSON.parse(docsBytes['data/learner-tools-v1.json'].toString('utf8'));
const judsonC30Html = docsBytes['backend/judson/C30.html'].toString('utf8');
const judsonC40Html = docsBytes['backend/judson/C40.html'].toString('utf8');
const judsonChapters = JSON.parse(docsBytes['backend/judson/chapters.json'].toString('utf8'));
const judsonRouteEvidenceBytes = docsBytes['backend/judson/route-evidence.json'];
const judsonRouteEvidence = JSON.parse(judsonRouteEvidenceBytes.toString('utf8'));
const judsonValidation = JSON.parse(docsBytes['backend/judson/validation.json'].toString('utf8'));
const openLogicHtml = docsBytes['backend/openlogic/C80.html'].toString('utf8');
const openLogicRoute = JSON.parse(docsBytes['backend/openlogic/learner-route.json'].toString('utf8'));
const openLogicValidation = JSON.parse(docsBytes['backend/openlogic/validation.json'].toString('utf8'));
const c130Html = docsBytes['backend/c130/C130.html'].toString('utf8');
const c130Route = JSON.parse(docsBytes['backend/c130/learner-route.json'].toString('utf8'));
const c130Validation = JSON.parse(docsBytes['backend/c130/validation.json'].toString('utf8'));
const v23AdapterIndex = JSON.parse(docsBytes['data/v23-adapter-index-v1.json'].toString('utf8'));
const v23AdapterIndexV2 = JSON.parse(docsBytes['data/v23-adapter-index-v2.json'].toString('utf8'));
const clpSuccessorIndex = JSON.parse(docsBytes['data/clp-successor/v0.62.17/v23-adapter-index-v2.json'].toString('utf8'));
const clpSuccessorAuthority = await readFile(resolve(project, 'backend/course-capsule-v1/authority/clp-family-v231/v23-adapter-index-v2.json'));
// The authority stays sealed; its public copy may differ only by links to removed Zenodo records (410 Gone)
// replaced with their GitHub successors, each read back anonymously in the successor record.
const removedRecordSuccessors = JSON.parse(await readFile(resolve(project, 'backend/authority/removed-record-url-successors-20261119.json'), 'utf8'));
let clpSuccessorExpected = clpSuccessorAuthority.toString('utf8');
for (const successor of removedRecordSuccessors.successors) {
  assert.match(successor.from, /^https:\/\/zenodo\.org\/records\/\d+\/files\//, 'Successor must replace a removed Zenodo file link.');
  assert.match(successor.to, /^https:\/\/github\.com\/KokunoYumeto\/[\w.-]+\/releases\/download\//, 'Successor must be a GitHub release file.');
  assert.equal(successor.http_status, 200); assert.match(successor.sha256, /^[0-9a-f]{64}$/); assert.ok(successor.bytes > 0);
  assert.notEqual(successor.former_identity_matches, false, 'Successor bytes differ from the removed record.');
  clpSuccessorExpected = clpSuccessorExpected.split(successor.from).join(successor.to);
}
assert.equal(docsBytes['data/clp-successor/v0.62.17/v23-adapter-index-v2.json'].toString('utf8'), clpSuccessorExpected, 'CLP successor public index differs from its authority.');
// The frozen CLP successor index predates the later A10 and D50 central
// admissions and must stay byte-stable. The live course capsules add both
// roles without rewriting that history.
const expectedFrozenSuccessorAdapterRoles = ['A00', 'B10', 'B20', 'B30', 'B50', 'B60', 'C30', 'C40', 'C80', 'C130', 'D20', 'D60', 'D110'];
const expectedLiveAdapterRoles = [...expectedFrozenSuccessorAdapterRoles, 'A10', 'D50'];
const expectedCapabilityAdapterRoles = ['A20', 'A30', 'B40', 'B70', 'B80', 'B90', 'B95', 'C10', 'C20', 'C50', 'C60', 'C70', 'C90', 'C100', 'C110', 'C120', 'C140', 'D10', 'D30', 'D40', 'D70', 'D80', 'D90', 'D100', 'D120'];
const expectedCapabilityPackageCount = 22;
const sortedIds = (ids) => [...ids].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
assert.deepEqual(sortedIds(clpSuccessorIndex.adapters.map(({ role_id }) => role_id)), sortedIds(expectedFrozenSuccessorAdapterRoles), 'Frozen successor adapter role set differs.');
assert.equal(new Set(clpSuccessorIndex.packages.map(({ package_id }) => package_id)).size, 9);
assert.equal(clpSuccessorIndex.packages.length, 9);
const patternIndexV2 = JSON.parse(docsBytes['data/modular-backend-pattern-index-v2.json'].toString('utf8'));
const featureAdoption = JSON.parse(docsBytes['data/feature-adoption-provenance-v1.json'].toString('utf8'));
const comparisonEvidence = JSON.parse(docsBytes['data/comparison-evidence-manifest-v1.json'].toString('utf8'));
const snapshotV2Receipt = JSON.parse(docsBytes['data/modular-backend-snapshot-v2-validation-receipt.json'].toString('utf8'));
const publicDesignPolicy = JSON.parse(docsBytes['data/course-capsule-v1/backend-design-policy-v1.json'].toString('utf8'));
const publicBaseline = JSON.parse(docsBytes['data/course-capsule-v1/public-baseline-v0.62.12.json'].toString('utf8'));
const publicTerminologyPolicy = JSON.parse(docsBytes['data/course-capsule-v1/terminology-policy-v1/canonical-register-policy.json'].toString('utf8'));
const [authorityLearnerToolsBytes, authorityLearnerToolsSchemaBytes, integrationOverrideBytes, authorityDesignPolicyBytes, authorityBaselineBytes, authorityDesignPolicySchemaBytes, authorityBaselineSchemaBytes, authorityTerminologyReadmeBytes, authorityTerminologyPolicyBytes, authorityTerminologyChecksumsBytes, authorityTerminologyPolicySchemaBytes, authorityTerminologyConceptSchemaBytes] = await Promise.all([
  readFile(resolve(project, 'backend/authority/learner-tools-v1.json')),
  readFile(resolve(project, 'schemas/v1/learner-tools-v1.schema.json')),
  readFile(resolve(project, 'backend/course-capsule-v1/authority/integration-overrides-v1.json')),
  readFile(resolve(project, 'backend/course-capsule-v1/authority/backend-design-policy-v1.json')),
  readFile(resolve(project, 'backend/course-capsule-v1/authority/public-baseline-v0.62.12.json')),
  readFile(resolve(project, 'schemas/course-capsule-v1/backend-design-policy-v1.schema.json')),
  readFile(resolve(project, 'schemas/course-capsule-v1/public-baseline-v1.schema.json')),
  readFile(resolve(project, 'backend/course-capsule-v1/authority/terminology-policy-v1/README.md')),
  readFile(resolve(project, 'backend/course-capsule-v1/authority/terminology-policy-v1/canonical-register-policy.json')),
  readFile(resolve(project, 'backend/course-capsule-v1/authority/terminology-policy-v1/checksums.sha256')),
  readFile(resolve(project, 'schemas/course-capsule-v1/v2/canonical-terminology-register-policy-v1.schema.json')),
  readFile(resolve(project, 'schemas/course-capsule-v1/v2/terminology-concept-record-v1.schema.json')),
]);
assert.deepEqual(docsBytes['data/learner-tools-v1.json'], authorityLearnerToolsBytes, 'Public learner-tool authority mirror drift.');
assert.deepEqual(docsBytes['schema/v1/learner-tools-v1.schema.json'], authorityLearnerToolsSchemaBytes, 'Public learner-tool schema mirror drift.');
assert.deepEqual(docsBytes['data/course-capsule-v1/backend-design-policy-v1.json'], authorityDesignPolicyBytes, 'Public design-policy mirror drift.');
assert.deepEqual(docsBytes['data/course-capsule-v1/public-baseline-v0.62.12.json'], authorityBaselineBytes, 'Public baseline mirror drift.');
assert.deepEqual(docsBytes['schema/course-capsule-v1/backend-design-policy-v1.schema.json'], authorityDesignPolicySchemaBytes, 'Public design-policy schema mirror drift.');
assert.deepEqual(docsBytes['schema/course-capsule-v1/public-baseline-v1.schema.json'], authorityBaselineSchemaBytes, 'Public baseline schema mirror drift.');
assert.deepEqual(docsBytes['data/course-capsule-v1/terminology-policy-v1/README.md'], authorityTerminologyReadmeBytes, 'Public terminology-policy README mirror drift.');
assert.deepEqual(docsBytes['data/course-capsule-v1/terminology-policy-v1/canonical-register-policy.json'], authorityTerminologyPolicyBytes, 'Public terminology policy mirror drift.');
assert.deepEqual(docsBytes['data/course-capsule-v1/terminology-policy-v1/checksums.sha256'], authorityTerminologyChecksumsBytes, 'Public terminology-policy checksum mirror drift.');
assert.deepEqual(docsBytes['schema/course-capsule-v1/v2/canonical-terminology-register-policy-v1.schema.json'], authorityTerminologyPolicySchemaBytes, 'Public terminology-policy schema mirror drift.');
assert.deepEqual(docsBytes['schema/course-capsule-v1/v2/terminology-concept-record-v1.schema.json'], authorityTerminologyConceptSchemaBytes, 'Public terminology concept-record schema mirror drift.');
assert.equal(publicDesignPolicy.profile, 'thin_format_neutral_zero_copy');
assert.equal(publicBaseline.release.tag, 'v0.62.12');
assert.equal(publicBaseline.release.asset_count, 100);
assert.equal(publicBaseline.zenodo.record_id, 22182000);
assert.equal(publicTerminologyPolicy.schema_id, 'interlanguage/program-matematika-indonesia-canonical-terminology-register-policy/v1');
assert.equal(publicTerminologyPolicy.locale, 'id-ID');
assert.equal(publicTerminologyPolicy.decision_procedure.length, 9);
assert.deepEqual(publicTerminologyPolicy.decision_procedure.map(({ sequence }) => sequence), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
assert.equal(publicTerminologyPolicy.termbase_contract.schema_id, 'interlanguage/program-matematika-indonesia-terminology-concept/v1');
assert.equal(publicTerminologyPolicy.probability_family_audit.status, 'evidence_required');
assert.equal(publicTerminologyPolicy.probability_family_audit.automatic_replacement_allowed, false);
assert.equal(publicTerminologyPolicy.probability_family_audit.concepts.length, 9);
assert.equal(publicTerminologyPolicy.probability_family_audit.concepts.every(({ decision_state }) => decision_state === 'evidence_required'), true);
assert.match(publicTerminologyPolicy.scope.methodology_boundary, /program's explicit synthesis/);
const terminologyPolicyChecksums = Object.fromEntries(authorityTerminologyChecksumsBytes.toString('utf8').trim().split(/\r?\n/).map((line) => {
  const match = /^([a-f0-9]{64})  (.+)$/.exec(line);
  assert.ok(match, `Malformed terminology-policy checksum row: ${line}`);
  return [match[2], match[1]];
}));
assert.deepEqual(Object.keys(terminologyPolicyChecksums).sort(), ['README.md', 'canonical-register-policy.json']);
assert.equal(terminologyPolicyChecksums['README.md'], sha256(authorityTerminologyReadmeBytes));
assert.equal(terminologyPolicyChecksums['canonical-register-policy.json'], sha256(authorityTerminologyPolicyBytes));
const authorityLearnerTools = JSON.parse(authorityLearnerToolsBytes.toString('utf8'));
const integrationOverrides = JSON.parse(integrationOverrideBytes.toString('utf8'));
assert.deepEqual(publicLearnerTools, authorityLearnerTools, 'Parsed public learner-tool authority drift.');
const authorityToolsByCourse = Object.fromEntries(authorityLearnerTools.courses.map(({ course_id, tools }) => [course_id, structuredClone(tools)]));
for (const [courseId, tools] of Object.entries(integrationOverrides.learner_tools ?? {})) {
  authorityToolsByCourse[courseId] ??= [];
  authorityToolsByCourse[courseId].push(...structuredClone(tools));
  authorityToolsByCourse[courseId].sort((left, right) => left.tool_id.localeCompare(right.tool_id));
}
const authorityToolIds = Object.values(authorityToolsByCourse).flatMap((tools) => tools.map(({ tool_id }) => tool_id));
const mainHtml = await readFile(resolve(project, 'docs/index.html'), 'utf8');

assert.equal(rows.length, 40);
assert.deepEqual(rows, jsonlRows);
assert.equal(new Set(rows.map(({ course_id }) => course_id)).size, 40);
assert.equal(rows.filter(({ course }) => course.state === 'published').length, 40);
assert.equal(rows.filter(({ course }) => course.state === 'production').length, 0);
const a10Live=rows.find(row=>row.course_id==='A10');
const a10Validation=JSON.parse(docsBytes['backend/a10/validation.json'].toString('utf8'));
const a10Caps=JSON.parse(docsBytes['backend/a10/capabilities.json'].toString('utf8'));
assert.equal(a10Live.layers.interoperability.semantic_adapter.contract_version,'2.3.1');
assert.equal(a10Live.layers.educator.status,'verified');
assert.equal(a10Live.layers.educator.unit_alignment_status,'verified');
assert.ok(a10Live.layers.learner.tools.some(tool=>tool.tool_id==='a10.open_learner_hub' && tool.href==='backend/a10/A10.html'));
assert.equal(a10Validation.result,'pass');
assert.equal(a10Validation.navigation_tests.module_filter_cases,984);
assert.equal(a10Validation.checks.independent_second_build_byte_identical,true);
assert.deepEqual(a10Caps.counts,a10Validation.counts);
assert.equal(a10Caps.counts.exercises,9406);
assert.equal(a10Caps.counts.solutions,6106);
assert.equal(a10Caps.counts.missing_solutions,3300);
assert.equal(a10Caps.counts.verified_exercise_reading_routes,0);
for(const path of ['backend/a10/A10.html','backend/a10/A10-en.html','backend/a10/A10-pengajar.html','backend/a10/A10-pengajar-en.html']){
  const page=docsBytes[path].toString('utf8');
  assert.ok(page.includes('data/rights-index.jsonl'));
  assert.ok(!page.includes('href="../data/'));
  assert.ok(page.includes('id="a10-data"'));
}
// Declared material, verified material and precise unit alignment are distinct.
// C130 verifies the 227 selected exercise/activity references, not all native
// solution locations. B20 adds structural spans and printed start pages; its
// original native file-only states remain immutable beneath that overlay.
assert.deepEqual(sortedIds(rows.filter(row => !row.layers.educator.features.length && !row.layers.educator.resources.length).map(row => row.course_id)), []);
const c80Teacher = rows.find(row => row.course_id === 'C80').layers.educator;
assert.equal(c80Teacher.status, 'verified');
assert.equal(c80Teacher.unit_alignment_status, 'verified');
assert.deepEqual(c80Teacher.features, ['exercise_bank', 'remix_selectors']);
assert.deepEqual(c80Teacher.resources.map(row => row.id).sort(), ['C80:openlogic-teacher-en', 'C80:openlogic-teacher-id']);
for (const lang of ['id', 'en']) {
  const resource = c80Teacher.resources.find(row => row.id === 'C80:openlogic-teacher-' + lang);
  const path = 'backend/openlogic-teacher/C80.teacher' + (lang === 'en' ? '.en' : '') + '.html';
  assert.equal(resource.url, 'https://kokunoyumeto.github.io/program-matematika-indonesia/' + path);
  assert.equal(resource.bytes, docsBytes[path].length);
  assert.equal(resource.sha256, sha256(docsBytes[path]));
}
const c130Teacher=rows.find(row=>row.course_id==='C130').layers.educator;
assert.deepEqual(c130Teacher.features,['activities_labs','exercise_bank','remix_selectors']);
for(const lang of ['id','en']){
  const resource=c130Teacher.resources.find(r=>r.id==='C130:teacher-'+lang);
  const path='backend/c130-teacher/C130.teacher'+(lang==='en'?'.en':'')+'.html';
  assert.equal(resource.url,'https://kokunoyumeto.github.io/program-matematika-indonesia/'+path);
  assert.equal(resource.bytes,docsBytes[path].length);assert.equal(resource.sha256,sha256(docsBytes[path]));
  const ledgerResource=c130Teacher.resources.find(r=>r.id==='C130:native-ledger-'+lang);
  const ledgerPath='backend/c130-native/ledger'+(lang==='en'?'.en':'')+'.html';
  assert.ok(ledgerResource,'C130 localized native ledger resource missing');
  assert.equal(ledgerResource.url,'https://kokunoyumeto.github.io/program-matematika-indonesia/'+ledgerPath);
  assert.equal(ledgerResource.bytes,docsBytes[ledgerPath].length);assert.equal(ledgerResource.sha256,sha256(docsBytes[ledgerPath]));
}
assert.deepEqual(sortedIds(rows.filter(row => row.layers.educator.status !== 'verified').map(row => row.course_id)), []);
assert.deepEqual(sortedIds(rows.filter(row => row.layers.educator.unit_alignment_status !== 'verified').map(row => row.course_id)), []);
// The v2 snapshot below remains immutable at nine bindings. The live capsules
// additionally admit the four CLP roles; test the exact role set, not just a count.
assert.deepEqual(sortedIds(rows.filter((row) => ['verified', 'legacy_verified'].includes(row.layers.interoperability.semantic_adapter.status) && row.layers.interoperability.semantic_adapter.contract_version === '2.3.1').map(({ course_id }) => course_id)), sortedIds(expectedLiveAdapterRoles));
assert.deepEqual(
  sortedIds(rows.filter((row) => ['verified', 'legacy_verified'].includes(row.layers.interoperability.semantic_adapter.status) && row.layers.interoperability.semantic_adapter.contract_version !== '2.3.1').map(({ course_id }) => course_id)),
  sortedIds(expectedCapabilityAdapterRoles),
);
assert.equal(manifest.summary.verified_semantic_adapter_count, expectedLiveAdapterRoles.length + expectedCapabilityAdapterRoles.length);
const b80 = rows.find(row=>row.course_id==='B80');
assert.equal(b80.layers.interoperability.semantic_adapter.contract_version,'course-learning-capability/1');
assert.equal(b80.layers.interoperability.semantic_adapter.status,'verified');
assert.equal(b80.layers.learner.tools.length,2);
assert.equal(b80.layers.educator.resources.length,1);
assert.equal(JSON.parse(docsBytes['backend/b80/validation.json']).state,'pass');
assert.equal(JSON.parse(docsBytes['backend/d70/validation.json']).result,'PASS');
assert.equal(JSON.parse(docsBytes['backend/d100/validation.json']).state,'pass');
const a20 = rows.find(row=>row.course_id==='A20');
const a20Validation = JSON.parse(docsBytes['backend/a20/validation.json']);
const a20Capabilities = JSON.parse(docsBytes['backend/a20/capabilities.json']);
const a20LearningMap = JSON.parse(docsBytes['backend/a20/learning-map.json']);
const a20EducatorMap = JSON.parse(docsBytes['backend/a20/educator-map.json']);
const a20PublicEvidence = JSON.parse(docsBytes['backend/a20/public-evidence.json']);
const a20PublicNativeReadback = JSON.parse(docsBytes['backend/a20/public-native-readback.json']);
const a20ClaimBoundary = JSON.parse(docsBytes['backend/a20/claim-boundary.json']);
const a20SourceLock = JSON.parse(docsBytes['backend/a20/source-lock.json']);
const a30 = rows.find(row => row.course_id === 'A30');
const b95 = rows.find(row => row.course_id === 'B95');
const c140 = rows.find(row => row.course_id === 'C140');
const a30Validation = JSON.parse(docsBytes['backend/a30/validation.json']);
const a30Capabilities = JSON.parse(docsBytes['backend/a30/capabilities.json']);
const a30LearningMap = JSON.parse(docsBytes['backend/a30/learning-map.json']);
const a30EducatorMap = JSON.parse(docsBytes['backend/a30/educator-map.json']);
const a30PublicEvidence = JSON.parse(docsBytes['backend/a30/public-evidence.json']);
const a30PublicNativeReadback = JSON.parse(docsBytes['backend/a30/public-native-readback.json']);
const a30ClaimBoundary = JSON.parse(docsBytes['backend/a30/claim-boundary.json']);
const a30SourceLock = JSON.parse(docsBytes['backend/a30/source-lock.json']);
const a30AdapterManifest = JSON.parse(await readFile(resolve(project, 'backend/course-capsule-v1/adapters/a30-capability-v1/manifest.json')));
const a30AdapterValidationBytes = await readFile(resolve(project, 'backend/course-capsule-v1/adapters/a30-capability-v1/validation.json'));
const b95Html = docsBytes['backend/b95/B95.html'].toString('utf8');
const b95EducatorHtml = docsBytes['backend/b95/B95-pengajar.html'].toString('utf8');
const b95Capabilities = JSON.parse(docsBytes['backend/b95/capabilities.json']);
const b95LearningMap = JSON.parse(docsBytes['backend/b95/learning-map.json']);
const b95EducatorMap = JSON.parse(docsBytes['backend/b95/educator-map.json']);
const b95PublicEvidence = JSON.parse(docsBytes['backend/b95/public-evidence.json']);
const b95PublicNativeReadback = JSON.parse(docsBytes['backend/b95/public-native-readback.json']);
const b95ClaimBoundary = JSON.parse(docsBytes['backend/b95/claim-boundary.json']);
const b95ReleaseInventory = JSON.parse(docsBytes['backend/b95/data/release-inventory.json']);
const b95SourceLock = JSON.parse(docsBytes['backend/b95/source-lock.json']);
const b95Validation = JSON.parse(docsBytes['backend/b95/validation.json']);
const b95PublicManifest = JSON.parse(docsBytes['backend/b95/manifest.json']);
const b95AdapterManifest = JSON.parse(await readFile(resolve(project, 'backend/course-capsule-v1/adapters/b95-capability-v1/manifest.json')));
const b95AdapterValidationBytes = await readFile(resolve(project, 'backend/course-capsule-v1/adapters/b95-capability-v1/validation.json'));
const d10Validation = JSON.parse(docsBytes['backend/d10/validation.json']);
const d10LearningMap = JSON.parse(docsBytes['backend/d10/learning-map.json']);
const d10EducatorMap = JSON.parse(docsBytes['backend/d10/educator-map.json']);
const d10RightsAndTerms = JSON.parse(docsBytes['backend/d10/rights-and-terms.json']);
  const d10LedgerReferences = JSON.parse(docsBytes['backend/d10/ledger-references.json']);
const d30Html = docsBytes['backend/d30/D30.html'].toString('utf8');
const d30EducatorHtml = docsBytes['backend/d30/D30-pengajar.html'].toString('utf8');
const d30Capabilities = JSON.parse(docsBytes['backend/d30/capabilities.json']);
const d30LearningMap = JSON.parse(docsBytes['backend/d30/learning-map.json']);
const d30LearnerMap = JSON.parse(docsBytes['backend/d30/learner-map.json']);
const d30EducatorMap = JSON.parse(docsBytes['backend/d30/educator-map.json']);
const d30PublicEvidence = JSON.parse(docsBytes['backend/d30/public-evidence.json']);
const d30ClaimBoundary = JSON.parse(docsBytes['backend/d30/claim-boundary.json']);
const d30Validation = JSON.parse(docsBytes['backend/d30/validation.json']);
const d30AdapterManifest = JSON.parse(await readFile(resolve(project, 'backend/course-capsule-v1/adapters/d30-capability-v1/manifest.json')));
const d30AdapterValidationBytes = await readFile(resolve(project, 'backend/course-capsule-v1/adapters/d30-capability-v1/validation.json'));
const centralNavigationOverlay = JSON.parse(await readFile(resolve(project, 'backend/authority/central-course-surface-navigation-overlay-v1.json')));
const d120Validation = JSON.parse(docsBytes['backend/d120/validation.json']);
const d120LearningMap = JSON.parse(docsBytes['backend/d120/learning-map.json']);
const d120EducatorMap = JSON.parse(docsBytes['backend/d120/educator-map.json']);
assert.equal(d120Validation.state,'pass');
const d90Validation = JSON.parse(docsBytes['backend/d90/validation.json']);
const d90LearningMap = JSON.parse(docsBytes['backend/d90/learning-map.json']);
const d90EducatorMap = JSON.parse(docsBytes['backend/d90/educator-map.json']);
const d90Capabilities = JSON.parse(docsBytes['backend/d90/capabilities.json']);
const d90PublicEvidence = JSON.parse(docsBytes['backend/d90/public-evidence.json']);
const d90ClaimBoundary = JSON.parse(docsBytes['backend/d90/claim-boundary.json']);
const c60Validation = JSON.parse(docsBytes['backend/c60/validation.json']);
const c60Capabilities = JSON.parse(docsBytes['backend/c60/capabilities.json']);
const c60LearningMap = JSON.parse(docsBytes['backend/c60/learning-map.json']);
const c60EducatorMap = JSON.parse(docsBytes['backend/c60/educator-map.json']);
const c60ConceptIndex = JSON.parse(docsBytes['backend/c60/concept-index.json']);
const c60RelationIndex = JSON.parse(docsBytes['backend/c60/relation-index.json']);
const c60RightsAndTerms = JSON.parse(docsBytes['backend/c60/rights-and-terms.json']);
const c60LedgerReferences = JSON.parse(docsBytes['backend/c60/ledger-references.json']);
const c60NativeIdIndex = JSON.parse(docsBytes['backend/c60/native-id-index.json']);
const c60PublicEvidence = JSON.parse(docsBytes['backend/c60/public-evidence.json']);
const c60ClaimBoundary = JSON.parse(docsBytes['backend/c60/claim-boundary.json']);
const c60Manifest = JSON.parse(docsBytes['backend/c60/manifest.json']);
const c120Validation = JSON.parse(docsBytes['backend/c120/validation.json']);
const c120LearningMap = JSON.parse(docsBytes['backend/c120/learning-map.json']);
const c120EducatorMap = JSON.parse(docsBytes['backend/c120/educator-map.json']);
const c120RightsAndTerms = JSON.parse(docsBytes['backend/c120/rights-and-terms.json']);
const c120LedgerReferences = JSON.parse(docsBytes['backend/c120/ledger-references.json']);
assert.equal(c120Validation.state,'pass');
const c110Validation = JSON.parse(docsBytes['backend/c110/validation.json']);
const c110LearningMap = JSON.parse(docsBytes['backend/c110/learning-map.json']);
const c110EducatorMap = JSON.parse(docsBytes['backend/c110/educator-map.json']);
const c110Alignments = JSON.parse(docsBytes['backend/c110/translation-alignments.json']);
const c110RightsAndTerms = JSON.parse(docsBytes['backend/c110/rights-and-terms.json']);
const c110LedgerReferences = JSON.parse(docsBytes['backend/c110/ledger-references.json']);
assert.equal(c110Validation.state,'pass');
const c70Validation = JSON.parse(docsBytes['backend/c70/validation.json']);
const c70LearningMap = JSON.parse(docsBytes['backend/c70/learning-map.json']);
const c70EducatorMap = JSON.parse(docsBytes['backend/c70/educator-map.json']);
const c70ConceptIndex = JSON.parse(docsBytes['backend/c70/concept-index.json']);
const c70RelationIndex = JSON.parse(docsBytes['backend/c70/relation-index.json']);
const c70RightsAndTerms = JSON.parse(docsBytes['backend/c70/rights-and-terms.json']);
const c70LedgerReferences = JSON.parse(docsBytes['backend/c70/ledger-references.json']);
const c70PublicEvidence = JSON.parse(docsBytes['backend/c70/public-evidence.json']);
assert.equal(c70Validation.state,'pass');
const b40Validation = JSON.parse(docsBytes['backend/b40/validation.json']);
const b40LearningMap = JSON.parse(docsBytes['backend/b40/learning-map.json']);
const b40EducatorMap = JSON.parse(docsBytes['backend/b40/educator-map.json']);
const b40ConceptIndex = JSON.parse(docsBytes['backend/b40/concept-index.json']);
const b40RelationIndex = JSON.parse(docsBytes['backend/b40/relation-index.json']);
const b40RightsAndTerms = JSON.parse(docsBytes['backend/b40/rights-and-terms.json']);
const b40LedgerReferences = JSON.parse(docsBytes['backend/b40/ledger-references.json']);
const b40PublicEvidence = JSON.parse(docsBytes['backend/b40/public-evidence.json']);
const b40Manifest = JSON.parse(docsBytes['backend/b40/manifest.json']);
assert.equal(b40Validation.state,'pass');
const c140Validation = JSON.parse(docsBytes['backend/c140/validation.json']);
const c140LearningMap = JSON.parse(docsBytes['backend/c140/learning-map.json']);
assert.equal(rows.filter((row) => Object.keys(row.layers).sort().join(',') === 'curriculum,educator,federation,interoperability,learner,production,translation').length, 40);
assert.equal(rows.filter((row) => row.learner_directed && row.open_access_policy.public_access_required).length, 40);
for (const row of rows) assert.deepEqual(row.layers.learner.tools, authorityToolsByCourse[row.course_id] ?? [], `${row.course_id}: public capsule learner-tool drift.`);
assert.equal(rows.filter((row) => row.layers.interoperability.design_policy?.profile === 'thin_format_neutral_zero_copy').length, 40);
assert.equal(manifest.summary.course_count, 40);
assert.deepEqual(sortedIds(Object.keys(authorityToolsByCourse)), sortedIds(rows.map(row => row.course_id)));
assert.equal(authorityToolIds.length, 59);
assert.ok(authorityToolsByCourse.D80.some(t=>t.tool_id==='d80.native_ledger'&&t.href==='backend/d80/native-ledger/ledger.html'));
for(const key of ['ledger_status','terminology_status','corrections_status'])
  assert.equal(rows.find(r=>r.course_id==='D80').layers.translation[key],'available_unverified');
for (const [course, href] of [['D20','backend/d20/D20.html'],['D50','backend/d50/index.html'],['D60','backend/d60/D60.html']]) {
  assert.deepEqual(authorityToolsByCourse[course].map(({tool_id,href}) => ({tool_id,href})),
    [...(['D20','D60'].includes(course)?[{tool_id:course.toLowerCase()+'.native_ledger',href:'backend/'+course.toLowerCase()+'/native-ledger/ledger.html'}]:[]),
      {tool_id:course.toLowerCase()+'.open_learner_hub',href}]);
  const capsule=rows.find(row=>row.course_id===course);
  assert.equal(capsule.layers.educator.unit_alignment_status,'verified');
  if(['D20','D60'].includes(course)) {
    for(const locale of ['id','en']){
      const resource=capsule.layers.educator.resources.find(r=>r.id===course+':native-ledger-'+locale);
      const path='backend/'+course.toLowerCase()+'/native-ledger/'+(locale==='en'?'ledger-en.html':'ledger.html');
      assert.ok(resource); assert.equal(resource.url,'https://kokunoyumeto.github.io/program-matematika-indonesia/'+path);
      assert.deepEqual([resource.bytes,resource.sha256],[docsBytes[path].length,sha256(docsBytes[path])]);
    }
    for(const key of ['ledger_status','terminology_status','corrections_status'])
      assert.equal(capsule.layers.translation[key],'available_unverified');
  }
}
const d50HostedMap=JSON.parse(docsBytes['backend/d50/learning-map.json']);
assert.equal(d50HostedMap.units.length,1223);
assert.equal(d50HostedMap.content_locale,'id-ID');
assert.equal(d50HostedValidation.new_translation,false);
assert.equal(d50HostedValidation.source_body_unchanged,true);
assert.deepEqual(authorityToolsByCourse.B10.map(x=>x.tool_id),['b10-selection-v1']);
const b10Public=JSON.parse(docsBytes['backend/b10/manifest.json']);
assert.equal(b10Public.schema,'b10-selection-public-manifest/1');
const b10Expected=logicalFiles.filter(p=>p.startsWith('backend/b10/')&&p!=='backend/b10/manifest.json').map(p=>p.slice('backend/b10/'.length)).sort();
const b10Names=b10Public.files.map(file=>file.path);
assert.equal(new Set(b10Names).size,b10Names.length,'Duplicate B10 public manifest entry.');
assert.deepEqual(b10Names.slice().sort(),b10Expected,'Incomplete B10 public manifest inventory.');
for(const file of b10Public.files){const bytes=docsBytes['backend/b10/'+file.path];assert.ok(bytes);assert.equal(bytes.length,file.bytes);assert.equal(sha256(bytes),file.sha256);}
assert.deepEqual(authorityToolsByCourse.A00.map(({tool_id})=>tool_id),['a00-assessment-map-v1','a00-concept-teacher-v1']);
assert.equal(new Set(authorityToolIds).size, authorityToolIds.length, 'Duplicate public learner-tool identity.');
assert.deepEqual(authorityToolsByCourse.A10.map(({ tool_id }) => tool_id), ['a10.open_learner_hub']);
assert.equal(manifest.summary.learner_tool_course_count, Object.keys(authorityToolsByCourse).length);
assert.equal(manifest.summary.learner_tool_count, authorityToolIds.length);
assert.equal(manifest.summary.published_count, 40);
assert.equal(manifest.summary.production_count, 0);
assert.equal(manifest.design_policy.profile, 'thin_format_neutral_zero_copy');
assert.equal(manifest.design_policy.authority.sha256, sha256(authorityDesignPolicyBytes));
assert.equal(manifest.design_policy.schema.sha256, sha256(authorityDesignPolicySchemaBytes));
assert.equal(manifest.public_baseline.version, 'v0.62.12');
assert.equal(manifest.public_baseline.authority.sha256, sha256(authorityBaselineBytes));
assert.equal(manifest.public_baseline.schema.sha256, sha256(authorityBaselineSchemaBytes));
assert.equal(validation.state, 'pass');
assert.equal(validation.checks.seven_layer_rows, 40);
assert.equal(validation.checks.published_count, 40);
assert.equal(validation.checks.production_count, 0);
assert.equal(validation.checks.learner_tool_course_count, 40);
assert.equal(validation.checks.learner_tool_count, 59);
assert.equal(validation.checks.learner_tool_authority_equality, 'pass');
assert.equal(validation.peer_replay.byte_identical, true);

assert.equal(b95.course.state, 'published');
assert.equal(b95.course_native.status, 'verified');
assert.equal(b95.layers.interoperability.semantic_adapter.status, 'verified');
assert.equal(b95.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.deepEqual(b95.layers.learner.tools.map(({ tool_id, href }) => ({ tool_id, href })), [
  { tool_id: 'b95.open_learner_hub', href: 'backend/b95/B95.html' },
]);
assert.equal(b95.layers.learner.tools[0].page.path, 'docs/backend/b95/B95.html');
assert.equal(b95.layers.learner.tools[0].resource.path, 'docs/backend/b95/learning-map.json');
assert.equal(b95.layers.learner.tools[0].evidence.path, 'docs/backend/b95/validation.json');
assert.equal(b95Validation.result, 'pass');
assert.equal(b95Validation.course_id, 'B95');
assert.equal(b95LearningMap.course_id, 'B95');
assert.equal(b95LearningMap.schema, 'b95-learner-map/1');
assert.equal(b95LearningMap.body_content_embedded, false);
assert.match(docsBytes['backend/b95/B95.html'].toString('utf8'), /<h1>Peta belajar statistika berbasis data<\/h1>/);

assert.equal(c140.course.state, 'published');
assert.equal(c140.course_native.status, 'available_unverified');
assert.equal(c140.layers.interoperability.semantic_adapter.status, 'verified');
assert.equal(c140.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.deepEqual(c140.layers.learner.tools.map(({ tool_id, href }) => ({ tool_id, href })), [
  { tool_id: 'c140.open_learner_hub', href: 'backend/c140/C140.html' },
]);
assert.equal(c140.layers.learner.tools[0].page.path, 'docs/backend/c140/C140.html');
assert.equal(c140.layers.learner.tools[0].resource.path, 'docs/backend/c140/learning-map.json');
assert.equal(c140.layers.learner.tools[0].evidence.path, 'docs/backend/c140/validation.json');
assert.equal(c140Validation.result, 'pass');
assert.equal(c140Validation.course_id, 'C140');
assert.equal(c140LearningMap.course_id, 'C140');
assert.equal(c140LearningMap.schema, 'c140-learner-map/1');
assert.equal(c140LearningMap.document_count, 54);
assert.match(docsBytes['backend/c140/C140.html'].toString('utf8'), /<h1>Statistika Matematis<\/h1>/);

const ids = rows.map(({ course_id }) => course_id);
const edges = rows.flatMap((row) => row.course.prerequisites.map((source) => [source, row.course_id]));
const incoming = Object.fromEntries(ids.map((id) => [id, 0]));
const outgoing = Object.fromEntries(ids.map((id) => [id, []]));
for (const [source, target] of edges) {
  assert.ok(ids.includes(source));
  outgoing[source].push(target);
  incoming[target] += 1;
}
const queue = ids.filter((id) => incoming[id] === 0);
let visited = 0;
while (queue.length) {
  const id = queue.shift();
  visited += 1;
  for (const target of outgoing[id]) {
    incoming[target] -= 1;
    if (incoming[target] === 0) queue.push(target);
  }
}
assert.equal(edges.length, 83);
assert.equal(visited, 40);

assert.match(html, /<html lang="id">/);
assert.match(html, /class="skip-link"/);
assert.match(html, /data-view="learner"/);
assert.match(html, /data-view="educator"/);
assert.match(html, /data-view="production"/);
assert.match(html, /data-view="interop"/);
assert.equal((html.match(/data-static-course-id=/g) ?? []).length, 40);
assert.deepEqual([...html.matchAll(/data-static-course-id="([^"]+)"/g)].map((match) => match[1]), ids);
for (const [name, expected] of Object.entries({
  total: rows.length,
  published: rows.filter((row) => row.course.state === 'published').length,
  production: rows.filter((row) => row.course.state === 'production').length,
  educator: rows.filter((row) => row.layers.educator.features.length || row.layers.educator.resources.length).length,
})) {
  const match = html.match(new RegExp(`<strong id="summary-${name}">(\\d+)</strong>`));
  assert.ok(match, `${name}: static summary is missing.`);
  assert.equal(Number(match[1]), expected, `${name}: static summary differs from data.`);
}
assert.match(html, /JSONL kanonis/);
assert.match(html, /Tanda terima validasi/);
assert.match(html, /Kebijakan backend tipis, netral-format, zero-copy/);
assert.match(html, /Baseline publik v0\.62\.12/);
assert.match(html, /href="\.\.\/data\/v23-adapter-index-v2\.json"/);
assert.match(html, /href="\.\.\/data\/clp-successor\/v0\.62\.17\/v23-adapter-index-v2\.json"/);
assert.match(html, /Ledger adopsi fitur tujuh lapis/);
assert.match(html, /overlay pascapublikasi v0\.62\.14/i);
assert.match(html, /sembilan ikatan peran memakai delapan paket yang telah terbit dan dibaca balik/);
assert.doesNotMatch(html, /publikasi paket pusat masih tertunda|pending_successor_release/);
assert.match(html, /href="\.\.\/id-ID\/courses\/A00\/latihan\/index\.html"/);
assert.match(html, /Latihan &amp; diagnosis/);
assert.match(html, /href="\.\.\/backend\/openlogic\/C80\.html"/);
assert.match(html, /Buka Open Logic lengkap/);
assert.match(html, /<p lang="en">/);
assert.match(mainHtml, /href="backend\/index\.html">Belajar &amp; mengajar<\/a>/);
assert.match(mainHtml, /href="backend\/index\.html">Buka pusat belajar &amp; mengajar<\/a>/);
assert.match(css, /font-size:\s*17px/);
assert.match(css, /@media \(max-width: 780px\)/);
assert.match(css, /prefers-reduced-motion/);
assert.match(css, /\.sr-only\s*\{[\s\S]*?clip:\s*rect\(0, 0, 0, 0\)/);
assert.match(js, /course-capsules\.json/);
assert.match(js, /prerequisite_diagnostics/);
assert.match(js, /staged_hints_answers_solutions/);
assert.match(js, /zero-copy/i);
assert.match(js, /aria-pressed/);
assert.match(html, /role="group" aria-label="Sudut pandang katalog"/);
assert.match(html, /class="filters" role="group" aria-label="Saringan katalog"/);
assert.match(html, /class="summary-strip" role="group" aria-label="Ringkasan program"/);
assert.match(html, /id="cara-baca" aria-labelledby="status-reading-title"/);
assert.match(html, /id="data-terbuka" aria-labelledby="open-data-title"/);
assert.doesNotMatch(html, /role="tab(?:list)?"/);
assert.match(js, /layer\.tools/);
assert.match(js, /machine_data_is_learner_destination/);
assert.doesNotMatch(js, /link\(tool\.resource/i, 'Backend UI must not expose raw machine data as a learner action.');
assert.match(js, /available_unverified/);
assert.match(js, /Buka sumber utama —/);
assert.match(js, /terbuka di tab baru/);
assert.match(css, /\.topbar nav\s*\{\s*display:\s*none/);
assert.doesNotMatch(css, /@media[^}]+\}\s*nav\s*\{\s*display:\s*none/i);
assert.doesNotMatch(html, />Buka sumber utama ↗</);
const staticPrimaryLabels = [...html.matchAll(/Buka sumber utama — ([A-D][0-9]{2,3}) ↗/g)].map((match) => match[1]);
assert.equal(new Set(staticPrimaryLabels).size, staticPrimaryLabels.length, 'Static primary-link accessible labels are duplicated.');
assert.ok(staticPrimaryLabels.every((id) => ids.includes(id)), 'Static primary-link label names an unknown course.');
const c80StaticStart = html.indexOf('data-static-course-id="C80"');
const c80StaticEnd = html.indexOf('data-static-course-id="C90"');
assert.ok(c80StaticStart >= 0 && c80StaticEnd > c80StaticStart);
assert.match(html.slice(c80StaticStart, c80StaticEnd), /Kesiapan akses<\/span><strong>tersedia; belum diverifikasi penuh<\/strong>/);
assert.equal((html.match(/Kesiapan akses/g) ?? []).length, 40);
assert.equal((html.match(/Bahan pengajar terindeks/g) ?? []).length, 0);

for (const row of rows) {
  assert.match(row.course_native.edition, /^https:\/\//);
  if (row.course_native.repository) assert.match(row.course_native.repository, /^https:\/\//);
  if (row.course_native.zenodo) assert.match(row.course_native.zenodo, /^https:\/\//);
  for (const component of row.layers.federation.components) {
    assert.equal(component.access, 'public');
    if (component.url) assert.match(component.url, /^https:\/\//);
  }
}
assert.equal(a20.layers.interoperability.semantic_adapter.status, 'verified');
assert.equal(a20.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.deepEqual(a20.layers.learner.tools.map(({ tool_id, href }) => ({ tool_id, href })), [
  { tool_id: 'a20.open_learner_hub', href: 'backend/a20/A20.html' },
]);
assert.equal(a20.layers.curriculum.unit_identity_status, 'verified');
assert.equal(a20.layers.translation.ledger_status, 'verified');
assert.equal(a20.layers.translation.terminology_status, 'verified');
assert.equal(a20.layers.translation.rights_status, 'verified');
assert.equal(a20.layers.translation.corrections_status, 'verified');
assert.equal(a20.layers.production.build_status, 'verified');
assert.equal(a20.layers.production.deterministic_replay_status, 'verified');
assert.equal(a20.layers.educator.status, 'verified');
assert.equal(a20.layers.educator.unit_alignment_status, 'verified');
assert.equal(a20.layers.educator.resources.length, 10);
assert.equal(a20.layers.learner.pdf.bytes, 412049461);
assert.equal(a20.layers.learner.pdf.sha256, '76276eeab590cd8181fd531378c4b4860bf30289a5e8093c9af5788d1eca3a9c');
assert.equal(a20.layers.learner.online_html.status, 'not_yet_produced');
assert.equal(a20.layers.learner.capabilities.semantic_html, 'not_yet_produced');
assert.equal(a20.layers.learner.capabilities.mathml, 'not_yet_produced');
assert.equal(a20Validation.result, 'pass');
assert.equal(a20Validation.counts.native_records, 174535);
assert.equal(a20Validation.counts.modules, 83);
assert.equal(a20Validation.counts.exercises, 8209);
assert.equal(a20Validation.counts.solution_identities, 5238);
assert.equal(a20Validation.counts.unsolved_exercises, 2971);
assert.equal(a20Validation.negative_fixtures.length, 15);
assert.equal(a20Capabilities.counts.component_rights, 17);
assert.equal(a20Capabilities.counts.terms, 340);
assert.equal(a20Capabilities.counts.corrections, 1614);
assert.equal(a20LearningMap.chapters.length, 12);
assert.equal(a20LearningMap.modules.length, 83);
assert.equal(a20LearningMap.front_matter_modules.length, 1);
assert.equal(a20LearningMap.body_content_embedded, false);
assert.equal(a20LearningMap.prerequisite.authority, 'central_curriculum_overlay');
assert.equal(a20LearningMap.prerequisite.native_source_assertion, false);
assert.equal(a20LearningMap.english_source_mirror.translation_claimed, false);
assert.equal(a20LearningMap.english_source_mirror.common_adapter_consumption_claimed, false);
assert.equal(a20EducatorMap.selectable_modules.length, 83);
assert.equal(a20EducatorMap.solution_bodies_embedded, false);
assert.equal(a20EducatorMap.official_teacher_manual_claimed, false);
assert.equal(a20PublicEvidence.anonymous_readback, true);
assert.equal(a20PublicEvidence.credentials_used, false);
assert.equal(a20PublicEvidence.github_release.total_bytes, 1102054925);
assert.equal(a20PublicEvidence.zenodo.total_bytes, 1102054925);
assert.equal(a20PublicEvidence.zenodo.access_right, 'open');
assert.equal(a20PublicNativeReadback.state, 'pass');
assert.equal(a20PublicNativeReadback.anonymous, true);
assert.equal(a20PublicNativeReadback.credentials_used, false);
assert.deepEqual(a20PublicNativeReadback.failures, []);
assert.equal(a20SourceLock.native_export.record_count, 174535);
assert.equal(a20SourceLock.native_export.jsonl_sha256, 'f8536e60b6e6fde9855da51e9d1d9037e5772190a1fd2e6ee4189c1f024172d3');
assert.equal(a20SourceLock.indonesian_release.repository_landing_is_complete_authority, false);
assert.equal(a20ClaimBoundary.native_bodies_copied, false);
assert.equal(a20ClaimBoundary.exercise_or_problem_bodies_copied, 0);
assert.equal(a20ClaimBoundary.solution_bodies_copied, 0);
assert.equal(a20ClaimBoundary.unsolved_exercises_preserved, 2971);
assert.equal(a20ClaimBoundary.all_exercises_claimed_solved, false);
assert.equal(a20ClaimBoundary.indonesian_semantic_html_claimed, false);
assert.equal(a20ClaimBoundary.indonesian_mathml_claimed, false);
assert.equal(a20ClaimBoundary.public_access_state_changed, false);
assert.equal(docsBytes['backend/a20/data/module-index.jsonl'].toString('utf8').trimEnd().split('\n').length, 83);
assert.equal(docsBytes['backend/a20/data/exercise-index.jsonl'].toString('utf8').trimEnd().split('\n').length, 8209);
assert.equal(docsBytes['backend/a20/data/concept-index.jsonl'].toString('utf8').trimEnd().split('\n').length, 236);
assert.equal(docsBytes['backend/a20/data/pedagogical-relation-index.jsonl'].toString('utf8').trimEnd().split('\n').length, 32393);
assert.equal(docsBytes['backend/a20/data/rights-index.jsonl'].toString('utf8').trimEnd().split('\n').length, 17);
assert.equal(docsBytes['backend/a20/data/corrections-index.jsonl'].toString('utf8').trimEnd().split('\n').length, 1614);
assert.equal(docsBytes['backend/a20/data/terms-index.jsonl'].toString('utf8').trimEnd().split('\n').length, 340);
assert.equal(a30.course.state, 'published');
assert.equal(a30.course_native.status, 'verified');
assert.equal(a30.course_native.version, '1.0.0');
assert.equal(a30.course_native.repository, 'https://github.com/KokunoYumeto/openstax-precalculus-2e-id');
assert.equal(a30.course_native.zenodo, '');
assert.equal(a30.layers.interoperability.semantic_adapter.status, 'verified');
assert.equal(a30.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.equal(
  a30.layers.interoperability.semantic_adapter.mapping_scope,
  'zero_copy_projection_of_220680_native_records_87_modules_7250_exercise_problem_identities_4183_solution_identities_497_concepts_513_terms_703_corrections_1875_component_rights_and_segment_state_asymmetry_with_3067_unsupported_solution_cases_preserved',
);
assert.deepEqual(a30.layers.learner.tools.map(({ tool_id, href }) => ({ tool_id, href })), [
  { tool_id: 'a30.open_learner_hub', href: 'backend/a30/A30.html' },
]);
assert.equal(a30.layers.learner.tools[0].page.path, 'docs/backend/a30/A30.html');
assert.equal(a30.layers.learner.tools[0].resource.path, 'docs/backend/a30/learning-map.json');
assert.equal(a30.layers.learner.tools[0].evidence.path, 'docs/backend/a30/validation.json');
assert.equal(a30.layers.learner.pdf.status, 'verified');
assert.equal(a30.layers.learner.pdf.bytes, 305654938);
assert.equal(a30.layers.learner.pdf.sha256, '3cfd5294b91252cc766992f158b6601e80aa31b719b0b8bf69e1ff6d08a4fa3e');
assert.equal(a30.layers.learner.online_html.status, 'not_yet_produced');
assert.equal(a30.layers.learner.portable_html.status, 'not_yet_produced');
assert.equal(a30.layers.learner.epub.status, 'not_yet_produced');
assert.equal(a30.layers.learner.capabilities.semantic_html, 'not_yet_produced');
assert.equal(a30.layers.learner.capabilities.mathml, 'not_yet_produced');
assert.equal(a30.layers.learner.capabilities.chapter_downloads, 'not_yet_produced');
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
assert.deepEqual(a30.layers.educator.resources.map(({ id, status }) => ({ id, status })), [
  { id: 'A30:educator-hub-v1', status: 'verified' },
  { id: 'A30:educator-map-v1', status: 'verified' },
  { id: 'A30:chapter-index-v1', status: 'verified' },
  { id: 'A30:module-index-v1', status: 'verified' },
  { id: 'A30:exercise-index-v1', status: 'verified' },
  { id: 'A30:concept-index-v1', status: 'verified' },
  { id: 'A30:relation-index-v1', status: 'verified' },
  { id: 'A30:terms-index-v1', status: 'verified' },
  { id: 'A30:rights-index-v1', status: 'verified' },
  { id: 'A30:corrections-index-v1', status: 'verified' },
  { id: 'A30:segment-state-summary-v1', status: 'verified' },
  { id: 'A30:native-record-ledger-v1', status: 'verified' },
]);
assert.equal(a30Validation.schema, 'a30-capability-validation/1');
assert.equal(a30Validation.result, 'pass');
assert.equal(a30Validation.course_id, 'A30');
for (const [key, expected] of Object.entries({
  native_records: 220680,
  chapters: 12,
  modules: 87,
  units: 26965,
  segments: 149955,
  relations: 37974,
  exercises: 7250,
  problems: 7250,
  solution_identities: 4183,
  unsupported_exercises: 3067,
  concepts: 497,
  terms: 513,
  corrections: 703,
  component_rights: 1875,
  pdf_pages: 3165,
})) assert.equal(a30Validation.counts[key], expected, `A30 validation count drift: ${key}`);
assert.deepEqual(a30Validation.checks.solution_identity_boundary_preserved, { with_solution_identity: 4183, without_native_solution_support: 3067 });
assert.equal(a30Validation.checks.source_target_and_body_text_absent, true);
assert.equal(a30Validation.checks.standalone_raw_replay_not_claimed, true);
assert.equal(a30Validation.checks.final_derivative_git_commit_or_tree_not_claimed, true);
assert.equal(a30Validation.checks.public_source_receipt_state, 'pass');
assert.equal(a30Validation.checks.public_source_assets, 7);
assert.equal(a30Validation.checks.public_zenodo_assets, 7);
assert.equal(a30Validation.checks.two_run_build_identity.file_count, 49);
assert.equal(a30Validation.checks.two_run_build_identity.tree_sha256, '577523b1a66520878eaff8d63aaa9ee3957fed2dedeecbee33f777d7cbc3c4aa');
assert.equal(a30Capabilities.schema, 'a30-capabilities/1');
assert.equal(a30Capabilities.contract, 'course-learning-capability/1');
assert.equal(a30Capabilities.native_role_id, 'R002');
assert.deepEqual(a30Capabilities.curriculum_graph.prerequisite_course_ids, ['A20']);
assert.deepEqual(a30Capabilities.curriculum_graph.native_prerequisite_ids, []);
assert.equal(a30Capabilities.curriculum_graph.prerequisite_authority, 'central_curriculum_overlay');
assert.equal(a30Capabilities.learner_delivery.module_navigation, true);
assert.equal(a30Capabilities.learner_delivery.partial_solution_identity_coverage, true);
assert.equal(a30Capabilities.learner_delivery.exercise_pdf_destinations_indexed, false);
assert.equal(a30Capabilities.learner_delivery.indonesian_semantic_html, false);
assert.equal(a30Capabilities.educator_delivery.module_selector, true);
assert.equal(a30Capabilities.educator_delivery.official_teacher_manual, false);
assert.equal(a30Capabilities.federation.stable_native_ids_preserved, true);
assert.equal(a30Capabilities.federation.body_content_embedded, false);
assert.equal(a30Capabilities.federation.source_or_target_text_embedded, false);
assert.equal(a30Capabilities.federation.source_companion_required_for_full_replay, true);
assert.equal(a30Capabilities.federation.standalone_raw_replay_claimed, false);
assert.equal(a30LearningMap.schema, 'a30-learner-map/1');
assert.equal(a30LearningMap.modules.length, 87);
assert.equal(a30LearningMap.chapters.length, 12);
assert.equal(a30LearningMap.exercise_identity_count, 7250);
assert.equal(a30LearningMap.solution_identity_count, 4183);
assert.equal(a30LearningMap.unsupported_exercise_count, 3067);
assert.equal(a30LearningMap.indonesian_reader.pdf_pages, 3165);
assert.equal(a30LearningMap.indonesian_reader.module_page_routes, true);
assert.equal(a30LearningMap.indonesian_reader.exercise_pdf_destinations_indexed, false);
assert.equal(a30LearningMap.body_content_embedded, false);
assert.equal(a30LearningMap.source_or_target_text_embedded, false);
assert.equal(a30EducatorMap.schema, 'a30-educator-map/1');
assert.equal(a30EducatorMap.selectable_modules.length, 87);
assert.equal(a30EducatorMap.chapter_summaries.length, 12);
assert.equal(a30EducatorMap.exercise_identity_count, 7250);
assert.equal(a30EducatorMap.solution_identity_count, 4183);
assert.equal(a30EducatorMap.unsupported_exercise_count, 3067);
assert.equal(a30EducatorMap.official_teacher_manual_claimed, false);
assert.equal(a30EducatorMap.solution_bodies_embedded, false);
assert.equal(a30EducatorMap.body_content_embedded, false);
assert.equal(a30EducatorMap.source_or_target_text_embedded, false);
assert.equal(a30PublicEvidence.schema, 'a30-public-evidence/1');
assert.equal(a30PublicEvidence.anonymous_readback, true);
assert.equal(a30PublicEvidence.credentials_used, false);
assert.equal(a30PublicEvidence.repository.tag, 'v1.0.0');
assert.equal(a30PublicEvidence.repository.final_derivative_revision_proved, false);
assert.equal(a30PublicEvidence.indonesian_reader.pdf_pages, 3165);
assert.equal(a30PublicEvidence.indonesian_reader.semantic_html, false);
assert.equal(a30PublicEvidence.indonesian_reader.mathml, false);
assert.equal(a30PublicEvidence.zenodo.record_id, 22290180);
assert.equal(a30PublicEvidence.zenodo.concept_id, 22059757);
assert.equal(a30PublicEvidence.zenodo.access_right, 'open');
assert.equal(a30PublicNativeReadback.schema, 'a30-native-public-readback/1');
assert.equal(a30PublicNativeReadback.state, 'pass');
assert.equal(a30PublicNativeReadback.anonymous, true);
assert.equal(a30PublicNativeReadback.credentials_used, false);
assert.deepEqual(a30PublicNativeReadback.failures, []);
assert.equal(a30PublicNativeReadback.native_backend.records, 220680);
assert.equal(a30PublicNativeReadback.native_backend.modules, 87);
assert.equal(a30PublicNativeReadback.native_backend.chapters, 12);
assert.equal(a30PublicNativeReadback.native_backend.pages, 3165);
assert.equal(a30PublicNativeReadback.repository.public, true);
assert.equal(a30PublicNativeReadback.repository.tag, 'v1.0.0');
assert.equal(a30PublicNativeReadback.github_release.assets.length, 7);
assert.equal(a30PublicNativeReadback.zenodo.assets.length, 7);
assert.equal(a30PublicNativeReadback.zenodo.access_right, 'open');
assert.equal(a30SourceLock.native_export.record_count, 220680);
assert.equal(a30SourceLock.native_export.jsonl_sha256, '4f2f51457adde0516c17b1633327a3bfbbf273a67925514bbb6c390f5e58a054');
assert.equal(a30SourceLock.native_export.source_companion_required_for_full_replay, true);
assert.equal(a30SourceLock.native_export.standalone_full_raw_replay_claimed, false);
assert.equal(a30SourceLock.indonesian_release.complete_public_edition, true);
assert.equal(a30SourceLock.indonesian_release.final_derivative_revision_proved, false);
assert.equal(a30SourceLock.indonesian_release.zenodo_record_id, 22290180);
assert.equal(a30SourceLock.upstream_source.commit, '789b54099106b071d1d32bfcee454fed72eb4768');
assert.equal(a30SourceLock.upstream_source.tree, '05b39123f698772482c0c33a43fa2d2d4ea562ae');
assert.equal(a30ClaimBoundary.schema, 'a30-claim-boundary/1');
for (const key of ['native_bodies_copied', 'all_exercises_claimed_solved', 'native_course_prerequisites_invented', 'exhaustive_exercise_pdf_destinations_claimed', 'final_derivative_git_revision_claimed', 'indonesian_semantic_html_claimed', 'indonesian_mathml_claimed', 'epub_claimed', 'portable_offline_html_claimed', 'pdf_ua_claimed', 'wcag_conformance_claimed', 'interactive_labs_claimed', 'learning_runtime_claimed', 'official_teacher_manual_claimed', 'standalone_raw_replay_claimed', 'reversible_exchange_claimed', 'public_access_state_changed']) assert.equal(a30ClaimBoundary[key], false, `A30 claim-boundary drift: ${key}`);
for (const key of ['source_segment_text_copied', 'target_segment_text_copied', 'term_source_text_copied', 'term_target_text_copied', 'correction_source_or_target_text_copied', 'exercise_or_problem_bodies_copied', 'solution_bodies_copied', 'learner_result_instances']) assert.equal(a30ClaimBoundary[key], 0, `A30 zero-copy boundary drift: ${key}`);
assert.equal(a30ClaimBoundary.unsupported_exercises_preserved, 3067);
assert.equal(a30ClaimBoundary.central_a20_prerequisite_is_overlay, true);
assert.equal(a30ClaimBoundary.segment_state_asymmetry_preserved, true);
assert.equal(docsBytes['backend/a30/data/chapter-index.jsonl'].toString('utf8').trimEnd().split('\n').length, 12);
assert.equal(docsBytes['backend/a30/data/module-index.jsonl'].toString('utf8').trimEnd().split('\n').length, 87);
assert.equal(docsBytes['backend/a30/data/exercise-index.jsonl'].toString('utf8').trimEnd().split('\n').length, 7250);
assert.equal(docsBytes['backend/a30/data/concept-index.jsonl'].toString('utf8').trimEnd().split('\n').length, 497);
assert.equal(docsBytes['backend/a30/data/pedagogical-relation-index.jsonl'].toString('utf8').trimEnd().split('\n').length, 37974);
assert.equal(docsBytes['backend/a30/data/rights-index.jsonl'].toString('utf8').trimEnd().split('\n').length, 1875);
assert.equal(docsBytes['backend/a30/data/corrections-index.jsonl'].toString('utf8').trimEnd().split('\n').length, 703);
assert.equal(docsBytes['backend/a30/data/terms-index.jsonl'].toString('utf8').trimEnd().split('\n').length, 513);
const a30PublicMappings = [
  ['views/A30.html', 'backend/a30/A30.html'],
  ['views/A30-pengajar.html', 'backend/a30/A30-pengajar.html'],
  ['views/capabilities.json', 'backend/a30/capabilities.json'],
  ['data/learner-map.json', 'backend/a30/learning-map.json'],
  ['data/educator-map.json', 'backend/a30/educator-map.json'],
  ['data/public-evidence.json', 'backend/a30/public-evidence.json'],
  ['data/claim-boundary.json', 'backend/a30/claim-boundary.json'],
  ['data/native-record-ledger.json', 'backend/a30/data/native-record-ledger.json'],
  ['data/chapter-index.jsonl', 'backend/a30/data/chapter-index.jsonl'],
  ['data/module-index.jsonl', 'backend/a30/data/module-index.jsonl'],
  ['data/exercise-index.jsonl', 'backend/a30/data/exercise-index.jsonl'],
  ['data/concept-index.jsonl', 'backend/a30/data/concept-index.jsonl'],
  ['data/pedagogical-relation-index.jsonl', 'backend/a30/data/pedagogical-relation-index.jsonl'],
  ['data/terms-index.jsonl', 'backend/a30/data/terms-index.jsonl'],
  ['data/corrections-index.jsonl', 'backend/a30/data/corrections-index.jsonl'],
  ['data/rights-index.jsonl', 'backend/a30/data/rights-index.jsonl'],
  ['data/segment-state-summary.json', 'backend/a30/data/segment-state-summary.json'],
  ['input/source-lock.json', 'backend/a30/source-lock.json'],
  ['input/public-native-readback.json', 'backend/a30/public-native-readback.json'],
  ['validation.json', 'backend/a30/validation.json'],
];
for (const [adapterPath, publicPath] of a30PublicMappings) {
  const expected = a30AdapterManifest.outputs.find(({ path }) => path === adapterPath);
  if (adapterPath !== 'validation.json') assert.ok(expected, `A30 adapter manifest does not bind ${adapterPath}.`);
  const sealedBytes = await readFile(resolve(project, 'backend/course-capsule-v1/adapters/a30-capability-v1', adapterPath));
  let adapterBytes = sealedBytes;
  if (adapterPath === 'views/A30-pengajar.html') adapterBytes = Buffer.from(sealedBytes.toString('utf8').replaceAll('../data/', 'data/'), 'utf8');
  const expectedSource = { path: 'docs/' + publicPath, bytes: adapterBytes.length, sha256: sha256(adapterBytes) };
  const observedHosted = identity('docs/' + publicPath, docsBytes[publicPath]);
  if (adapterPath === 'views/A30.html' || adapterPath === 'views/A30-pengajar.html') {
    const overlay = centralNavigationOverlay.files.find(({ document }) => document === 'docs/' + publicPath);
    assert.ok(overlay, `${publicPath}: hosted navigation overlay is missing.`);
    assert.deepEqual(overlay.source_body, expectedSource, `${publicPath}: navigation overlay does not bind the sealed adapter source body.`);
    assert.deepEqual(overlay.hosted_surface, observedHosted, `${publicPath}: hosted navigation-overlay identity drift.`);
    assert.equal(overlay.source_body_replay_exact, true);
    assert.deepEqual(overlay.placements, ['top', 'bottom']);
    assert.equal(overlay.program_root_return_links_per_placement, 2);
    assert.equal(overlay.course_card_return_links_per_placement, 2);
    assert.equal(overlay.authoritative_original_links_per_placement, 1);
  } else {
    assert.deepEqual(observedHosted, expectedSource, `${publicPath}: public A30 byte identity differs from the sealed adapter.`);
  }
  if (expected) assert.equal(expected.bytes, sealedBytes.length, `${adapterPath}: A30 sealed output byte drift.`);
}
assert.deepEqual(docsBytes['backend/a30/validation.json'], a30AdapterValidationBytes, 'Public A30 validation receipt differs from the sealed adapter.');
for (const a30Page of [docsBytes['backend/a30/A30.html'].toString('utf8'), docsBytes['backend/a30/A30-pengajar.html'].toString('utf8')]) {
  assert.match(a30Page, /<html lang="id">/);
  assert.match(a30Page, /https:\/\/github\.com\/KokunoYumeto\/openstax-precalculus-2e-id\/releases\/download\/v1\.0\.0\//);
  assert.doesNotMatch(a30Page, /zenodo\.org\/records\/22290180/);  // record removed (410), 19 Nov 2026
  assert.doesNotMatch(a30Page, /<script\b/i);
}
assert.equal(b95.course.state, 'published');
assert.equal(b95.course_native.version, '2026.09.01.2-R011-B039');
assert.equal(b95.course_native.repository, 'https://github.com/KokunoYumeto/statistika-berbasis-data-id');
assert.equal(b95.course_native.zenodo, '');
assert.match(b95.course_native.edition, /releases\/download\/[^/]+\/00_STATISTIKA_BERBASIS_DATA_ID_R011-B039_WORKING_READER\.pdf$/);
assert.equal(b95.layers.interoperability.semantic_adapter.status, 'verified');
assert.equal(b95.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.deepEqual(b95.layers.learner.tools.map(({ tool_id, href }) => ({ tool_id, href })), [
  { tool_id: 'b95.open_learner_hub', href: 'backend/b95/B95.html' },
]);
assert.equal(b95.layers.learner.tools[0].page.path, 'docs/backend/b95/B95.html');
assert.equal(b95.layers.learner.tools[0].resource.path, 'docs/backend/b95/learning-map.json');
assert.equal(b95.layers.learner.tools[0].evidence.path, 'docs/backend/b95/validation.json');
assert.equal(b95.layers.learner.pdf.status, 'verified');
assert.equal(b95.layers.learner.pdf.bytes, 57049904);
assert.equal(b95.layers.learner.pdf.sha256, '7ef1ed4390cd846cc636345d34a1ba3765f8afc32eb9446fd60c7862b7fde049');
assert.equal(b95.layers.learner.online_html.status, 'available_unverified');
assert.equal(b95.layers.learner.capabilities.semantic_html, 'not_yet_produced');
assert.equal(b95.layers.learner.capabilities.mathml, 'available_unverified');
assert.equal(b95.layers.learner.capabilities.print_profile, 'verified');
assert.equal(b95.layers.curriculum.unit_identity_status, 'verified');
assert.equal(b95.layers.translation.ledger_status, 'verified');
assert.equal(b95.layers.translation.terminology_status, 'verified');
assert.equal(b95.layers.translation.rights_status, 'verified');
assert.equal(b95.layers.translation.corrections_status, 'verified');
assert.equal(b95.layers.production.build_status, 'verified');
assert.equal(b95.layers.production.deterministic_replay_status, 'verified');
assert.equal(b95.layers.production.release_status, 'verified');
assert.equal(b95.layers.educator.status, 'verified');
assert.equal(b95.layers.educator.unit_alignment_status, 'verified');
assert.ok(b95.layers.educator.resources.some(({ id, status }) => id === 'B95:educator-hub-v1' && status === 'verified'));
assert.ok(b95.layers.educator.resources.some(({ id, status }) => id === 'B95:educator-map-v1' && status === 'verified'));
assert.equal(b95AdapterManifest.schema, 'b95-capability-manifest/1');
assert.equal(b95AdapterManifest.contract, 'course-learning-capability/1');
assert.equal(b95AdapterManifest.course_id, 'B95');
assert.equal(b95AdapterManifest.native_role_id, 'R011');
assert.equal(b95AdapterManifest.boundary_id, 'R011-B039');
assert.equal(b95AdapterManifest.authority.public_release_id, 'R011-B039-v2026.09.01.2');
assert.equal(b95AdapterManifest.authority.public_release_tag, 'r011-b039-2026.09.01.2');
assert.equal(b95AdapterManifest.authority.public_release_tag_target_sha, '88ac7599a979c0f52b77b07fa3cb4f0db101f3b2');
assert.equal(b95AdapterManifest.authority.tag_contains_current_working_tree_exports, false);
assert.deepEqual(b95PublicManifest, b95AdapterManifest);
assert.equal(b95Validation.schema, 'b95-capability-validation/1');
assert.equal(b95Validation.result, 'pass');
assert.equal(b95Validation.course_id, 'B95');
assert.equal(b95Validation.boundary_id, 'R011-B039');
for (const [key, expected] of Object.entries({
  native_records: 21746,
  units: 1089,
  chapters: 9,
  sections: 35,
  subsections: 83,
  exercises: 448,
  exercise_units: 322,
  guided_exercises: 126,
  public_answer_ids: 153,
  o001_gap_ids: 105,
  concepts: 826,
  relations: 11127,
  terms: 859,
  corrections: 302,
  component_rights: 80,
  segments: 2231,
  localizations: 2231,
  evidence_records: 2049,
  source_files: 1245,
  reader_pages: 462,
})) assert.equal(b95Validation.counts[key], expected, `B95 validation count drift: ${key}`);
assert.equal(b95Validation.checks.native_bodies_absent, true);
assert.equal(b95Validation.checks.negative_fixtures_rejected, 12);
assert.equal(b95Validation.checks.public_completion_receipt_preserved_byte_for_byte, true);
assert.equal(b95Validation.checks.public_github_zenodo_readback_preserved, true);
assert.equal(b95Validation.checks.public_reader_pages, 462);
assert.equal(b95Validation.checks.two_run_build_identity.file_count, 36);
assert.equal(b95Validation.checks.two_run_build_identity.tree_sha256, 'c5e1bfc6fd58f2b9a38f5c00cfee36c9b5ae5b5119f8aff608bec3f83256af1f');
assert.equal(b95Capabilities.schema, 'b95-capabilities/1');
assert.equal(b95Capabilities.contract, 'course-learning-capability/1');
assert.equal(b95Capabilities.native_role_id, 'R011');
assert.equal(b95Capabilities.native_course_id, 'be02bb59-5807-512c-8ba1-f5d22a702812');
assert.equal(b95Capabilities.native_edition_id, 'fd249e50-2371-5c79-88c6-70abc1222771');
assert.equal(b95Capabilities.curriculum_graph.chapter_and_unit_hierarchy, true);
assert.deepEqual(b95Capabilities.curriculum_graph.native_prerequisite_course_ids, []);
assert.equal(b95Capabilities.learner_delivery.chapter_navigation, true);
assert.equal(b95Capabilities.learner_delivery.exercise_identity_navigation, true);
assert.equal(b95Capabilities.learner_delivery.public_answer_identity_navigation, true);
assert.equal(b95Capabilities.learner_delivery.page_based_pdf_reader, true);
assert.equal(b95Capabilities.learner_delivery.semantic_html, false);
assert.equal(b95Capabilities.learner_delivery.answers_or_solutions, false);
assert.equal(b95Capabilities.educator_delivery.unit_selector, true);
assert.equal(b95Capabilities.educator_delivery.teacher_manual, false);
assert.equal(b95Capabilities.federation.stable_native_ids_preserved, true);
assert.equal(b95Capabilities.federation.body_content_embedded, false);
assert.equal(b95Capabilities.federation.external_native_backend_required_for_replay, true);
assert.equal(b95LearningMap.schema, 'b95-learner-map/1');
assert.equal(b95LearningMap.chapters.length, 9);
assert.equal(b95LearningMap.exercise_identity_count, 448);
assert.equal(b95LearningMap.public_answer_identity_count, 153);
assert.equal(b95LearningMap.o001_gap_identity_count, 105);
assert.equal(b95LearningMap.reader.pages, 462);
assert.equal(b95LearningMap.reader.page_navigation, true);
assert.equal(b95LearningMap.reader.semantic_html, false);
assert.equal(b95LearningMap.reader.mathml, false);
assert.equal(b95LearningMap.body_content_embedded, false);
assert.equal(b95LearningMap.answers_or_solutions_available_as_bodies, false);
assert.equal(b95EducatorMap.schema, 'b95-educator-map/1');
assert.equal(b95EducatorMap.selectable_units.length, 1089);
assert.equal(b95EducatorMap.chapter_summaries.length, 9);
assert.equal(b95EducatorMap.teacher_manual_claimed, false);
assert.equal(b95EducatorMap.answer_key_claimed, false);
assert.equal(b95EducatorMap.body_content_embedded, false);
assert.equal(b95PublicEvidence.schema, 'b95-public-evidence/1');
assert.equal(b95PublicEvidence.anonymous_readback, true);
assert.equal(b95PublicEvidence.credentials_used, false);
assert.equal(b95PublicEvidence.repository.public, true);
assert.equal(b95PublicEvidence.repository.tag, 'r011-b039-2026.09.01.2');
assert.equal(b95PublicEvidence.repository.tag_target_sha, '88ac7599a979c0f52b77b07fa3cb4f0db101f3b2');
assert.equal(b95PublicEvidence.zenodo.record_id, 22261912);
assert.equal(b95PublicEvidence.zenodo.concept_id, 22059801);
assert.equal(b95PublicEvidence.zenodo.access_right, 'open');
assert.equal(b95PublicEvidence.reader.pdf_pages, 462);
assert.equal(b95PublicEvidence.reader.pdf_sha256, '7ef1ed4390cd846cc636345d34a1ba3765f8afc32eb9446fd60c7862b7fde049');
assert.equal(b95PublicEvidence.reader.semantic_html_established, false);
assert.equal(b95PublicNativeReadback.status, 'COMPLETE_TRANSLATED_ADMITTED_PUBLISHED_AND_PUBLICLY_READ_BACK');
assert.equal(b95PublicNativeReadback.complete_corpus, true);
assert.equal(b95PublicNativeReadback.translation.source_files, 1245);
assert.equal(b95PublicNativeReadback.reader.pages, 462);
assert.equal(b95PublicNativeReadback.reader.bytes, 57049904);
assert.equal(b95PublicNativeReadback.reader.sha256, '7ef1ed4390cd846cc636345d34a1ba3765f8afc32eb9446fd60c7862b7fde049');
assert.equal(b95PublicNativeReadback.reader.untranslated_instructional_or_exercise_prose_pages, 0);
assert.equal(b95PublicNativeReadback.backend.record_count, 21746);
assert.equal(b95PublicNativeReadback.release.asset_count, 9);
assert.equal(b95PublicNativeReadback.release.aggregate_bytes, 110713131);
assert.equal(b95PublicNativeReadback.publication.zenodo.public, true);
assert.equal(b95PublicNativeReadback.publication.github.public, true);
assert.equal(b95PublicNativeReadback.credentials_recorded, false);
assert.equal(b95SourceLock.schema, 'b95-capability-source-lock/1');
assert.equal(b95SourceLock.observed_native_checkout.head, '6289d53ce1a6df2da54646fb3a9f3ba02b36327f');
assert.equal(b95SourceLock.observed_native_checkout.tree, 'd8d2af61972e146ad1b955825605eb5bf05c84ba');
assert.equal(b95SourceLock.release.upstream_commit, 'fee25091fb24e89c36296fd67c48c1fcf7a93b6e');
assert.equal(b95SourceLock.release.upstream_tree, 'd61cc601e7d97759ce805900520f784d02a0489e');
assert.equal(b95SourceLock.public_evidence_summary.github_public, true);
assert.equal(b95SourceLock.public_evidence_summary.zenodo_public, true);
assert.equal(b95ClaimBoundary.schema, 'b95-claim-boundary/1');
for (const key of ['native_bodies_copied', 'native_prerequisites_invented', 'semantic_html_claimed', 'mathml_claimed', 'epub_claimed', 'offline_portability_claimed', 'wcag_conformance_claimed', 'reversible_exchange_claimed', 'public_access_state_changed']) assert.equal(b95ClaimBoundary[key], false, `B95 claim-boundary drift: ${key}`);
for (const key of ['source_segment_text_copied', 'target_segment_text_copied', 'answer_or_solution_bodies_copied', 'restricted_solution_records_exposed']) assert.equal(b95ClaimBoundary[key], 0, `B95 zero-copy boundary drift: ${key}`);
assert.equal(b95ClaimBoundary.public_answer_identity_rows, 153);
assert.equal(b95ClaimBoundary.o001_gap_identity_rows, 105);
assert.equal(b95ClaimBoundary.chapter_routes_are_exact_reader_toc_starts, true);
assert.equal(b95ClaimBoundary.nonchapter_routes_are_context_only, true);
assert.equal(Object.keys(b95ReleaseInventory).length, 15);
for (const [path, expected] of Object.entries({
  'backend/b95/data/native-record-index.jsonl': 21746,
  'backend/b95/data/unit-index.jsonl': 1089,
  'backend/b95/data/exercise-index.jsonl': 448,
  'backend/b95/data/concept-index.jsonl': 826,
  'backend/b95/data/relation-index.jsonl': 11127,
  'backend/b95/data/terms-index.jsonl': 859,
  'backend/b95/data/corrections-index.jsonl': 302,
  'backend/b95/data/rights-index.jsonl': 80,
  'backend/b95/data/segment-index.jsonl': 2231,
  'backend/b95/data/localization-index.jsonl': 2231,
  'backend/b95/data/evidence-index.jsonl': 2049,
})) assert.equal(docsBytes[path].toString('utf8').trimEnd().split('\n').length, expected, `${path}: B95 row-count drift.`);
const b95PublicMappings = [
  ['manifest.json', 'backend/b95/manifest.json'],
  ['views/B95.html', 'backend/b95/B95.html'],
  ['views/B95-pengajar.html', 'backend/b95/B95-pengajar.html'],
  ['views/capabilities.json', 'backend/b95/capabilities.json'],
  ['data/learner-map.json', 'backend/b95/learning-map.json'],
  ['data/educator-map.json', 'backend/b95/educator-map.json'],
  ['data/public-evidence.json', 'backend/b95/public-evidence.json'],
  ['data/claim-boundary.json', 'backend/b95/claim-boundary.json'],
  ['data/release-inventory.json', 'backend/b95/data/release-inventory.json'],
  ['data/native-record-index.jsonl', 'backend/b95/data/native-record-index.jsonl'],
  ['data/unit-index.jsonl', 'backend/b95/data/unit-index.jsonl'],
  ['data/exercise-index.jsonl', 'backend/b95/data/exercise-index.jsonl'],
  ['data/concept-index.jsonl', 'backend/b95/data/concept-index.jsonl'],
  ['data/relation-index.jsonl', 'backend/b95/data/relation-index.jsonl'],
  ['data/terms-index.jsonl', 'backend/b95/data/terms-index.jsonl'],
  ['data/corrections-index.jsonl', 'backend/b95/data/corrections-index.jsonl'],
  ['data/rights-index.jsonl', 'backend/b95/data/rights-index.jsonl'],
  ['data/segment-index.jsonl', 'backend/b95/data/segment-index.jsonl'],
  ['data/localization-index.jsonl', 'backend/b95/data/localization-index.jsonl'],
  ['data/evidence-index.jsonl', 'backend/b95/data/evidence-index.jsonl'],
  ['input/source-lock.json', 'backend/b95/source-lock.json'],
  ['input/public-native-readback.json', 'backend/b95/public-native-readback.json'],
  ['validation.json', 'backend/b95/validation.json'],
];
for (const [adapterPath, publicPath] of b95PublicMappings) {
  const expected = b95AdapterManifest.outputs.find(({ path }) => path === adapterPath);
  if (!['manifest.json', 'validation.json'].includes(adapterPath)) assert.ok(expected, `B95 adapter manifest does not bind ${adapterPath}.`);
  const sealedBytes = await readFile(resolve(project, 'backend/course-capsule-v1/adapters/b95-capability-v1', adapterPath));
  let projectedBytes = sealedBytes;
  if (adapterPath === 'views/B95.html' || adapterPath === 'views/B95-pengajar.html') {
    const expectedAdapterRelativeLinks = adapterPath === 'views/B95.html' ? 1 : 8;
    assert.equal(sealedBytes.toString('utf8').split('../data/').length - 1, expectedAdapterRelativeLinks, `${adapterPath}: adapter-relative data-link count drift.`);
    let projected = sealedBytes.toString('utf8').replaceAll('../data/', 'data/');
    if (adapterPath === 'views/B95-pengajar.html') projected = projected.replace('data/claim-boundary.json', 'claim-boundary.json');
    projectedBytes = Buffer.from(projected, 'utf8');
  }
  if (adapterPath === 'data/educator-map.json') {
    assert.equal(sealedBytes.toString('utf8').split('../data/').length - 1, 7, `${adapterPath}: adapter-relative governance-link count drift.`);
    projectedBytes = Buffer.from(sealedBytes.toString('utf8').replaceAll('../data/', 'data/'), 'utf8');
  }
  const expectedSource = identity('docs/' + publicPath, projectedBytes);
  const observedHosted = identity('docs/' + publicPath, docsBytes[publicPath]);
  if (adapterPath === 'views/B95.html' || adapterPath === 'views/B95-pengajar.html') {
    const overlay = centralNavigationOverlay.files.find(({ document }) => document === 'docs/' + publicPath);
    assert.ok(overlay, `${publicPath}: hosted navigation overlay is missing.`);
    assert.deepEqual(overlay.source_body, expectedSource, `${publicPath}: navigation overlay does not bind the transformed sealed adapter source body.`);
    assert.deepEqual(overlay.hosted_surface, observedHosted, `${publicPath}: hosted navigation-overlay identity drift.`);
    assert.equal(overlay.source_body_replay_exact, true);
    assert.deepEqual(overlay.placements, ['top', 'bottom']);
    assert.equal(overlay.program_root_return_links_per_placement, 2);
    assert.equal(overlay.course_card_return_links_per_placement, 2);
    assert.equal(overlay.authoritative_original_links_per_placement, 1);
  } else {
    assert.deepEqual(observedHosted, expectedSource, `${publicPath}: public B95 byte identity differs from the sealed adapter.`);
  }
  if (expected) assert.equal(expected.bytes, sealedBytes.length, `${adapterPath}: B95 sealed output byte drift.`);
}
assert.deepEqual(docsBytes['backend/b95/validation.json'], b95AdapterValidationBytes, 'Public B95 validation receipt differs from the sealed adapter.');
for (const b95Page of [b95Html, b95EducatorHtml]) {
  assert.match(b95Page, /<html lang="id">/);
  assert.match(b95Page, /https:\/\/github\.com\/KokunoYumeto\/statistika-berbasis-data-id\/releases\/download\//);
  assert.doesNotMatch(b95Page, /zenodo\.org\/records\/22261912/);  // record removed (410), 19 Nov 2026
  assert.doesNotMatch(b95Page, /\.\.\/data\//);
  assert.doesNotMatch(b95Page, /<script\b/i);
}
const d30 = rows.find(({ course_id }) => course_id === 'D30');
assert.equal(d30.course.state, 'published');
assert.equal(d30.layers.interoperability.semantic_adapter.status, 'verified');
assert.equal(d30.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.deepEqual(d30.layers.learner.tools.map(({ tool_id, href }) => ({ tool_id, href })), [
  { tool_id: 'd30.open_learner_hub', href: 'backend/d30/D30.html' },
]);
assert.equal(d30.layers.learner.tools[0].page.path, 'docs/backend/d30/D30.html');
assert.equal(d30.layers.learner.tools[0].resource.path, 'docs/backend/d30/learning-map.json');
assert.equal(d30.layers.learner.tools[0].evidence.path, 'docs/backend/d30/validation.json');
assert.equal(d30.layers.curriculum.unit_identity_status, 'verified');
assert.equal(d30.layers.translation.ledger_status, 'verified');
assert.equal(d30.layers.translation.terminology_status, 'verified');
assert.equal(d30.layers.translation.rights_status, 'verified');
assert.equal(d30.layers.translation.corrections_status, 'verified');
assert.equal(d30.layers.production.build_status, 'verified');
assert.equal(d30.layers.production.deterministic_replay_status, 'verified');
assert.equal(d30.layers.educator.status, 'verified');
assert.equal(d30.layers.educator.unit_alignment_status, 'verified');
assert.deepEqual(d30.layers.educator.resources.map(({ id, status }) => ({ id, status })), [
  { id: 'D30:native-educator-observation', status: 'available_unverified' },
  { id: 'D30:educator-hub-v1', status: 'verified' },
  { id: 'D30:educator-map-v1', status: 'verified' },
  { id: 'D30:terms-index-v1', status: 'verified' },
  { id: 'D30:rights-index-v1', status: 'verified' },
  { id: 'D30:corrections-index-v1', status: 'verified' },
  { id: 'D30:relations-index-v1', status: 'verified' },
]);
assert.equal(d30.layers.educator.resources[0].url, 'https://github.com/KokunoYumeto/measure-theoretic-probability-stochastic-processes-id');
assert.equal(d30.layers.learner.primary.url, 'https://kokunoyumeto.github.io/measure-theoretic-probability-stochastic-processes-id/');
assert.equal(d30.layers.learner.pdf.sha256, 'dda34267df928672e03e04b4c8a36d768aab2d33bc1194b269074da0d2d24e40');
assert.equal(d30.layers.learner.portable_html.sha256, 'e32dba5a896fb847192bbe944e7fd3db4d95f61ee57e33751bbff3108fca214a');
assert.equal(d30.layers.learner.capabilities.semantic_html, 'verified');
assert.equal(d30.layers.learner.capabilities.mathml, 'available_unverified');
assert.equal(d30AdapterManifest.course_id, 'D30');
assert.equal(d30AdapterManifest.contract, 'course-learning-capability/1');
assert.equal(d30AdapterManifest.zero_copy, true);
assert.equal(d30AdapterManifest.native_bodies_copied, false);
assert.equal(d30AdapterManifest.component_rights_preserved, true);
assert.equal(d30AdapterManifest.public_state_changed, false);
const d30PublicMappings = [
  ['views/D30.html', 'backend/d30/D30.html'],
  ['views/D30-pengajar.html', 'backend/d30/D30-pengajar.html'],
  ['data/capabilities.json', 'backend/d30/capabilities.json'],
  ['data/learning-map.json', 'backend/d30/learning-map.json'],
  ['data/learner-map.json', 'backend/d30/learner-map.json'],
  ['data/educator-map.json', 'backend/d30/educator-map.json'],
  ['data/public-evidence.json', 'backend/d30/public-evidence.json'],
  ['data/claim-boundary.json', 'backend/d30/claim-boundary.json'],
  ['data/rights-index.jsonl', 'backend/d30/data/rights-index.jsonl'],
  ['data/corrections-index.jsonl', 'backend/d30/data/corrections-index.jsonl'],
  ['data/terms-index.jsonl', 'backend/d30/data/terms-index.jsonl'],
  ['data/relations-index.jsonl', 'backend/d30/data/relations-index.jsonl'],
];
for (const [adapterPath, publicPath] of d30PublicMappings) {
  const expected = d30AdapterManifest.outputs.find(({ path }) => path === adapterPath);
  assert.ok(expected, `D30 adapter manifest does not bind ${adapterPath}.`);
  const expectedSource = { path: 'docs/' + publicPath, bytes: expected.bytes, sha256: expected.sha256 };
  const observedHosted = identity('docs/' + publicPath, docsBytes[publicPath]);
  if (adapterPath.startsWith('views/')) {
    const overlay = centralNavigationOverlay.files.find(({ document }) => document === 'docs/' + publicPath);
    assert.ok(overlay, `${publicPath}: hosted navigation overlay is missing.`);
    assert.deepEqual(overlay.source_body, expectedSource, `${publicPath}: navigation overlay does not bind the sealed adapter source body.`);
    assert.deepEqual(overlay.hosted_surface, observedHosted, `${publicPath}: hosted navigation-overlay identity drift.`);
    assert.equal(overlay.source_body_replay_exact, true);
    assert.deepEqual(overlay.placements, ['top', 'bottom']);
    assert.equal(overlay.program_root_return_links_per_placement, 2);
    assert.equal(overlay.course_card_return_links_per_placement, 2);
    assert.equal(overlay.authoritative_original_links_per_placement, 3);
  } else {
    assert.deepEqual(observedHosted, expectedSource, `${publicPath}: public D30 byte identity differs from the sealed adapter.`);
  }
}
assert.deepEqual(docsBytes['backend/d30/validation.json'], d30AdapterValidationBytes, 'Public D30 validation receipt differs from the sealed adapter.');
assert.equal(d30Validation.result, 'PASS');
assert.equal(Object.values(d30Validation.checks).every(Boolean), true);
assert.equal(d30Validation.counts.entities, 2538);
assert.equal(d30Validation.counts.segments, 6333);
assert.equal(d30Validation.counts.relations, 3256);
assert.equal(d30Validation.counts.high_level_units, 57);
assert.equal(d30Validation.counts.exercise_surfaces, 122);
assert.equal(d30Validation.counts.prerequisite_routes, 142);
assert.equal(d30Validation.counts.labs, 5);
assert.equal(d30Validation.counts.mastery_problems, 36);
assert.equal(d30Validation.counts.assessment_forms, 2);
assert.equal(d30Validation.negative_fixtures.length, 6);
assert.equal(d30LearningMap.units.length, 57);
assert.equal(d30LearningMap.labs.length, 5);
assert.equal(d30LearningMap.prerequisite_routes.length, 142);
// 13 Dec 2026: record 22182655 is gone (410). Five of its six files are on the GitHub release checkpoint-38-2026.08.31 with
// the recorded bytes; the source-backend ZIP has no public copy, so the learning map lists five.
assert.equal(d30LearningMap.artifacts.length, 5);
assert.ok(d30LearningMap.artifacts.every((row) => row.path.startsWith('https://github.com/KokunoYumeto/measure-theoretic-probability-stochastic-processes-id/releases/download/checkpoint-38-2026.08.31/')));
assert.equal(d30LearningMap.sources.length, 42);
assert.equal(d30LearnerMap.units.length, 57);
assert.equal(d30EducatorMap.units.length, 57);
assert.equal(d30EducatorMap.assessment.forms, 2);
assert.equal(d30EducatorMap.assessment.common_outcomes, 26);
assert.equal(d30Capabilities.counts.terms, 249);
assert.equal(d30Capabilities.counts.corrections, 489);
assert.equal(d30Capabilities.rights.component_specific, true);
assert.equal(d30Capabilities.rights.blanket_license_claimed, false);
assert.equal(d30PublicEvidence.record_id, 22182655);
assert.equal(d30PublicEvidence.content_commit, 'd0111bc20dc813f5fde12eb715be4cf6dd5a94bd');
assert.equal(d30PublicEvidence.content_tree, '4bc91cba4fad7cbfbd284267be3d07cafb36251e');
assert.equal(d30PublicEvidence.files.length, 6);
assert.equal(d30PublicEvidence.all_public_sha256_exact, true);
assert.ok(d30ClaimBoundary.not_claimed.includes('copied native bodies'));
assert.equal(docsBytes['backend/d30/data/rights-index.jsonl'].toString('utf8').trimEnd().split('\n').length, 42);
assert.equal(docsBytes['backend/d30/data/corrections-index.jsonl'].toString('utf8').trimEnd().split('\n').length, 489);
assert.equal(docsBytes['backend/d30/data/terms-index.jsonl'].toString('utf8').trimEnd().split('\n').length, 249);
assert.equal(docsBytes['backend/d30/data/relations-index.jsonl'].toString('utf8').trimEnd().split('\n').length, 3256);
for (const d30Page of [d30Html, d30EducatorHtml]) {
  assert.match(d30Page, /<html lang="id">/);
  assert.match(d30Page, /href="\/en\/"/);
  assert.match(d30Page, /href="\/id\/"/);
  assert.match(d30Page, /https:\/\/kokunoyumeto\.github\.io\/measure-theoretic-probability-stochastic-processes-id\//);
  assert.match(d30Page, /https:\/\/github\.com\/KokunoYumeto\/measure-theoretic-probability-stochastic-processes-id\/tree\/d0111bc20dc813f5fde12eb715be4cf6dd5a94bd/);
  assert.match(d30Page, /https:\/\/github\.com\/KokunoYumeto\/measure-theoretic-probability-stochastic-processes-id/);
  assert.doesNotMatch(d30Page, /zenodo\.org\/records\/22182655/);  // record removed (410), 19 Nov 2026
  assert.match(d30Page, /https:\/\/www\.randomservices\.org\/random\//);
  assert.match(d30Page, /https:\/\/continuous-time-mcs\.quantecon\.org\//);
  assert.match(d30Page, /https:\/\/gordanz\.github\.io\/stochastic-book\//);
  assert.doesNotMatch(d30Page, /<script\b/i);
}
const d40 = rows.find(({ course_id }) => course_id === 'D40');
assert.equal(d40.course.state, 'published');
assert.equal(d40.course_native.repository, undefined);
assert.equal(d40.course_native.zenodo, '');
assert.equal(d40.layers.learner.pdf.sha256, 'c4e4f470eeb096129e7bf7306422d316c93aaeed99d2b12890e08f15777ac13f');
assert.equal(d40.layers.learner.portable_html.sha256, 'a370bba5ddb54081387a484a304b24af92691c3bc167db964c486625a79add59');
assert.equal(d40.layers.interoperability.semantic_adapter.status, 'verified');
assert.equal(d40.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.equal(d40.layers.learner.tools.length, 1);
assert.equal(d40.layers.educator.resources.length, 2);
assert.deepEqual(d40.layers.educator.resources.map(({ id, status }) => ({ id, status })), [
  { id: 'D40:native-educator-observation', status: 'available_unverified' },
  { id: 'D40:educator-hub-v1', status: 'verified' },
]);
const d70 = rows.find(({ course_id }) => course_id === 'D70');
assert.equal(d70.layers.interoperability.semantic_adapter.status, 'verified');
assert.equal(d70.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.deepEqual(d70.layers.learner.tools.map(({ tool_id, href }) => ({ tool_id, href })), [
  { tool_id: 'd70.open_learner_hub', href: 'backend/d70/D70.html' },
]);
assert.equal(d70.layers.production.build_status, 'available_unverified');
assert.equal(d70.layers.production.deterministic_replay_status, 'available_unverified');
assert.deepEqual(d70.layers.educator.resources.map(({ id, status }) => ({ id, status })), [
  { id: 'D70:native-educator-observation', status: 'available_unverified' },
  { id: 'D70:educator-hub-v1', status: 'verified' },
  { id: 'D70:native-metadata-replay-id', status: 'verified' },
  { id: 'D70:native-metadata-replay-en', status: 'verified' },
]);
const d10 = rows.find(({ course_id }) => course_id === 'D10');
assert.equal(d10.layers.interoperability.semantic_adapter.status, 'verified');
assert.equal(d10.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.deepEqual(d10.layers.learner.tools.map(({ tool_id, href }) => ({ tool_id, href })), [
  { tool_id: 'd10.open_learner_hub', href: 'backend/d10/D10.html' },
]);
assert.equal(d10.layers.curriculum.unit_identity_status, 'verified');
assert.equal(d10.layers.translation.ledger_status, 'verified');
assert.equal(d10.layers.translation.terminology_status, 'verified');
assert.equal(d10.layers.translation.rights_status, 'verified');
assert.equal(d10.layers.translation.corrections_status, 'verified');
assert.equal(d10.layers.production.build_status, 'verified');
assert.equal(d10.layers.production.deterministic_replay_status, 'verified');
assert.equal(d10.layers.educator.unit_alignment_status, 'verified');
assert.deepEqual(d10.layers.educator.resources.map(({ id, status }) => ({ id, status })), [
  { id: 'D10:educator-hub-v1', status: 'verified' },
  { id: 'D10:educator-map-v1', status: 'verified' },
]);
assert.equal(d10LearningMap.units.length, 94);
assert.equal(d10LearningMap.units.flatMap(({ exercise_ids }) => exercise_ids).length, 1096);
assert.equal(d10LearningMap.supplemental_reader_surfaces.length, 4);
assert.equal(d10EducatorMap.selector.selected_units.length, 94);
assert.equal(d10EducatorMap.selector.selected_units.flatMap(({ exercise_ids }) => exercise_ids).length, 1096);
assert.equal(d10EducatorMap.claim_boundary.complete_solution_layer_available, false);
assert.equal(d10RightsAndTerms.terminology.data_row_count, 132);
assert.equal(d10RightsAndTerms.corrections.length, 420);
assert.equal(d10RightsAndTerms.blanket_license_claimed, false);
assert.equal(d10LedgerReferences.source_target_unit_hashes.length, 94);
assert.equal(d10Validation.state, 'pass');
assert.equal(d10Validation.counts.units, 94);
assert.equal(d10Validation.counts.typed_exercises, 1096);
assert.equal(d10Validation.counts.explicit_hints, 276);
assert.equal(d10Validation.negative_fixtures.length, 22);
const d120 = rows.find(({ course_id }) => course_id === 'D120');
assert.equal(d120.layers.interoperability.semantic_adapter.status, 'verified');
assert.equal(d120.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.deepEqual(d120.layers.learner.tools.map(({ tool_id, href }) => ({ tool_id, href })), [
  { tool_id: 'd120.open_learner_hub', href: 'backend/d120/D120.html' },
]);
assert.equal(d120.layers.curriculum.unit_identity_status, 'verified');
assert.equal(d120.layers.translation.ledger_status, 'not_applicable');
assert.equal(d120.layers.translation.terminology_status, 'verified');
assert.equal(d120.layers.translation.rights_status, 'verified');
assert.equal(d120.layers.translation.corrections_status, 'verified');
assert.equal(d120.layers.production.build_status, 'verified');
assert.equal(d120.layers.production.deterministic_replay_status, 'verified');
assert.equal(d120.layers.educator.unit_alignment_status, 'verified');
assert.deepEqual(d120.layers.educator.resources.map(({ id, status }) => ({ id, status })), [
  { id: 'D120:native-delivery-wrapper', status: 'verified' },
  { id: 'D120:educator-hub-v1', status: 'verified' },
]);
assert.equal(d120LearningMap.units.length, 9);
assert.equal(d120LearningMap.units.flatMap(({ outcomes }) => outcomes).length, 71);
assert.equal(d120LearningMap.units.flatMap(({ practice }) => practice).length, 54);
assert.equal(d120EducatorMap.assessments.length, 14);
assert.equal(d120EducatorMap.assessments.flatMap(({ rubric }) => rubric.criteria).length, 79);
assert.equal(d120Validation.counts.learner_attempt_instances ?? 0, 0);
assert.equal(d120Validation.counts.learner_submission_instances ?? 0, 0);
assert.equal(d120Validation.counts.learner_result_instances ?? 0, 0);
assert.equal(d120Validation.counts.credential_assertion_instances ?? 0, 0);
const c120 = rows.find(({ course_id }) => course_id === 'C120');
assert.equal(c120.layers.interoperability.semantic_adapter.status, 'verified');
assert.equal(c120.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.deepEqual(c120.layers.learner.tools.map(({ tool_id, href }) => ({ tool_id, href })), [
  { tool_id: 'c120.open_learner_hub', href: 'backend/c120/C120.html' },
]);
assert.equal(c120.layers.curriculum.unit_identity_status, 'verified');
assert.equal(c120.layers.translation.ledger_status, 'verified');
assert.equal(c120.layers.translation.terminology_status, 'verified');
assert.equal(c120.layers.translation.rights_status, 'verified');
assert.equal(c120.layers.translation.corrections_status, 'verified');
assert.equal(c120.layers.production.build_status, 'verified');
assert.equal(c120.layers.production.deterministic_replay_status, 'verified');
assert.equal(c120.layers.educator.unit_alignment_status, 'verified');
assert.deepEqual(c120.layers.educator.resources.map(({ id, status }) => ({ id, status })), [
  { id: 'C120:educator-hub-v1', status: 'verified' },
  { id: 'C120:educator-map-v1', status: 'verified' },
]);
assert.equal(c120LearningMap.units.length, 26);
assert.equal(c120LearningMap.units.filter(({ origin_kind }) => origin_kind === 'source_derived_translation').length, 22);
assert.equal(c120LearningMap.units.filter(({ origin_kind }) => origin_kind === 'independent_supplement').length, 4);
assert.equal(c120LearningMap.units.flatMap(({ problem_ids }) => problem_ids).length, 141);
assert.equal(c120EducatorMap.selector.projects.length, 12);
assert.equal(c120EducatorMap.claim_boundary.worked_solution_records, 126);
assert.equal(c120EducatorMap.claim_boundary.qualitative_rubrics, 14);
assert.equal(c120EducatorMap.claim_boundary.worked_classifications, 1);
assert.equal(c120RightsAndTerms.terminology.length, 321);
assert.equal(c120RightsAndTerms.corrections.length, 160);
assert.equal(c120RightsAndTerms.blanket_license_claimed, false);
assert.equal(c120LedgerReferences.backend_integrity.files, 81);
assert.equal(c120LedgerReferences.common_projection.record_count, 16029);
assert.equal(c120Validation.counts.native_records, 4941);
assert.equal(c120Validation.counts.common_virtual_records, 16029);
assert.equal(c120Validation.negative_fixtures.length, 25);
const c110 = rows.find(({ course_id }) => course_id === 'C110');
assert.equal(c110.layers.interoperability.semantic_adapter.status, 'verified');
assert.equal(c110.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.deepEqual(c110.layers.learner.tools.map(({ tool_id, href }) => ({ tool_id, href })), [
  { tool_id: 'c110.open_learner_hub', href: 'backend/c110/C110.html' },
]);
assert.equal(c110.layers.curriculum.unit_identity_status, 'verified');
assert.equal(c110.layers.translation.ledger_status, 'verified');
assert.equal(c110.layers.translation.terminology_status, 'verified');
assert.equal(c110.layers.translation.rights_status, 'verified');
assert.equal(c110.layers.translation.corrections_status, 'verified');
assert.equal(c110.layers.production.build_status, 'verified');
assert.equal(c110.layers.production.deterministic_replay_status, 'verified');
assert.equal(c110.layers.educator.unit_alignment_status, 'verified');
assert.deepEqual(c110.layers.educator.resources.map(({ id, status }) => ({ id, status })), [
  { id: 'C110:educator-hub-v1', status: 'verified' },
  { id: 'C110:educator-map-v1', status: 'verified' },
  { id: 'C110:alignment-index-v1', status: 'verified' },
]);
assert.equal(c110LearningMap.modules.length, 29);
assert.equal(c110LearningMap.units.length, 281);
assert.equal(c110LearningMap.experiments.length, 2);
assert.equal(c110EducatorMap.counts.alignments, 4621);
assert.equal(c110EducatorMap.claim_boundary.exercise_solution_joins_inferred, false);
assert.equal(c110EducatorMap.claim_boundary.native_exercise_entity_records, 0);
assert.equal(c110Alignments.alignment_count, 4621);
assert.equal(c110Alignments.alignments.length, 4621);
assert.equal(c110Alignments.body_content_embedded, false);
assert.equal(c110RightsAndTerms.terminology.length, 593);
assert.equal(c110RightsAndTerms.corrections.length, 325);
assert.equal(c110RightsAndTerms.blanket_license_claimed, false);
assert.equal(c110LedgerReferences.source_files.length, 31);
assert.equal(c110LedgerReferences.common_projection.record_count, 53055);
assert.equal(c110Validation.counts.native_records, 28172);
assert.equal(c110Validation.counts.common_virtual_records, 53055);
assert.equal(c110Validation.negative_fixtures.length, 26);
const c70 = rows.find(({ course_id }) => course_id === 'C70');
assert.equal(c70.layers.interoperability.semantic_adapter.status, 'verified');
assert.equal(c70.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.deepEqual(c70.layers.learner.tools.map(({ tool_id, href }) => ({ tool_id, href })), [
  { tool_id: 'c70.open_learner_hub', href: 'backend/c70/C70.html' },
]);
assert.equal(c70.layers.curriculum.unit_identity_status, 'verified');
assert.equal(c70.layers.translation.ledger_status, 'verified');
assert.equal(c70.layers.translation.terminology_status, 'verified');
assert.equal(c70.layers.translation.rights_status, 'verified');
assert.equal(c70.layers.translation.corrections_status, 'verified');
assert.equal(c70.layers.production.build_status, 'verified');
assert.equal(c70.layers.production.deterministic_replay_status, 'verified');
assert.equal(c70.layers.educator.unit_alignment_status, 'verified');
assert.deepEqual(c70.layers.educator.resources.map(({ id, status }) => ({ id, status })), [
  { id: 'C70:educator-hub-v1', status: 'verified' },
  { id: 'C70:educator-map-v1', status: 'verified' },
  { id: 'C70:concept-index-v1', status: 'verified' },
  { id: 'C70:relation-index-v1', status: 'verified' },
]);
assert.equal(c70LearningMap.blocks.length, 19);
assert.equal(c70LearningMap.route.all_unit_ids.length, 1408);
assert.equal(c70EducatorMap.selector.units.length, 1408);
assert.equal(c70EducatorMap.selector.exercise_support.length, 82);
assert.equal(c70ConceptIndex.concepts.length, 701);
assert.equal(c70RelationIndex.relations.length, 6334);
assert.equal(c70RelationIndex.specialized_projection_duplicate_rows_materialized, 0);
assert.equal(c70RightsAndTerms.terminology.length, 633);
assert.equal(c70RightsAndTerms.corrections.length, 354);
assert.equal(c70RightsAndTerms.blanket_license_claimed, false);
assert.equal(c70LedgerReferences.common_projection.exact_reverse_extraction, 19048);
assert.equal(c70LedgerReferences.common_projection.record_count, 19049);
assert.equal(c70PublicEvidence.zenodo.all_records_open, true);
assert.equal(c70Validation.counts.units, 1408);
assert.equal(c70Validation.counts.explicit_support_relations, 82);
assert.equal(c70Validation.negative_fixtures.length, 32);
const b40 = rows.find(({ course_id }) => course_id === 'B40');
assert.equal(b40.layers.interoperability.semantic_adapter.status, 'verified');
assert.equal(b40.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.deepEqual(b40.layers.learner.tools.map(({ tool_id, href }) => ({ tool_id, href })), [
  { tool_id: 'b40.open_learner_hub', href: 'backend/b40/B40.html' },
]);
assert.equal(b40.layers.curriculum.unit_identity_status, 'verified');
assert.equal(b40.layers.translation.ledger_status, 'verified');
assert.equal(b40.layers.translation.terminology_status, 'verified');
assert.equal(b40.layers.translation.rights_status, 'verified');
assert.equal(b40.layers.translation.corrections_status, 'verified');
assert.equal(b40.layers.production.build_status, 'verified');
assert.equal(b40.layers.production.deterministic_replay_status, 'verified');
assert.equal(b40.layers.educator.unit_alignment_status, 'verified');
assert.equal(b40.layers.educator.resources.length, 6);
assert.ok(b40.layers.educator.resources.some(({ id, status }) => id === 'B40:educator-hub-v1' && status === 'verified'));
assert.ok(b40.layers.educator.resources.some(({ id, status }) => id === 'B40:educator-map-v1' && status === 'verified'));
assert.equal(b40.layers.learner.pdf.status, 'verified');
assert.equal(b40.layers.learner.pdf.sha256, '0462ddc8ffcc901efbc81205f79a249ae716e838a6ec32eda033444a90b8755e');
assert.equal(b40.layers.learner.online_html.scope, 'release_landing_page_not_full_html_textbook');
assert.equal(b40.layers.learner.capabilities.semantic_html, 'not_yet_produced');
assert.equal(b40.layers.learner.capabilities.mathml, 'not_yet_produced');
assert.equal(b40LearningMap.components.length, 3);
assert.equal(b40LearningMap.route.all_unit_ids.length, 3541);
assert.equal(b40EducatorMap.selector.units.length, 3541);
assert.equal(b40EducatorMap.selector.exercise_answers.length, 1037);
assert.equal(b40EducatorMap.answer_provenance.native_upstream_answer_count, 1035);
assert.equal(b40EducatorMap.answer_provenance.indonesian_edition_supplied_answer_count, 2);
assert.equal(b40ConceptIndex.concepts.length, 114);
assert.equal(b40RelationIndex.relations.length, 13999);
assert.equal(b40RelationIndex.exercise_answer_projection_rows, 1037);
assert.equal(b40RelationIndex.specialized_projection_duplicate_rows_materialized, 0);
assert.equal(b40RightsAndTerms.component_rights.length, 11);
assert.equal(b40ConceptIndex.term_count, 114);
assert.equal(b40LedgerReferences.corrections.length, 307);
assert.deepEqual(b40RightsAndTerms.terminology_reference, {
  canonical_adapter_path: 'data/concept-index.json',
  public_documentation_path: 'docs/backend/b40/concept-index.json',
  schema: 'b40-concept-index/1',
  term_count: 114,
});
assert.deepEqual(b40RightsAndTerms.corrections_reference, {
  canonical_adapter_path: 'data/ledger-references.json',
  correction_count: 307,
  public_documentation_path: 'docs/backend/b40/ledger-references.json',
  schema: 'b40-ledger-references/1',
});
assert.equal(b40RightsAndTerms.redundant_terminology_rows_materialized, 0);
assert.equal(b40RightsAndTerms.redundant_correction_rows_materialized, 0);
assert.equal(b40RightsAndTerms.blanket_license_claimed, false);
assert.equal(b40LedgerReferences.common_projection.exact_reverse_extraction, 22131);
assert.equal(b40LedgerReferences.common_projection.virtual_records_materialized, false);
assert.equal(b40PublicEvidence.reader.scope, 'release_landing_page_not_full_html_textbook');
assert.equal(b40PublicEvidence.zenodo.access_right, 'open');
assert.equal(b40PublicEvidence.native_semantic_html_claimed, false);
assert.equal(b40PublicEvidence.mathml_claimed, false);
assert.equal(b40Validation.counts.units, 3541);
assert.equal(b40Validation.counts.relations, 13999);
assert.equal(b40Validation.negative_fixtures.length, 62);
assert.equal(b40Manifest.validation_path, 'validation.json');
assert.deepEqual(b40Validation.public_documentation, b40Manifest.public_documentation);
assert.equal(b40Manifest.public_documentation.manifest_path, 'docs/backend/b40/manifest.json');
assert.equal(b40Manifest.public_documentation.validation_path, 'docs/backend/b40/validation.json');
assert.equal(b40Validation.manifest.path, 'manifest.json');
assert.equal(b40Validation.manifest.bytes, docsBytes['backend/b40/manifest.json'].length);
assert.equal(b40Validation.manifest.sha256, sha256(docsBytes['backend/b40/manifest.json']));
const b20 = rows.find(({ course_id }) => course_id === 'B20');
const b50 = rows.find(({ course_id }) => course_id === 'B50');
const c100 = rows.find(({ course_id }) => course_id === 'C100');
const c60 = rows.find(({ course_id }) => course_id === 'C60');
const d20 = rows.find(({ course_id }) => course_id === 'D20');
const d90 = rows.find(({ course_id }) => course_id === 'D90');
assert.match(b20.layers.learner.primary.url, /^https:\/\/github\.com\/KokunoYumeto\/clp1-differential-calculus-id\/releases\/download\//);  // record 22183943 removed (410)
assert.match(b50.layers.learner.primary.url, /^https:\/\/github\.com\/KokunoYumeto\/program-matematika-indonesia\/releases\/download\//);  // record 22184443 removed (410)
assert.equal(c100.layers.learner.primary.format, 'text/html');
assert.equal(d20.layers.learner.primary.format, 'text/html');
assert.equal(c60.layers.learner.primary.format, 'text/html');
assert.equal(c60.layers.learner.online_html.status, 'verified');
assert.equal(c60.layers.learner.online_html.inventory_count, 10);
assert.equal(c60.layers.interoperability.semantic_adapter.status, 'verified');
assert.equal(c60.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.deepEqual(c60.layers.learner.tools.map(({ tool_id, href }) => ({ tool_id, href })), [
  { tool_id: 'c60.open_learner_hub', href: 'backend/c60/C60.html' },
]);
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
assert.ok(c60.layers.educator.resources.some(({ id, status }) => id === 'C60:educator-hub-v1' && status === 'verified'));
assert.ok(c60.layers.educator.resources.some(({ id, status }) => id === 'C60:native-id-index-v1' && status === 'verified'));
assert.equal(c60.layers.learner.pdf.status, 'verified');
assert.equal(c60.layers.learner.pdf.bytes, 962527);
assert.equal(c60.layers.learner.pdf.sha256, '1ded3c6844b656347259b464bf21526fdc32dc2246c73ac58ab76ed28688eefc');
assert.equal(c60.layers.learner.epub.status, 'not_yet_produced');
assert.equal(c60.layers.learner.portable_html.status, 'not_yet_produced');
assert.equal(c60.layers.learner.capabilities.semantic_html, 'verified');
assert.equal(c60.layers.learner.capabilities.mathml, 'verified');
assert.equal(c60.layers.learner.capabilities.print_profile, 'verified');
assert.equal(c60Validation.state, 'pass');
assert.equal(c60Validation.counts.native_records, 5272);
assert.equal(c60Validation.counts.native_unique_ids, 5272);
assert.equal(c60Validation.counts.units, 548);
assert.equal(c60Validation.counts.concepts, 223);
assert.equal(c60Validation.counts.relations, 3297);
assert.equal(c60Validation.counts.native_exercise_units, 101);
assert.equal(c60Validation.negative_fixtures.length, 41);
assert.equal(c60Validation.migration_receipt_replay_checks, 18);
assert.equal(c60Validation.isolated_two_build_byte_identity.byte_identical, true);
assert.equal(c60Manifest.counts.native_records, c60Validation.counts.native_records);
assert.equal(c60Capabilities.counts.common_virtual_records, 6967);
assert.equal(c60LearningMap.units.length, 5);
assert.equal(c60EducatorMap.selector.units.length, 548);
assert.equal(c60EducatorMap.chapter_routes.length, 5);
assert.equal(c60EducatorMap.section_routes.length, 27);
assert.equal(c60ConceptIndex.concepts.length, 223);
assert.equal(c60RelationIndex.relations.length, 3297);
assert.equal(c60RelationIndex.derived_relations_invented, 0);
assert.equal(c60RightsAndTerms.component_rights.length, 15);
assert.equal(c60RightsAndTerms.terminology.length, 239);
assert.equal(c60RightsAndTerms.corrections.length, 141);
assert.equal(c60RightsAndTerms.blanket_license_claimed, false);
assert.equal(c60LedgerReferences.independent_receipt_replay.state, 'pass');
assert.equal(c60LedgerReferences.common_projection.exact_reverse_extraction, 5272);
assert.equal(c60NativeIdIndex.records.length, 5272);
assert.equal(c60PublicEvidence.github.current_public_head, '66df945d1e5281bfc4758b733c13ac9254f00410');
assert.equal(c60PublicEvidence.reader.mathml_elements_observed, 2791);
assert.equal(c60PublicEvidence.reader.pdf_pages, 138);
assert.equal(c60ClaimBoundary.native_bodies_copied, false);
assert.equal(c60ClaimBoundary.exercise_bodies_copied, false);
assert.equal(c60ClaimBoundary.public_state_changed, false);
assert.equal(d90.layers.learner.primary.format, 'application/pdf');
assert.equal(d90.layers.learner.online_html.status, 'available_unverified');
assert.equal(d90.layers.learner.online_html.url, 'https://kokunoyumeto.github.io/program-matematika-indonesia/readers/d90/original-02/');
assert.equal(d90.layers.learner.online_html.format, 'text/html');
assert.equal(d90.layers.learner.online_html.entry_point, 'index.html');
assert.equal(d90.layers.learner.online_html.scope, 'other');
assert.equal(d90.layers.learner.online_html.inventory_count, 1);
assert.equal(d90.layers.learner.online_html.bytes, 190680);
assert.equal(d90.layers.learner.online_html.sha256, 'd867f4551cf05e531cc6f53336a55b9ba3ee0dfffbc4acede425e1bceae82a24');
assert.equal(d90.layers.interoperability.semantic_adapter.status, 'verified');
assert.equal(d90.layers.interoperability.semantic_adapter.contract_version, 'course-learning-capability/1');
assert.deepEqual(d90.layers.learner.tools.map(({ tool_id, href }) => ({ tool_id, href })), [
  { tool_id: 'd90.open_learner_hub', href: 'backend/d90/D90.html' },
]);
assert.equal(d90.layers.curriculum.unit_identity_status, 'verified');
assert.equal(d90.layers.translation.ledger_status, 'verified');
assert.equal(d90.layers.translation.terminology_status, 'verified');
assert.equal(d90.layers.translation.rights_status, 'verified');
assert.equal(d90.layers.translation.corrections_status, 'verified');
assert.equal(d90.layers.production.build_status, 'verified');
assert.equal(d90.layers.production.deterministic_replay_status, 'verified');
assert.equal(d90.layers.educator.status, 'verified');
assert.equal(d90.layers.educator.unit_alignment_status, 'verified');
assert.equal(d90.layers.educator.resources.length, 6);
assert.ok(d90.layers.educator.resources.some(({ id, status }) => id === 'D90:educator-hub-v1' && status === 'verified'));
assert.ok(d90.layers.educator.resources.some(({ id, status }) => id === 'D90:educator-map-v1' && status === 'verified'));
assert.ok(d90.layers.educator.resources.some(({ id, status }) => id === 'D90:terms-index-v1' && status === 'verified'));
assert.ok(d90.layers.educator.resources.some(({ id, status }) => id === 'D90:rights-index-v1' && status === 'verified'));
assert.ok(d90.layers.educator.resources.some(({ id, status }) => id === 'D90:corrections-index-v1' && status === 'verified'));
assert.equal(d90.layers.learner.pdf.status, 'verified');
assert.equal(d90.layers.learner.pdf.bytes, 1671254);
assert.equal(d90.layers.learner.pdf.sha256, '9deefecf469c9f2aace26bc8ccdedc552debbe9874ae035badaf5cffee0f80e5');
assert.equal(d90.layers.learner.epub.status, 'verified');
assert.equal(d90.layers.learner.epub.bytes, 379901);
assert.equal(d90.layers.learner.epub.sha256, '1bb882a75209adb220de4ee6c6cf92355b5402538c88050e807dc161fa5d9321');
assert.equal(d90.layers.learner.capabilities.semantic_html, 'verified');
assert.equal(d90.layers.learner.capabilities.mathml, 'verified');
assert.equal(d90.layers.learner.capabilities.print_profile, 'verified');
assert.equal(d90Validation.result, 'pass');
assert.equal(d90Validation.counts.native_records, 4877);
assert.equal(d90Validation.counts.original03_surfaces, 438);
assert.equal(d90Validation.counts.staged_relations, 312);
assert.equal(d90Validation.negative_fixtures.length, 13);
assert.equal(d90LearningMap.prompt_chains.length, 54);
assert.equal(d90LearningMap.practice_chains.length, 32);
assert.equal(d90LearningMap.assessment_containers.length, 54);
assert.equal(d90LearningMap.labs.length, 2);
assert.equal(d90LearningMap.capstone.milestones.length, 7);
assert.equal(d90EducatorMap.rubrics.length, 7);
assert.equal(d90Capabilities.counts.component_rights, 93);
assert.equal(d90Capabilities.counts.corrections, 248);
assert.equal(d90Capabilities.counts.terms, 127);
assert.equal(docsBytes['backend/d90/data/rights-index.jsonl'].toString('utf8').trimEnd().split('\n').length, 93);
assert.equal(docsBytes['backend/d90/data/corrections-index.jsonl'].toString('utf8').trimEnd().split('\n').length, 248);
assert.equal(docsBytes['backend/d90/data/terms-index.jsonl'].toString('utf8').trimEnd().split('\n').length, 127);
assert.equal(d90PublicEvidence.accessibility.html.mathml_count, 4535);
assert.equal(d90PublicEvidence.accessibility.epub.mathml_count, 4535);
assert.equal(d90PublicEvidence.accessibility.wcag_conformance_claimed, false);
assert.equal(d90ClaimBoundary.content_bodies_copied, false);
assert.equal(d90ClaimBoundary.reversible_exchange_claimed, false);
assert.equal(d90ClaimBoundary.public_state_changed, false);

assert.deepEqual(judsonValidation.admitted_courses, ['C30', 'C40']);
assert.equal(judsonValidation.state, 'pass');
assert.equal(judsonValidation.native_chapter_joins, 23);
assert.deepEqual(judsonValidation.chapter_counts, { C30: 15, C40: 8 });
assert.equal(judsonValidation.unique_route_ids, 23);
assert.equal(judsonValidation.duplicate_units_created, 0);
assert.equal(judsonValidation.javascript_required, false);
assert.equal(judsonValidation.guessed_descendant_anchors, 0);
assert.equal(judsonValidation.checked_public_package_inputs, 65);
assert.deepEqual(judsonValidation.evidence_document, judsonChapters.evidence_document);
assert.equal(judsonChapters.evidence_document.path, 'route-evidence.json');
assert.equal(judsonChapters.evidence_document.bytes, judsonRouteEvidenceBytes.length);
assert.equal(judsonChapters.evidence_document.sha256, sha256(judsonRouteEvidenceBytes));
// The served route evidence is the frozen package's file with links to our deleted Zenodo records rehomed.
assert.equal(judsonChapters.evidence_document.verbatim_copy, false);
{
  const frozenRouteEvidence = await readFile(resolve(project, judsonChapters.evidence_document.source_path));
  assert.deepEqual(judsonChapters.evidence_document.source, { bytes: frozenRouteEvidence.length, sha256: sha256(frozenRouteEvidence) });
  assert.ok(Buffer.compare(rehomeRemovedRecordLinks(frozenRouteEvidence), judsonRouteEvidenceBytes) === 0, 'Judson route evidence is not the rehomed frozen file');
}
assert.equal(judsonRouteEvidence.result, 'offline_routes_verified_live_accessible_not_frozen_byte_identical');
assert.equal(judsonRouteEvidence.summary.canonical_chapter_routes, 23);
assert.equal(judsonChapters.courses.length, 2);
assert.equal(judsonChapters.courses.find(({ course_id }) => course_id === 'C30').chapters.length, 15);
assert.equal(judsonChapters.courses.find(({ course_id }) => course_id === 'C40').chapters.length, 8);
assert.equal((judsonC30Html.match(/data-route-id=/g) ?? []).length, 15);
assert.equal((judsonC40Html.match(/data-route-id=/g) ?? []).length, 8);
assert.doesNotMatch(judsonC30Html + judsonC40Html, /<script\b/i);
assert.match(judsonC30Html, /Keduanya tidak dianggap edisi yang sama/);
assert.match(judsonC40Html, /Keduanya tidak dianggap edisi yang sama/);
assert.equal(v23AdapterIndex.adapters.length, 5);
assert.equal(v23AdapterIndex.summary.proof_roles, 5);
assert.equal(v23AdapterIndex.summary.contract_2_3_1_adapters, 5);
assert.deepEqual(v23AdapterIndex.adapters.map(({ role_id }) => role_id), ['A00', 'B10', 'D20', 'D60', 'D110']);
const adapterPackages = new Set(v23AdapterIndex.adapters.map(({ archive }) => `${archive.bytes}:${archive.sha256}`));
assert.equal(adapterPackages.size, 5);
assert.deepEqual(v23AdapterIndexV2.summary, {
  curriculum_roles: 40,
  distinct_adapter_packages: 8,
  families_without_local_adapter: 25,
  families_without_public_replay_complete_adapter: 25,
  package_deduplicated_canonical_records: 285829,
  pending_adapter_packages: 0,
  pending_role_bindings: 0,
  published_adapter_packages: 8,
  published_role_bindings: 9,
  represented_native_families: 8,
  role_bindings: 9,
  unbound_roles: 31,
});
assert.equal(v23AdapterIndexV2.snapshot.snapshot_id, 'urn:interlanguage:program-matematika-indonesia:v23-adapters:v0.62.14-postpublication:2026-09-01');
assert.equal(v23AdapterIndexV2.snapshot.central_release_version, 'v0.62.14');
assert.equal(v23AdapterIndexV2.snapshot.central_release_record_doi, '10.5281/zenodo.22217240');
assert.equal(v23AdapterIndexV2.snapshot.public_replay_state, 'postpublication_release_assets_readback_complete');
assert.equal(v23AdapterIndexV2.packages.every((row) => row.admission_state === 'published' && row.public_replay_status === 'published_public_asset_readback_verified' && !Object.hasOwn(row, 'planned_release')), true);
const c30Adapter = v23AdapterIndexV2.adapters.find(({ role_id }) => role_id === 'C30');
const c40Adapter = v23AdapterIndexV2.adapters.find(({ role_id }) => role_id === 'C40');
const c80Adapter = v23AdapterIndexV2.adapters.find(({ role_id }) => role_id === 'C80');
const c130Adapter = v23AdapterIndexV2.adapters.find(({ role_id }) => role_id === 'C130');
assert.equal(c30Adapter.adapter_package_id, c40Adapter.adapter_package_id);
assert.notEqual(c80Adapter.adapter_package_id, c30Adapter.adapter_package_id);
assert.equal(c130Adapter.adapter_package_id, 'urn:uuid:a84539b5-455b-5baf-89a4-f4c0336e33ab');
assert.equal(c130Adapter.native_family_id, 'family-20-operations-research');
assert.equal(c130Adapter.learner_runtime_relationship, 'course_link_only_no_adapter_consumption_claim');
assert.equal(c80Adapter.central_learner_projection.path, 'docs/backend/openlogic/C80.html');
for (const adapter of [c30Adapter, c40Adapter, c80Adapter, c130Adapter]) assert.equal(adapter.central_learner_projection.status, 'published');
assert.equal(patternIndexV2.families.length, 33);
assert.equal(patternIndexV2.snapshot.snapshot_id, v23AdapterIndexV2.snapshot.snapshot_id);
assert.equal(featureAdoption.layers.length, 7);
assert.equal(featureAdoption.snapshot_id, v23AdapterIndexV2.snapshot.snapshot_id);
assert.equal(comparisonEvidence.snapshot_id, v23AdapterIndexV2.snapshot.snapshot_id);
assert.equal(snapshotV2Receipt.status, 'pass');
assert.deepEqual(snapshotV2Receipt.summary, v23AdapterIndexV2.summary);
assert.deepEqual(authorityToolsByCourse.C30.map(({ tool_id }) => tool_id).sort(), ['c30.judson_assignment_planner','judson-c30-chapter-map-v1']);
assert.deepEqual(authorityToolsByCourse.C40.map(({ tool_id }) => tool_id).sort(), ['c40.judson_assignment_planner','judson-c40-chapter-map-v1']);
assert.deepEqual(authorityToolsByCourse.C80.map(({ tool_id }) => tool_id).sort(), ['c80-openlogic-course-map-v1', 'c80.openlogic_assignment_planner']);
assert.deepEqual(authorityToolsByCourse.C130.map(({ tool_id }) => tool_id).sort(), ['c130-operations-research-course-map-v1','c130.assignment_planner','c130.native_ledger']);
assert.equal(openLogicValidation.state, 'pass');
assert.equal(openLogicValidation.semantic_counts.native_units, 722);
assert.equal(openLogicValidation.semantic_counts.reader_reachable_units, 642);
assert.equal(openLogicValidation.semantic_counts.retained_non_reader_units, 80);
assert.equal(openLogicValidation.native_html_claimed, false);
assert.equal(openLogicValidation.guessed_descendant_anchors, 0);
assert.equal(openLogicValidation.pdf_is_first_learner_action, true);
assert.equal(openLogicRoute.course_id, 'C80');
assert.equal(openLogicRoute.primary_learner_action.kind, 'linked_pdf');
assert.equal(openLogicRoute.primary_learner_action.pages, 1255);
assert.equal(openLogicRoute.predecessor_learner_action.pages, 1116);
assert.equal(openLogicRoute.current_reader_coverage.combined_units, 722);
assert.equal(openLogicRoute.current_reader_evidence.ordered_page_text_equal, 1255);
assert.equal(openLogicRoute.current_reader_evidence.exercise_alignment_complete, false);
// The frozen reader audit did not map exercises; the new teacher increment does.
assert.deepEqual(openLogicRoute.teacher_assignment_action.counts, openLogicTeacherValidation.counts);
assert.equal(openLogicRoute.teacher_assignment_action.solutions_audited, false);
assert.equal(openLogicRoute.teacher_assignment_action.id, '../openlogic-teacher/C80.teacher.html');
assert.equal(openLogicRoute.teacher_assignment_action.en, '../openlogic-teacher/C80.teacher.en.html');
assert.deepEqual(openLogicRoute.teacher_assignment_action.evidence,
  identity('docs/backend/openlogic-teacher/teacher-validation.json', docsBytes['backend/openlogic-teacher/teacher-validation.json']));
for (const locale of ['id', 'en']) assert.ok(openLogicHtml.includes(openLogicRoute.teacher_assignment_action[locale]));
assert.doesNotMatch(openLogicHtml, /publikasi adapter pusat masih menunggu/);
assert.equal(openLogicRoute.adapter.native_units, 722);
assert.equal(openLogicRoute.adapter.native_html, false);
assert.doesNotMatch(openLogicHtml, /<script\b/i);
assert.equal(c130Validation.state, 'pass');
assert.equal(c130Validation.semantic_counts.canonical_records, 51704);
assert.equal(c130Validation.semantic_counts.units, 1993);
assert.equal(c130Validation.semantic_counts.relations, 9545);
assert.equal(c130Validation.semantic_counts.rights_assignments, 7634);
assert.equal(c130Validation.semantic_counts.identity_crosswalks, 17273);
assert.equal(c130Validation.learner_routes.count, 7);
assert.equal(c130Validation.learner_routes.pages_landing_is_priority_one, true);
assert.equal(c130Validation.learner_routes.linked_pdf_is_only_primary_reader, true);
assert.equal(c130Validation.learner_routes.pdf.pages, 666);
assert.equal(c130Validation.claim_boundaries.native_html_claimed, false);
assert.equal(c130Validation.claim_boundaries.pdf_ua_claimed, false);
assert.equal(c130Validation.claim_boundaries.python_authority_validators_replayed, true);
assert.equal(c130Validation.authority_replay.state, 'pass_postpublication_authority_replay');
assert.equal(c130Route.course_id, 'C130');
assert.equal(c130Route.primary_learner_action.kind, 'pages_learner_landing');
assert.equal(c130Route.primary_reader.format, 'linked_pdf');
assert.equal(c130Route.primary_reader.pages, 666);
assert.equal(c130Route.routes.length, 7);
assert.equal(c130Route.adapter.canonical_records, 51704);
assert.equal(c130Route.adapter.machine_data_is_primary_learner_destination, false);
assert.doesNotMatch(c130Html, /<script\b/i);

// Each file is an independent public surface. Combining every book/tool into
// one string exceeds V8's string limit and needlessly doubles the whole payload.
for (const [path, bytes] of Object.entries(docsBytes)) {
  const publicText = bytes.toString('utf8');
  for (const pattern of [
    /C:\\\\Users\\\\/i,
    /Authorization:\s*Bearer/i,
    /access[_-]?token/i,
    /api[_-]?token/i,
    /"access"\s*:\s*"(?:private|restricted|embargoed|blocked)"/i,
  ]) assert.doesNotMatch(publicText, pattern, path + ': public privacy scan');
}
// Historical comparative evidence can retain historical terminology. This
// wording check applies to the current learner interface, not archive quotes.
assert.doesNotMatch(html + css + js, /owner[_-]?native/i);

let publicMirror = { checked: false, byte_identical_files: 0 };
if (checkPublic) {
  for (const path of logicalFiles) {
    const publicBytes = await readFile(resolve(project, 'public/hub', path));
    assert.deepEqual(publicBytes, docsBytes[path], 'public/hub/' + path + ': mirror drift.');
  }
  publicMirror = { checked: true, byte_identical_files: logicalFiles.length };
}

const receipt = {
  schema_id: 'interlanguage/open-course-capsule-site-validation/v1',
  schema_version: '1.0.0',
  state: 'pass',
  checks: {
    course_rows: 40,
    static_fallback_rows: 40,
    seven_layer_rows: 40,
    prerequisite_edges: 83,
    prerequisite_dag_visited: 40,
    published_rows: 40,
    production_rows: 0,
    educator_rows: rows.filter(row=>row.layers.educator.resources.length>0).length,
    declared_educator_rows: rows.filter(row=>row.layers.educator.features.length || row.layers.educator.resources.length).length,
    verified_educator_rows: rows.filter(row=>row.layers.educator.status==='verified').length,
    verified_educator_alignment_rows: rows.filter(row=>row.layers.educator.unit_alignment_status==='verified').length,
    semantic_adapter_rows: expectedLiveAdapterRoles.length + expectedCapabilityAdapterRoles.length,
    semantic_adapter_packages: clpSuccessorIndex.packages.length + expectedCapabilityPackageCount,
    contract_2_3_1_roles: expectedLiveAdapterRoles.length,
    course_learning_capability_roles: rows.filter(({ layers }) => layers.interoperability.semantic_adapter.contract_version === 'course-learning-capability/1').length,
    snapshot_v2_public_role_bindings: 9,
    snapshot_v2_pending_role_bindings: 0,
    judson_course_views: 2,
    judson_native_chapter_joins: 23,
    judson_route_evidence: 'pass',
    learner_tool_courses: Object.keys(authorityToolsByCourse).length,
    learner_tools: authorityToolIds.length,
    learner_tool_authority_capsule_public_equality: 'pass',
    learner_tool_html_destination_gate: 'pass',
    design_policy_rows: 40,
    design_policy_public_mirror: 'pass',
    public_baseline_public_mirror: 'pass',
    terminology_policy_public_mirror: 'pass',
    terminology_policy_checksum_closure: 'pass',
    terminology_policy_probability_family_concepts: 9,
    terminology_policy_probability_family_state: 'evidence_required',
    d40_completion_truth: 'pass',
    public_access_rows: 40,
    accessibility_controls: 'pass',
    bahasa_primary_interface: 'pass',
    machine_data_links: 'pass',
    privacy_credential_scan: 'pass',
  },
  artifacts: Object.fromEntries(logicalFiles.map((path) => [path, identity('docs/' + path, docsBytes[path])])),
  public_mirror: publicMirror,
};
const receiptBytes = Buffer.from(canonicalJson(receipt));
const receiptPath = resolve(project, 'backend/course-capsule-v1/validation/SITE_VALIDATION_RECEIPT.json');
await mkdir(dirname(receiptPath), { recursive: true });
await writeFile(receiptPath, receiptBytes);
console.log(JSON.stringify({ status: 'pass', receipt: identity('backend/course-capsule-v1/validation/SITE_VALIDATION_RECEIPT.json', receiptBytes), ...receipt.checks, public_mirror: publicMirror }, null, 2));
