# Implementation Plan: APM capability qualification

**Branch**: 710-apm-capability-qualification | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

## Dependency gate — do not implement yet
Base observation: change 709 review-fix head `a73906dff90a6cf553d4e3d84f55b4ea0aa7c8de`, PR #76; main integration and independent review remain pending. Rebase this planning-only branch onto the reviewed merged baseline, confirm the spec remains applicable and obtain owner review before implementing. Change 711 (PR #78) is a presentation-only companion; do not make its public catalog claim qualification.

## Technical context and constitution
Node >=18, CommonJS, built-in node:test and crypto SHA-256; bounded offline data only. AGENTS.md invariants 1–8, INV-SDD-001, APM-001, ADR-0028, ADR-0019 and ADR-0020. Reuse existing A1 validation conventions and evidence provenance; do not duplicate or weaken the trusted SDD gate. No executable integration and no automatic certification.

## Proposed artifacts (subject to approval)
- `schemas/apm-capability-observation.v1.schema.json`: closed record structure; reject extra authority claims.
- `lib/ecosystem/apm-assessment.js`: pure bounded binding and evidence characterization; exact digest and identity, explicit freshness reference and reasons. Reuse canonical APM validation. No writes or execution.
- `test/apm-assessment.test.js`: synthetic fixtures and negative controls; no real private metadata.
- `scripts/apm-assessment.js`: optional explicit local file adapter with bounded regular-file inputs; no default path for private data and no output of private identifiers unless explicitly requested locally.
- `docs/ecosystem/APM-ASSESSMENT.md`, `docs/ecosystem/APM-REGISTRY.md`, `docs/architecture/decisions/0029-apm-assessment.md`, `docs/architecture/README.md`: scope, methods and review boundary. ADR number to confirm after merge.
- `harness/spectra-matrix.json`: additive APM-ASSESS-001 requirement, reviewed separately. `CHANGELOG.md` and evidence.md.

## Validation strategy
First plan and tests. Accept pinned evidence digest only as byte/identity integrity, not authentication. Require explicit evidence kind, task and reference date, distinguish failure, absence and insufficient evidence. Reject self-issued approval. No public private-path leakage. Report candidates by capability and declared/exercised scope, never score or select an agent. Narrow tests then npm run verify and the original base validator against exact head. Independent reviewer checks semantics and any claims separately.

Initial diagnostic pilot targets the existing deterministic GUIDO Scale sdd-auditor; its prior local smoke is not a qualification. Runtime planning profile and independent auditor are priorities to assess after identity-bound evidence is available. The historical game-domain profiles must not be used to claim general engineering coverage. Do not add a new agent to fill a declared gap automatically.
