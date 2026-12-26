# Tasks: APM Agent Registry v1

## US1 — Inventory (P1)
- [x] T001 [US1] Write negative and inventory tests in test/apm-registry.test.js (AC01–AC03).
- [x] T002 [US1] Implement bounded Registry and Profile fields from data-model.md in lib/ecosystem/apm-registry.js (AC02, AC03).
- [x] T003 [US1] Populate docs/ecosystem/apm-public-registry.v1.json with observed public profiles and provenance (AC01).

## US2 — Discovery (P2)
- [x] T004 [US2] Test exact matching, overlap, gap and local overlay adapter in test/apm-registry.test.js (AC04).
- [x] T005 [US2] Implement read-only candidate query in lib/ecosystem/apm-registry.js and scripts/apm-registry.js (AC03, AC04).

## Polish and evidence
- [x] T006 Document scope and ownership in docs/ecosystem/APM-REGISTRY.md, docs/ecosystem/AGENT-ARCHITECTURE.md, docs/ecosystem/README.md, docs/architecture/README.md, docs/architecture/decisions/0028-apm-registry.md and CHANGELOG.md (AC05).
- [x] T007 Extend harness/spectra-matrix.json with additive APM-001 and run focused tests, npm run verify and base SDD validator; record evidence in evidence.md (AC05).

## Dependencies
T001 precedes T002/T003; T004 precedes T005. T006 and T007 follow both stories. MVP is US1; US2 is independently testable using a validated snapshot. Documentation and independent test construction may proceed in parallel; do not parallelize mutations on the same files.

## Review follow-up (after PR #76 review)
- [x] T008 Add red tests for valid repository names and sparse capability arrays (AC02).
- [x] T009 Correct repository validation and dense capability validation (AC02).
- [x] T010 Protect standalone/combined size boundaries with unique fixtures, and CLI private-overlay rejection with synthetic files (AC02, AC03).
- [x] T011 Rerun narrow/full checks and base SDD validator; record new evidence, retain original observation and await independent review (AC05).

## Review follow-up (after PR #76 remaining finding)
- [x] T012 Add a red regression in test/apm-registry.test.js for a regular overlay path replaced by a symbolic link immediately before open (AC03).
- [x] T013 Open the overlay in scripts/apm-registry.js without following a symbolic link, and fail closed when no-follow open is unavailable (AC03).
- [x] T014 Rerun narrow/full checks and base SDD validator; record new evidence and await independent review (AC05).

## Review follow-up (after PR #76 Windows overlay-test finding)
- [x] T015 Make overlay success-path tests in test/apm-registry.test.js follow no-follow availability, and assert fail-closed rejection when unsupported (AC03).
- [x] T016 Rerun narrow/full checks and base SDD validator; record new evidence and await independent review (AC05).
