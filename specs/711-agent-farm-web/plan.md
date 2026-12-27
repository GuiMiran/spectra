# Implementation Plan: Agent Farm public catalog

**Branch**: 711-agent-farm-web | **Date**: 2026-12-22 | **Spec**: [spec.md](spec.md)

## Summary
Static SPECTRA Pages catalog viewing the public APM snapshot. Browser presentation only; no new component or runtime authority.

## Technical context and constitution check
HTML, CSS, ES modules, Node >=18 tests. Same-origin GET to the single public registry file. No dependencies, storage, external scripts or network integration. Use DOM text nodes and verified source links. Fail closed on unexpected fields, state or non-public data. Applicable base: a7e26d593186feb7284d4f1f9d6c8ad842e2dc22, AGENTS.md invariants 1–8 and INV-SDD-001, ADR-0028, APM-001, docs/ecosystem/AGENT-ARCHITECTURE.md and AUTONOMY-MODEL.md. No policy change. A1 remains the boundary.

## Structure
- `docs/agents/index.html`, `docs/agents/style.css`, `docs/agents/app.mjs`: responsive accessible catalog and in-memory descriptive comparison.
- `docs/agents/registry-view.mjs`: pure public presentation validation, filtering, comparison and provenance; parity checks against canonical registry validator, no new authority.
- `test/agent-farm-web.test.js`: deterministic contract and security regression, including Node DOM-level execution of `docs/agents/app.mjs` with a stubbed public fetch and no added dependencies.
- `docs/agents/registry-view.mjs`: keep presentation validation aligned with the merged APM registry rules for repository names and dense capability arrays.
- `docs/index.html`, `docs/ecosystem/APM-REGISTRY.md`: navigation and limitations.
- `harness/spectra-matrix.json`: additive APM-WEB-001 trace; governance review required.
- `CHANGELOG.md`: Unreleased entry.

## Design and verification
Keep source snapshot unchanged. Derive counts from validated data, never hardcode totals. Render using textContent. Comparison is a set operation only. No generator, scheduler, evaluator or agent adapter. Run narrow tests, smoke and npm run verify, then baseline SDD check; record independent review/CI pending. After change 709 merged to main, merge that history into this branch without rewriting planning commits. DOM-level tests use Node built-ins only. Do not merge or deploy automatically.
