# Feature Specification: Agent governance and harness audits

**Feature Branch**: `715-agent-governance-harness`

**Created**: 2026-12-27

**Status**: Draft

**Input**: Align repository agent instructions with verified MCP, APM and Agent Farm contracts, and run both deterministic audits inside `harness/` and `npm run verify`.

## Governing context

- Baseline revision: `5cea8d777a5f50ef7f83c8773a45f571da317554` (`origin/main`).
- Rules loaded: `AGENTS.md` invariants 1–8 and INV-SDD-001 (`docs/sdd-change-policy.md`); `CLAUDE.md`; ADR-0026; ADR-0027; ADR-0028; `docs/guides/mcp-server.md`; `docs/ecosystem/APM-REGISTRY.md`.
- README overhaul change 714 is a separate proposal. This change does not rewrite `README.md` or `README.es.md`. The README audit must pass on the current `main` text and remain valid after a later README migration.
- Reconstruction, evaluation and independent review stay `NOT_TESTED` or `NOT_EVALUATED` unless executed evidence exists.

## User Scenarios & Testing

### User Story 1 - Agents find current routes (Priority: P1)

A coding agent opens `AGENTS.md` and can reach the read-only MCP server, APM registry, Agent Farm catalog and INV-SDD-001 checklist without treating reconstruction claims as evidence.

**Independent Test**: Deterministic audit of `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`, `.github/CODEOWNERS` and `agents/spectra.chatAgent`.

**Acceptance Scenarios**:

1. **Given** the updated navigation contract, **When** the agent-instructions audit runs, **Then** MCP, APM, Agent Farm and INV-SDD-001 routes are present and `CLAUDE.md` still imports `@AGENTS.md`.
2. **Given** companion files, **When** the same audit runs, **Then** `CONTRIBUTING.md` defers to `AGENTS.md` and INV-SDD-001, CODEOWNERS covers the new owned paths, and the consumer chat agent reads `.spectra/`.

### User Story 2 - Harness runs both audits (Priority: P1)

A maintainer runs `npm run verify` and `node harness/run-audits.js`. Agent-instruction drift fails the repository gate. README structural drift fails the gate. README contract drift that still exists on current `main` is reported until the README text is migrated.

**Independent Test**: Unit tests with pass and fail fixtures, plus the live repository audit.

**Acceptance Scenarios**:

1. **Given** the live repository after this change, **When** `npm run verify` runs, **Then** the agent-instructions audit passes as a hard gate and the README audit does not fail the gate solely because change 714 has not merged.
2. **Given** a fixture with broken README links or missing agent routes, **When** the corresponding audit runs, **Then** it fails closed.

### User Story 3 - Change remains reviewable (Priority: P1)

A reviewer can see planning history, named governance files and CI-bound evidence without self-declared PASS rows.

**Independent Test**: `python3 -I .github/sdd/check_change.py origin/main HEAD` after the implementation commits.

## Requirements

- **AC01**: `AGENTS.md` MUST declare trust boundaries, fail-closed `NOT_TESTED` wording, MCP/APM/Agent Farm routes, directory contracts for `lib/mcp/`, `lib/trace/`, `lib/ecosystem/`, `specs/` and `docs/agents/`, an INV-SDD-001 checklist, and `npm run verify` as the repository gate.
- **AC02**: Companion governance and consumer files MUST defer to `AGENTS.md` and INV-SDD-001, cover the new CODEOWNERS paths, keep the builder commit-order guardrails, stop listing MCP as a future-only integration, and point consumer prompts at the CLI `.spectra/` layout.
- **AC03**: A deterministic agent-instructions audit MUST live in `harness/`, run from `scripts/verify-repository.js` and `npm run verify`, and fail closed when required routes, CODEOWNERS coverage or consumer `.spectra/` references are missing.
- **AC04**: A deterministic README audit MUST live in `harness/`, hard-fail broken relative links and missing structural markers, report current `main` contract drift without requiring change 714 to merge first, and enforce the full contract in strict mode or after the README text is migrated.
- **AC05**: `harness/run-audits.js` MUST run both audits, `test/` MUST cover pass and fail fixtures for both audits, and `.claude/commands/harness.md` plus `harness/README.md` MUST document the commands.
- **AC06**: The change MUST keep INV-SDD-001 history: planning-only first commit, named governance files, Unreleased changelog notes for public consumer paths, and `evidence.md` rows whose result is `CI`.

## Success Criteria

- `npm run verify` passes on this branch without merging a README overhaul.
- `node harness/run-audits.js` prints both audit reports.
- `python3 -I .github/sdd/check_change.py origin/main HEAD` accepts the change folder.
- `python3 .github/scripts/spectra_validator.py` reports zero errors.

## Assumptions

- Spec Kit CLI is unavailable in this workspace; planning Markdown is written to the Spec Kit packet shape and committed first.
- Change 714 may later rewrite README MCP wording. Until that text is migrated, README contract drift stays advisory in `npm run verify`.
- No CLI command, `.spectra/` format, workflow or evaluator is changed.
