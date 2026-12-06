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

`INV-SDD-001 trusted` cannot run on this pull request: GitHub takes that workflow from `main`.

## Governance changes

All need the code owner's review (AGENTS.md invariant 8):

- `.github/sdd/check_change.py`, `.github/sdd/ci_evidence.py`: validators
- `.github/workflows/sdd-change.yml`, `.github/workflows/sdd-gate.yml`, `.github/workflows/spectra-validate.yml`: gate and results
- `.github/CODEOWNERS`, `.github/rulesets/main.json`: ownership and protection of `main`
- `harness/spectra-matrix.json`, `scripts/sdd-reporter.mjs`: harness
- `AGENTS.md`, `docs/sdd-change-policy.md`: instructions
