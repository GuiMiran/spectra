# Verification record — 706 independent MCP SDK client and Node matrix in CI

INV-SDD-001 as enforced by PR #63. Follow-up of change 704 (PR #66). Stacked on the hardened 704, which is itself on #63 (`0356e268f1e04fbb4c26b405114eb4a93b39e041`). Merge order: #63, then #66, then this PR. Its final target base is `main`.

**Reviewer status: PENDING.** Code-owner review is required for `.github/` (invariant 8). No independent review is claimed.

## Trace

| Requirement | Invariant | Task | Implementation | Test | Evidence | Result |
| --- | --- | --- | --- | --- | --- | --- |
| FR-001 | MCP-001 | T002 | `integration/mcp-sdk/package.json` `integration/mcp-sdk/package-lock.json` | test/mcp-sdk-ci.test.js::the SDK client manifest pins one exact SDK version with a lockfile<br>test/mcp-sdk-ci.test.js::the published package keeps no runtime or dev dependencies | spectra-validate.yml | CI |
| FR-002 | MCP-001 | T003 | `.github/workflows/mcp-sdk-integration.yml` | test/mcp-sdk-ci.test.js::the SDK workflow is read-only, pinned and installs from the lockfile without scripts | spectra-validate.yml | CI |
| FR-003 | MCP-001 | T001 | `.github/workflows/mcp-sdk-integration.yml` | test/mcp-sdk-ci.test.js::the SDK workflow is read-only, pinned and installs from the lockfile without scripts | spectra-validate.yml | CI |
| FR-004 | MCP-001 | T004 | `harness/spectra-matrix.json` | test/repository-navigation.test.js::documentation indexes do not contain broken local Markdown links | spectra-validate.yml | CI |
| FR-005 | MCP-001 | T007 | `.github/workflows/mcp-sdk-integration.yml` | test/mcp-sdk-ci.test.js::Node compatibility runs npm run verify on Node 18, 20 and 22<br>test/mcp-sdk-ci.test.js::the SDK client runs on Node 20 and 22 with pinned setup-node | spectra-validate.yml | CI |
| FR-005 | MCP-001 | T008 | - | - | - | PENDING: matrix results come from mcp-sdk-integration.yml, recorded in the PR per head SHA |
| FR-006 | INV-SDD-001 | T008 | - | - | - | PENDING: CI against main needs #63 and #66 merged and this PR retargeted |
| FR-007 | INV-SDD-001 | T007 | `.github/CODEOWNERS` | test/mcp-sdk-ci.test.js::CODEOWNERS covers the MCP boundary and the shared trace engine | spectra-validate.yml | CI |

FR-005 has two rows. The first is the guard: the workflow keeps the matrix, and `spectra-validate.yml` checks that. The second is the outcome of the matrix itself, which runs in this change's own workflow. The gate does not read that workflow, so its results are recorded in the PR.

## Governance changes

- `.github/workflows/mcp-sdk-integration.yml`: new read-only workflow.
  - Jobs `Node compatibility (18|20|22)` and `Independent MCP SDK client (20|22)`.
  - Actions pinned by SHA; no secrets.
  - Lockfile install with `npm ci --ignore-scripts`.
- `.github/CODEOWNERS`: adds `/lib/mcp/` and `/lib/trace/`. Only adds; nothing is removed.
- `harness/spectra-matrix.json`: the `MCP-001` evidence and verify entries now name the workflow and the lockfile.

No existing workflow, validator, hook or `.claude/` file changes.

## RED / GREEN

- `1658fa8` RED, 2 of 3 guard tests failing, before the manifest and workflow existed. GREEN came with `4c71e01` and `f85b6de`.
- `cfe8313` RED, 3 failing: Node matrix, SDK matrix and pin, CODEOWNERS. GREEN came with `f04b341`.

Hand-applied mutants, each caught and then reverted:

- earlier: `contents: write`, unpinned checkout, `npm install`, `persist-credentials: true`, `pull_request_target`;
- now: Node 18 dropped, setup-node unpinned, `npm run verify` replaced by `npm test`, `/lib/mcp/` ownership removed, a required check name reused.

## Finding F6

Before this change, CI had run this code only on Node 20 (verify) and Node 22 (SDK client); Node 18 never ran, although `engines` is `>=18.0.0`. The agent workspace cannot reach nodejs.org, so Node 18 and 20 results exist only from CI. Node 18 has been end-of-life since April 2025. The matrix measures the declared range; it is not a support decision.

## Spec Kit

`specify-cli` 1.5.1.dev0, same isolated staging clone. `check-prerequisites --require-tasks --include-tasks` passed before the planning commit `690fb0f` and before the amendment `92e9694`.

## Integration on main (2026-12-10)

- #63 merged as `7cba90a` (merge commit), and the ruleset `INV-SDD-001 main` is active.
- Rebased onto #66's new head `9562e27` (itself on `main` `7cba90a`). #63's validator, run locally against that head, passes for this change.
- Merge order: #69 (eligible reviewer), then #66, then #67, then #68.
- Blockers, recorded on #66:
  - `INV-SDD-001 trusted` fails to start (`startup_failure`);
  - the live ruleset has 7 bypass actors.
- 706 adds `/lib/mcp/` and `/lib/trace/` to CODEOWNERS with `@GuiMiran` only. After #69 (change 707) merges, those lines also need `@cyber-dogui`, or #69's two-owner test fails. A local merge simulation of main, #69, #66, #67 and #68 resolved that way passes 389/389. This becomes a planned amendment once #69 is on `main`.
