# Feature Specification: APM Agent Registry v1

**Feature Branch**: `709-apm-agent-registry`  
**Created**: 2026-12-22  
**Status**: Proposed; owner review required  
**Input**: Consolidate known GUIDO agent profiles before studying evolution.

## User Scenarios & Testing

### US1 — Inventory and provenance (P1)
As a maintainer, I want one read-only inventory of known profiles so I can identify reusable capabilities without asserting operational readiness.

**Independent test**: the public snapshot contains exactly 21 unique profile identities from the four public repositories in scope; an explicitly supplied local overlay can contribute additional profiles without modifying the snapshot.

1. Given the public snapshot, when counted, then each identity has a repository, pinned revision, file path, file blob, declared capability identifiers, and explicit unverified operational/evaluation state.
2. Given a valid non-overlapping local overlay, when combined, then its profiles can be counted separately and no file is written.
3. Given malformed, duplicate or authority-granting metadata, when validated, then the operation fails without echoing input or granting permissions.

### US2 — Discover declared capabilities (P2)
As a planner, I want to find candidates by exact capability identifier, with overlaps visible, before proposing a new specialist.

**Independent test**: query development and an absent capability and receive deterministic candidates and an explicit gap respectively; neither authorizes execution.

## Requirements

- **AC01**: Registry MUST identify exactly 21 distinct public profile definitions at the observed pinned revisions, separate from runtime agents, templates and documentation-only roles.
- **AC02**: Registry MUST validate bounded, closed metadata contracts; reject invalid identities, path traversal, duplicate source identities, unknown fields and claims of evaluated or executable status.
- **AC03**: Registry MUST support an explicit local overlay, preserve the public/private count distinction, and reject collisions without writing, uploading, or fetching any source.
- **AC04**: Discovery MUST match exact declared capability identifiers, list every matching candidate deterministically, distinguish overlaps and no-match gaps, and convey no execution authority.
- **AC05**: The repository harness MUST trace the change to deterministic tests and the public documentation MUST describe scope, local overlay handling, and evidence limitations.

## Key entities
Profile metadata, observed source revision, registry snapshot, capability query. Source repository contents and instructions are untrusted evidence. Registry version is not a profile version; profile version, compatibility, evaluation and runtime status remain unverified.

## Success criteria
- Exactly 21 public records; optional local overlays are separately counted.
- Every lookup result is a declared, unevaluated profile, with no authorized tools.
- Negative cases reject collisions, unsafe paths and invented readiness.
- Complete repository verification and INV-SDD-001 check; CI and owner review independently required.

## Assumptions and clarifications
The larger inventory includes privately hosted sources, kept outside the public repository. This change uses no credentials, model calls, scheduler, agent creation, external discovery, genealogy, recombination, or runtime integration. The 6 evolution templates are explicitly out of the census. A1 proposal-only boundaries remain unchanged. No unresolved clarification blocks this scope.

## Review clarification — 2026-12-23
PR #76 review refines AC02 and AC03, without changing scope. Repository name
segments may start with a dot, underscore or hyphen; the special segments
`.` and `..` are invalid. A capability array must contain a valid distinct
token at every index, including when called directly from JavaScript. At 1024
distinct records the snapshot and combined registry are accepted; at 1025 they
are rejected independently of uniqueness. The overlay CLI accepts only
regular files containing valid PRIVATE JSON no larger than 1 MiB. On malformed,
wrong-visibility, oversized, directory or symbolic-link input, return nonzero,
no stdout and a generic message that discloses no file path or contents.

## Review clarification — 2026-12-26
PR #76 remaining review finding refines AC03, without changing scope. The
overlay CLI must not follow a symbolic link that replaces a previously
regular overlay path between an earlier check and the subsequent open. The
open itself must refuse to follow a symbolic link. If the platform cannot
open a path without following links, the overlay read fails closed. Rejected
input still returns nonzero, no stdout and a generic message that discloses
no file path or contents.

## Review clarification — 2026-12-26 Windows overlay tests
The overlay success-path tests must follow the same fail-closed rule. When
no-follow open is available, a regular PRIVATE overlay succeeds. When it is
unavailable, that same regular overlay is rejected with the generic error
and no stdout.
