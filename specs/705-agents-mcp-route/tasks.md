# Tasks: AGENTS.md route for the read-only MCP server

- [ ] T001 [US1] Add a failing assertion to `test/repository-navigation.test.js`: an `AGENTS.md` row mentions the MCP ADR, and every backticked path in that row exists. Record RED (FR-003).
- [ ] T002 [US1] Add the row and the `lib/` contract line to `AGENTS.md`; T001 turns GREEN (FR-001, FR-002).
- [ ] T003 Run `npm run verify` and the INV-SDD-001 check against base `704-mcp-readonly`; write `evidence.md`; open a draft PR based on `704-mcp-readonly` (FR-004, SC-001, SC-002).

- [ ] T004 Rebase on the hardened 704; RED observed (row names a missing ADR file); GREEN: `AGENTS.md` row and `test/repository-navigation.test.js` lookup use `0027-read-only-mcp-server.md`; validate with #63's validator (FR-005).

## Consistency analysis (speckit-analyze, agent-performed)

- FR-001 → T002; FR-002 → T002; FR-003 → T001; FR-004 → T003 diff review.
- Out of scope: `.claude/`, CLAUDE.md, skills, hooks, workflows.
- Risk: merging before #66 would point at missing paths. The stacked base and the new test prevent a silent break.
