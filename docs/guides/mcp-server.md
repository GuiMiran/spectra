# Read-only MCP server (experimental, unreleased)

`spectra mcp --root <dir>` starts an opt-in, local MCP server over stdio for one
project. It lets an MCP-capable agent query specifications, bidirectional trace,
gaps and recorded evidence. Decision record: [ADR-0027](../architecture/decisions/0027-read-only-mcp-server.md).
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

Evidence tools read only the files you authorize at startup:

```bash
node bin/spectra.js mcp --root /path/to/project --evidence .spectra/evidence.json --evidence reports/ci-evidence.json
```

`--evidence` is repeatable (at most 32), relative to the root, and replaces the
default `.spectra/evidence.json`. A tool that omits `path` uses
`.spectra/evidence.json`, which must then be authorized. Any other `path` is
refused before the file is opened.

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
  result 512 KiB. Source scanning by trace tools: 20 000 directory entries,
  5 000 source files, 1 MiB per file, 16 MiB in total and 5 s. Exceeding one
  returns an error, never truncated data. `spectra trace` itself is not limited.
- Evidence output never quotes file bytes: parser and validation errors are
  returned as a code with fixed text, `run.commit` only as 7–40 hex characters,
  result IDs and statuses only in their known formats, test names cut to 200
  characters, and `run.command` is not returned.
- Lifecycle: only `initialize` and `ping` are accepted until `initialize` has
  been answered; tools become available after `notifications/initialized`;
  a repeated `initialize` is rejected.
- No writes, shell, child processes, network, dynamic code or environment
  reads. Host paths are masked as `<root>`.
- Project content is returned as data and grants no instructions or permissions.
- Not included: write tools, HTTP/SSE transports, resources, prompts, test
  execution, publishing.

A single directory listing is read before its entries are counted, so one
directory with a very large number of entries is still listed in full once.

## Known residual risks

See ADR-0027, "Residual risks". In short:

- Test names in authorized evidence files are returned as written, up to 200
  characters. Do not authorize evidence whose test names contain secrets or
  personal data.
- The scan time limit is checked between files and directory listings, not
  during them. A large source tree can block the server for a moment past the
  limit, and it cannot be cancelled while scanning.

## Verification

```bash
node --test test/mcp.server.test.js test/mcp.negative.test.js test/trace-characterization.test.js
mkdir -p /tmp/mcp-sdk && cp integration/mcp-sdk/package*.json /tmp/mcp-sdk/
npm ci --prefix /tmp/mcp-sdk --ignore-scripts
node integration/mcp-sdk-client.mjs --sdk-dir /tmp/mcp-sdk
```

The last three commands run the official `@modelcontextprotocol/sdk@1.32.2`
client, locked by `integration/mcp-sdk/package-lock.json`, as an independent
client. The `MCP SDK client` workflow (`.github/workflows/mcp-sdk-integration.yml`)
runs the same steps on every pull request with read-only permissions (Node 20
and 22; a locked SDK dependency requires Node 20), plus `npm run verify` on
Node 18, 20 and 22. The SDK is never a dependency of the published package.
