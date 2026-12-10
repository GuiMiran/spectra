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

| AC15 | INV-SDD-001 | T022 | `docs/guides/sdd-commissioning.md` | - | - | PENDING: owner must run the activation sequence and record each step |
| AC16 | SDD-001 | T021 | `.github/sdd/issue_receipt.py` | test/sdd-issuer.test.js::the issuer signs a receipt the adapter verifies for the exact head, base and merge<br>test/sdd-issuer.test.js::the issuer refuses to run outside its pinned revision or with an exposed key | spectra-validate.yml | CI |
| AC17 | INV-SDD-001 | T022 | `docs/guides/sdd-commissioning.md` | - | - | PENDING: builder, verifier App and reviewer identities do not exist yet |
| AC18 | SDD-001 | T021 | `.github/sdd/issue_receipt.py` | test/sdd-issuer.test.js::candidate-controlled material cannot authorize a pass<br>test/sdd-issuer.test.js::without an isolated suite runner the inventory stays pending | spectra-validate.yml | CI |
| AC19 | SDD-001 | T020 | `.github/sdd/trusted_gate.py`, `.github/sdd/issue_receipt.py` | test/sdd-trusted-gate.test.js::trusted gate binds the tested merge revision<br>test/sdd-issuer.test.js::the issuer verifies the tested merge revision | spectra-validate.yml | CI |
| AC19 | SDD-001 | T019 | `.github/sdd/ci_evidence.py`, `scripts/sdd-reporter.mjs`, `.github/workflows/sdd-gate.yml` | test/sdd-change.test.js::CI evidence is bound to the commit, run and results<br>test/sdd-change.test.js::the CI reporter records executed results and their provenance | spectra-validate.yml | CI |
| AC20 | INV-SDD-001 | T019 | `.github/workflows/spectra-validate.yml`, `.github/sdd/check_change.py` | test/sdd-change.test.js::gate tampering is rejected<br>test/sdd-change.test.js::CI evidence is bound to the commit, run and results | spectra-validate.yml | CI |
| AC21 | INV-SDD-001 | T022 | `docs/guides/sdd-commissioning.md` | - | - | PENDING: controlled PRs run only after the ruleset and the verifier are active |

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
- `.github/sdd/trusted_gate.py`: separate App controller and signed receipt validation (schema 2 binds the tested merge)
- `.github/sdd/issue_receipt.py`: protected issuer of signed receipts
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

## Commissioning prerequisites (AC15–AC21), 2026-12-10

Spec Kit `specify-cli` 1.5.1.dev0 resumed change 703 in an isolated staging clone. `check-prerequisites --require-tasks --include-tasks` passed before the planning amendment `1153d0c`, which contains only planning Markdown. Author: Claude (agent), on behalf of the maintainer. **Reviewer status: PENDING; nothing here is self-approved.**

Reproduced on `0356e26` before planning:

| Gap | Observation |
| --- | --- |
| G05 | The adapter returned **PASS** for a valid receipt when the snapshot had `mergeable: false, merge_commit_sha: null`, and again with a different `merge_commit_sha`. |
| G06 | `spectra-validate.yml` triggers only on `opened`, `synchronize` and `reopened`, so a retarget produced no fresh run. `ci_evidence.py` never compared the run with the base. |
| G06 (GitHub) | A workflow run's `pull_requests[]` reports the PR's *current* base and head. Run 48468648963 was created for head `57f79cd` while #67 targeted the old 704 head, yet it now reports `base=704-mcp-readonly@4c3a1df head=cc20578`. That field cannot prove which base a run tested. |

- RED: `18e7cd2`, 34 failing assertions across `test/sdd-trusted-gate.test.js`, `test/sdd-change.test.js` and the new `test/sdd-issuer.test.js` (0 of 14 passing).
- GREEN: `2c175a8` (Actions path), `63216bf` (receipt merge binding), `28dfa25` (issuer). Locally: `npm run verify` 348/348.

Hand-applied mutants, each caught and then reverted:

- issuer: protected-check requirement removed; revision pin removed; key mode check removed; key location check removed; merge parents not checked; suite inherits the issuer environment; suite exit status ignored; SDD-CHANGE result ignored;
- adapter: missing test merge accepted; no-merge PENDING removed; schema 1 accepted;
- evidence checker: tested-merge parents not checked;
- validator: retarget tripwire removed.

What this does **not** show:

- no GitHub App, key, identity, ruleset or controlled PR exists;
- `INV-SDD-001 trusted` cannot run on this PR, because GitHub takes `sdd-gate.yml` from `main`;
- `SUITE` isolation is the operator's runner command, and candidate code inside it can still forge its own exit status;
- the gate fetches the tested merge by SHA, and it fails closed if GitHub no longer serves an old one.

Live commissioning steps and the owner-only actions: `docs/guides/sdd-commissioning.md`.
