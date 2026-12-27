# Feature Specification: Agent Farm public catalog

**Feature branch**: 711-agent-farm-web | **Created**: 2026-12-22 | **Status**: Draft

## User scenarios and acceptance

### US1 — Discover the public inventory (P1)
As a visitor I can browse the public APM snapshot and inspect its source.
- **AC01**: When the fixed public registry loads, render the actual profile count, repositories, distinct declared capabilities, and outstanding evaluation/runtime counts. Every card shows a pinned source reference and declared status.
- **AC02**: Search by profile ID or capability, filter by repository and exact capability; show the matching count, a clear empty state, and a reset.

### US2 — Compare declared capabilities (P2)
As a researcher I can compare two distinct profiles without running either.
- **AC03**: Select two public profiles and show common and exclusive declared tags; this is descriptive only, not a match score, permission grant or verified interoperability.

### US3 — Understand the research boundary (P1)
As a visitor I can distinguish registered profiles from tested agents and research ideas.
- **AC04**: Reject malformed or non-public snapshots without rendering their contents. Load only a fixed same-origin public asset; no overlay input, external discovery, credential, upload, execution, descendant generation or mutation.
- **AC05**: The mobile-friendly and keyboard-operable view links to APM and SPECTRA, explains independent qualification and the proposed research direction without implying live agents, autonomous reproduction, or superintelligence. Failures are visible without echoing data.

## Requirements
FR-001–005 correspond one-to-one to AC01–05. Use the existing public registry as sole data source; retain the A1 boundary. Preserve public profile IDs, statuses and source pins. No change to Runtime or permissions.

## Success criteria
All five acceptance criteria have deterministic tests or explicit review evidence; existing harness passes; Pages route is a static proposal until the parent registry and this change are independently reviewed and merged.

## Clarifications
Read-only catalog, not a social network, compatibility assessment or live control plane. Public data only, no private inventory input. English UI follows the ecosystem documentation convention. No model or genealogy claims.

## Review clarification — 2026-12-27
PR #78 asked for executable evidence of the catalog UI. Acceptance still requires AC01–AC05. Tests must load `docs/agents/app.mjs` against a minimal in-process DOM and a stubbed same-origin public fetch, then exercise rendering, filtering, empty results, reset, comparison and rejected snapshots. Presentation validation stays aligned with the merged APM registry: repository names may start with punctuation except `.` and `..`, and capability arrays must be dense. No new authority, dependency, overlay input or execution.
