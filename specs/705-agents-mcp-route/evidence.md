# Verification record — 705 AGENTS.md route for the MCP server

INV-SDD-001 as enforced by PR #63. Follow-up of change 704 (PR #66), which resolves the navigation gap 704 recorded. Stacked on the hardened 704, which is itself on #63 (`0356e268f1e04fbb4c26b405114eb4a93b39e041`). Merge order: #63, then #66, then this PR. Its final target base is `main`.

**Reviewer status: PENDING.** Code-owner review is required (`AGENTS.md @GuiMiran`, invariant 8). No independent review is claimed.

## Trace

| Requirement | Invariant | Task | Implementation | Test | Evidence | Result |
| --- | --- | --- | --- | --- | --- | --- |
| FR-001 | INV-SDD-001 | T002 | `AGENTS.md` | test/repository-navigation.test.js::AGENTS.md routes MCP server changes to existing owners and evidence | spectra-validate.yml | CI |
| FR-002 | INV-SDD-001 | T002 | `AGENTS.md` | test/repository-navigation.test.js::AGENTS.md routes MCP server changes to existing owners and evidence | spectra-validate.yml | CI |
| FR-003 | INV-SDD-001 | T001 | `AGENTS.md` | test/repository-navigation.test.js::AGENTS.md routes MCP server changes to existing owners and evidence<br>test/repository-navigation.test.js::agent navigation contract exposes all architectural entry points | spectra-validate.yml | CI |
| FR-004 | INV-SDD-001 | T003 | - | - | - | PENDING: diff scope is checked by code-owner review, not by a test |
| FR-005 | INV-SDD-001 | T004 | `AGENTS.md` | test/repository-navigation.test.js::AGENTS.md routes MCP server changes to existing owners and evidence<br>test/repository-navigation.test.js::architecture decision records have unique numbers | spectra-validate.yml | CI |

The CI rows are judged by `INV-SDD-001 trusted` once this PR targets `main` after #63 and #66. Until then the `Spectra Validator` and `SDD change` workflows do not run for this stacked PR, and only the local results below exist.

## Governance changes

- `AGENTS.md`:
  - one task-table row, "Change the read-only MCP server";
  - one `lib/` directory-contract line (`lib/trace/`, `lib/mcp/`).

  Both are navigation only, with no new permissions or behaviour.

## RED / GREEN

- Original RED, `9f50d85` before the rebase: the navigation assertion failed with "AGENTS.md must contain a task row for the read-only MCP server". The row was added in the next commit (GREEN).
- Revalidation (FR-005): after rebasing on the hardened 704, the route named `0026-read-only-mcp-server.md`, which no longer exists.
  - Correction to my own record: the first failure I observed after the rebase was a syntax error. My conflict resolution in `test/repository-navigation.test.js` had dropped a closing `});`; `97709cb` restores it.
  - With the syntax fixed and the old 0026 route restored on purpose, the MCP route test fails (`not ok 4`).
  - With the 0027 route (`bfa1cd4`), it passes 4/4.

## Local verification (Node v22.23.5; diagnostic, not CI)

- `npm run verify` and `python3 -I .github/sdd/check_change.py <704-hardened head> HEAD`: results recorded in the PR for the pushed heads.

## Spec Kit

`specify-cli` 1.5.1.dev0, same isolated staging clone. `check-prerequisites --require-tasks --include-tasks` passed with `SPECIFY_FEATURE_DIRECTORY` set to this change. The planning commit contains only planning Markdown, and the revalidation amendment was committed before the fix.

## Integration on main (2026-12-10)

- #63 merged as `7cba90a` (merge commit), and the ruleset `INV-SDD-001 main` is active.
- Rebased onto #66's new head `9562e27` (itself on `main` `7cba90a`). #63's validator, run locally against that head, passes for this change.
- Merge order: #69 (eligible reviewer), then #66, then #67, then #68.
- Blockers, recorded on #66:
  - `INV-SDD-001 trusted` fails to start (`startup_failure`);
  - the live ruleset has 7 bypass actors.
