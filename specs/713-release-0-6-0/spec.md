# Feature Specification: Spectra 0.6.0 release packaging

**Feature Branch**: `713-release-0-6-0`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "Prepare a clean INV-SDD-001-compliant release PR for Spectra 0.6.0 (npm @guimiran/spectra + PyPI spectra-sdd) from main 5cea8d7. Bump version, move changelog notes, complete PyPI packaging of docs and APM assets, add PyPI OIDC Trusted Publishing after npm 2FA, document one-time publisher setup. Do not merge or trigger a live release."

## Governing context

- Baseline revision: `5cea8d777a5f50ef7f83c8773a45f571da317554` (`origin/main`).
- Rules loaded: `AGENTS.md` invariants 1–8; INV-SDD-001 (`docs/sdd-change-policy.md`, `docs/guides/sdd-enforcement.md`); `.github/sdd/check_change.py`; `docs/guides/publishing.md`; `.github/workflows/release.yml`; ADR-0028 (APM registry assets).
- Observed registries at planning: npm `@guimiran/spectra` latest `0.5.0`; PyPI `spectra-sdd` latest `0.4.0`. `package.json` on main is `0.5.1`.
- `setup.py` reads `VERSION` from `package.json`. Release notes extraction uses exact heading `## [x.y.z]`.
- Current Python bundle omits `docs/` and `scripts/apm-registry.js`, so APM discovery assets do not ship on PyPI.
- This change prepares the release pull request only. It does not merge, tag, stage npm, or publish PyPI.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Maintainer cuts 0.6.0 from reviewed main (Priority: P1)

A maintainer reviews a pull request that sets both distributions to `0.6.0` and records the unreleased notes under the exact changelog heading the Release workflow extracts.

**Why this priority**: Without a matching version and changelog section, validate/stage/finalize cannot proceed.

**Independent Test**: Read `package.json`, `setup.py` and `CHANGELOG.md`; extract notes with the same awk rule as `release.yml`.

**Acceptance Scenarios**:

1. **Given** `main` at `0.5.1`, **When** this change lands, **Then** `package.json` version is `0.6.0` and `setup.py` still derives the Python version from that file.
2. **Given** `CHANGELOG.md`, **When** notes are extracted with `## [0.6.0]`, **Then** the extracted body is non-empty and `## Unreleased` remains above it.

---

### User Story 2 - PyPI consumers receive APM and catalog assets (Priority: P1)

A Python user installs `spectra-sdd` and can run APM discovery against the same public snapshot and Agent Farm catalog files that the npm tarball already ships.

**Why this priority**: `scripts/apm-registry.js` loads `docs/ecosystem/apm-public-registry.v1.json`; omitting `docs/` splits npm and PyPI.

**Independent Test**: Inspect `setup.py`, `MANIFEST.in`, and a built wheel/sdist for `docs/ecosystem/apm-public-registry.v1.json`, `docs/agents/index.html` and `scripts/apm-registry.js`.

**Acceptance Scenarios**:

1. **Given** the Python packaging files, **When** they are read, **Then** they include `docs` and `scripts/apm-registry.js`.
2. **Given** a built wheel and sdist, **When** their members are listed, **Then** those three assets are present.

---

### User Story 3 - PyPI publishes only after npm is public (Priority: P1)

A maintainer stages npm, approves with 2FA, then runs finalize. PyPI Trusted Publishing runs only after npm integrity matches the validated tarball, and skips if that version is already on PyPI.

**Why this priority**: Publishing PyPI before npm 2FA would create a split-brain release.

**Independent Test**: Read `.github/workflows/release.yml` for validate-time Python builds, finalize-gated `publish-pypi`, OIDC `id-token: write`, integrity checks, and skip-if-published.

**Acceptance Scenarios**:

1. **Given** a validate or pull-request run, **When** the workflow executes, **Then** it builds and smoke-checks the wheel and sdist and does not request a PyPI OIDC token.
2. **Given** finalize after npm integrity succeeds, **When** `publish-pypi` runs, **Then** it publishes the validated distributions through OIDC or exits cleanly if PyPI already has that version.

---

### User Story 4 - Maintainer configures Trusted Publishers once (Priority: P2)

The owner configures npm and PyPI Trusted Publishers from the publishing guide without storing registry tokens in GitHub.

**Independent Test**: `docs/guides/publishing.md` names both packages, repository, workflow filename and permission/environment choices.

### Edge Cases

- Re-running finalize after a successful PyPI upload must skip rather than fail.
- A PyPI HTTP status other than 200 or 404 is a hard stop.
- Pull-request validation of `release.yml` must not publish.
- Changelog heading `## 0.6.0` without brackets would make note extraction empty and fail validate.

## Requirements *(mandatory)*

### Functional Requirements

- **AC01**: `package.json` version MUST become `0.6.0`, and `setup.py` MUST continue to read that version so npm `@guimiran/spectra` and PyPI `spectra-sdd` share `0.6.0`.
- **AC02**: `CHANGELOG.md` MUST move current Unreleased notes into an exact `## [0.6.0]` section that `release.yml` can extract, and MUST leave an empty `## Unreleased` heading above it.
- **AC03**: `setup.py` and `MANIFEST.in` MUST bundle `docs/` and `scripts/apm-registry.js` so wheel and sdist contain `docs/ecosystem/apm-public-registry.v1.json`, `docs/agents/index.html` and `scripts/apm-registry.js`.
- **AC04**: `.github/workflows/release.yml` MUST build and smoke-check the Python wheel and sdist during validate, and MUST publish those artifacts to PyPI only in a finalize-gated job that uses OIDC Trusted Publishing, verifies artifact hashes, and skips only when PyPI already has both distributions with matching SHA-256 digests.
- **AC07**: A finalize rerun MUST resume PyPI publication when the version exists but the wheel or sdist is missing, and MUST fail closed when an existing PyPI file hash does not match the validated artifact.
- **AC05**: `docs/guides/publishing.md` MUST document the one-time Trusted Publisher settings for npm `@guimiran/spectra` and PyPI `spectra-sdd`, both bound to workflow `release.yml`.
- **AC08**: Validate MUST pin the Python build backend and normalize wheel and sdist timestamps from the tagged commit so a later finalize rebuild keeps the same SHA-256 digests.
- **AC09**: The `publish-pypi` job MUST use GitHub environment `pypi`, and the publishing guide MUST require that environment on the PyPI trusted publisher with deployment branches restricted to `main`.
- **AC06**: A focused Node test MUST verify version consistency, changelog extraction matching `release.yml`, packaging inclusion of `docs` and `scripts/apm-registry.js`, and the PyPI job structure in `release.yml`.

### Non-Functional Requirements

- **NFR01**: This pull request MUST NOT merge itself, create a release tag, stage npm, or publish to PyPI.
- **NFR02**: Release workflow permissions MUST stay minimal: validate remains `contents: read`; only the PyPI publish job receives `id-token: write`.

## Success Criteria *(mandatory)*

- **SC-001**: `python3 -I .github/sdd/check_change.py origin/main HEAD` passes on the completed change with zero `PENDING` trace rows.
- **SC-002**: `npm run verify` and `python3 .github/scripts/spectra_validator.py` pass locally.
- **SC-003**: `npm pack` produces a tarball whose CLI runs, and `python3 -m build` produces wheel and sdist containing the three APM/catalog assets.
- **SC-004**: Independent code-owner review remains required; this change does not claim a live 0.6.0 publication.

## Assumptions

- Existing changelog convention uses `## Unreleased` without brackets; version sections keep `## [x.y.z]`.
- npm Trusted Publishing stays stage-only with no environment name; PyPI Trusted Publishing likewise uses no environment name so the OIDC subject matches `release.yml`.
- README install pins may be updated to `0.6.0` as consumer documentation for the same release.
- Ecosystem observation files that record historical `0.5.0` pins stay unchanged.
