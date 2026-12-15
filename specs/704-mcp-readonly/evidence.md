# Verification record — 704 read-only MCP server

INV-SDD-001 as enforced by PR #63 (change 703). Issue #65, parent #64.
## Complementary CI evidence from change 706

[PR #68](https://github.com/GuiMiran/spectra/pull/68) ran [MCP SDK client workflow 48578828283](https://github.com/GuiMiran/spectra/actions/runs/48578828283) at `958c13cf1c4b234a87e18c43de4343057ed8c153`. All five jobs passed:

- FR-012: independent, lockfile-pinned SDK client on [Node 20](https://github.com/GuiMiran/spectra/actions/runs/48578828283/job/149266597375) and [Node 22](https://github.com/GuiMiran/spectra/actions/runs/48578828283/job/149266596623).
- FR-019: repository verification and tests on [Node 18](https://github.com/GuiMiran/spectra/actions/runs/48578828283/job/149266597050), [Node 20](https://github.com/GuiMiran/spectra/actions/runs/48578828283/job/149266597380) and [Node 22](https://github.com/GuiMiran/spectra/actions/runs/48578828283/job/149266597475).

The tested 706 head diverges from PR #66 at `f213717` and lacks six commits from that revision. Rerun 706 with the updated #66 revision integrated for current-head results. These jobs ran in a separate workflow; the trusted gate still requires `spectra-validate.yml` evidence for the exact head, so FR-012 and FR-019 stay pending in its trace table.

Base: `main` at `7cba90a0b26ebdee3e992a6a929b41cfec2df25f`. That is the merge commit of PR #63 (change 703), with parents `740ddfa` and `5f5a9bb`. This change was rebased onto it on 2026-12-10. Earlier SHAs quoted below come from before the rebase; the change content is unchanged.

**Reviewer status: PENDING.** No independent or code-owner review has happened, and none is claimed. The author is an agent working on behalf of the maintainer.

## Trace

| Requirement | Invariant | Task | Implementation | Test | Evidence | Result |
| --- | --- | --- | --- | --- | --- | --- |
| FR-001 | MCP-001 | T005 | `lib/mcp/protocol.js` `lib/mcp/index.js` `bin/spectra.js` | test/mcp.server.test.js::initialize negotiates the protocol and declares only tools<br>test/mcp.server.test.js::notifications get no response and the stream stays in order | spectra-validate.yml | CI |
| FR-002 | MCP-001 | T006 | `lib/mcp/tools.js` | test/mcp.server.test.js::tools/list exposes the seven read-only tools with strict schemas<br>test/mcp.negative.test.js::malformed protocol input and invalid arguments are rejected | spectra-validate.yml | CI |
| FR-003 | MCP-001 | T010 | `lib/mcp/workspace.js` | test/mcp.negative.test.js::path arguments cannot leave the workspace root<br>test/mcp.negative.test.js::symlinked .spectra directories or layers outside the root are refused<br>test/mcp.negative.test.js::the workspace root is mandatory and must be an existing directory | spectra-validate.yml | CI |
| FR-004 | MCP-001 | T011 | `lib/mcp/protocol.js` `lib/mcp/tools.js` `lib/mcp/workspace.js` | test/mcp.negative.test.js::size limits are enforced as explicit errors | spectra-validate.yml | CI |
| FR-005 | MCP-001 | T011 | `lib/mcp/tools.js` | test/mcp.negative.test.js::no tool call changes the workspace, and host paths and environment never leak | spectra-validate.yml | CI |
| FR-006 | MCP-001 | T011 | `lib/mcp/index.js` `lib/mcp/protocol.js` `lib/mcp/tools.js` `lib/mcp/workspace.js` | test/mcp.negative.test.js::read-only boundary modules use no write, process, network or environment APIs<br>test/mcp.negative.test.js::static control detects planted violations (control of the control) | spectra-validate.yml | CI |
| FR-007 | INV-SDD-001 | T002 | `lib/trace/compute.js` `lib/trace/render.js` `bin/spectra.js` | test/trace-characterization.test.js::CLI characterization: the golden set covers every scenario and nothing else<br>test/mcp.server.test.js::forward, reverse and gap results agree with the matrix spectra trace writes | spectra-validate.yml | CI |
| FR-008 | INV-SDD-001 | T003 | `lib/verification/report.js` `lib/verification/index.js` | test/mcp.server.test.js::recorded verification report equals spectra verify --json for the same scope | spectra-validate.yml | CI |
| FR-009 | MCP-001 | T012 | `lib/mcp/tools.js` | test/mcp.server.test.js::evidence semantics never yield an assurance PASS<br>test/mcp.server.test.js::evidence tool reports recorded results without executing anything | spectra-validate.yml | CI |
| FR-010 | MCP-001 | T006 | `lib/mcp/tools.js` | test/mcp.server.test.js::spec, invariants and filters return declared definitions as data | spectra-validate.yml | CI |
| FR-011 | INV-SDD-001 | T013 | `docs/guides/mcp-server.md` `docs/architecture/decisions/0027-read-only-mcp-server.md` `harness/spectra-matrix.json` `package.json` | test/repository-navigation.test.js::documentation indexes do not contain broken local Markdown links | spectra-validate.yml | CI |
| FR-012 | MCP-001 | T009 | `integration/mcp-sdk-client.mjs` | - | - | PENDING: the independent SDK client runs in the change 706 workflow, not in spectra-validate.yml |
| FR-013 | INV-SDD-001 | T017 | `docs/architecture/decisions/0027-read-only-mcp-server.md` | test/repository-navigation.test.js::architecture decision records have unique numbers | spectra-validate.yml | CI |
| FR-014 | MCP-001 | T018 | `lib/mcp/workspace.js` `lib/mcp/index.js` `bin/spectra.js` | test/mcp.negative.test.js::evidence tools read only files the operator authorized at startup | spectra-validate.yml | CI |
| FR-015 | MCP-001 | T018 | `lib/mcp/tools.js` | test/mcp.negative.test.js::evidence errors and values never echo file content | spectra-validate.yml | CI |
| FR-016 | MCP-001 | T019 | `lib/trace/compute.js` `lib/mcp/tools.js` | test/mcp.negative.test.js::MCP source scanning enforces entry, file, per-file and total byte limits<br>test/mcp.negative.test.js::scan time limit is enforced with an injected clock<br>test/trace-characterization.test.js::CLI characterization: the golden set covers every scenario and nothing else | spectra-validate.yml | CI |
| FR-017 | MCP-001 | T020 | `lib/mcp/protocol.js` | test/mcp.negative.test.js::the initialization lifecycle is enforced | spectra-validate.yml | CI |
| FR-018 | INV-SDD-001 | T022 | `specs/704-mcp-readonly/evidence.md` | test/sdd-change.test.js::a valid change is accepted after merging a newer main | spectra-validate.yml | CI |
| FR-019 | INV-SDD-001 | T023 | - | - | - | PENDING: matrix runs in mcp-sdk-integration.yml (change 706), not in spectra-validate.yml |
| FR-020 | MCP-001 | T024 | `lib/mcp/tools.js` `docs/architecture/decisions/0027-read-only-mcp-server.md` `docs/guides/mcp-server.md` | test/mcp.negative.test.js::evidence errors and values never echo file content<br>test/mcp.negative.test.js::scan time limit is enforced with an injected clock | spectra-validate.yml | CI |
| FR-021 | MCP-001 | T025 | `lib/mcp/protocol.js` | test/mcp.negative.test.js::responses respect stdout backpressure: dispatch pauses until drain | spectra-validate.yml | CI |
| FR-022 | MCP-001 | T026 | `lib/mcp/tools.js` | test/mcp.negative.test.js::trace configuration errors are content-free at the MCP boundary<br>test/mcp.negative.test.js::missing .spectra, invalid trace config and missing acceptance layer are tool errors | spectra-validate.yml | CI |
| FR-023 | MCP-001 | T027 | `lib/mcp/tools.js` | test/mcp.negative.test.js::reverse trace matches equivalent spellings of the same file | spectra-validate.yml | CI |
| FR-024 | MCP-001 | T028 | `lib/mcp/tools.js` | test/mcp.negative.test.js::the result limit applies to the serialized tool result, not only the payload | spectra-validate.yml | CI |
| FR-025 | INV-SDD-001 | T029 | `.gitattributes` `bin/spectra.js` `lib/mcp/tools.js` `lib/mcp/workspace.js` `lib/trace/compute.js` `lib/trace/source-roots.js` `specs/708-windows-verification/spec.md` `specs/708-windows-verification/plan.md` `specs/708-windows-verification/tasks.md` `specs/708-windows-verification/evidence.md` | test/a1-projection.test.js::projects original byte-pinned recorded evidence deterministically without scoring or authority<br>test/mcp.server.test.js::forward, reverse and gap results agree with the matrix spectra trace writes<br>test/mcp.negative.test.js::reverse trace matches equivalent spellings of the same file<br>test/sdd-change.test.js::a valid change is accepted | spectra-validate.yml | CI |


Two rows are PENDING because no CI has run for them yet: FR-012 runs only in change 706, and FR-018 needs #63 merged. FR-019 is PENDING until the 706 matrix run is recorded here. The `CI` rows are judged by `INV-SDD-001 trusted` from the `spectra-validate.yml` run for the exact head. Until #63 is on `main` that job does not exist, so the CI rows are verified only by the local and PR runs recorded below.

## Readiness review (2026-12-10)

**Node matrix (FR-019), observed.** Run on #68 head `a21b6a5`, which contains this change's hardened head `ecd9d35`:

- `npm run verify` passed 359/359 on Node v18.20.8, v20.20.2 and v22.23.5 (`MCP SDK client` workflow, run 48481773674);
- the SDK client passed on Node 20 and 22.

These results belong to that head, not to this change's own head.

**Merge-method prerequisite**, simulated locally with #63's validator taken from the simulated `main` on #66 head `ecd9d35`:

| #63 lands on main as | INV-SDD-001 judges | Result |
| --- | --- | --- |
| merge commit | `specs/704-mcp-readonly/` | passed |
| squash merge | `specs/703-sdd-enforcement/` with the combined diff | failed (`package.json` not listed) |
| rebase merge | `specs/703-sdd-enforcement/` with the combined diff | failed (`package.json` not listed) |
| not yet (today, `main`'s old validator) | `specs/703-sdd-enforcement/` | passed, **inherited, not evidence for 704** |

So #63 must land as a merge commit. If it is squashed or rebased instead, rebase this branch onto the new `main` before its checks count.

Under the merge-commit route, the whole chain was simulated:

- 705 and 706 pass against `main` + #63 + #66;
- 706 passes against `main` + #63 + #66 + #67;
- the final tree passes `npm run verify` 360/360, and the SDK client passes.

**Residual risks (FR-020).** Both are reproduced in ADR-0027:

- R1: a test name containing `password=…` is returned verbatim.
- R2: a 1 ms deadline stopped only after 6 ms, with 4 clock reads.

Maintainer decision, 2026-12-15: redact recorded test names to mitigate R1. Accept R2 only for the local pilot with bounded repositories. Wider use requires a separate decision and an interruptible scan.

Both stay open until the maintainer decides.

## Governance changes

- `harness/spectra-matrix.json`: new entry `MCP-001` (owner `lib/mcp/`), used as the invariant of the MCP trace rows.
- `package.json`: `test:syntax` checks the new modules. No dependencies were added.

No workflow, validator, hook, `.claude/`, agent-instruction or CODEOWNERS file is changed here. The `AGENTS.md` route is change 705; the CI workflow is change 706.

## Findings reproduced before fixing (head `66e3dd6`)

| ID | Finding | Reproduction | Fix commit |
| --- | --- | --- | --- |
| F1 | Not governed by #63 | #63's validator rejected the change (`list under '## Governance changes': harness/spectra-matrix.json, package.json`); 3 content conflicts with #63; ADR-0026 claimed twice | rebase; `0c0641d`; this file |
| F2 | Evidence tools could open any file under the root; errors quoted content | `.env` was readable and the error was `Unexpected token 'A', "API_KEY=sk"...`; `run.commit` echoed `ghp_…` | `d1de025` |
| F3 | Unbounded MCP source scanning | 20 001 files plus a 12 MiB file scanned with no limit | `6cded5c` |
| F4 | Lifecycle not enforced | a premature `notifications/initialized` unlocked tools without `initialize`; a second `initialize` was accepted | `fafa257` |
| F5 | Stacked PRs validated against the wrong base | #67 and #68 were green only under the old validator against base `704`; #63's validator rejected both | changes 705 and 706 |
| F6 | Node 18 never run | CI ran Node 20 (verify) and Node 22 (SDK client) only; `engines` is `>=18.0.0`; 21 test files use `t.after` (Node 18.13+) | change 706 matrix |

RED commit `0cca2da` (6 failing tests). GREEN in `0c0641d`, `d1de025`, `6cded5c` and `fafa257`.

Hand-applied mutants, each caught by one test and then reverted:

- the evidence allowlist bypassed;
- raw error messages returned;
- any `run.commit` echoed;
- result IDs not filtered;
- the scan budget not passed;
- file sizes not counted;
- a premature `initialized` honoured;
- a repeated `initialize` accepted;
- tools allowed before `initialized`.

The inventory test had been silently weakened by the lifecycle fix: its calls were rejected but it still passed. It now sends the notification and asserts that all seven tools ran.

## Local verification (Node v22.23.5, agent workspace; diagnostic, not CI)

- `npm run verify`: repository verification passed, 353 tests, 353 pass, 0 fail. The CLI characterization goldens are unchanged.
- `python3 -I .github/sdd/check_change.py origin/703-sdd-enforcement HEAD`: result recorded in the PR for the pushed head.
- Independent client, the official `@modelcontextprotocol/sdk` 1.32.2 run out of tree: `"result": "PASS"`.
- Node 18 and 20 cannot run here: the agent workspace cannot reach nodejs.org.

## Spec Kit

`specify-cli` 1.5.1.dev0 (github/spec-kit `27e1641`), run in an isolated staging clone. The packet came from `create-new-feature`, `setup-plan` and `setup-tasks`. `check-prerequisites --require-tasks --include-tasks` passed before the planning commit and again before the hardening amendment `cb368fc`. The agent wrote spec, plan and tasks.

## Limits

- A single directory listing is read before its entries are counted.
- Containment is checked before each read; a concurrent local change between check and read by the same user is out of scope.
- Signed independent receipts (`INV-SDD-001 independent`) are not commissioned (#63). Nothing here is independent assurance.

## Integration on main (2026-12-10)

- #63 merged at 14:46:08 UTC as a merge commit (`7cba90a`). The merge was done by `cyber-dogui`, who also approved it.
- The `INV-SDD-001 main` ruleset (29202741) was created at 14:56:55 UTC. #63 therefore merged before any ruleset applied.
- Rebased the 18 commits of this change from `0356e26` onto `7cba90a` with no conflicts. Locally:
  - #63's validator from `main` passed for `specs/704-mcp-readonly/` (the actual change, not an inherited one);
  - `npm run verify` passed, 380/380.
- **Blocker: live ruleset deviation.** At 15:11:09 UTC the live ruleset gained 7 bypass actors with `always` mode. The reviewed `.github/rulesets/main.json` says `bypass_actors: []`. While they remain, the required checks and reviews do not protect `main` against those Apps. This change does not use any bypass.
- **Blocker: reviewer eligibility.** Approval needs a code owner who is not the last pusher. CODEOWNERS lists only `@GuiMiran`, and this branch is pushed as `GuiMiran`. The owner chose to add `@cyber-dogui` to CODEOWNERS in a separate governance PR.
- The four required checks for the exact head are recorded in the PR once they complete.

## Review fixes (2026-12-14)

The four unresolved Copilot threads on #66 were confirmed and fixed:

| Requirement | Task | File | Test | Local result (diagnostic, not CI) |
| --- | --- | --- | --- | --- |
| FR-021 backpressure | T025 | `lib/mcp/protocol.js` | `responses respect stdout backpressure: dispatch pauses until drain` | RED before, GREEN after |
| FR-022 content-free trace config errors | T026 | `lib/mcp/tools.js` | `trace configuration errors are content-free at the MCP boundary`; updated exact-message assertion | RED before, GREEN after |
| FR-023 reverse-trace path spellings | T027 | `lib/mcp/tools.js` | `reverse trace matches equivalent spellings of the same file` | RED before, GREEN after |
| FR-024 serialized result limit | T028 | `lib/mcp/tools.js` | `the result limit applies to the serialized tool result, not only the payload` | RED before, GREEN after |


## Final-base revalidation (2026-12-15)

PR #66 targets `main` at `7cba90a0b26ebdee3e992a6a929b41cfec2df25f`. For head `6ed1543`, the [planning check](https://github.com/GuiMiran/spectra/actions/runs/49530981532) passed and the [trusted gate](https://github.com/GuiMiran/spectra/actions/runs/49530981518) accepted the tested merge parents and results from [Spectra Validator](https://github.com/GuiMiran/spectra/actions/runs/49530981551). The overall trusted verdict remained pending because unresolved trace rows still require evidence or review.
- RED: with `lib/mcp/` reverted, `node --test test/mcp.negative.test.js` failed 5 tests (the 4 new ones plus the updated message assertion).
- GREEN: `npm run verify` passed on Node v22, 384/384. CI results for the pushed head are recorded in the PR.
- The required `INV-SDD-001 trusted` check has not run on this branch: every `SDD trusted gate` run ends in `startup_failure` before creating a job. Its cause is outside this change.
- Reviewer status: pending.
