# Tasks: Independent MCP SDK client in CI

- [x] T001 [US2] `test/mcp-sdk-ci.test.js`: guard checks for the workflow and manifest; RED before they exist (FR-003).
- [x] T002 [US1] `integration/mcp-sdk/package.json` and `package-lock.json` generated with `npm install --package-lock-only` for the exact 1.32.2 (FR-001).
- [x] T003 [US1] `.github/workflows/mcp-sdk-integration.yml` (FR-002); local dry run of its commands against a temporary prefix.
- [x] T004 Guide, harness `MCP-001` verify entry, CHANGELOG (FR-004).
- [x] T005 `npm run verify`, INV-SDD-001 check against `704-mcp-readonly`; `evidence.md`; draft PR; record the new job's run ID on the exact head (SC-001, SC-002).

- [x] T006 RED in `test/mcp-sdk-ci.test.js` for the Node matrix, setup-node pin and CODEOWNERS entries (FR-005, FR-007)
- [x] T007 GREEN: `.github/workflows/mcp-sdk-integration.yml` matrix jobs; `.github/CODEOWNERS` `/lib/mcp/` and `/lib/trace/` (FR-005, FR-007)
- [ ] T008 Rebase on the hardened 704; validate with #63's validator; evidence rewrite; record the CI matrix results bound to the pushed head (FR-006, FR-005)

## Consistency analysis (speckit-analyze, agent-performed)

- FR-001 → T002; FR-002 → T003; FR-003 → T001; FR-004 → T004; SC-001/SC-002 → T005.
- No edits to existing workflows or `.claude/`.
- Residual risk: the npm registry stays a trusted source for the locked tarballs; the integrity hashes catch tampering after locking, not a compromised publish before 1.32.2 was locked.
