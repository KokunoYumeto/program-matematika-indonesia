# Educational-access research federation 0.1.1

Release 0.1.1 carries release 0.1.0 forward. Its curriculum rows
no longer link to the archive records on Zenodo, which were deleted on
3 November 2026: a link to a file of such a record goes to the GitHub release
asset with the same SHA-256, a link to a record goes to that record's GitHub
release, a learner start link without such a copy goes to the course's reader,
or else to its edition, in the seed catalogue, and the DOI-archive field
`zenodo_url` is empty. Rows that changed carry this release's recording time;
every other record, the source facts and the table statuses are those of
0.1.0, which is kept unchanged in
`backend/research/educational-access-v0.1.0`.

The package holds 490 typed, stable records across 10 materialized
tables, with lossless JSONL and CSV projections, exact source facts,
foreign-key checks, and a public compact JSON projection at
`docs/data/educational-access.json`. Tables declared but not yet materialized
are listed in `federation.json` under `table_statuses`; their absence means
active research not yet materialized, never zero evidence.

```powershell
python -B scripts/build-educational-access-federation-v1.py --successor-of backend/research/educational-access-v0.1.0 --dataset-version 0.1.1 --recorded-at 2026-12-13T00:00:00+00:00 --catalog backend/authority/catalogs/program-matematika-indonesia-catalog-v0.64.0.json --package-root backend/research/educational-access-v0.1.1
python -B scripts/validate-educational-access-federation-v1.py --package backend/research/educational-access-v0.1.1
```
