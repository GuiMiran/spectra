# Feature Specification: AGENTS.md route for the read-only MCP server

**Feature Branch**: `705-agents-mcp-route` (stacked on `704-mcp-readonly`, PR #66)

**Created**: 2026-12-10

**Status**: Draft

**Input**: "Add AGENTS.md task route for the read-only MCP server (governance follow-up of change 704)."

## Governing context

- Change 704 added `lib/mcp/`, the MCP ADR (renumbered ADR-0027 after PR #63 took ADR-0026) and `docs/guides/mcp-server.md`. It deliberately did not edit `AGENTS.md`.
- Conflict recorded in `specs/704-mcp-readonly/evidence.md`: invariant 5 asks for navigation updates in the same change, while invariant 8 and `CLAUDE.md` require agent-instruction edits in their own PR with code-owner review (`AGENTS.md @GuiMiran` in CODEOWNERS).
- This change is that separate PR. It is security-sensitive.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Agents find the owner of the MCP server (Priority: P1)

An agent asked to change the MCP server reads the `AGENTS.md` task table and finds the ADR, guide, owning directory and verification commands.

**Independent Test**: `test/repository-navigation.test.js` (or an added assertion) checks that the row exists and that every path it names exists.

**Acceptance Scenarios**:

1. **Given** `AGENTS.md`, **When** an agent looks for the MCP server, **Then** one row names ADR-0027, `docs/guides/mcp-server.md`, `lib/mcp/` and `npm run verify`.
2. **Given** the row, **When** its paths are resolved, **Then** they all exist.

### Edge Cases

- The row must not grant permissions or describe new agent behaviour; it is navigation only.
- The `lib/` directory contract line mentions owners; add `lib/mcp/` ownership there too.

## Requirements *(mandatory)*

- **FR-001**: Add one task-table row for changing the read-only MCP server.
- **FR-002**: Add `lib/mcp/` and `lib/trace/` ownership to the `lib/` directory contract.
- **FR-003**: An automated test fails if the row disappears or names a missing path.
- **FR-004**: No other agent instruction, hook, skill or `.claude/` file changes.
- **FR-005**: After rebasing on the hardened change 704 (itself on PR #63), the route names `docs/architecture/decisions/0027-read-only-mcp-server.md`, and the change passes #63's validator against its final base.

## Success Criteria *(mandatory)*

- **SC-001**: `npm run verify` passes, including the new navigation assertion.
- **SC-002**: The diff to `AGENTS.md` is limited to the row and the directory-contract line.

## Assumptions

- Merge order: after #66. This branch is stacked on it and must not merge first.
- Code-owner review is required; the agent does not self-approve.
