# Tasks: INV-SDD-001 Enforcement and Evidence

**Input**: [spec.md](spec.md), [plan.md](plan.md)

- [ ] T001 [US1-US5] RED: positive and negative tests in `test/sdd-change.test.js` (AC06)
- [ ] T002 [US1] Trace and planning checks in `.github/sdd/check_change.py` (AC03)
- [ ] T003 [US3] Governance and tamper checks in `.github/sdd/check_change.py`, `.github/CODEOWNERS` (AC02)
- [ ] T004 [US4] Changelog checks in `.github/sdd/check_change.py` (AC05)
- [ ] T005 [US2] Evidence binding in `.github/sdd/ci_evidence.py`, `scripts/sdd-reporter.mjs`, `.github/workflows/spectra-validate.yml` (AC04)
- [ ] T006 [US3] Trusted workflow `.github/workflows/sdd-gate.yml`; harden `.github/workflows/sdd-change.yml` (AC02, AC04)
- [ ] T007 Trace and documentation: `harness/spectra-matrix.json`, `AGENTS.md`, `CHANGELOG.md`, `docs/` (AC08)
- [ ] T008 Regression: `npm run verify`, validator mutations (AC06, AC08)
- [ ] T009 Ruleset definition `.github/rulesets/main.json`; the owner applies and verifies it (AC01)
- [ ] T010 Controlled positive and negative PRs; never merge the negative ones (AC07)

Order: T001 before T002–T006. T007 and T008 follow. T009 and T010 need the owner.

## Consistency analysis

All eight requirements have a task; every task has a requirement. No contradiction found. AC01 and AC07
depend on GitHub permissions and stay pending until demonstrated.
