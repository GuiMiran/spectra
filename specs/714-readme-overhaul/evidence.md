# Verification record — 714 README overhaul

INV-SDD-001. Baseline: `origin/main` at `5cea8d777a5f50ef7f83c8773a45f571da317554`.
Planning commit precedes implementation. Spec Kit 1.5.1 (`specify` 1.5.1 from
github/spec-kit revision `76b80b5f439b7413978c2b28c752a09f92918b3e`) created the
feature packet; plan and tasks were filled from the official templates. Local
`.specify/` scaffolding stays untracked.

**Reviewer status: PENDING for reconciled head.** Earlier reviews apply to historical commits only. No fresh independent or code-owner approval is claimed. The author is an agent working on behalf of the maintainer.

Historical observations on 2026-12-27, before the initial README edits:

- `package.json` version `0.5.1`; `spectra --version` reports `0.5.1`
- npm `@guimiran/spectra` latest `0.5.0`
- PyPI `spectra-sdd` only `0.4.0`
- `spectra mcp --root <dir>` is present in `bin/spectra.js` and `lib/mcp/`
- APM public registry contains 21 profiles

## Trace

| Requirement | Invariant | Task | Implementation | Test | Evidence | Result |
| --- | --- | --- | --- | --- | --- | --- |
| AC01 | MCP-001 | T002 | `README.md` | test/readme-contracts.test.js::README audits describe MCP as experimental and read-only | spectra-validate.yml | CI |
| AC02 | MCP-001 | T003 | `README.es.md` | test/readme-contracts.test.js::README audits reject the bogus MCP package and unpublished pip pin<br>test/readme-contracts.test.js::README audits describe MCP as experimental and read-only | spectra-validate.yml | CI |
| AC03 | SPEC-001 | T002 | `README.md` `README.es.md` | test/readme-contracts.test.js::README audits reject the bogus MCP package and unpublished pip pin | spectra-validate.yml | CI |
| AC04 | TRACE-001 | T002 | `README.md` | test/readme-contracts.test.js::English README keeps the 13-layer diagram and drops misleading assets | spectra-validate.yml | CI |
| AC05 | SPEC-001 | T002 | `README.md` | test/readme-contracts.test.js::English README keeps the 13-layer diagram and drops misleading assets | spectra-validate.yml | CI |
| AC06 | SPEC-001 | T002 | `README.md` | test/readme-contracts.test.js::README audits have no broken relative links | spectra-validate.yml | CI |
| AC07 | APM-001 | T004 | `README.md` `README.es.md` | test/readme-contracts.test.js::README audits document APM Registry, Agent Farm and the SADP draft RFC | spectra-validate.yml | CI |
| AC08 | SDD-001 | T004 | `README.md` `README.es.md` | test/readme-contracts.test.js::README audits document INV-SDD-001 and trust boundaries | spectra-validate.yml | CI |
| AC09 | SPEC-001 | T004 | `README.md` `README.es.md` | test/readme-contracts.test.js::README audits document the real CLI commands<br>test/readme-contracts.test.js::CLI command audit rejects incidental substrings | spectra-validate.yml | CI |
| AC10 | HARN-001 | T004 | `README.md` | test/readme-contracts.test.js::English README keeps the 13-layer diagram and drops misleading assets<br>test/readme-contracts.test.js::README audits have no broken relative links | spectra-validate.yml | CI |
| AC11 | HARN-001 | T004 | `README.md` | test/readme-contracts.test.js::English README keeps the 13-layer diagram and drops misleading assets | spectra-validate.yml | CI |
| AC12 | SPEC-001 | T004 | `README.md` | test/readme-contracts.test.js::English README keeps the 13-layer diagram and drops misleading assets | spectra-validate.yml | CI |
| AC13 | MCP-001 | T004 | `README.md` `README.es.md` | test/readme-contracts.test.js::README audits document INV-SDD-001 and trust boundaries | spectra-validate.yml | CI |
| AC14 | SPEC-001 | T004 | `README.md` | test/readme-contracts.test.js::README audits document the real CLI commands | spectra-validate.yml | CI |
| AC15 | SPEC-001 | T004 | `README.md` | test/readme-contracts.test.js::English README keeps the 13-layer diagram and drops misleading assets | spectra-validate.yml | CI |
| AC16 | HARN-001 | T006 | `README.md` `README.es.md` | test/readme-contracts.test.js::README audits have no broken relative links<br>test/readme-contracts.test.js::README audits reject the bogus MCP package and unpublished pip pin<br>test/readme-contracts.test.js::README audits document the real CLI commands<br>test/readme-contracts.test.js::README audits describe MCP as experimental and read-only<br>test/readme-contracts.test.js::README audits document APM Registry, Agent Farm and the SADP draft RFC<br>test/readme-contracts.test.js::README audits document INV-SDD-001 and trust boundaries | spectra-validate.yml | CI |
| AC17 | README-001 | T007 | `harness/spectra-matrix.json` `README.md` `README.es.md` | test/readme-contracts.test.js::harness matrix registers both README audits<br>test/readme-contracts.test.js::README matrix controls reject duplicate IDs and removed prior evidence<br>test/repository-harness.test.js::repository SPECTRA matrix and verification harness are internally consistent | spectra-validate.yml | CI |

The `CI` rows are judged by `INV-SDD-001 trusted` from the `spectra-validate.yml` run for the exact head.

## Governance changes

- `harness/spectra-matrix.json`: extension of the single existing `README-001` entry from #84. No previous requirement text, artifacts, tests, verification routines or other matrix entries are removed; the added contract test is evidence and an explicit verification command. Code-owner review is required.

## Spec Kit

`specify` 1.5.1. Isolated init in `/tmp/speckit-714`, then `create-new-feature.sh --number 714 --short-name readme-overhaul`, `setup-plan.sh`, `setup-tasks.sh`, and `check-prerequisites.sh --require-tasks --include-tasks` before the planning commit.

## Limits

- npm and PyPI versions are dated observations; the pinned PyPI install is conditional on confirming publication, and source fallback remains available. No registry publish or tag created.
- PR #79 merged the SADP RFC; its status remains draft, not adopted, not implemented. No runtime authority is inferred.
- Local `npm run verify` is diagnostic. Trusted results come from CI on the exact head.

## Reconciliation — 2026-12-27

- Base `d8675ec1d851ea3a47b0371dddf654274d1e8ed4` (merge #84); previous head `b348b2e8e62d99068fae56e2a9628adb53bda816`. Preserve the original planning commit `3326d596dfcf7990fa1101534e40eb97018191fe` and review history with a non-rewriting two-parent merge.
- Direct GET registry observations: https://registry.npmjs.org/@guimiran%2fspectra/latest returned name and version `@guimiran/spectra 0.5.0`; https://pypi.org/pypi/spectra-sdd/json returned `spectra-sdd 0.4.0` and only release 0.4.0. Repository `node bin/spectra.js --version` reports 0.6.0. GitHub latest release v0.5.0. #79 merged at base history; `docs/rfcs/0001-sadp.md` declares draft, not adopted, not implemented. The APM snapshot contains 21 profiles, all NOT_EVALUATED.
- Spec Kit 1.5.1 existing official Codex integration: resolved feature 714, ran `setup-plan.sh --json` (retained existing plan), `setup-tasks.sh --json` and `check-prerequisites.sh --json --require-tasks --include-tasks`. Clarified current baseline and reviewed AC01–AC17 against plan and tasks before the merge; no IDs dropped. Scaffold is not committed.
- RED: reconciled contract suite executed against main's unchanged README pair and matrix: 3 passed, 7 failed of 10; missing CLI/APM/Governance documentation and contract registration reproduced. GREEN: 10/10 on candidate; first full run 472/473 revealed existing G04 test requires the live Spanish paragraph. Restored exact #84 MCP paragraph in both languages; no original audit/test edits. Subsequent 40/40 combined tests (`node --test test/readme-contracts.test.js test/readme-audit.test.js`).
- Strict `node harness/run-audits.js --strict`: both audits passed locally. Full `SPECTRA_SDK_DIR=<out-of-tree locked SDK> npm run verify`: 473 total, 473 passed, 0 failed, 0 skipped. Pinned independent MCP SDK client executed, not omitted. `python3 .github/scripts/spectra_validator.py`: 2 passed, 0 warnings, 0 errors; validator reported no examples found for its optional example check. Generated report kept outside repository.
- Actual scope: two READMEs, additional contract test, single additive matrix entry, original change packet. The canonical Markdown parser/link boundary and governance code are byte-identical to main; new contract tests reuse them. All runtime, release, branch protections and workflow files are unchanged. Diagram separates consumer verification from repository CI and the static catalog. No merge, tag, publication or deployment authorized.
- Independent review and exact-head GitHub Actions remain pending until GitHub reports them. The base-side `python3 -I .github/sdd/check_change.py origin/main HEAD` is run after committing; this local record does not substitute for trusted CI.
