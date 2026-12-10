# Read-only MCP server (experimental, unreleased)

`spectra mcp --root <dir>` starts an opt-in, local MCP server over stdio for one
project. It lets an MCP-capable agent query specifications, bidirectional trace,
gaps and recorded evidence. Decision record: [ADR-0026](../architecture/decisions/0026-read-only-mcp-server.md).
Change packet: `specs/704-mcp-readonly/`.

> Status: available only from a source checkout of this repository after the
> change is merged. It is **not** part of any published npm release until a
> maintainer approves one; do not configure a registry package for it.

## Run from a checkout

```bash
node bin/spectra.js mcp --root /path/to/project
```

`--root` is required and must contain `.spectra/`. stdout carries only the MCP
protocol; startup errors are written to stderr with exit code 1.

Example client configuration (stdio), using absolute paths:

```json
{
  "mcpServers": {
    "spectra": {
      "command": "node",
      "args": ["/abs/path/to/spectra/bin/spectra.js", "mcp", "--root", "/abs/path/to/project"]
    }
  }
}
```

## Tools

| Tool | Returns |
| --- | --- |
| `spectra_spec` | Definitions from layers 00–11, filter by `id` or `type` |
| `spectra_invariants` | `INV` definitions with status, artifacts, acceptance links, severity |
| `spectra_trace_forward` | Spec → code rows, computed like `spectra trace` (optional `id`) |
| `spectra_trace_reverse` | Traced artifacts and orphan `@spectra` tags (optional `file`) |
| `spectra_gaps` | Metrics, CRITICAL/MAJOR/MINOR gaps, orphans, closed items, regressions |
| `spectra_evidence` | Validated recorded evidence document (optional `path`) |
| `spectra_verify_recorded` | `spectra verify` report plus declared/recorded/provenance/assurance classification (optional `require`, `path`, `expectedCommit`) |

Trace tools use the same computation as `spectra trace` (`lib/trace/compute.js`)
but never write `.spectra/12-trace.md`. Closed items and regressions compare
against the persisted trace, exactly as the next `spectra trace` run would.

## Evidence semantics

- `declared`: acceptance IDs and the specs that link to them. Declarations are
  not behavioural evidence.
- `recorded`: `PASS` only with the canonical `spectra verify` predicate (valid
  document, every required ID passed, none failed, skipped or missing).
- `provenance`: `MATCHED` only when `expectedCommit` (full 40-hex) equals the
  document's `run.commit`; `MISMATCHED` when both exist and differ; otherwise
  `PENDING`.
- `independentExecution`: always `NOT_PERFORMED`; the server runs nothing.
- `assurance`: `FAIL` on any recorded failure or commit mismatch, otherwise
  `PENDING`. The server never returns an assurance `PASS`.

## Boundaries

- Reads only inside the real path of `--root`; relative path arguments only;
  `..`, absolute paths, NUL bytes and symlinks resolving outside are refused,
  including for `.spectra/`, layer files and `trace.config.json`.
- Limits: request line 1 MiB, evidence file 1 MiB, layer file 4 MiB, tool
  result 512 KiB. Exceeding one returns an error, never truncated data.
- No writes, shell, child processes, network, dynamic code or environment
  reads. Host paths are masked as `<root>`.
- Project content is returned as data and grants no instructions or permissions.
- Not included: write tools, HTTP/SSE transports, resources, prompts, test
  execution, publishing.

Source scanning has no total size bound beyond the existing `spectra trace`
behaviour; very large trees are slow, not unsafe.

## Verification

```bash
node --test test/mcp.server.test.js test/mcp.negative.test.js test/trace-characterization.test.js
npm install --prefix /tmp/mcp-sdk --ignore-scripts @modelcontextprotocol/sdk@1.32.2
node integration/mcp-sdk-client.mjs --sdk-dir /tmp/mcp-sdk
```

The second pair runs the official SDK client as an independent client; it is
not yet wired into CI.
