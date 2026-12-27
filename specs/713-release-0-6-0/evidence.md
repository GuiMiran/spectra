# Evidence — change 713

GitHub Spec Kit CLI 1.5.1. Isolated staging clone at `/tmp/spectra-speckit-713` ran `specify init --here --force --non-interactive --integration generic`, then `create-new-feature.sh --number 713 --short-name release-0-6-0`, `setup-plan.sh`, `setup-tasks.sh` and `check-prerequisites.sh --require-tasks --include-tasks`. Clarification scan found no leftover template markers. Integration scaffolding stayed in the staging clone. Planning-only commit `51eed9d4efd3a9b7584234b31bc41fae44501b95` precedes implementation. Baseline `origin/main` `5cea8d777a5f50ef7f83c8773a45f571da317554`. AGENTS.md invariants 1–8 and INV-SDD-001. This pull request does not merge, tag, stage npm or publish PyPI.

**Reviewer status: PENDING.** No independent or code-owner review has happened, and none is claimed.

## Trace

| Requirement | Invariant | Task | Implementation | Test | Evidence | Result |
| --- | --- | --- | --- | --- | --- | --- |
| AC01 | INV-SDD-001 | T001 | `package.json` `setup.py` | test/release-packaging.test.js::package.json version is 0.6.0 and setup.py reads that version | spectra-validate.yml | CI |
| AC02 | INV-SDD-001 | T002 | `CHANGELOG.md` | test/release-packaging.test.js::CHANGELOG 0.6.0 notes extract with the release workflow heading rule | spectra-validate.yml | CI |
| AC03 | INV-SDD-001 | T003 | `setup.py` `MANIFEST.in` | test/release-packaging.test.js::Python packaging includes docs and the APM registry script | spectra-validate.yml | CI |
| AC04 | INV-SDD-001 | T004 | `.github/workflows/release.yml` | test/release-packaging.test.js::release workflow builds Python distributions in validate and publishes PyPI only after finalize<br>test/release-packaging.test.js::release workflow skips PyPI publish only when wheel and sdist hashes both match | spectra-validate.yml | CI |
| AC05 | INV-SDD-001 | T005 | `docs/guides/publishing.md` | test/release-packaging.test.js::publishing guide documents npm and PyPI Trusted Publisher setup for release.yml | spectra-validate.yml | CI |
| AC06 | INV-SDD-001 | T006 | `test/release-packaging.test.js` | test/release-packaging.test.js::package.json version is 0.6.0 and setup.py reads that version<br>test/release-packaging.test.js::CHANGELOG 0.6.0 notes extract with the release workflow heading rule<br>test/release-packaging.test.js::Python packaging includes docs and the APM registry script<br>test/release-packaging.test.js::publishing guide documents npm and PyPI Trusted Publisher setup for release.yml<br>test/release-packaging.test.js::pinned Python build backend is declared for reproducible release builds<br>test/release-packaging.test.js::release workflow builds Python distributions in validate and publishes PyPI only after finalize<br>test/release-packaging.test.js::release workflow skips PyPI publish only when wheel and sdist hashes both match | spectra-validate.yml | CI |
| AC07 | INV-SDD-001 | T008 | `.github/workflows/release.yml` `docs/guides/publishing.md` | test/release-packaging.test.js::release workflow skips PyPI publish only when wheel and sdist hashes both match | spectra-validate.yml | CI |
| AC08 | INV-SDD-001 | T009 | `pyproject.toml` `.github/workflows/release.yml` | test/release-packaging.test.js::pinned Python build backend is declared for reproducible release builds<br>test/release-packaging.test.js::release workflow builds Python distributions in validate and publishes PyPI only after finalize | spectra-validate.yml | CI |
| AC09 | INV-SDD-001 | T010 | `.github/workflows/release.yml` `docs/guides/publishing.md` | test/release-packaging.test.js::publishing guide documents npm and PyPI Trusted Publisher setup for release.yml<br>test/release-packaging.test.js::release workflow builds Python distributions in validate and publishes PyPI only after finalize | spectra-validate.yml | CI |
| NFR01 | INV-SDD-001 | T004 | `.github/workflows/release.yml` | test/release-packaging.test.js::release workflow builds Python distributions in validate and publishes PyPI only after finalize | spectra-validate.yml | CI |
| NFR02 | INV-SDD-001 | T004 | `.github/workflows/release.yml` | test/release-packaging.test.js::release workflow builds Python distributions in validate and publishes PyPI only after finalize | spectra-validate.yml | CI |

The `CI` rows are judged by `INV-SDD-001 trusted` from the `spectra-validate.yml` run for the exact head.

## Diagnostic local results (not CI or independent evidence)

Recorded on Node v22.24.0 and Python 3.12.3 in the agent workspace:

- `python3 .github/scripts/spectra_validator.py`: PASSED 2, WARNINGS 0, ERRORS 0.
- `node --test test/release-packaging.test.js`: 7 tests, 7 pass, 0 fail.
- `npm run verify`: repository verification passed; 416 tests, 415 pass, 1 skipped (out-of-tree independent MCP SDK client), 0 fail.
- Two consecutive `python3 -m build` runs with `SOURCE_DATE_EPOCH` and archive normalization produced identical wheel and sdist SHA-256 digests.
- `setuptools==82.0.1` is pinned because it still declares `Requires-Python: >=3.9`; `setuptools==84.2.1` requires Python `>=3.10` and would break source installs on the documented 3.9 floor. Python 3.9 itself is not installed in this workspace.
- Review fix for partial PyPI publish: synthetic JSON cases skipped only when both wheel and sdist hashes matched, resumed when the sdist was missing, and failed closed on a hash mismatch.
- `npm pack` smoke: tarball `guimiran-spectra-0.6.0.tgz` contained `docs/ecosystem/apm-public-registry.v1.json`, `docs/agents/index.html` and `scripts/apm-registry.js`. Installed CLI printed `spectra v0.6.0`; `--help` and `init` succeeded.
- `python3 -m build` in a temporary `--target` install of `build` (system `python3-venv` / ensurepip unavailable): produced `spectra_sdd-0.6.0-py3-none-any.whl` (233 members) and `spectra_sdd-0.6.0.tar.gz` (285 members). Both contained `docs/ecosystem/apm-public-registry.v1.json`, `docs/agents/index.html` and `scripts/apm-registry.js`.
- Observed registries at planning, not changed by this PR: npm `@guimiran/spectra` latest `0.5.0`; PyPI `spectra-sdd` latest `0.4.0`.

## Governance changes

- `.github/workflows/release.yml`: validate now builds, normalizes and smoke-checks Python distributions; `publish-pypi` runs only in finalize after npm integrity, uses GitHub environment `pypi`, and confines `id-token: write` to that job. A PyPI `200` skips only when both distributions match the validated SHA-256 digests. Code-owner review is required.

## Limits

- This change does not configure npm or PyPI Trusted Publishers; the owner must apply the settings in `docs/guides/publishing.md`.
- Local results are diagnostic. Trusted evidence is the Spectra Validator run for the pull-request head.
- Independent owner review remains required before merge. No live 0.6.0 publication is claimed.
