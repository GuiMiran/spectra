# Feature Specification: Independent MCP SDK client in CI

**Feature Branch**: `706-mcp-sdk-ci` (stacked on `704-mcp-readonly`, PR #66)

**Created**: 2026-12-10

**Status**: Draft

**Input**: "Run the independent MCP SDK client against the read-only server in CI with a lockfile-pinned SDK (follow-up of change 704)."

## Governing context

- Change 704 (#66) left PENDING: "SDK client in CI requires a workflow change, security-sensitive (invariant 8), separate PR" (`specs/704-mcp-readonly/evidence.md`, ADR-0026).
- `.github/` is code-owned (`/.github/ @GuiMiran`). `lib/` stays dependency-free (AGENTS.md directory contract); the SDK must not become a runtime or root-package dependency.
- The existing `SDD change` workflow pins `actions/checkout` by commit SHA with `persist-credentials: false` and `contents: read`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Every PR runs the independent client (Priority: P1)

A reviewer sees a CI job, bound to the PR head SHA, in which the official `@modelcontextprotocol/sdk` client discovers and calls all seven tools, and its negative calls are rejected.

**Independent Test**: The job runs on this PR's own head; its log shows `"result": "PASS"`.

**Acceptance Scenarios**:

1. **Given** a pull request, **When** CI runs, **Then** the job installs exactly the locked SDK with lifecycle scripts disabled and runs `integration/mcp-sdk-client.mjs`.
2. **Given** a regression in the server, **When** the client assertion fails, **Then** the job fails.

### User Story 2 - The workflow cannot widen authority (Priority: P1)

**Independent Test**: A repository test asserts read-only permissions, SHA-pinned actions, no persisted credentials, no secrets, `npm ci --ignore-scripts` from the committed lockfile, and lockfile/package consistency with the documented SDK version.

### Edge Cases

- A registry tarball that differs from the lockfile integrity → `npm ci` fails (npm behaviour; not re-tested here).
- The root `package.json` must not gain `dependencies` or `devDependencies`.

## Requirements *(mandatory)*

- **FR-001**: `integration/mcp-sdk/package.json` (private, exact `@modelcontextprotocol/sdk` 1.32.2) and `package-lock.json` (lockfileVersion 3, with integrity hashes).
- **FR-002**: `.github/workflows/mcp-sdk-integration.yml`: `on: pull_request` and `push` to main; `permissions: contents: read`; checkout pinned by SHA with `persist-credentials: false`; runs on `ubuntu-24.04` with a timeout; copies the manifest to `$RUNNER_TEMP`, runs `npm ci --ignore-scripts`, then runs the client. No secrets and no write tokens.
- **FR-003**: `test/mcp-sdk-ci.test.js` enforces FR-001/FR-002 and checks that the root package has no dependencies.
- **FR-004**: The guide, harness matrix `MCP-001` and CHANGELOG describe the CI job; 704's PENDING item is closed in this change's evidence.
- **FR-005** (F6, Node compatibility): A `Node compatibility` job runs `npm run verify` on Node 18, 20 and 22 with `actions/setup-node` pinned by SHA; the SDK client job runs on Node 20 and 22 because a locked SDK dependency (`@hono/node-server`) declares `node >=20`.
- **FR-006** (F5, revalidation): After rebasing on the hardened change 704 (on PR #63), the change passes #63's validator against its final base and records that base SHA.
- **FR-007** (boundary ownership): `.github/CODEOWNERS` assigns `/lib/mcp/` and `/lib/trace/` to the code owner, because they hold the MCP trust boundary and the shared trace engine.

## Success Criteria *(mandatory)*

- **SC-001**: The new job passes on the PR head SHA, and its run ID is recorded in the PR.
- **SC-002**: `npm run verify` passes, including FR-003.

## Assumptions

- The runner's preinstalled Node is used (no extra setup action to pin); the version is printed in the log.
- Merge order: after #66.
