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
