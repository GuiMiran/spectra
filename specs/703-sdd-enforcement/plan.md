# Implementation Plan: INV-SDD-001 Enforcement and Evidence

**Spec**: [spec.md](spec.md) · **Constitution**: AGENTS.md invariants 1–8 and `docs/sdd-change-policy.md`

## Approach

Extend the existing validator; add no parallel system and no dependency.

| Piece | Path | Trust |
| --- | --- | --- |
| Change check (trace, governance, changelog) | `.github/sdd/check_change.py` | Base branch copy; reads Git objects only |
| Evidence check (SHA, run, attempt, results) | `.github/sdd/ci_evidence.py` | Base branch copy; reads API records |
| Existing check `INV-SDD-001` | `.github/workflows/sdd-change.yml` | `pull_request`; kept so this PR is still judged |
| New check `INV-SDD-001 trusted` | `.github/workflows/sdd-gate.yml` | `pull_request_target`, read-only, never runs PR code |
| Result producer | `scripts/sdd-reporter.mjs`, `.github/workflows/spectra-validate.yml` | Runs PR code, no secrets |
| Ownership and ruleset | `.github/CODEOWNERS`, `.github/rulesets/main.json` | Owner applies the ruleset |

`pull_request_target` takes its workflow from the base branch, so a PR cannot edit its own judge (G3).
It is safe here because the job fetches PR objects and never checks them out or executes them.
Both workflows add `branches: [main]` and `edited` (G4); the fallback is removed (G5).

## Constitution check

Invariants 1 and 3: no CLI, format or evolution change. 4: ADR-0026. 5: indexes updated. 6: results come
from CI only. 8: everything here is governance, listed separately in evidence.md for owner review.

## Files

`.github/sdd/check_change.py`, `.github/sdd/ci_evidence.py`, `.github/workflows/sdd-change.yml`,
`.github/workflows/sdd-gate.yml`, `.github/workflows/spectra-validate.yml`, `.github/CODEOWNERS`,
`.github/rulesets/main.json`, `scripts/sdd-reporter.mjs`, `harness/spectra-matrix.json`,
`test/sdd-change.test.js`, `docs/sdd-change-policy.md`, `docs/guides/sdd-enforcement.md`,
`docs/architecture/decisions/0026-sdd-enforcement.md`, indexes, `AGENTS.md`, `CHANGELOG.md`.

## Test strategy (ISTQB, risk-based)

Equivalence partitions and decision tables per rule in temporary Git repositories; one valid change as
the oracle and one mutation per negative case. Experience-based: gate tampering, replay and check-name
impersonation. Mutation of the validator confirms the tests detect a removed control.

## Risks

A single code owner blocks or weakens independent review. Semantic quality of a spec stays a human
judgement. A PR that edits `spectra-validate.yml` can forge results; code-owner review is the control.
Rollback is a corrective change plus disabling the ruleset.

## Audit follow-up on 3ad2ed2

Record this planning amendment before tests or implementation. Use the existing 703 directory and preserve
the four previous PR commits. Spec Kit v1.4.8 (4ffb98d9) resumed the feature and checked its prerequisites
in Codex. The repository's harness instructions were applied directly; the Claude slash command did not run.

| Criterion | Planned control and acceptance evidence |
| --- | --- |
| AC09 | A trusted publisher creates the required check on the immutable PR head, rechecks current PR metadata before publishing, and associates a check URL and exact SHA with the acceptance record. No base-SHA Actions job is claimed as that check. |
| AC10 | Obtain execution results from a separately governed verifier with source/test policy pinned outside the PR. Untrusted execution gets no publishing credentials. Verify the signed receipt and independently mapped results; pin the accepted publisher in branch protection. Preserve PR-owned CI as diagnostics. |
| AC11 | Keep trace validation and execution conclusions separate. Reject false green when a required row is pending; preserve explicit failures. Exemptions are policy decisions, not a way to turn an unverified traced requirement green. |
| AC12 | Document automation-owned PR author/pusher and separate human maintainer review; preserve no bypass and stale review invalidation. Do not alter live rules or approve this PR. |
| AC13 | Refuse duplicate required sections and placeholder releases; preserve existing changelog acceptance and migration tests. |

Only synthetic contract tests may supply missing or inconsistent evidence. An authenticated GitHub
publisher/independent verifier and a controlled run are prerequisites for claiming AC09/AC10 complete.
Existing gate checks on this PR and local RED/GREEN do not prove GitHub enforcement.

### Trusted gate adapter increment (AC14)

Add `.github/sdd/trusted_gate.py` as a standalone controller and `test/sdd-trusted-gate.test.js`
for bounded decision and publication checks. The controller runs from independently pinned code,
never from a candidate checkout. It receives a trusted policy outside the PR (repository, App ID,
Ed25519 public key, verifier revision, inventory and explicit exemption allowlist). The receipt and
its detached signature are data only. An isolated issuer owns the signing key; the App installation
token is scoped to the publisher. Neither credential enters the candidate runner.

Only PASS maps to success. PENDING and EXEMPT map to an action-required check; FAIL maps to failure.
A fresh official PR snapshot is read before and after evaluating evidence; if it changes, stop
without a check write. The Check Runs API call always has an explicit head SHA and the response is
checked for matching SHA, outcome and App. Configure a separate check name; the owner can pin that
name to the dedicated App only after commissioning. Update `docs/guides/sdd-enforcement.md`,
`CHANGELOG.md` and the existing evidence trace. No new dependency on the Spectra CLI.

Coverage: signed known-good receipt, missing evidence, missing mandatory result, authorized exemption,
known failure and invalid metadata; mocked stale/correct API contexts with no live external writes.

### Commissioning prerequisites (AC15–AC21)

Keep the existing design and add only what closes a reproduced gap.

| Gap | Change | Files |
| --- | --- | --- |
| G05/G06 Actions path | Reporter records `mergeSha` (`GITHUB_SHA`, the tested merge). `ci_evidence.py` requires it to be a commit whose parents are exactly (base, head). The gate fetches it before verification. `spectra-validate.yml` adds `types: [opened, synchronize, reopened, edited]`, and the validator's tripwire keeps `edited]`. | `scripts/sdd-reporter.mjs`, `.github/sdd/ci_evidence.py`, `.github/workflows/sdd-gate.yml`, `.github/workflows/spectra-validate.yml`, `.github/sdd/check_change.py` |
| G05 independent path | Receipt schema 2 adds `merge`. `context()` reads `merge_commit_sha`; when it is null or `mergeable` is false the verdict is PENDING. A different merge fails. | `.github/sdd/trusted_gate.py` |
| G02/G04 issuer | New `issue_receipt.py`. It checks its own checkout revision against the policy and the key file mode and location. It runs `MERGE` (parents) and `SDD-CHANGE` (pinned `check_change.py`, reads Git objects only) itself. `SUITE` is the exit status of an operator-given isolated runner command with a minimal environment, and is omitted when no runner is given, leaving the inventory PENDING. It signs schema-2 receipts with `openssl pkeyutl -sign -rawin`. | `.github/sdd/issue_receipt.py` |
| G01/G03/G07 | Commissioning runbook: activation sequence, identities, owner-only actions, controlled PR recipes, verdict. | `docs/guides/sdd-commissioning.md`, `docs/guides/sdd-enforcement.md`, `docs/README.md` |
| Trace | `harness/spectra-matrix.json` `SDD-001` artifacts | `harness/spectra-matrix.json` |

Tests: `test/sdd-trusted-gate.test.js` (merge binding), `test/sdd-change.test.js` (mergeSha and retarget tripwire), new `test/sdd-issuer.test.js` (round trip through the existing adapter, pinned revision, key hygiene, protected inventory, candidate artifacts ignored, wrong merge parents). Synthetic keys and repositories only; no live writes.
