# Implementation Plan: SPECTRA MCP Server — read-only MVP

**Branch**: `704-mcp-readonly` | **Date**: 2026-12-10 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/704-mcp-readonly/spec.md`

## Summary

Extract `cmdTrace()`'s computation into a pure, read-only `lib/trace/compute.js` (model) and `lib/trace/render.js` (Markdown), and `cmdVerify()`'s report into `lib/verification/report.js`; keep `bin/spectra.js` as a thin adapter that persists and prints exactly as before. Add a dependency-free stdio MCP adapter in `lib/mcp/` (protocol, containment, tools) exposed by a new additive `spectra mcp --root <dir>` command. The adapter calls the same compute and report functions and never persists.

## Technical Context

**Language/Version**: Node.js CommonJS; `engines` stays `>=18`; CI uses Node 20; local Node 22.

**Primary Dependencies**: none at runtime (Node built-ins `fs`, `path`, `readline`, `crypto` only). Test-only independent client: `@modelcontextprotocol/sdk@1.32.2` installed out of tree, not committed.

**Storage**: reads project files only; the CLI keeps writing `.spectra/12-trace.md`.

**Testing**: `node --test` (CI), characterization fixture, stdio protocol tests via a spawned process, `integration/mcp-sdk-client.mjs` with the official SDK client.

**Target Platform**: local developer machine, stdio.

**Project Type**: CLI + library.

**Performance Goals**: interactive (< 1 s on fixtures); not benchmarked.

**Constraints**: request line ≤ 1 MiB; evidence file ≤ 1 MiB; tool result ≤ 512 KiB; id/argument caps; no `process.env` reads in `lib/mcp/`.

**Scale/Scope**: 7 tools, one project root per server process.

## Constitution Check

Project constitution is `AGENTS.md` + INV-SDD-001 (no `.specify/memory/constitution.md` adopted in this repository).

- Inv. 1 (CLI and `.spectra/` formats): PASS by design — `spectra mcp` is additive; characterization test proves trace/verify parity.
- Inv. 2 (thin `bin/`): PASS — logic moves into `lib/`; `bin/` gains only argument parsing for `mcp`.
- Inv. 3 (evolution must not enable MCP): PASS — the evolution loop is untouched; the MCP adapter is a separately reviewed, read-only boundary documented in ADR-0026.
- Inv. 4 (ADR): ADR-0027 (renumbered from 0026, see FR-013) required (transport, protocol versions, SDK decision, ownership, containment, limits, trust model, evidence semantics).
- Inv. 5 (navigation): AGENTS.md task row, `docs/README.md`, `docs/architecture/README.md`, agent-visibility guide, harness matrix updated in the same change.
- Inv. 6 (declarations ≠ evidence): `assurance` never PASS; independent execution always NOT_PERFORMED.
- Inv. 7 (conflicts): no conflict found between issue #65 and verified code; the agent-visibility statement "no MCP server" is updated rather than contradicted.
- Inv. 8 (security-sensitive): AGENTS.md row addition is navigation, not agent behaviour; it is shown separately in the PR. No hooks, evaluators, workflows or `.claude/` changes. CI wiring of the SDK test is deferred to a separate PR.

## Design (Phase 0/1 decisions)

1. **Protocol**: JSON-RPC 2.0 over newline-delimited stdio. Supported MCP protocol versions `2025-11-25`, `2025-06-18`, `2025-03-26`; echo the client's version when supported, else answer `2025-11-25`. Capabilities `{ tools: { listChanged: false } }`. Errors: −32700 parse, −32600 invalid request, −32601 method not found, −32602 invalid params; tool failures as `isError: true` results. Results carry `structuredContent` plus a JSON text block.
2. **Containment** (`lib/mcp/workspace.js`): `realRoot = realpath(--root)`; `resolveInside(rel)` rejects non-strings, empty, NUL, absolute, `..` segments, and real paths outside `realRoot`; `.spectra/`, each layer file, `trace.config.json`, `12-trace.md` and evidence files preflighted before compute. Source files reuse `resolveTraceFile` from `lib/trace/source-roots.js` (already escape-checked).
3. **Trace extraction**: `computeTrace({ projectRoot, spectraDir, cliRoots, today, readPrevious })` returns the full model (specMap, acMap, traced, orphans, sourceRoots, metrics, severity lists, closed, regressions, iteration info); throws `SourceRootsError` unchanged. `renderTraceMarkdown(model)` reproduces today's bytes. The CLI keeps every print and exit code.
4. **Verify extraction**: `buildVerifyReport({ projectRoot, evidencePath, explicitIds })` returns `{ report, result, requiredIds }` with the unchanged success predicate; the CLI prints from it.
5. **Tools**: `spectra_spec {id?, type?}`, `spectra_invariants {}`, `spectra_trace_forward {id?}`, `spectra_trace_reverse {file?}`, `spectra_gaps {}`, `spectra_evidence {path?}`, `spectra_verify_recorded {require?, path?, expectedCommit?}`. Default evidence path `.spectra/evidence.json`.
6. **Evidence classification**: `recorded` = canonical predicate; `provenance` = MATCHED only when `expectedCommit` (40-hex) equals `run.commit`; MISMATCHED when both present and differ; else PENDING. `assurance` = FAIL if recorded FAIL or MISMATCHED, else PENDING.
7. **SDK decision**: no runtime dependency (directory contract: `lib/` dependency-free). Official SDK used as independent client in `integration/`; CI wiring PENDING (workflow change, invariant 8).

## Hardening design (FR-013..FR-019)

- **Governance (FR-013, FR-018)**: rebase on `703-sdd-enforcement` (`0356e26`); rename `docs/architecture/decisions/0026-read-only-mcp-server.md` to `docs/architecture/decisions/0027-read-only-mcp-server.md` and update references; add `test/repository-navigation.test.js` check for unique ADR numbers; rewrite `evidence.md` in #63's seven-column trace format with `## Governance changes` (`harness/spectra-matrix.json`, `package.json`).
- **Evidence allowlist (FR-014)**: `bin/spectra.js` passes `cliOptionValues('--evidence')` to `lib/mcp/index.js`; `lib/mcp/workspace.js` validates each entry at startup (relative, inside root) and exposes `authorizeEvidence(path)`; `lib/mcp/tools.js` rejects unlisted paths before any read.
- **Sanitization (FR-015)**: `lib/mcp/tools.js` maps `errors[]` to `{ code, path, message: FIXED[code] }`; `recordedCommit` matches `^[0-9a-f]{7,40}$` or is `null` with reason `INVALID_RECORDED_COMMIT`; result `id` must match the ID pattern, `status` must be one of the known statuses, and `test` is truncated to 200 characters.
- **Scan limits (FR-016)**: `lib/trace/compute.js` `scanSources(specs, { projectRoot, sourceRoots, limits })` with optional `limits = { maxEntries, maxFiles, maxFileBytes, maxTotalBytes, deadlineMs, now }`, throwing `ScanLimitError`; without `limits` the CLI path is unchanged. The MCP adapter passes 20 000 entries, 5 000 files, 1 MiB per file, 16 MiB total and 5 000 ms.
- **Lifecycle (FR-017)**: `lib/mcp/protocol.js` state `new → initializing → ready`.
- **Node (FR-019)**: no Node > 18 APIs in `lib/`; CI matrix in change 706; local runs are Node 22 only (nodejs.org is not reachable from the agent workspace).
- `lib/verification/index.js` re-exports `buildVerifyReport` (already part of this change).

## Readiness review (FR-020)

Register R1 and R2 in `docs/architecture/decisions/0027-read-only-mcp-server.md` (section "Residual risks") and `docs/guides/mcp-server.md`, with the reproduction from `evidence.md`. No runtime change: whether to drop or hash test names, or to move scanning off the main thread, is left to the maintainer. Record the merge-method prerequisite (#63 must land as a merge commit) found in the readiness review.

## Project Structure

### Documentation (this feature)

```text
specs/704-mcp-readonly/
├── spec.md
├── plan.md
├── tasks.md
└── evidence.md   # added after implementation
```

### Source Code (repository root)

```text
bin/spectra.js                      # thin: trace/verify call lib; new `mcp` command
lib/trace/compute.js                # pure read-only trace model (new)
lib/trace/render.js                 # pure Markdown renderer (new)
lib/verification/report.js          # shared verify report (new)
lib/mcp/{index,protocol,workspace,tools}.js   # stdio adapter (new)
test/trace-characterization.test.js # CLI parity captured on baseline
test/mcp.server.test.js             # protocol, tools, CLI agreement
test/mcp.negative.test.js           # containment, limits, read-only, static denial
test/fixtures/mcp-project/          # fixture project
integration/mcp-sdk-client.mjs      # official SDK client run
docs/architecture/decisions/0027-read-only-mcp-server.md
docs/guides/mcp-server.md
```

**Structure Decision**: follow the AGENTS.md ownership table; no new top-level directories.

## Complexity Tracking

No constitution violations.
