// Links to our removed Zenodo records (410 Gone since Nov 2026) in generated pages.
// A file link becomes the GitHub release copy listed in the successor records (same name; SHA-256 from the
// restored-release readback or the GitHub asset digest, equal to the former identity where that is recorded).
// Any other link to one of our records loses its anchor and keeps its text; a bare URL of such a record in
// page data becomes an empty string. Third-party records (ids below 21,000,000, e.g. The Turing Way) are untouched.
// Since 12 Dec 2026 the successor records of 11 Dec (removed-record-successors-20261211.json) are read as well:
// a file of one of our records goes to the GitHub release asset whose SHA-256 equals the file's recorded SHA-256,
// and a link to the record itself goes to the GitHub release or releases page named there. The pages that the
// Zenodo-link pass of 11 Dec rewrote by hand are what these builders now write themselves.
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const load = (path) => JSON.parse(readFileSync(resolve(root, path), 'utf8'));
const fileSuccessors = new Map(load('backend/authority/removed-record-file-successors-20261119.json').successors
  .map((row) => [row.name, row.github_url]));
const urlSuccessors = new Map(load('backend/authority/removed-record-url-successors-20261119.json').successors
  .map((row) => [row.from, row.to]));
const successors20261211 = load('backend/authority/removed-record-successors-20261211.json');
const recordFileSuccessors = new Map();
const recordSuccessors = new Map();
for (const row of successors20261211.file_successors) {
  for (const from of row.from) if (!urlSuccessors.has(from)) urlSuccessors.set(from, row.to);
  recordFileSuccessors.set(`${row.record}/${row.name}`, row.to);
}
for (const row of successors20261211.record_successors) {
  for (const from of row.from) if (!urlSuccessors.has(from)) urlSuccessors.set(from, row.to);
  recordSuccessors.set(String(row.record), row.to);
}
const OURS = 21_000_000;
// A record's file (files/ or preview/), the record itself, or its DOI; a URL that goes on with any other path is left
// as it is (it is not one of the forms above, and rewriting part of it would make a broken link).
const recordUrl = /https?:\/\/(?:www\.)?(?:zenodo\.org\/(?:api\/)?records?\/(\d+)(?:\/(?:files|preview)\/([^"'\s<>?#\/]+)(?:\/content)?(?:\?download=1)?|\/?)(?![\w\/])|doi\.org\/10\.5281\/zenodo\.(\d+)\/?(?![\w\/]))/g;

function successor(url, record, file) {
  if (Number(record) < OURS) return null;
  if (urlSuccessors.has(url)) return urlSuccessors.get(url);
  if (file) {
    const name = decodeURIComponent(file);
    if (recordFileSuccessors.has(`${record}/${name}`)) return recordFileSuccessors.get(`${record}/${name}`);
    if (fileSuccessors.has(name)) return fileSuccessors.get(name);
    return '';
  }
  if (recordSuccessors.has(String(record))) return recordSuccessors.get(String(record));
  return '';
}

export function removedRecordSuccessor(url) {
  const match = new RegExp(recordUrl.source).exec(url);
  if (!match || match[0] !== url) return null;
  return successor(url, match[1] ?? match[3], match[2]);
}

export function rehomeRemovedRecordLinks(input) {
  const text = Buffer.isBuffer(input) ? input.toString('utf8') : String(input);
  // 1. links with a verified GitHub successor
  let out = text.replace(recordUrl, (url, record, file, doi) => {
    const next = successor(url, record ?? doi, file);
    return next ? next : url;
  });
  // 2. anchors that still point at one of our removed records: keep the text, drop the link
  out = out.replace(/<a\b[^>]*\bhref=(["'])(https?:\/\/(?:www\.)?(?:zenodo\.org\/(?:api\/)?records?\/(\d+)[^"']*|doi\.org\/10\.5281\/zenodo\.(\d+)[^"']*))\1[^>]*>([\s\S]*?)<\/a>/g,
    (anchor, quote, url, record, doi, inner) => (Number(record ?? doi) < OURS ? anchor : inner));
  // 3. remaining bare URLs of our removed records (page data, plain text)
  out = out.replace(recordUrl, (url, record, file, doi) => (Number(record ?? doi) < OURS ? url : ''));
  return Buffer.isBuffer(input) ? Buffer.from(out, 'utf8') : out;
}

export function countRemovedRecordLinks(input) {
  const text = Buffer.isBuffer(input) ? input.toString('utf8') : String(input);
  return [...text.matchAll(recordUrl)].filter((m) => Number(m[1] ?? m[3]) >= OURS).length;
}

// Since 13 Dec 2026, for links that learners follow: the corrected releases of 11 Dec. A successor in a release that one
// of them superseded goes on to the corrected release (the successions, and the assets read back there by bytes and
// SHA-256, in docs/interface/evidence/release-successors-readback-20261211.json): a release page to the corrected
// release's page, an asset to the asset of the same name where the corrected release has one. This is what the release
// pass of 11 Dec did to the served pages by hand. B80's two repositories keep their superseded releases, as that pass
// kept them, until the corrected EPUBs have been checked. Evidence keeps the copy with the recorded bytes
// (rehomeRemovedRecordLinks and removedRecordSuccessor are unchanged).
const releaseRecord = load('docs/interface/evidence/release-successors-readback-20261211.json');
const HELD_RELEASE_REPOSITORIES = new Set([
  'KokunoYumeto/mathematical-computing-reproducible-experiments-id',
  'KokunoYumeto/mathematical-computing-reproducible-experiments-en',
]);
const correctedRelease = new Map(releaseRecord.successions
  .filter((row) => !HELD_RELEASE_REPOSITORIES.has(row.repository))
  .map((row) => [`${row.repository}/${row.superseded_release}`, row.release]));
const correctedAssets = new Set(releaseRecord.public_readback.map((row) => `${row.repository}/${row.release}/${row.name}`));
const releaseUrl = /^https:\/\/github\.com\/(KokunoYumeto\/[^/]+)\/releases\/(?:download\/([^/]+)\/([^/?#]+)|tag\/([^/?#]+))$/;

export function currentReleaseLink(url) {
  const match = releaseUrl.exec(url);
  if (!match) return url;
  const [, repository, assetTag, asset, pageTag] = match;
  const next = correctedRelease.get(`${repository}/${assetTag ?? pageTag}`);
  if (!next) return url;
  if (pageTag) return `https://github.com/${repository}/releases/tag/${next}`;
  return correctedAssets.has(`${repository}/${next}/${decodeURIComponent(asset)}`)
    ? `https://github.com/${repository}/releases/download/${next}/${asset}` : url;
}

export function rehomeLearnerLinks(input) {
  const text = Buffer.isBuffer(input) ? input.toString('utf8') : String(input);
  const out = rehomeRemovedRecordLinks(text.replace(recordUrl, (url, record, file, doi) => {
    const next = successor(url, record ?? doi, file);
    return next ? currentReleaseLink(next) : url;
  }));
  return Buffer.isBuffer(input) ? Buffer.from(out, 'utf8') : out;
}
