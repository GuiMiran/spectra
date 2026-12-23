# Tasks: APM capability qualification

## Blocking dependency
- [ ] T001 Confirm PR #76 independently reviewed and merged, rebase planning branch preserving planning-first history; review this contract before implementation.

## US1 — Scoped evidence
- [ ] T002 Specify schema and synthetic fixtures; tests in test/apm-assessment.test.js first (AC01, AC02, AC04).
- [ ] T003 Implement schemas/apm-capability-observation.v1.schema.json and lib/ecosystem/apm-assessment.js with exact identity, scope, outcome, digest and freshness checks; preserve distinction between diagnostics and independent acceptance (AC01, AC02).

## US2 — Coverage
- [ ] T004 Write then implement exact capability report tests and read-only coverage projection in test/apm-assessment.test.js and lib/ecosystem/apm-assessment.js; explicit reasons for exclusions and gaps (AC03).

## US3 — Boundaries and verification
- [ ] T005 Test synthetic private/non-public input, wrong bindings, oversized/nonregular inputs and no-op controls; implement bounded explicit local adapter in scripts/apm-assessment.js (AC04).
- [ ] T006 Document scope in docs/ecosystem/APM-ASSESSMENT.md, docs/ecosystem/APM-REGISTRY.md, docs/architecture/decisions/0029-apm-assessment.md and docs/architecture/README.md (AC05).
- [ ] T007 Add harness/spectra-matrix.json trace and CHANGELOG.md; narrow tests, npm run verify, base SDD check, exact-head CI and evidence.md, independent owner review (AC05).

All implementation and tests T002–T007 blocked by T001. No automatic qualification or operational authority.
