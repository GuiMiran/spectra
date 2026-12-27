# Feature Specification: Fail-closed governance
**Feature Branch**: `716-governance-fail-closed`
**Created**: 2026-12-27
**Status**: Draft
**Input**: Close A2 governance gaps and preserve the useful governance proposal in PR #83, with true Spec Kit planning before implementation.

## User Scenarios & Testing *(mandatory)*
### User Story 1 - Trust and accountable owners (Priority: P1)
A maintainer can distinguish operative policy from a superficial marker and never treat ownerless routes as ownership.
**Why this priority**: G01 and G03 block credible governance.
**Independent Test**: Synthetic fixtures with correct policy, missing or replaced trust policy and ownerless/invalid named-owner rules.
**Acceptance Scenarios**:
1. Given the canonical trust policy and required paths with named owners, when audited, then pass the structural checks.
2. Given absent, changed or contradictory text inside the canonical trust policy, or an ownerless CODEOWNERS rule, when audited, then fail. No claim of semantic interpretation of arbitrary prose, actual access privileges, or branch protection.

### User Story 2 - Operative, reachable navigation (Priority: P1)
A maintainer can follow the documented current routes.
**Independent Test**: Proven route, comment-only/fenced-only route and missing destination cases.
**Acceptance Scenarios**:
1. Given required navigation in active Markdown and existing expected regular file/directory targets, when audited, then pass.
2. Given comment-only/fenced-only route or missing/wrong-type/symlinked target, when audited, then fail.

### User Story 3 - Durable documentation contract (Priority: P1)
An adopter gets the supported source-checkout MCP instruction and obsolete instructions cannot pass the default gate.
**Independent Test**: Migrated bilingual README passes, stale wording fails both default and explicit strict mode, structural/link checks still fail.
**Acceptance Scenarios**:
1. Given current MCP instructions without unverified publication claims, when verified, then pass.
2. Given reintroduced obsolete wording, when verified normally, then fail regardless of prior invocation.

### Edge Cases
Missing files, duplicate owner rules, invalid owner tokens, comment/fence markers, symlink targets, and stale English/Spanish instructions must fail conservatively. Real GitHub permission and natural-language semantic validation remain independent human review.

## Requirements *(mandatory)*
### Functional Requirements
- **FR-001**: Preserve the reviewed scope of #83 navigation, unified audits, existing governance and verification controls; do not rewrite #83 or weaken the existing gates.
- **FR-002**: Audit must require explicit syntactically named owners on CODEOWNERS entries and required routes, with no ownerless exceptions; actual owner eligibility remains independently verified. (G01)
- **FR-003**: Audit must require the exact canonical bounded trust-policy section; removing or changing it fails. Arbitrary contradictory prose elsewhere is not machine-certified. (G03)
- **FR-004**: Required route markers must be operative rather than HTML comments or fenced snippets; expected destination types must exist in the repository without symlink traversal. (G02, G05)
- **FR-005**: Both README files must describe source-checkout MCP truthfully; default and repository gate must enforce migrated contract. Explicit historic advisory option may only be used as diagnostic, not CI/default. (G04)
- **FR-006**: Regression tests must cover all five observed gaps and valid controls, preserve prior tests, and record exact-head CI and independent review as required. No runtime permission, release, or public APM assessment change.

## Success Criteria *(mandatory)*
- **SC-001**: All five original challenge categories rejected on revised negative controls while valid fixtures pass.
- **SC-002**: Repository verification and required exact-head CI checks pass; independent review and effective GitHub ownership remain separate.
- **SC-003**: No default README drift acceptance and no automatic deployment, permission or merge.
## Assumptions
Replacement draft from immutable main bd4ade89aef0cd8a190eeea3106df78a50c15cd0, reusing proposal #83 head 898d3aa2f7e46bbaf763483ea73032654602b2d9 after fresh planning. #82 remains separate; minimally align MCP sections only. Local textual checks cannot prove semantic authorization or remote code-owner eligibility. User requested close gaps; no merge.
