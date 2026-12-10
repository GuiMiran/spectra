# Implementation Plan: AGENTS.md route for the read-only MCP server

**Branch**: `705-agents-mcp-route` | **Date**: 2026-12-10 | **Spec**: [spec.md](spec.md)

## Summary

Add one navigation row and extend the `lib/` directory-contract line in `AGENTS.md`. Add a test in `test/repository-navigation.test.js` that finds the row and checks that every backticked path in it exists.

## Technical Context

Markdown and a Node `node:test` assertion. No runtime code or dependencies.

## Constitution Check

- Invariant 5: closes the navigation gap left by 704.
- Invariant 8: this PR changes only `AGENTS.md` (agent instructions) and a test. It is shown separately and needs code-owner review.
- Invariants 1, 2, 3, 6: not affected.

## Design

Row: `| Change the read-only MCP server | docs/architecture/decisions/0026-read-only-mcp-server.md, docs/guides/mcp-server.md | lib/mcp/; shared lib/trace/compute.js and lib/verification/report.js; tests | npm run verify; out-of-tree SDK client (docs/guides/mcp-server.md) |`, with each path in backticks, placed after the read-only agent planning row.

Directory contract: append "`lib/trace/` owns trace computation; `lib/mcp/` owns the opt-in read-only MCP adapter."

## Project Structure

```text
AGENTS.md
test/repository-navigation.test.js
specs/705-agents-mcp-route/{spec,plan,tasks,evidence}.md
```

## Complexity Tracking

None.
