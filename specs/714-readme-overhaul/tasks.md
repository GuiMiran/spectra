# Tasks: README overhaul for agentic engineers

**Input**: `specs/714-readme-overhaul/spec.md`, `plan.md`

## Phase 1: Planning

- [x] T001 Record baseline facts for CLI, npm, PyPI, MCP, APM, Agent Farm, and INV-SDD-001 before editing `README.md` or `README.es.md` (AC01–AC04, AC07)

## Phase 2: User Story 1 — Trust the README facts (P1)

- [x] T002 [US1] Correct MCP, pip, `--src`, Git install, and the orphaned numbered block in `README.md` (AC01, AC03–AC06)
- [x] T003 [US1] Align `README.es.md` MCP and pip instructions and remove `@spectra-framework/mcp-server` (AC02, AC03)

## Phase 3: User Story 2 — Discover shipped agent surfaces (P1)

- [x] T004 [US2] Add navigation, Mermaid architecture, trust boundaries, 60-second quickstart, CLI table, Agent and Ecosystem surfaces, INV-SDD-001, and the expanded tree to `README.md` (AC07–AC15)
- [x] T005 [US2] Mirror the same shipped surfaces and factual limits in `README.es.md` without claiming SADP adoption or implementation (AC02, AC07–AC15)

## Phase 4: User Story 3 — Keep the audits from drifting (P2)

- [x] T006 [US3] Add `test/readme-contracts.test.js` covering both README audits: links, CLI commands, MCP, APM, Agent Farm, INV-SDD-001, and trust boundaries (AC16)
- [x] T007 [US3] Register the English and Spanish README audits in `harness/spectra-matrix.json` and run `npm run verify` as the routine (AC17)

## Phase 5: Evidence

- [x] T008 Write `specs/714-readme-overhaul/evidence.md` with CI-backed trace rows, list `harness/spectra-matrix.json` under Governance changes, and run the SDD check against `origin/main` (AC16, AC17)

## Dependencies

T001 → T002/T003 → T004/T005 → T006 → T007 → T008.

## Consistency analysis

- AC01 T002; AC02 T003/T005; AC03 T002/T003; AC04 T002; AC05 T002; AC06 T002; AC07 T004/T005; AC08 T004/T005; AC09 T004/T005; AC10 T004/T005; AC11 T004/T005; AC12 T004/T005; AC13 T004/T005; AC14 T004/T005; AC15 T004/T005; AC16 T006; AC17 T007.
- Each user story has an independent test: US1 README fact checks, US2 surface checks, US3 `test/readme-contracts.test.js` plus the harness routine.

## Phase 6: Reconcile against #84 and current main

- [x] T009 Verify direct registry facts and merged draft RFC status; clarify AC03, AC07, AC12, AC17 before merge.
- [x] T010 Extend `test/readme-contracts.test.js` using canonical Markdown projection and link validation; run RED against main README and matrix (AC01–AC17).
- [x] T011 Resolve both READMEs and extend the unique README-001 entry without losing #84 protections (AC01–AC17); run GREEN.
- [x] T012 Record reconciliation evidence and run strict audits, full regression, validator and latest-base INV-SDD-001; prepare independent review (external approval remains pending) (AC16, AC17).

Order: T009 → T010 → T011 → T012. Review gates remain independent; no automatic merge.
