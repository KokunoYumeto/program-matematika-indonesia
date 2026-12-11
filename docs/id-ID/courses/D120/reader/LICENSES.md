# Component rights and licenses

Release identity: `O017-EDITION-01`, version `2026.08.24`.

The text, code, data and schemas of this edition were produced by AI, OpenAI
Codex gpt-5.6-sol at reasoning effort ultra, at the direction of
**KokunoYumeto**, the edition's publisher. In the edition's records, “O017
contributors” refers to this production. In our understanding this material
has no human author and is not protected by copyright; where any right exists
nonetheless, it is dedicated to the public domain under CC0 1.0. Cited
classical mathematics is not claimed as original.

Rights are assigned per component. No blanket license is asserted over every
byte in either archive.

## Public-path rights map

Archive-relative paths below are controlling. Paths beginning `build/html/` in
the live tree become their flattened counterparts in the offline-reader ZIP:
for example `build/html/index.html` becomes `index.html`. Flattening does not
change a component’s license.

| Public path or class | Rights treatment |
|---|---|
| `source/index.qmd`, `source/units/*.qmd`, `source/wrapper/index.qmd`, `delivery/README.md`, `delivery/calibration/*.md`, and expressive delivery definitions | Original reader and delivery-wrapper expression: CC0 1.0. Adapted donor material in these files keeps its CC BY 4.0 licence and the attribution below; our dedication does not extend to it. Calibration cases are examples, not claims of real learner completion or external participation. |
| `index.html`, `units/*.html`, `wrapper/index.html`, `delivery/**`, `search.json` and live-tree `build/html/` counterparts | Corresponding reader and delivery-wrapper output: CC0 1.0 for our own material; adapted donor material and bundled runtimes keep the terms below. Factual manifest fields remain factual. |
| `output/pdf/*.pdf` and the loose release PDF | Corresponding reader output: CC0 1.0 for our own material; adapted donor material keeps its CC BY 4.0 licence and attribution. Embedded/subset font programs are separate components under the GUST Font License 1.0 or SIL OFL 1.1 as identified below; the reader's CC0 dedication does not extend to them. Bibliographic facts and identifiers remain factual. |
| `backend/records.jsonl`, `backend/semantic-wrapper-v1.records.jsonl`, `backend/semantic-wrapper-v1.localizations.jsonl`, `backend/semantic-wrapper-v1.dataset.json`, and `backend/SEMANTIC_WRAPPER_V1.md` | CC0 1.0. |
| `README.md`, `BUILD.md`, `CITATION.cff` | Original explanatory, citation, and descriptive text: CC0 1.0. |
| `controls/SOURCE_FREEZE.md`, `controls/REQUIREMENTS_AND_NON_OVERLAP.md`, `controls/TERMINOLOGY.csv` | Original analytical prose, classifications, and terminology choices: CC0 1.0. |
| `qa/*_ADMISSION.md`, `qa/*_QA.json`, `qa/*_VISUAL_QA.json`, `qa/PDF_VISUAL_QA.md`, and standalone public `RELEASE_PACKAGE_QA.json` | CC0 1.0. |
| `qa/visual/**/*.png` | Composite render evidence: original reader expression is CC0 1.0; donor text and browser-runtime elements retain their component terms described below. |
| `scripts/*`, `source/code/*`, flattened `code/*`, `source/_quarto.yml`, `source/_quarto-pdf.yml`, `source/pdf-header.tex`, `source/styles.css`, flattened `styles.css`, `.nojekyll`, `.gitignore`, `backend/*.schema.json`, `backend/schema.json`, `delivery/schema/*.json`, and `environment/Containerfile`, `environment/*.py`, `environment/*.sh` | Original software, configuration, styling, and schema: CC0 1.0. |
| `backend/relations.csv`, `backend/relations-ledger.csv`, `backend/semantic-wrapper-v1.relations-ledger.csv`, `backend/semantic-wrapper-v1.baseline.json`, `backend/manifest.csv`, `delivery/FILE_MANIFEST.csv`, `delivery/VALIDATION.json`, `environment/OCI_IMAGE_LOCK.json`, `environment/requirements.lock.txt`, `build/unit-01-mst-check.json`, `source/references.bib`, `authority/SOURCE_FREEZE.json`, `controls/SOURCE_RIGHTS_MANIFEST.csv`, `RELEASE_PROVENANCE.csv`, `qa/PDF_QA.json`, archive `RELEASE_MANIFEST.json`, `SHA256SUMS.txt`, and purely factual receipt fields | CC0 1.0 to the extent they consist of identifiers, bibliographic facts, hashes, measurements, relations, manifests, lock data, or execution results. |
| `site_libs/*` and live-tree `build/html/site_libs/*` | Third-party MIT or Apache-2.0 runtime; see `THIRD_PARTY_NOTICES.md`. |
| `LICENSES.md`, `THIRD_PARTY_NOTICES.md`, the font-license and notice texts in `licenses/`, `licenses/FONT_COMPONENT_PROVENANCE.json`, and `qa/PDF_FONT_AND_TAG_AUDIT_*.{json,md}` | Redistribution-required legal, provenance, notice, and factual audit material. Original explanation and factual measurements are CC0 1.0; canonical license texts, copyright notices, font programs, and third-party notices are not relicensed. |

## Original material — CC0 1.0

The original components identified above, text and software alike, are
dedicated to the public domain under CC0 1.0 Universal,
<https://creativecommons.org/publicdomain/zero/1.0/>.

Suggested citation: “KokunoYumeto, *Kerja Matematika yang Dapat Ditelusuri*,
O017/D120 Bahasa Indonesia edition, version 2026.08.24; produced with OpenAI
Codex gpt-5.6-sol, Ultra.” Classical mathematical facts and theorems are not
claimed as original.

Units 2, 4, 5, and 6 contain bounded methodological adaptations from the donor
works listed below. Their in-reader provenance sections preserve creator,
immutable source version, CC BY 4.0 license, change notice, and non-endorsement
boundary. The donors' material in these units, adapted or translated, remains
their work: it keeps its CC BY 4.0 licence, and its attribution and change
notice remain mandatory. The CC0 dedication covers only our own contribution.

## Render-evidence screenshots

Every `qa/visual/**/*.png` in the public source/evidence archive is derived
from the corresponding composite HTML page. Original O017 expression visible
in those screenshots is CC0 1.0. Donor-adapted text visible in screenshots
retains its CC BY 4.0 attribution and change-notice requirements. Quarto and
bundled browser-runtime elements retain the MIT or Apache-2.0 terms identified
in `THIRD_PARTY_NOTICES.md`. Redistribute screenshots together with
`LICENSES.md`, `THIRD_PARTY_NOTICES.md`, and `RELEASE_PROVENANCE.csv`; this
classification does not relicense donor or runtime material.

## Original software and schema — CC0 1.0

The original software, configuration, styling, and schema paths identified in
the table are dedicated to the public domain under CC0 1.0, like the rest of
the original material. `licenses/MIT.txt` is the licence text for the bundled
third-party runtimes listed in `THIRD_PARTY_NOTICES.md`.

## Generated factual data — CC0 1.0

The factual components and fields identified in the table are dedicated, to the
extent legally possible, under CC0 1.0 Universal,
<https://creativecommons.org/publicdomain/zero/1.0/>. Quoted donor text
keeps its donor terms.

## Frozen methodological donors — CC BY 4.0

- *The Turing Way*: selected methodological content is CC BY 4.0; software and
  infrastructure are MIT where stated. Preserve “Copyright © The Turing Way
  Community,”
  commit `c98a0e6ca47450456cca7c5eedda2d5ee131d1ce`, the license/change
  notice, applicable Scriberia figure credits, relevant DOIs, and the nested
  René Bekkers attribution.
- *Research Software Engineering with Python*: selected prose is CC BY 4.0.
  Preserve all six authors, commit
  `62217e6606842ab9752fcf8e73954d1eb4a3cf07`, the license link, and the
  translation/adaptation notice. Preserve its MIT notice if code is copied.

The public release does not bundle the frozen donor witness trees. Exact
repositories, commits, trees, selected-file hashes, licenses, and adapted units
are recorded in `RELEASE_PROVENANCE.csv`. Local `authority/` donor witnesses
remain under their own notices and are never relicensed by this file.

## Rendered HTML runtime

The offline HTML reader is a composite. Reader expression follows the rules
above; bundled Quarto, Bootstrap, search, positioning, tooltip, navigation, and
icon runtimes retain their own MIT or Apache-2.0 licenses. Exact versions,
paths, copyright notices, official sources, and full license texts are in
`THIRD_PARTY_NOTICES.md` and `licenses/`.

## Embedded PDF fonts

The PDF embeds subsets of four separately licensed font components. Embedding
does not place a font under CC0.

- **Latin Modern text v2.004** — Copyright 2003, 2009 B. Jackowski and
  J. M. Nowacki (on behalf of TeX users groups). GUST Font License 1.0:
  LPPL 1.3c or later plus its nonbinding font/file-name change request. Full
  text: `licenses/GUST-FONT-LICENSE-1.0.txt`.
- **Latin Modern Math v1.959** — Copyright 2012–2014 B. Jackowski,
  P. Strzelczyk, and P. Pianowski (on behalf of TeX Users Groups). GUST Font
  License 1.0. Package notice: `licenses/LATIN-MODERN-MATH-1.959-README.txt`;
  full license: `licenses/GUST-FONT-LICENSE-1.0.txt`.
- **Font Awesome 5 Free Solid v5.15.4 font** — Copyright © Font Awesome.
  SIL Open Font License 1.1 for the font file. Component notice:
  `licenses/FONT-AWESOME-FREE-5.15.4-LICENSE.txt`; OFL text:
  `licenses/SIL-OFL-1.1.txt`.
- **AMSFonts MSAM10 Type 1 v003.002 (AMSFonts 3.04)** — Copyright © 1997,
  2009 American Mathematical Society. SIL Open Font License 1.1; `msam10` is a
  Reserved Font Name. Package notice and license:
  `licenses/AMSFonts-3.04-README.txt` and `licenses/AMSFonts-3.04-OFL.txt`.

Exact embedded objects, versions, official sources, and hashes are frozen in
`licenses/FONT_COMPONENT_PROVENANCE.json`. Preserve that manifest and the
listed notices with every PDF redistribution.

## No additional grant

Names, marks, canonical legal text, and third-party attribution statements are
not relicensed. No license in this package implies endorsement by donor
communities, authors, OpenAI, Quarto, Posit, or any upstream maintainer.
