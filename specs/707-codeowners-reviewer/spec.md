# Feature Specification: Eligible code-owner reviewer under INV-SDD-001

**Feature Branch**: `707-codeowners-reviewer`

**Created**: 2026-12-10

**Status**: Draft

**Input**: Owner decision (2026-12-10): "Add cyber-dogui to CODEOWNERS" to resolve reviewer eligibility under the active `INV-SDD-001 main` ruleset.

## Governing context

- The ruleset (`.github/rulesets/main.json`, live id 29202741) requires an approving review from a code owner, approval of the most recent push, and dismissal of stale approvals.
- `.github/CODEOWNERS` on `main` (`7cba90a`) lists only `@GuiMiran` for every protected path.
- Agent sessions push as `GuiMiran`, so `@GuiMiran` is the last pusher and cannot approve. `@cyber-dogui` has write access and approved #63, but is not a code owner.
- Invariant 8: CODEOWNERS is a control. This change is security-sensitive and needs review.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A pull request pushed by one owner can be approved by the other (Priority: P1)

**Independent Test**: A repository test checks that every CODEOWNERS pattern names both `@GuiMiran` and `@cyber-dogui`, and that every pattern INV-SDD-001 requires is still covered.

**Acceptance Scenarios**:

1. **Given** a PR whose last push is by `GuiMiran`, **When** `@cyber-dogui` approves it, **Then** the code-owner and last-push requirements can be met (live check after merge).
2. **Given** CODEOWNERS, **When** the validator runs, **Then** every required pattern is still covered.

## Requirements *(mandatory)*

- **FR-001**: Every pattern in `.github/CODEOWNERS` MUST list `@GuiMiran` and `@cyber-dogui`.
- **FR-002**: No owned pattern is removed or narrowed, and INV-SDD-001's required patterns stay covered.
- **FR-003**: Each person MUST NOT approve a pull request they authored or last pushed. The ruleset enforces this; the runbook records it.
- **FR-004**: This PR's own approval needs `@GuiMiran` as code owner on the base branch, so its last push must come from `@cyber-dogui`. That is an owner action, recorded in the evidence.

## Success Criteria *(mandatory)*

- **SC-001**: After merge, #66, #67 and #68, pushed as `GuiMiran`, can receive an eligible approval from `@cyber-dogui`.
- **SC-002**: `npm run verify` and the INV-SDD-001 checks pass on the exact head.

## Assumptions

- `@cyber-dogui` is a distinct human identity under the owner's control, with write access. Verifying that is the owner's responsibility.
- Bypass actors on the live ruleset are out of scope here and are reported as a blocker elsewhere.
