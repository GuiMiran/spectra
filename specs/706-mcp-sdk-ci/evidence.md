# Verification record — 706 independent MCP SDK client in CI

INV-SDD-001. Follow-up of change 704 (PR #66); closes 704's PENDING item "SDK client in CI". Stacked on `704-mcp-readonly`; must not merge before #66. **Reviewer status: PENDING — code-owner review required for `.github/` (invariant 8).**

## Spec Kit

`specify-cli` 1.5.1.dev0, same isolated staging clone as 704. Ran `create-new-feature.sh --json --allow-existing-branch --number 706 --short-name mcp-sdk-ci` and `setup-plan.sh --json`. `check-prerequisites.sh --json --require-tasks --include-tasks` (with `SPECIFY_FEATURE_DIRECTORY`) exited 0. The agent wrote spec, plan and tasks. Planning commit `921bb00` contains only planning Markdown.

## Requirement → task → file → test → result (local, Node v22.23.5)

| Req | Task | File | Evidence | Result |
| --- | --- | --- | --- | --- |
| FR-003 | T001 | `test/mcp-sdk-ci.test.js` | guard tests | RED 2/3 before the manifest and workflow existed (commit `test(706)`); GREEN 3/3 after |
| FR-001 | T002 | `integration/mcp-sdk/package.json`, `package-lock.json` | lockfile v3, 96 entries, every package has a sha512 integrity and an npm-registry URL; generated with `npm install --package-lock-only --ignore-scripts` | pass |
| FR-002 | T003 | `.github/workflows/mcp-sdk-integration.yml` | local dry run of the workflow steps with a temporary `RUNNER_TEMP`: `npm ci --ignore-scripts`, then the client → `"result": "PASS"`, SDK 1.32.2 | pass |
| FR-002 guard | T001 | — | hand-applied mutants: `contents: write`, unpinned `checkout@v4`, `npm install` without lockfile/scripts flag, `persist-credentials: true`, `pull_request_target` | 5/5 caught |
| FR-004 | T004 | guide, harness `MCP-001`, CHANGELOG | `npm run verify` | 229/229 pass |

## PENDING

- The new `MCP SDK client` job on the exact PR head: run ID recorded in the PR once it exists.
- The `Spectra Validator` workflow only triggers for PRs targeting `main`, so it will not run on this stacked PR. It will run once the PR is retargeted to `main` after #66.
- Node 18 is not covered; the job uses the runner's preinstalled Node, whose version is printed in the log.
- Code-owner review; merge order after #66. No merge, release or publish.

## Residual risk

The npm registry remains trusted for the locked tarballs. Integrity hashes detect tampering after locking, not a malicious 1.32.2 publish that already existed when the lock was made.
