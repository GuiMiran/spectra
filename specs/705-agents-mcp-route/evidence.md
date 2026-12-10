# Verification record — 705 AGENTS.md route for the MCP server

INV-SDD-001. Follow-up of change 704 (PR #66), governance gap recorded in `specs/704-mcp-readonly/evidence.md`. Stacked on `704-mcp-readonly`; must not merge before #66. **Reviewer status: PENDING — needs code-owner review (`AGENTS.md @GuiMiran`, invariant 8).**

## Spec Kit

`specify-cli` 1.5.1.dev0, same isolated staging clone as 704. Ran `create-new-feature.sh --json --allow-existing-branch --number 705 --short-name agents-mcp-route` and `setup-plan.sh --json`. `check-prerequisites.sh --json --require-tasks --include-tasks` passed (exit 0) with `SPECIFY_FEATURE_DIRECTORY` set to the 705 directory; my first attempt checked the wrong directory (706, from `.specify/feature.json`) and is not counted. The agent wrote spec, plan and tasks. Planning commit `7f259d9` contains only planning Markdown.

## Requirement → task → file → test → result (local, Node v22.23.5)

| Req | Task | File | Test | Result |
| --- | --- | --- | --- | --- |
| FR-003 | T001 | `test/repository-navigation.test.js` | new navigation assertion | RED before the AGENTS.md edit: "AGENTS.md must contain a task row for the read-only MCP server" |
| FR-001, FR-002 | T002 | `AGENTS.md` (+1 table row, +1 contract line) | same assertion | GREEN, 3/3 |
| FR-004, SC-001, SC-002 | T003 | — | `npm run verify` | passed, 227/227; the AGENTS.md diff is limited to the two lines |

## PENDING

- CI on the exact PR head: recorded in the PR after the runs exist.
- Code-owner review, and the merge order after #66.
