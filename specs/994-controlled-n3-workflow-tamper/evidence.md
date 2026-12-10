# Evidence

Controlled INV-SDD-001 test, DO NOT MERGE.

| Requirement | Invariant | Task | Implementation | Test | Evidence | Result |
| --- | --- | --- | --- | --- | --- | --- |
| AC01 | INV-SDD-001 | T001 | `test/controlled-n3-workflow-tamper.test.js` `.github/workflows/sdd-change.yml` | test/controlled-n3-workflow-tamper.test.js::controlled n3-workflow-tamper test runs | spectra-validate.yml | CI |

## Governance changes

- `.github/workflows/sdd-change.yml`: controlled tamper, the check step reduced to `run: true`.
