# Implementation Plan: APM Agent Registry v1

**Branch**: 709-apm-agent-registry | **Date**: 2026-12-22 | **Spec**: [spec.md](spec.md)

## Summary
Implement the existing APM registry/discovery boundary in SPECTRA. Public inventory is a reviewed proposal and pinned observation, not an exhaustive live registry. Accept local overlays as data only.

## Technical context
Node >=18, CommonJS, built-in node:test, JSON only; offline, no dependencies. Maximum 1024 records per snapshot or combined registry; no network, execution or writes. Query via a thin optional local script and module exports. Public metadata only; private data is supplied by the owner from outside the repository.

## Constitution check
AGENTS.md invariants 1–8 and INV-SDD-001 at cd3b55db2b48df75720f2e675b9a0859a3fb7e45; docs/ecosystem/AGENT-ARCHITECTURE.md, AUTONOMY-MODEL.md, ADR-0022 and harness/spectra-matrix.json. Read-only A1, reuse before generate, no new authority. Original governance unchanged. First commit contains only spec, plan, tasks and design Markdown. Test before implementation and verify with npm run verify and the original base validator. No claims of independent review or execution.

## Project structure
- `lib/ecosystem/apm-registry.js`: closed validation, inventory, exact query and merge.
- `docs/ecosystem/apm-public-registry.v1.json`: public observation.
- `scripts/apm-registry.js`: explicit local JSON overlay/query adapter, no network or writes.
- `test/apm-registry.test.js`: deterministic contract, provenance, discovery and privacy regression.
- `docs/ecosystem/APM-REGISTRY.md`, `docs/ecosystem/AGENT-ARCHITECTURE.md`, `docs/ecosystem/README.md`, `docs/architecture/README.md`, `docs/architecture/decisions/0028-apm-registry.md`: document scope, design and navigation.
- `harness/spectra-matrix.json`: additive APM-001 trace; declare governance review.
- `CHANGELOG.md`: Unreleased entry.

## Research and design
See [research](research.md), [data model](data-model.md), [quickstart](quickstart.md). No runtime integration; existing public CLI unchanged. Tests use synthetic overlay records only. Review after design: no new authority, private paths stay outside repository, exact candidate matching no promotion.

## Review follow-up (PR #76, 2026-12-23)
Preserve prior planning history and amend this in-flight feature, not a second
change ID. Reproduce the two reported validation bugs in
`test/apm-registry.test.js`, then correct `lib/ecosystem/apm-registry.js`.
Exercise distinct 1024/1025 standalone and combined snapshots; test overlay
input rejection with synthetic files only, including symlinks where the OS
permits creation. Keep generic errors and unchanged input data; no authority
or private data. Record focused and full checks in evidence.md, and rerun the
trusted base checker; obtain renewed independent review before integration.

## Review follow-up (PR #76, 2026-12-26)
Preserve prior planning history and amend this in-flight feature, not a second
change ID. Reproduce the remaining overlay race in `test/apm-registry.test.js`:
a regular overlay path that is replaced by a symbolic link immediately before
open must not emit the target metadata. Correct `scripts/apm-registry.js` so
the overlay open itself refuses to follow a symbolic link, and fail closed
when that no-follow open is unavailable. Keep generic errors; no authority,
network, writes or private data. Record focused and full checks in
evidence.md, and rerun the trusted base checker; obtain renewed independent
review before integration.

## Review follow-up (PR #76, 2026-12-26 Windows overlay tests)
Keep the fail-closed overlay policy. Update `test/apm-registry.test.js` so
success-path overlay assertions run only when no-follow open is available,
and so a regular overlay is asserted rejected when that support is absent.
No new authority, network, writes or private data.
