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
