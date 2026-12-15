# Feature Specification: SPECTRA MCP Server — read-only MVP

**Feature Branch**: `704-mcp-readonly`

**Created**: 2026-12-10

**Status**: Draft

**Input**: User description: "Implement GitHub issue GuiMiran/spectra#65 — SPECTRA MCP Server Read-Only MVP (parent initiative #64). Reuse the core trace engine, extract read-only trace computation preserving CLI behaviour, strict permission boundaries, independent tests and negative controls, traceability/CHANGELOG/evidence, draft PR with SHA-bound CI evidence. No auto-merge, no publish. Unmet acceptance criteria stay PENDING."

## Governing context

- Baseline revision: `740ddfa775c168cab18af1865b3862175ad3b352` (main).
- Rules loaded: `AGENTS.md` invariants 1–8 and INV-SDD-001 (`docs/sdd-change-policy.md`); `CLAUDE.md`; `layers/12-trace.md`; ADR-0002 (evidence and read-only planning); ADR-0024 (trace source roots); `docs/guides/agent-visibility.md` (states no MCP server exists).
- Issue acceptance IDs MCP-AC-01..07 (#65) map to FR-001..FR-012 below.
- Related governance: #62 (change 703, enforcement) is open and not implemented; the current INV-SDD-001 CI check is structural only.
- Verified code facts: `bin/spectra.js` `cmdTrace()` computes the matrix and then calls `fs.writeFileSync(.spectra/12-trace.md)`; `cmdVerify()` evaluates recorded evidence via `lib/verification` and never executes commands.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Agent discovers and queries Spectra over MCP (Priority: P1)

A coding agent with MCP support starts `spectra mcp --root <project>` over stdio, initializes, lists typed tools and asks for specs, invariants, forward/reverse trace and gaps of that project.

**Why this priority**: It is the interoperability the initiative needs; without it nothing else is reachable.

**Independent Test**: An MCP client that was not written for this repository (the official TypeScript SDK client) connects over stdio, lists tools and calls each one against a fixture project.

**Acceptance Scenarios**:

1. **Given** a fixture project with layers and `@spectra` tags, **When** a client initializes and lists tools, **Then** it receives the seven read-only tools with JSON input schemas.
2. **Given** the same fixture, **When** the client calls forward trace, reverse trace and gaps, **Then** statuses, artifacts, orphans and gap severities equal those `spectra trace` writes for the same project.

---

### User Story 2 - Containment and read-only guarantees (Priority: P1)

A maintainer exposes a project to an agent and needs assurance the server cannot read outside the project, write anything, run commands, reach the network or reveal environment secrets.

**Why this priority**: The trust boundary is the precondition for opting in.

**Independent Test**: Negative tests with traversal, absolute paths, symlinks out of root, oversized input/output and unknown arguments; before/after hash inventory of the fixture; static denial of write, process, network and environment APIs in the adapter.

**Acceptance Scenarios**:

1. **Given** an evidence path `../x.json`, `/etc/passwd` or a symlink resolving outside root, **When** a tool is called, **Then** it returns a tool error and reads nothing outside root.
2. **Given** any sequence of tool calls, **When** they complete, **Then** every file hash and the file inventory of the project are unchanged.

---

### User Story 3 - Honest evidence semantics (Priority: P2)

An agent asks whether acceptance criteria are verified. The server reports declared links, recorded results and provenance separately and never claims behavioural assurance it cannot observe.

**Why this priority**: Prevents the adapter from manufacturing false PASS signals.

**Independent Test**: Fixtures with missing, malformed, failed, skipped, partial-scope, matching-commit, mismatched-commit and no-commit evidence.

**Acceptance Scenarios**:

1. **Given** complete passed recorded evidence whose `run.commit` equals the caller's expected commit, **When** verification is requested, **Then** recorded is PASS, provenance MATCHED, independent execution NOT_PERFORMED and assurance PENDING.
2. **Given** a mismatched commit, missing/invalid evidence, or a failed/skipped/missing ID, **When** verification is requested, **Then** assurance is FAIL; with no expected commit or no recorded commit, provenance is PENDING.

---

### User Story 4 - CLI unchanged (Priority: P1)

Existing users run `spectra trace` and `spectra verify` and observe identical output and persistence.

**Independent Test**: Characterization test captured on the baseline before extraction: the generated `.spectra/12-trace.md` (date normalized), console summary and `verify --json` report are byte-equal after extraction.

### Edge Cases

- No `.spectra/` directory, or `.spectra` itself a symlink outside root → tool error, no read outside.
- Invalid `trace.config.json` → same `SourceRootsError` message as CLI, returned as tool error.
- Request line above the input limit, non-JSON, wrong JSON-RPC version, unknown method, unknown tool, extra properties → JSON-RPC / tool errors; server keeps serving.
- Response above the output limit → tool error stating the limit, not truncated data.
- Notifications (no `id`) receive no response; unsupported protocol version → server answers with its latest supported version per MCP negotiation.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** (MCP-AC-01): Opt-in local stdio MCP server started by `spectra mcp --root <dir>`; JSON-RPC 2.0 newline-delimited; supports `initialize`, `notifications/initialized`, `ping`, `tools/list`, `tools/call`; declares only the `tools` capability.
- **FR-002** (MCP-AC-01): Tools `spectra_spec`, `spectra_invariants`, `spectra_trace_forward`, `spectra_trace_reverse`, `spectra_gaps`, `spectra_evidence`, `spectra_verify_recorded`, each with a JSON Schema input (`additionalProperties: false`) and JSON results.
- **FR-003** (MCP-AC-02): `--root` is mandatory and must be an existing directory; all reads are confined to its real path: `.spectra/` and each layer, config, trace and evidence file must resolve inside root; relative path inputs only; `..`, absolute paths, NUL bytes and symlink escapes rejected.
- **FR-004** (MCP-AC-02): Bounded input (request line ≤ 1 MiB, evidence file ≤ 1 MiB, string/array argument limits) and output (serialized tool result ≤ 512 KiB); exceeding a limit is an explicit error.
- **FR-005** (MCP-AC-02/07): The server never reads `process.env`, never lists environment or credentials, and returns no host paths outside root (paths are root-relative).
- **FR-006** (MCP-AC-03): No writes, shell, child processes, network sockets, worker threads or dynamic code in the adapter; verified by static negative control and runtime before/after hash inventory.
- **FR-007** (MCP-AC-04): Trace computation is extracted into `lib/trace/` as a pure read-only function plus a pure Markdown renderer; `spectra trace` uses them and keeps persistence and output byte-identical; MCP uses the same function without persisting.
- **FR-008** (MCP-AC-05): Recorded-evidence verification reuses `lib/verification` and a shared report builder also used by `spectra verify`; no parallel policy.
- **FR-009** (MCP-AC-05): Evidence responses separate `declared` (trace links), `recorded` (PASS/FAIL from the canonical predicate), `provenance` (MATCHED/MISMATCHED/PENDING against a caller-supplied 40-hex `expectedCommit` and the document's `run.commit`) and `independentExecution` (always NOT_PERFORMED). `assurance` is FAIL on any recorded failure or mismatch, otherwise PENDING; the MVP never returns assurance PASS.
- **FR-010** (MCP-AC-07): Spec and evidence content is returned as data; nothing in project files changes server behaviour or permissions.
- **FR-011** (MCP-AC-06): Documentation of installation, configuration and capability boundaries without claiming a released version; ADR records SDK/protocol/Node decisions.
- **FR-012** (MCP-AC-06): Independent client integration, positive and negative tests, `npm run verify` and INV-SDD-001 check run against the exact PR head; results recorded in `evidence.md`; anything not executed stays PENDING.

### Hardening requirements (independent review, 2026-12-10)

Each finding was reproduced on head `66e3dd6` before planning (record: `evidence.md`).

- **FR-013** (P0, governance): The change is rebuilt on PR #63 (change 703) and passes its INV-SDD-001 validator; the MCP decision is renumbered ADR-0027 because #63 owns ADR-0026, and a test rejects duplicate ADR numbers.
- **FR-014** (P0, evidence access): Evidence tools read only files the operator authorizes at startup with repeatable `--evidence <relative path>` (default `.spectra/evidence.json`); any other `path` argument is rejected before the file is opened.
- **FR-015** (P0, no content leakage): MCP evidence and verification output never echoes file bytes: parser and validation messages are replaced by fixed text per error code, `run.commit` is returned only when it is 7–40 lowercase hex, and returned result strings are format-checked and length-bounded.
- **FR-016** (P1, bounded scanning): MCP trace tools scan sources with limits on directory entries visited, source files, bytes per file, total bytes and elapsed time, and fail with an explicit limit error; `spectra trace` keeps its unbounded behaviour and byte-identical goldens.
- **FR-017** (P1, lifecycle): Only `initialize` and `ping` are accepted before a successful `initialize`; `notifications/initialized` is honoured only after it; tools require both; a second `initialize` is rejected.
- **FR-018** (P1, stacked revalidation): Each PR is validated with #63's validator against its final target base (`main` plus its predecessors), and its evidence names that base SHA.
- **FR-019** (P2, Node compatibility): Runtime modules use only APIs available in Node 18; `npm run verify` runs on Node 18, 20 and 22 in CI (matrix delivered by change 706) and the observed results are recorded.

- **FR-020** (residual risks, readiness review 2026-12-10): ADR-0027 and the MCP guide register two accepted-pending risks with their reproduction and mitigations: R1, test names from authorized evidence are returned verbatim up to 200 characters and may contain sensitive text; R2, the scan deadline is cooperative, checked only between directory listings and files, and a running scan blocks the server until it ends. Acceptance is a maintainer decision.
- **FR-021** (P1, review fix, backpressure): When stdout reports backpressure, the server stops dispatching requests, pauses input and resumes after `drain`; pending requests are answered in order.
- **FR-022** (P1, review fix, content-free trace configuration errors): Trace-configuration errors at the MCP boundary are a fixed message that quotes no path, key or file content; `spectra trace` keeps its diagnostics.
- **FR-023** (P2, review fix, reverse-trace paths): `spectra_trace_reverse` filters on the normalized root-relative path, so `./a/b`, `a//b` and `a/./b` match `a/b`.
- **FR-024** (P2, review fix, result limit): The 512 KiB limit applies to the serialized tool result, which carries the payload as text and as `structuredContent`.
- **FR-025** (P2, portability): Preserve the bytes of versioned text fixtures on Windows, emit portable relative trace paths, and run the Windows-compatible verification suite with isolated Git configuration.

### Key Entities

- **Trace model**: definitions (id, type, description, layer, priority), artifact links, acceptance links, orphans, severities, metrics, iteration comparison with the previous persisted trace.
- **Verification report**: the existing `spectra verify --json` report plus MCP-only provenance and assurance classification.

## Success Criteria *(mandatory)*

- **SC-001**: The official MCP SDK client lists 7 tools and successfully calls all 7 on the fixture.
- **SC-002**: 100% of negative containment and limit cases return errors; 0 bytes changed in the fixture inventory after all calls.
- **SC-003**: CLI characterization outputs are identical before and after extraction.
- **SC-004**: No evidence fixture yields assurance PASS.
- **SC-005**: `npm run verify` passes locally and in CI on the exact PR head SHA.

## Assumptions

- Clarified with the maintainer (2026-12-10): `lib/` stays dependency-free; the official `@modelcontextprotocol/sdk` (pinned 1.32.2) is used only as an out-of-tree independent test client, not as a runtime or committed dependency.
- Stdio transport only; no HTTP/SSE, resources, prompts, sampling or roots in the MVP.
- Wiring the SDK integration into CI requires a workflow change, which is security-sensitive (invariant 8) and deferred to a separate PR; until then that CI evidence is PENDING.
- No npm release, registry listing or deployment is part of this change.
