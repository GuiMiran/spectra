# Feature Specification: INV-SDD-001 Enforcement and Evidence

**Feature Branch**: `703-sdd-enforcement` · **Created**: 2026-12-06 · **Status**: Draft for owner review
**Input**: [Issue #62](https://github.com/GuiMiran/spectra/issues/62). **Baseline**: `740ddfa` (`main`).

## Context and observed gaps

INV-SDD-001 (`docs/sdd-change-policy.md`) is checked by `.github/sdd/check_change.py`, which only
verifies commit order and that four Markdown files are not empty. Observed at the baseline:

- G1: one-line planning files and a one-line `evidence.md` pass; no reference is resolved.
- G2: `evidence.md` is self-reported. Nothing ties it to a commit or an executed run.
- G3: `sdd-change.yml` runs on `pull_request`, so a PR can replace the workflow that judges it.
- G4: the check has no base-branch filter and does not run on `edited`. A PR checked against a
  permissive base and retargeted to `main` keeps its old green check for the same SHA.
- G5: the workflow falls back to the PR's own validator when the base has none.
- G6: CODEOWNERS omits the harness, the agent setup, `package.json` and the policy itself.
- G7: nothing checks the changelog.
- G8: the validator has no committed tests.

Affected Spectra trace: AGENTS.md invariants 1, 4, 5, 6, 7 and 8; matrix HARN-001 and AGENT-001;
ADR-0011 (quality gate) and ADR-0025 (release notes). No consumer `.spectra/` layer is affected.

## User Scenarios & Testing

### User Story 1 - A non-compliant change is rejected (Priority: P1)

A maintainer relies on the gate, not on the good faith of a human or agent author.

1. **Given** implementation committed before planning, **When** the gate runs, **Then** it fails.
2. **Given** planning with no requirements or tasks, or leftover template text, **Then** it fails.
3. **Given** a trace row naming a file, task, requirement, invariant or test that does not exist,
   or a file this change did not touch, **Then** it fails.
4. **Given** a changed implementation file that no trace row covers, **Then** it fails.

### User Story 2 - Evidence comes from execution (Priority: P1)

1. **Given** CI evidence for another commit, run or attempt, **Then** it is rejected as replay.
2. **Given** a traced test that did not run, was skipped or failed, **Then** it is rejected.
3. **Given** an `evidence.md` that declares its own PASS, **Then** it is rejected.

### User Story 3 - The gate protects itself (Priority: P1)

1. **Given** a PR that edits a gate, workflow or agent instruction without listing it, **Then** it fails.
2. **Given** a PR that neutralises the gate workflow or impersonates its check name, **Then** it fails
   under the base branch's validator.

### User Story 4 - The changelog reflects user impact (Priority: P2)

1. **Given** a change to the CLI without a new Unreleased entry, **Then** it fails.
2. **Given** an internal change with a reasoned exemption, **Then** it passes.
3. **Given** a version bump without its release section, **Then** it fails.

### User Story 5 - A valid change passes (Priority: P1)

1. **Given** planning first, resolvable trace and real CI results, **Then** every check passes.

### Edge Cases

Deleted files; symlinks in place of planning files; duplicate, missing or expired evidence; a job
re-run; a documentation-only change; a release that moves Unreleased into a version section.

## Requirements

- **AC01**: INV-SDD-001 MUST be a required status check on `main`, preserving existing checks. (Owner action.)
- **AC02**: The gate, workflows and agent instructions MUST resist unauthorised change and bypass, with independent review.
- **AC03**: The gate MUST validate Requirement → Invariant → Task → Implementation → Test → Evidence → Result against Git objects and the real diff.
- **AC04**: The gate MUST accept only CI evidence bound to the head SHA, workflow, run ID and real results.
- **AC05**: The gate MUST require a coherent changelog entry for user-visible changes, or a justified exemption.
- **AC06**: The harness MUST have deterministic positive and negative tests.
- **AC07**: Controlled PRs MUST show that a non-compliant change cannot reach `main`. (Needs GitHub write access.)
- **AC08**: Existing tests, CLI commands, formats and integrations MUST be preserved.

## Success Criteria

- **SC-001**: Each negative scenario above has a test that fails if its control is removed.
- **SC-002**: All 200 baseline tests still pass.

## Clarifications (2026-12-06)

- Q: Where do results live? A: In CI. A commit cannot contain its own SHA, so `evidence.md` only maps
  the trace; CI produces the results.
- Q: Do changes 701 and 702 need migration? A: No. Only the folder a PR introduces is checked.
- Q: Which validator judges this change? A: The baseline one. New rules apply after merge.
- Open for the owner: `@GuiMiran` is the only code owner and authors the PRs. GitHub does not let an
  author approve their own PR, so independent review needs a second identity.

## Out of scope

Merge, release, deployment, GUIDO level assignment and changes to the public CLI.

## Audit follow-up on 3ad2ed2

- **AC09**: The authoritative check MUST attach to the exact current PR head and bind the result to repository, PR number, base revision, and verifier revision. A superseded head does not satisfy a new head.
- **AC10**: An authoritative result MUST come from a verifier outside the proposed changes, with independently verified provenance and payload integrity. The existing PR test report is diagnostic, not independent evidence.
- **AC11**: Required evidence absent or not final yields PENDING; verified negative evidence or invalid provenance yields FAIL; PASS requires every applicable obligation verified. EXEMPT applies only to explicitly authorised non-applicable obligations with recorded scope and reason, never to required release or governance checks.
- **AC12**: One human maintainer MUST be able to review a separately authored and pushed proposal without being its author or last pusher. Owner-authored changes remain blocked for independent review; no bypass.
- **AC13**: The changelog MUST have unambiguous required sections, reject placeholder release notes, and preserve strict-path migration, internal exemption, and release rules.

No merge, new PR, protection change or self-approval is part of this follow-up.

## Trusted gate adapter increment

- **AC14**: A controller outside PR execution MUST compare a signed receipt to a fresh GitHub PR snapshot and a protected policy, and publish an App-owned check on that exact head. Repository, PR, base, head, verifier revision and policy digest MUST match. Missing evidence is PENDING, invalid evidence is FAIL, and an entirely inapplicable inventory is EXEMPT but never green for the required check. Wrong, stale or closed PR context MUST cause no write. A policy-approved individual exemption requires its exact reason and cannot replace a mandatory check.

This increment implements and tests an adapter; it does not install a GitHub App or provision an independent signer/runner. It does not activate or alter live settings or repurpose the existing Actions checks.

## Commissioning prerequisites (2026-12-10)

Reproduced on `0356e26` before planning (see `evidence.md`):

- The adapter accepts a receipt as PASS when GitHub reports no test merge, or a different one.
- `spectra-validate.yml` does not run on `edited`.
- The CI results record carries no base or tested merge revision.
- GitHub's workflow-run `pull_requests[]` reports the PR's *current* base and head, so it cannot prove which base a run tested.

- **AC15** (G01): A documented activation sequence MUST take the App-owned `INV-SDD-001 independent` check from installation to a required check pinned to that App, with each owner-only step and its verification command, and without removing existing checks.
- **AC16** (G02): A protected issuer MUST run from a checkout whose revision equals the policy's `verifierRevision`, evaluate a fixed inventory without executing candidate code in its own process, and sign the receipt with an Ed25519 key that is mode 0600 and lies outside the verifier and candidate trees. The receipt MUST verify with the existing adapter.
- **AC17** (G03): The runbook MUST define three separate identities (builder, verifier App, human reviewer), their exact permissions, and the observable checks that show the separation, and MUST NOT allow one identity to hold two roles.
- **AC18** (G04): Candidate-controlled tests, reporters and workflows MUST NOT be able to authorize PASS alone. The issuer refuses a policy whose required inventory lacks the protected checks `MERGE` and `SDD-CHANGE`, never reads candidate-produced result files, and records the candidate suite only from the exit status of an operator-isolated runner.
- **AC19** (G05): Independent and Actions evidence MUST be bound to the exact head, base and tested merge revision. The receipt binds GitHub's test merge commit, the issuer verifies its parents are exactly (base, head), and the adapter rejects a receipt whose merge differs from the fresh PR snapshot; with no test merge the verdict is PENDING. Actions evidence records the tested merge commit, and the gate verifies its parents.
- **AC20** (G06): Retargeting MUST produce fresh required results and MUST invalidate earlier ones. `spectra-validate.yml` runs on `edited`, its tripwire keeps that, and evidence whose tested merge has a different base is rejected.
- **AC21** (G07): Controlled positive and negative PR recipes MUST be prepared with their expected check outcomes. They run only after activation, and negative PRs are never merged.

Live commissioning (installing the App, keys, identities, the ruleset, controlled PRs) stays an owner action and is out of scope for code changes.
