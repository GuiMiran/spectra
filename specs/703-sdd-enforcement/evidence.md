# Evidence: change 703

Spec Kit 1.4.8 (create-new-feature, setup-plan, check-prerequisites) in an isolated staging folder; the
agent authored the packet and the consistency analysis. Independent review: pending.

## Trace

| Requirement | Invariant | Task | Implementation | Test | Evidence | Result |
| --- | --- | --- | --- | --- | --- | --- |
| AC01 | INV-SDD-001 | T009 | `.github/rulesets/main.json` | - | - | PENDING: the owner must apply and verify the ruleset |
| AC02 | INV-SDD-001 | T003 | `.github/sdd/check_change.py`, `.github/CODEOWNERS` | test/sdd-change.test.js::gate tampering is rejected | spectra-validate.yml | CI |
| AC02 | INV-SDD-001 | T006 | `.github/workflows/sdd-gate.yml`, `.github/workflows/sdd-change.yml` | test/sdd-change.test.js::gate tampering is rejected | spectra-validate.yml | CI |
| AC03 | INV-SDD-001 | T002 | `.github/sdd/check_change.py` | test/sdd-change.test.js::trace violations are rejected<br>test/sdd-change.test.js::planning history violations are rejected<br>test/sdd-change.test.js::a valid change is accepted | spectra-validate.yml | CI |
| AC04 | SDD-001 | T005 | `.github/sdd/ci_evidence.py`, `scripts/sdd-reporter.mjs`, `.github/workflows/spectra-validate.yml` | test/sdd-change.test.js::CI evidence is bound to the commit, run and results<br>test/sdd-change.test.js::the CI reporter records executed results and their provenance | spectra-validate.yml | CI |
| AC05 | INV-SDD-001 | T004 | `.github/sdd/check_change.py` | test/sdd-change.test.js::changelog violations are rejected<br>test/sdd-change.test.js::changelog exemptions and releases are accepted | spectra-validate.yml | CI |
| AC06 | SDD-001 | T001 | `.github/sdd/check_change.py`, `.github/sdd/ci_evidence.py` | test/sdd-change.test.js::a valid change is accepted<br>test/sdd-change.test.js::planning history violations are rejected | spectra-validate.yml | CI |
| AC07 | INV-SDD-001 | T010 | - | - | - | PENDING: the new gate judges pull requests only after this merge |
| AC08 | HARN-001 | T007 | `harness/spectra-matrix.json`, `AGENTS.md`, `docs/sdd-change-policy.md` | test/repository-harness.test.js::repository SPECTRA matrix and verification harness are internally consistent | spectra-validate.yml | CI |

| AC09 | INV-SDD-001 | T011 | - | - | - | PENDING: trusted publisher and exact head check not verified |
| AC10 | INV-SDD-001 | T012 | - | - | - | PENDING: independent receipt issuer and isolation not verified |
| AC11 | INV-SDD-001 | T013 | `.github/sdd/ci_evidence.py`, `.github/workflows/sdd-gate.yml` | - | - | PENDING: local pending coverage exists; full verdict policy and trusted CI remain unverified |
| AC12 | INV-SDD-001 | T014 | `docs/guides/sdd-enforcement.md` | - | - | PENDING: role separation documented but not observed in GitHub |
| AC13 | INV-SDD-001 | T015 | `.github/sdd/check_change.py`, `test/sdd-change.test.js` | test/sdd-change.test.js::changelog violations are rejected | spectra-validate.yml | CI |

| AC14 | INV-SDD-001 | T016 | `.github/sdd/trusted_gate.py`, `test/sdd-trusted-gate.test.js` | test/sdd-trusted-gate.test.js::trusted gate evaluates only signed evidence for the current PR head<br>test/sdd-trusted-gate.test.js::trusted publisher binds one check to the current head in GitHub | spectra-validate.yml | CI |

## Audit follow-up verification

Spec Kit v1.4.8 (4ffb98d9): `setup-plan.sh`, `setup-tasks.sh`, and
`check-prerequisites.sh --require-spec --require-tasks --include-tasks` ran successfully.
The three planning files were committed together before new tests.
RED at the test-only checkpoint: three new assertions failed (duplicate Unreleased, placeholder
release, and PENDING aggregation). GREEN: all 103 targeted assertions passed locally.
Local checks are not independent CI evidence or release approval.

`INV-SDD-001 trusted` cannot run on this pull request: GitHub takes that workflow from `main`.

## Governance changes

All need the code owner's review (AGENTS.md invariant 8):

- `.github/sdd/check_change.py`, `.github/sdd/ci_evidence.py`: validators
- `.github/sdd/trusted_gate.py`: separate App controller and signed receipt validation
- `.github/workflows/sdd-change.yml`, `.github/workflows/sdd-gate.yml`, `.github/workflows/spectra-validate.yml`: gate and results
- `.github/CODEOWNERS`, `.github/rulesets/main.json`: ownership and protection of `main`
- `harness/spectra-matrix.json`, `scripts/sdd-reporter.mjs`: harness
- `AGENTS.md`, `docs/sdd-change-policy.md`: instructions

## Adapter verification

Spec Kit v1.4.8 resumed change 703. Planning was committed before the test-only checkpoint.
RED: the adapter was not yet present. GREEN: 18 targeted checks passed including signed evidence,
non-green outcomes, and mock GitHub publication on the exact candidate revision. This test uses
synthetic keys, records and API responses and neither installs an App nor publishes a check.
AC09/AC10 and live rule enforcement remain pending until independently commissioned.
