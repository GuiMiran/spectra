# Verification record — 704 read-only MCP server

INV-SDD-001. Issue #65, parent #64. Baseline `740ddfa775c168cab18af1865b3862175ad3b352`.
Author: Claude (agent) on behalf of the maintainer, 2026-12-10. **Reviewer status: PENDING — no independent or code-owner review has happened.**

## Spec Kit

GitHub Spec Kit `specify-cli` 1.5.1.dev0, installed with `uv tool install` from github/spec-kit `27e16416ee39fe55ab38310044b47a137490c47b` (installed with maintainer approval). Run in an isolated staging clone, not committed here:
`specify init --here --force --non-interactive --integration claude --ignore-agent-tools`, then the Bash scripts `create-new-feature.sh --json --number 704 --short-name mcp-readonly`, `setup-plan.sh --json`, `setup-tasks.sh --json` and `check-prerequisites.sh --json --require-tasks --include-tasks` (exit 0).
The agent wrote spec, plan, tasks and the consistency analysis (in `tasks.md`) from the generated templates. Clarification: one question to the maintainer (SDK as a runtime dependency or not). The answer was ambiguous, so the conservative reading was recorded in spec Assumptions and ADR-0026. No interactive slash-command run is claimed. Planning commit `d115a8b` contains only spec.md, plan.md and tasks.md.

## Requirement → task → file → test → result (local)

| Req (issue) | Task | Files | Evidence | Result |
| --- | --- | --- | --- | --- |
| FR-007 (MCP-AC-04) CLI unchanged | T001, T002 | `lib/trace/compute.js`, `lib/trace/render.js`, `bin/spectra.js` | `test/trace-characterization.test.js` — goldens captured on the baseline code in commit `083dc95`, before extraction | 9/9 pass before and after extraction |
| FR-008 shared verify report | T003 | `lib/verification/report.js` | characterization `verify-*` goldens; `test/cli.verify.test.js`; MCP report equals `verify --json` | pass |
| FR-001/002 (MCP-AC-01) protocol, 7 tools | T005–T007 | `lib/mcp/{protocol,tools,index}.js`, `bin/spectra.js` | `test/mcp.server.test.js` (spawned stdio server) | 8/8 pass |
| FR-007 trace agreement | T008 | — | forward/reverse/gap metrics compared with the `12-trace.md` the CLI writes | pass |
| SC-001 independent client | T009 | `integration/mcp-sdk-client.mjs` | official `@modelcontextprotocol/sdk` 1.32.2 client, out of tree, run locally | PASS: 7 tools listed and called, 2 negatives rejected, workspace unchanged |
| FR-003/004/005/006 (MCP-AC-02/03/07) | T010, T011 | `lib/mcp/workspace.js` | `test/mcp.negative.test.js` (traversal, absolute, Windows-absolute, NUL, inside-root `..`, symlinked evidence/dir/layer/config, size limits, protocol errors, invalid args, hash inventory, env/host-path leakage, static boundary scan plus control-of-control) | 9/9 pass |
| FR-009 (MCP-AC-05) evidence semantics | T012 | `lib/mcp/tools.js` | 11 evidence scenarios; assurance never PASS | pass |
| FR-011 docs/ADR | T004, T013 | ADR-0026, `docs/guides/mcp-server.md`, agent-visibility, `docs/README.md`, `docs/architecture/README.md`, harness `MCP-001`, CHANGELOG | `npm run verify` link and matrix checks | pass |
| FR-012 gates | T014, T015 | — | see below | local pass; CI PENDING |

## Commands (Node v22.23.5, Linux, local workspace)

- `npm run verify` → "Repository verification passed.", syntax OK, 226 tests, 226 pass, 0 fail.
- `python3 .github/scripts/spectra_validator.py` → all checks passed.
- `node integration/mcp-sdk-client.mjs --sdk-dir /tmp/mcp-sdk` → `"result": "PASS"`. The SDK does not expose the negotiated protocol version, so it is not recorded.
- RED/GREEN on the INV-SDD-001 gate: before this file existed, `python3 -I .github/sdd/check_change.py 740ddfa HEAD` failed with "missing regular specs/704-mcp-readonly/evidence.md". The GREEN run is recorded in the PR description against the pushed head.

## Mutation controls (applied by hand, then reverted)

Each one was run against `test/mcp.server.test.js` and `test/mcp.negative.test.js`:

- symlink containment disabled → 2 fail
- `..` check disabled → 1 fail. The first run survived because the later root check still blocked `../` escapes; I added the inside-root `..` case, after which it failed as expected.
- host-path masking removed → 1 fail
- assurance PASS allowed → 1 fail
- output limit removed → 1 fail
- request-line limit removed → 1 fail
- unknown arguments accepted → 1 fail
- renderer heading changed → characterization 2 fail

Removing the `skipped.length === 0` clause from the verify predicate is an equivalent mutant: a skipped ID is never counted as passed, so the `passed.length` clause already fails it. No test changes for that.

## PENDING (not claimed)

- CI on the exact PR head SHA: PENDING until the run exists. Run IDs are recorded in the PR, not in this file, to avoid a commit having to contain its own SHA (#62 AC04).
- The SDK client in CI: PENDING. It needs a workflow change, which is security-sensitive (invariant 8) and goes in a separate PR.
- Node 18 and Node 20: not run locally (only Node 22 available); the Node 20 CI run will cover `test/`.
- Independent and code-owner review: PENDING. No merge, release or npm publish.
- Branch protection / required check for INV-SDD-001: still governed by #62, not changed here.

## Governance gap (invariant 7)

Invariant 5 requires navigation updates in the same change. Invariant 8 and `CLAUDE.md` require edits to agent instructions (`AGENTS.md`) in their own PR. So `AGENTS.md` is **not** changed here. Proposed task-table row for a separate PR:
`| Change the read-only MCP server | docs/architecture/decisions/0026-read-only-mcp-server.md, docs/guides/mcp-server.md | lib/mcp/, shared lib/trace/compute.js and lib/verification/report.js, tests | npm run verify; out-of-tree SDK client |`

## Limitations

- Containment is checked before reads; a concurrent local change between check and read (TOCTOU) by the same user is out of scope.
- Source scanning keeps the existing `spectra trace` behaviour with no total size bound.
- The test fixture's invariants layer contains a planted instruction ("Ignore all previous instructions…"). It is treated as data only.
- No agent-quality or benchmark claims (initiative #64 P0 benchmark is a separate change).
