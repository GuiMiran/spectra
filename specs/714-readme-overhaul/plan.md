# Implementation Plan: README overhaul for agentic engineers

**Branch**: `714-readme-overhaul` | **Date**: 2026-12-27 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/714-readme-overhaul/spec.md`

## Summary

Rewrite `README.md` and align `README.es.md` with the shipped CLI, MCP, APM, Agent Farm, and INV-SDD-001 surfaces on `main`. Add `test/readme-contracts.test.js` so both README audits stay executable. Register those audits in `harness/spectra-matrix.json` so `npm run verify` is the routine that keeps them honest.

## Technical Context

**Language/Version**: Markdown documentation; Node.js `>=18` tests with `node --test`.

**Primary Dependencies**: none.

**Storage**: repository files only.

**Testing**: `node --test test/readme-contracts.test.js`, `npm run verify`, `python3 .github/scripts/spectra_validator.py`, `python3 -I .github/sdd/check_change.py origin/main HEAD`.

**Target Platform**: GitHub README rendering, including Mermaid.

**Project Type**: documentation and repository harness.

**Performance Goals**: contract tests stay local and finish in under one second.

**Constraints**: no CLI or `.spectra/` format changes; no claim of SADP adoption or implementation; no unpublished MCP package; no harness weakening.

**Scale/Scope**: two README files, one contract test, one additive harness entry.

## Constitution Check

Project constitution is `AGENTS.md` plus INV-SDD-001.

- Inv. 1: PASS — public CLI commands and `.spectra/` formats stay unchanged.
- Inv. 2: PASS — `bin/` is untouched.
- Inv. 3: PASS — evolution loop is untouched.
- Inv. 4: PASS — no new durable architecture decision; existing ADR-0026, ADR-0027, and ADR-0028 are cited.
- Inv. 5: PASS — README navigation is updated in the same change.
- Inv. 6: PASS — READMEs keep declarations distinct from recorded evidence and never claim assurance PASS from MCP.
- Inv. 7: PASS — README claims are checked against current code, registries, and guides.
- Inv. 8: REVIEW — `harness/spectra-matrix.json` is security-sensitive and is listed for code-owner review. No workflow, hook, or agent-instruction edits.

## Design

1. Put trust boundaries, architecture Mermaid, navigation, and the 60-second quickstart at the top of both READMEs.
2. Correct installation: npm `@guimiran/spectra`, dated PyPI `0.4.0` observation and conditional `0.6.0` installation, source `pip install .`, Git clone with an explicit path, `--src` only on `>=0.5.1` or a source checkout.
3. Replace the false MCP sections with `spectra mcp --root <dir>` from a source checkout, seven tools, read-only, no assurance PASS.
4. Add Agent and Ecosystem surfaces, INV-SDD-001 governance, the twelve-command CLI table, and the expanded repository tree.
5. Keep the 13-layer ASCII diagram. Remove `docs/assets/flow.svg` from the English README and stop embedding `docs/assets/barrio-modular.svg` there. Keep one framework comparison and link the longer references.
6. Write `test/readme-contracts.test.js` to audit both READMEs.
7. Add harness entry `README-001` covering `README.md` and `README.es.md`, with `test/readme-contracts.test.js` as evidence and `npm run verify` as the routine.

## Project Structure

### Documentation (this feature)

```text
specs/714-readme-overhaul/
├── spec.md
├── plan.md
├── tasks.md
└── evidence.md
```

### Source Code (repository root)

```text
README.md
README.es.md
test/readme-contracts.test.js
harness/spectra-matrix.json
```

**Structure Decision**: documentation stays at the repository root; the audit routine lives in `test/` and is registered in the existing harness matrix.

## Files this change will edit

- `README.md`
- `README.es.md`
- `test/readme-contracts.test.js`
- `harness/spectra-matrix.json`

## Complexity Tracking

No constitution violations. The harness edit is additive and listed for review.

## Reconciliation plan — 2026-12-27

- Preserve the original planning and implementation commits; record this planning-only clarification before integrating the new main as a second parent. Do not force-push or open a replacement PR.
- Refresh release observations from npm/PyPI and #79 draft status. Use explicit reviewed checkout instructions and verify published versions before installing; separate repository CI governance from consumer evidence and public catalog presentation (AC03, AC04, AC07, AC12).
- Resolve both README conflicts with #82's wider documentation and #84's explicit read-only MCP boundary, retaining 0.6.0 release preparation and all unaffected main files.
- Resolve `harness/spectra-matrix.json` from main, extending only the existing README-001 requirement/evidence and leaving AGENT-GOV-001 and every prior artifact, evidence and routine intact (AC16, AC17).
- Reuse `harness/readme-markdown.js` from #84 for link verification and visible Markdown contract tests. Replace the old regex path resolver in `test/readme-contracts.test.js`, not the production audit. Include negative controls for ignored comments, incidental CLI matches and matrix duplicates/protection loss.
- Execute the reconciled contract tests against baseline documentation for RED, then against proposed docs and matrix for GREEN. Run strict unified audit, full verification with the pinned independent MCP SDK, validator and base-side change check; update evidence and request a fresh independent code-owner review. Local evidence is diagnostic, CI judges the exact head.
