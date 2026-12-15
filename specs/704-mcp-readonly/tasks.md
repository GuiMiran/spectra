# Tasks: SPECTRA MCP Server — read-only MVP

## Native Windows verification

- [x] T029 Apply FR-025 in `.gitattributes`, `bin/spectra.js`, `lib/mcp/tools.js`, `lib/mcp/workspace.js`, `lib/trace/compute.js` and `lib/trace/source-roots.js`. Follow the supporting packet in `specs/708-windows-verification/spec.md`, `specs/708-windows-verification/plan.md`, `specs/708-windows-verification/tasks.md` and `specs/708-windows-verification/evidence.md`.

- [x] T030 Deliver FR-012 and FR-019 in `.github/workflows/spectra-validate.yml`. Reuse `integration/mcp-sdk/package.json` and `integration/mcp-sdk/package-lock.json` from change 706 and record the real SDK execution in the Node 20 evidence job via `test/mcp-validator-ci.test.js`.

**Input**: `specs/704-mcp-readonly/spec.md`, `plan.md`

**Format**: `[ID] [P?] [Story] Description (requirements)`

## Phase 1: Setup

- [x] T001 Capture CLI characterization on baseline `740ddfa` before any extraction: fixture `test/fixtures/mcp-project/` (layers, `@spectra` tags incl. an orphan, acceptance links, previous trace, evidence variants) and `test/trace-characterization.test.js` comparing `spectra trace` file + stdout (date normalized) and `spectra verify --json` to committed golden files; record GREEN on baseline (FR-007, FR-008, SC-003)

## Phase 2: Foundational (blocks all stories)

- [x] T002 [US4] Extract `lib/trace/compute.js` (pure read-only model) and `lib/trace/render.js` (Markdown) from `cmdTrace()`; `bin/spectra.js` keeps prints, exit codes and the single write; T001 stays GREEN (FR-007)
- [x] T003 [P] [US4] Extract `lib/verification/report.js` (`buildVerifyReport`) from `cmdVerify()`; T001 stays GREEN (FR-008)
- [x] T004 Write the ADR (renumbered ADR-0027 by T017, `docs/architecture/decisions/0027-read-only-mcp-server.md`) and link it before dependent MCP code (FR-011, inv. 4)

## Phase 3: User Story 1 — discovery and queries (P1) 🎯 MVP

- [x] T005 [US1] `lib/mcp/protocol.js`: newline-delimited JSON-RPC 2.0, version negotiation, ping, errors, request-line limit (FR-001, FR-004)
- [x] T006 [US1] `lib/mcp/tools.js`: seven tools with JSON Schemas, strict argument validation, root-relative output, output limit (FR-002, FR-004, FR-010)
- [x] T007 [US1] `spectra mcp --root <dir>` in `bin/spectra.js` delegating to `lib/mcp/index.js`; help text (FR-001)
- [x] T008 [US1] `test/mcp.server.test.js`: spawned stdio server — initialize, tools/list, every tool, notifications, protocol errors; trace tools agree with the CLI-written matrix for the fixture (FR-001, FR-002, FR-007)
- [x] T009 [US1] `integration/mcp-sdk-client.mjs`: official SDK 1.32.2 client (out of tree) lists and calls all tools; run locally and record (SC-001)

## Phase 4: User Story 2 — containment and read-only (P1)

- [x] T010 [US2] `lib/mcp/workspace.js`: mandatory root, real-path containment, `.spectra`/layer/config/evidence preflight, size caps (FR-003, FR-004)
- [x] T011 [US2] `test/mcp.negative.test.js`: traversal, absolute, NUL, symlinked evidence/layer/`.spectra` outside root, missing root, oversized line/output, unknown tool/arguments; before/after hash inventory; static scan of `lib/mcp/*.js`, `lib/trace/compute.js`, `lib/trace/render.js` for write/process/network/env/eval APIs (FR-003..FR-006, SC-002)

## Phase 5: User Story 3 — evidence semantics (P2)

- [x] T012 [US3] Evidence classification in `lib/mcp/tools.js` reusing `buildVerifyReport`; tests for missing, malformed, failed, skipped, partial scope, matched, mismatched, absent commit; assert no assurance PASS (FR-008, FR-009, SC-004)

## Phase 6: Polish & cross-cutting

- [x] T013 [P] Docs: `docs/guides/mcp-server.md` (install from checkout, client config, boundaries, no release claim), update `docs/guides/agent-visibility.md`, `docs/README.md`, `docs/architecture/README.md`, AGENTS.md task row, `harness/spectra-matrix.json` entry, `package.json` `test:syntax`, CHANGELOG Unreleased (FR-011, inv. 5)
- [x] T014 Run `npm run verify`, narrow suites, SDK integration, INV-SDD-001 check (`python3 .github/sdd/check_change.py BASE HEAD`); write `evidence.md` (requirement → task → file → test → result), mark CI/review PENDING (FR-012)
- [x] T015 Push branch, open draft PR referencing #65 and #64; record CI run IDs bound to the exact head SHA only after they exist; no merge, no publish (FR-012)

## Phase 7: Hardening (independent review findings)

- [x] T016 Reproduce F1–F6 on `66e3dd6` and record outputs before any fix (FR-013..FR-019)
- [x] T017 Rebase on `703-sdd-enforcement`; RED: `test/repository-navigation.test.js` duplicate-ADR check; GREEN: rename to `docs/architecture/decisions/0027-read-only-mcp-server.md` and update references (FR-013)
- [x] T018 RED: evidence allowlist and leakage tests in `test/mcp.negative.test.js`; GREEN: `bin/spectra.js` `--evidence`, `lib/mcp/index.js`, `lib/mcp/workspace.js`, `lib/mcp/tools.js` (FR-014, FR-015)
- [x] T019 RED: scan-limit tests; GREEN: `lib/trace/compute.js` optional limits and `lib/mcp/tools.js` (FR-016); characterization goldens unchanged
- [x] T020 RED: lifecycle tests; GREEN: `lib/mcp/protocol.js` (FR-017)
- [x] T021 Update `docs/guides/mcp-server.md`, ADR-0027, `harness/spectra-matrix.json`, `CHANGELOG.md`, `package.json` (FR-013..FR-017)
- [x] T022 Validate with #63's validator against `703-sdd-enforcement` and run `npm run verify`; rewrite `evidence.md` in #63's format; record base SHA (FR-018)
- [x] T023 Record Node 18/20/22 results from the change-706 matrix run on the stacked head (FR-019)

- [x] T024 Mitigate R1 in `lib/mcp/tools.js` and record the local-pilot-only acceptance of R2 in `docs/architecture/decisions/0027-read-only-mcp-server.md`, `docs/guides/mcp-server.md` and `evidence.md` (FR-020).

## Dependencies

T001 → T002/T003 → T004 → T005–T012 → T013 → T014 → T015. T009 depends on T005–T007. T016 → T017 → T018–T020 → T021 → T022 → T023.

## Consistency analysis (speckit-analyze, agent-performed)

- Every FR maps to ≥1 task: FR-001 T005/T007/T008; FR-002 T006/T008; FR-003 T010/T011; FR-004 T005/T006/T010/T011; FR-005 T011; FR-006 T011; FR-007 T001/T002/T008; FR-008 T001/T003/T012; FR-009 T012; FR-010 T006; FR-011 T004/T013; FR-012 T014/T015.
- Every user story has an independent test task: US1 T008/T009, US2 T011, US3 T012, US4 T001.
- Coverage gap accepted: CI execution of the SDK client needs a workflow change (invariant 8) → PENDING, separate PR.
- Ambiguity resolved in clarification: SDK runtime dependency rejected.
- No task alters evaluators, hooks, `.claude/`, workflows or release configuration.

## Review fixes (Copilot review threads on #66, 2026-12-14)

- [x] T025 RED: backpressure test in `test/mcp.negative.test.js`; GREEN: `lib/mcp/protocol.js` pending queue, input pause and `drain` resume (FR-021)
- [x] T026 RED: content-free trace-configuration test, existing exact-message assertion now expects the fixed text; GREEN: `lib/mcp/tools.js` `SOURCE_ROOTS_ERROR` (FR-022)
- [x] T027 RED: equivalent-spelling test for `spectra_trace_reverse`; GREEN: `lib/mcp/tools.js` compares the normalized relative path (FR-023)
- [x] T028 RED: serialized-result limit test with a payload between 256 and 512 KiB; GREEN: `lib/mcp/tools.js` measures the complete result (FR-024)
