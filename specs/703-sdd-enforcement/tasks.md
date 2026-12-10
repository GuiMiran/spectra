# Tasks: INV-SDD-001 Enforcement and Evidence

**Input**: [spec.md](spec.md), [plan.md](plan.md)

- [x] T001 [US1-US5] RED: positive and negative tests in `test/sdd-change.test.js` (AC06)
- [x] T002 [US1] Trace and planning checks in `.github/sdd/check_change.py` (AC03)
- [x] T003 [US3] Governance and tamper checks in `.github/sdd/check_change.py`, `.github/CODEOWNERS` (AC02)
- [x] T004 [US4] Changelog checks in `.github/sdd/check_change.py` (AC05)
- [x] T005 [US2] Evidence binding in `.github/sdd/ci_evidence.py`, `scripts/sdd-reporter.mjs`, `.github/workflows/spectra-validate.yml` (AC04)
- [x] T006 [US3] Trusted workflow `.github/workflows/sdd-gate.yml`; harden `.github/workflows/sdd-change.yml` (AC02, AC04)
- [x] T007 Trace and documentation: `harness/spectra-matrix.json`, `AGENTS.md`, `CHANGELOG.md`, `docs/` (AC08)
- [x] T008 Regression: `npm run verify`, validator mutations (AC06, AC08)
- [ ] T009 Ruleset definition `.github/rulesets/main.json`; the owner applies and verifies it (AC01)
- [ ] T010 Controlled positive and negative PRs; never merge the negative ones (AC07)

Order: T001 before T002–T006. T007 and T008 follow. T009 and T010 need the owner.

## Consistency analysis

All eight requirements have a task; every task has a requirement. No contradiction found. AC01 and AC07
depend on GitHub permissions and stay pending until demonstrated.

## Audit follow-up

- [ ] T011 Bind a trusted publisher to the exact PR head using `.github/workflows/sdd-gate.yml` and `.github/rulesets/main.json`; verify the live check is attached to that head (AC09).
- [ ] T012 Specify and verify independent evidence provenance in `.github/sdd/ci_evidence.py`; keep PR evidence diagnostic and verify actual CI before completion (AC10).
- [ ] T013 RED/GREEN for required pending evidence in `.github/sdd/ci_evidence.py`, `.github/workflows/sdd-gate.yml` and `test/sdd-change.test.js`; validate complete FAIL/PASS/PENDING/EXEMPT policy (AC11).
- [ ] T014 Record review roles and verify them in `docs/guides/sdd-enforcement.md`; leave live settings untouched (AC12).
- [x] T015 RED/GREEN duplicate and placeholder changelog sections in `.github/sdd/check_change.py` and `test/sdd-change.test.js` (AC13).

Follow-up consistency: AC09–AC13 each have one task and an acceptance row in the plan. T011 and T012
depend on an independent trust root; the other local controls do not. Existing requirements remain in force.

- [x] T016 Add deterministic RED/GREEN coverage and the signed receipt / exact-head App check adapter in `.github/sdd/trusted_gate.py` and `test/sdd-trusted-gate.test.js`; document commissioning in `docs/guides/sdd-enforcement.md` (AC14). Keep production commissioning pending under T011/T012.

## Commissioning prerequisites

- [ ] T017 Reproduce G05/G06 on `0356e26` and record them in `evidence.md` (AC19, AC20)
- [ ] T018 RED: merge binding in `test/sdd-trusted-gate.test.js`; mergeSha and retarget tripwire in `test/sdd-change.test.js`; issuer contract in `test/sdd-issuer.test.js` (AC16, AC18, AC19, AC20)
- [ ] T019 GREEN Actions path: `scripts/sdd-reporter.mjs`, `.github/sdd/ci_evidence.py`, `.github/workflows/sdd-gate.yml`, `.github/workflows/spectra-validate.yml`, `.github/sdd/check_change.py` (AC19, AC20)
- [ ] T020 GREEN receipt merge binding in `.github/sdd/trusted_gate.py` (AC19)
- [ ] T021 GREEN protected issuer `.github/sdd/issue_receipt.py` (AC16, AC18)
- [ ] T022 Runbook `docs/guides/sdd-commissioning.md` with activation sequence, identities, owner-only actions and controlled PR recipes; link from `docs/guides/sdd-enforcement.md` and `docs/README.md`; `harness/spectra-matrix.json` (AC15, AC17, AC21)
- [ ] T023 `npm run verify`, the validator self-check, evidence and readiness verdict; live commissioning stays PENDING with the owner (AC15–AC21)
