# Tasks: Spectra 0.6.0 release packaging

**Input**: `specs/713-release-0-6-0/spec.md`, `plan.md`

## Phase 1: Version and changelog

- [x] T001 Set `package.json` version to `0.6.0` and keep `setup.py` reading that version (AC01)
- [x] T002 Move Unreleased notes into `CHANGELOG.md` section `## [0.6.0]` and leave empty `## Unreleased` (AC02)

## Phase 2: Python packaging

- [x] T003 Update `setup.py` `DIRECTORIES`/`FILES` and `MANIFEST.in` to bundle `docs/` and `scripts/apm-registry.js` (AC03)

## Phase 3: Release workflow

- [x] T004 Extend `.github/workflows/release.yml` so validate builds and smoke-checks the Python wheel and sdist, and add finalize-gated `publish-pypi` with OIDC, hash checks and skip-if-published (AC04, NFR01, NFR02)
- [x] T008 On PyPI `200`, skip only when both wheel and sdist exist with matching SHA-256 digests; resume a partial upload and fail closed on mismatch (AC07)
- [x] T009 Pin `setuptools`/`wheel` in `pyproject.toml` and normalize rebuilt archives in `.github/workflows/release.yml` (AC08)
- [x] T010 Bind `publish-pypi` to GitHub environment `pypi` and document that publisher setting (AC09)

## Phase 4: Documentation and tests

- [x] T005 Document npm and PyPI Trusted Publisher setup in `docs/guides/publishing.md`; update install pins in `README.md`, `README.es.md` and `docs/guides/distribution-0.5.0.md` (AC05)
- [x] T006 Add `test/release-packaging.test.js` covering version consistency, changelog extraction, packaging manifests and `release.yml` PyPI jobs (AC06)

## Phase 5: Verification

- [x] T007 Run `npm run verify`, `python3 .github/scripts/spectra_validator.py`, `npm pack` smoke, `python3 -m build`, and `python3 -I .github/sdd/check_change.py origin/main HEAD`; record results in `specs/713-release-0-6-0/evidence.md` with zero PENDING rows (AC01–AC06, NFR01, NFR02)

## Dependencies

T001 → T002. T003 and T004 can proceed after planning. T006 depends on T001–T004. T007 depends on T001–T006.

## Consistency analysis

- AC01 maps to T001 and T006.
- AC02 maps to T002 and T006.
- AC03 maps to T003 and T006.
- AC04 maps to T004 and T006.
- AC07 maps to T008.
- AC08 maps to T009.
- AC09 maps to T010.
- AC05 maps to T005.
- AC06 maps to T006.
- NFR01 and NFR02 map to T004 and T007.
- No task publishes to npm or PyPI, merges the pull request, or creates a tag.
