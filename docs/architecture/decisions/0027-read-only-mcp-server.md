# ADR-0027 — Read-only local MCP server

Status: proposed for maintainer review. Date: 2026-12-10. Renumbered from 0026, which ADR-0026 (INV-SDD-001 enforcement, PR #63) holds. Change: `specs/704-mcp-readonly`. Issues: #65, #64.

## Context

External coding agents can reach SPECTRA only through the CLI, documentation
and skills; `docs/guides/agent-visibility.md` stated that no MCP server exists.
`spectra trace` computed the matrix inside `bin/spectra.js` and always wrote
`.spectra/12-trace.md`, so it could not be exposed to an agent as a read-only
query. Invariant 3 forbids enabling MCP from controlled evolution without a
separately reviewed adapter and approval boundary; this ADR is that boundary
for a read-only adapter only.

## Decision

- **Ownership**: `lib/mcp/` owns the adapter (`protocol.js`, `workspace.js`,
  `tools.js`, `index.js`). `bin/spectra.js` adds the opt-in command
  `spectra mcp --root <dir>` and only parses arguments. Trace semantics live in
  `lib/trace/compute.js` (read-only model) and `lib/trace/render.js`
  (Markdown); verification semantics in `lib/verification/report.js`. The CLI
  and the adapter call the same functions; only the CLI persists.
- **Transport and protocol**: local stdio, newline-delimited JSON-RPC 2.0.
  Supported MCP protocol revisions `2025-11-25`, `2025-06-18`, `2025-03-26`;
  the client's revision is echoed when supported, otherwise `2025-11-25` is
  offered. Only the `tools` capability is declared. No HTTP/SSE, resources,
  prompts, sampling, roots or remote hosting.
- **SDK and Node**: no runtime dependency; `lib/` stays dependency-free and
  `engines.node` stays `>=18`. The official `@modelcontextprotocol/sdk`
  (pinned 1.32.2) is used only as an out-of-tree independent client in
  `integration/mcp-sdk-client.mjs`. Running it in CI requires a workflow change,
  which is security-sensitive (invariant 8) and is a separate change.
- **Tools**: `spectra_spec`, `spectra_invariants`, `spectra_trace_forward`,
  `spectra_trace_reverse`, `spectra_gaps`, `spectra_evidence`,
  `spectra_verify_recorded`. Inputs are JSON Schemas with
  `additionalProperties: false`, validated by the adapter.
- **Containment**: `--root` is mandatory. Every file the adapter reads
  (`.spectra/`, layers, `trace.config.json`, `12-trace.md`, evidence) must
  resolve, after symlinks, inside the real root. Path arguments must be
  relative, without `..` or NUL. Source scanning keeps ADR-0024 confinement.
  Returned paths are root-relative.
- **Limits**: request line 1 MiB, evidence file 1 MiB, serialized tool result
  512 KiB, bounded argument lengths; exceeding a limit is an explicit error,
  never truncated data.
- **Evidence authorization**: evidence tools open only files the operator lists
  with repeatable `--evidence` at startup (default `.spectra/evidence.json`);
  output carries error codes with fixed text and format-checked values, never
  file bytes.
- **Scan budget**: MCP trace tools pass a budget to `scanSources` (entries,
  files, bytes per file, total bytes, time); `spectra trace` passes none.
- **Lifecycle**: `new → initializing → ready`; tools only when ready.
- **Trust model**: the adapter never writes, spawns processes, opens sockets,
  evaluates code or reads `process.env`. Project content (specs, evidence,
  tags) is returned as data and grants no authority. A static negative control
  and a runtime before/after hash inventory guard these properties.
- **Evidence semantics**: `spectra_verify_recorded` reports `declared`
  (trace links), `recorded` (the canonical `spectra verify` predicate),
  `provenance` (`MATCHED` only when a caller-supplied 40-hex `expectedCommit`
  equals the document's `run.commit`; `MISMATCHED` when both exist and differ;
  otherwise `PENDING`) and `independentExecution` (always `NOT_PERFORMED`).
  `assurance` is `FAIL` on any recorded failure or mismatch and `PENDING`
  otherwise. The adapter never returns an assurance `PASS`.

## Residual risks and pilot decision

- **R1 — test names are disclosed.** `spectra_evidence` returns each result's
  `test` string from an authorized evidence file, cut to 200 characters but
  otherwise verbatim. A test name such as `login works for jane.doe@example.com
  with password=…` reaches the MCP client unchanged. Mitigations not taken here:
  omit test names, return only a hash, or make them opt-in per server start.
- **R2 — the scan deadline is cooperative.** The 5 s budget is checked only
  between directory listings and source files. One listing, one file read (up
  to 1 MiB) or one match runs to completion, so a scan can overrun the deadline;
  reproduced with a 1 ms deadline that stopped after 6 ms. Scanning is
  synchronous: while it runs the server answers nothing, not even `ping`, and
  `notifications/cancelled` is not honoured. Mitigations not taken here: scan in
  a worker thread with a hard kill (the static boundary control currently forbids
  `worker_threads`), or a separate process supervised by the client.

The maintainer decision of 2026-12-15 supersedes the original risk descriptions above:

- **R1 — mitigated.** The MCP response retains the `test` field as `null` and never returns a recorded test name.
- **R2 — accepted only for the local pilot.** Use bounded local repositories. Broader use requires a separate decision and a scan that can be interrupted.

## Consequences

Agents can query specs, trace, gaps and recorded evidence without being able to
change the project. CLI output and `.spectra/` formats are unchanged, pinned by
`test/trace-characterization.test.js`. The adapter is not released until a
maintainer approves a release; documentation must not claim availability from
the npm registry before that. Write tools, remote transports and execution of
project tests remain out of scope and would each need their own ADR.
