# Implementation Plan: Spectra 0.6.0 release packaging

**Branch**: `713-release-0-6-0` | **Date**: 2026-12-27 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/713-release-0-6-0/spec.md`

## Summary

Prepare Spectra `0.6.0` for npm and PyPI without publishing. Bump `package.json`, move changelog notes under `## [0.6.0]`, extend `setup.py` and `MANIFEST.in` so the Python distributions include `docs/` and `scripts/apm-registry.js`, and add PyPI OIDC publishing to `.github/workflows/release.yml` that runs only in finalize after npm integrity is confirmed. Document Trusted Publisher setup in `docs/guides/publishing.md`. Cover the contracts in `test/release-packaging.test.js`.

## Technical Context

**Language/Version**: Node.js `>=18` CLI; Python `>=3.9` launcher; GitHub Actions YAML.

**Primary Dependencies**: none added to the npm runtime. Release validate may install the PyPA `build` frontend in the runner. Publish uses `pypa/gh-action-pypi-publish@release/v1` with OIDC.

**Storage**: repository files only. Release artifacts stay in the workflow runner temp directory.

**Testing**: `node --test test/release-packaging.test.js`, `npm run verify`, `python3 .github/scripts/spectra_validator.py`, `npm pack` smoke, `python3 -m build` in a temporary virtualenv.

**Target Platform**: GitHub Actions `ubuntu-latest` for release; local Linux for agent verification.

**Project Type**: dual npm/PyPI distribution of the same CLI.

**Constraints**: INV-SDD-001 planning-first history; no live release from this PR; no registry tokens in Git; changelog heading must be exactly `## [0.6.0]`.

**Scale/Scope**: version metadata, packaging manifests, one workflow, publishing docs, one focused test.

## Constitution Check

Project constitution is `AGENTS.md` plus INV-SDD-001.

- Inv. 1 (CLI and `.spectra/` formats): PASS — no CLI command or `.spectra/` format change.
- Inv. 2 (thin `bin/`): PASS — `bin/` is untouched.
- Inv. 3 (evolution permissions): PASS — evolution loop untouched.
- Inv. 4 (ADR): PASS — packaging and Trusted Publishing extend the existing release guide; no new runtime architecture.
- Inv. 5 (navigation): PASS — publishing guide remains indexed from `docs/README.md`.
- Inv. 6 (declarations ≠ evidence): PASS — tests inspect files and workflow text; CI remains the trusted result.
- Inv. 7 (conflicts): PASS — no conflict between the release request and verified packaging code.
- Inv. 8 (security-sensitive): `.github/workflows/release.yml` is listed under Governance changes for code-owner review.

## Design

1. **Version**: set `package.json` `"version"` to `"0.6.0"`. Leave `setup.py` reading `VERSION` from `package.json`.
2. **Changelog**: keep `## Unreleased` empty; move current Unreleased bullets into `## [0.6.0]` and add release notes for packaging and PyPI OIDC.
3. **Python bundle**: add `docs` to `DIRECTORIES` and `scripts/apm-registry.js` to `FILES` in `setup.py`. Add `graft docs` and `include scripts/apm-registry.js` to `MANIFEST.in`. Keep existing `scripts/welcome.js`.
4. **Release workflow**:
   - In `validate`, after the npm pack smoke test, install `build`, set `SOURCE_DATE_EPOCH` from the commit timestamp, run `python -m build`, normalize wheel and sdist archives, assert the wheel contains the three APM/catalog assets, record SHA-256 hashes, and upload the Python distributions with the existing `spectra-release` artifact. Pin `setuptools` and `wheel` in `pyproject.toml`.
   - Keep npm `stage` unchanged and still gated on 2FA approval outside CI.
   - Add job `publish-pypi` that runs only for `workflow_dispatch` finalize on `main`, needs `validate` and `finalize`, uses GitHub environment `pypi` and `permissions: { contents: read, id-token: write }`, re-checks npm integrity, verifies Python hashes, skips only when PyPI already has both the wheel and sdist with matching SHA-256 digests, resumes upload of a missing distribution, and fails closed on a hash mismatch.
   - Expand pull-request path filters to `setup.py`, `MANIFEST.in` and `pyproject.toml` so packaging edits still run validate.
5. **Docs**: rewrite `docs/guides/publishing.md` for both registries. Update install pins in `README.md`, `README.es.md` and `docs/guides/distribution-0.5.0.md` to `0.6.0`.
6. **Tests**: `test/release-packaging.test.js` reads the repository files; it does not publish.

## Project Structure

```text
specs/713-release-0-6-0/
├── spec.md
├── plan.md
├── tasks.md
└── evidence.md
package.json
CHANGELOG.md
setup.py
MANIFEST.in
pyproject.toml
.github/workflows/release.yml
docs/guides/publishing.md
docs/guides/distribution-0.5.0.md
README.md
README.es.md
test/release-packaging.test.js
```

**Structure Decision**: keep packaging at the repository root and release automation in the existing workflow.

## Complexity Tracking

No constitution violations. Live registry publication stays a maintainer action after merge.
