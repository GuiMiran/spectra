# Verification record — 714 README overhaul

INV-SDD-001. Baseline: `origin/main` at `5cea8d777a5f50ef7f83c8773a45f571da317554`.
Planning commit precedes implementation. Spec Kit 1.5.1 (`specify` 1.5.1 from
github/spec-kit revision `76b80b5f439b7413978c2b28c752a09f92918b3e`) created the
feature packet; plan and tasks were filled from the official templates. Local
`.specify/` scaffolding stays untracked.

**Reviewer status: PENDING.** No independent or code-owner review has happened,
and none is claimed. The author is an agent working on behalf of the maintainer.

Observed registry facts on 2026-12-27, before the README edits:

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
| AC07 | APM-001 | T004 | `README.md` `README.es.md` | test/readme-contracts.test.js::README audits document APM Registry and Agent Farm without claiming SADP merged | spectra-validate.yml | CI |
| AC08 | SDD-001 | T004 | `README.md` `README.es.md` | test/readme-contracts.test.js::README audits document INV-SDD-001 and trust boundaries | spectra-validate.yml | CI |
| AC09 | SPEC-001 | T004 | `README.md` `README.es.md` | test/readme-contracts.test.js::README audits document the real CLI commands<br>test/readme-contracts.test.js::CLI command audit rejects incidental substrings | spectra-validate.yml | CI |
| AC10 | HARN-001 | T004 | `README.md` | test/readme-contracts.test.js::English README keeps the 13-layer diagram and drops misleading assets<br>test/readme-contracts.test.js::README audits have no broken relative links | spectra-validate.yml | CI |
| AC11 | HARN-001 | T004 | `README.md` | test/readme-contracts.test.js::English README keeps the 13-layer diagram and drops misleading assets | spectra-validate.yml | CI |
| AC12 | SPEC-001 | T004 | `README.md` | test/readme-contracts.test.js::English README keeps the 13-layer diagram and drops misleading assets | spectra-validate.yml | CI |
| AC13 | MCP-001 | T004 | `README.md` `README.es.md` | test/readme-contracts.test.js::README audits document INV-SDD-001 and trust boundaries | spectra-validate.yml | CI |
| AC14 | SPEC-001 | T004 | `README.md` | test/readme-contracts.test.js::README audits document the real CLI commands | spectra-validate.yml | CI |
| AC15 | SPEC-001 | T004 | `README.md` | test/readme-contracts.test.js::English README keeps the 13-layer diagram and drops misleading assets | spectra-validate.yml | CI |
| AC16 | HARN-001 | T006 | `README.md` `README.es.md` | test/readme-contracts.test.js::README audits have no broken relative links<br>test/readme-contracts.test.js::README audits reject the bogus MCP package and unpublished pip pin<br>test/readme-contracts.test.js::README audits document the real CLI commands<br>test/readme-contracts.test.js::README audits describe MCP as experimental and read-only<br>test/readme-contracts.test.js::README audits document APM Registry and Agent Farm without claiming SADP merged<br>test/readme-contracts.test.js::README audits document INV-SDD-001 and trust boundaries | spectra-validate.yml | CI |
| AC17 | README-001 | T007 | `harness/spectra-matrix.json` `README.md` `README.es.md` | test/readme-contracts.test.js::harness matrix registers both README audits<br>test/repository-harness.test.js::repository SPECTRA matrix and verification harness are internally consistent | spectra-validate.yml | CI |

The `CI` rows are judged by `INV-SDD-001 trusted` from the `spectra-validate.yml` run for the exact head.

## Governance changes

- `harness/spectra-matrix.json`: additive `README-001` entry for the English and Spanish README audits. Existing controls are unchanged. Code-owner review is required.

## Spec Kit

`specify` 1.5.1. Isolated init in `/tmp/speckit-714`, then `create-new-feature.sh --number 714 --short-name readme-overhaul`, `setup-plan.sh`, `setup-tasks.sh`, and `check-prerequisites.sh --require-tasks --include-tasks` before the planning commit.

## Limits

- npm and PyPI versions are observations from 2026-12-27. A later publication of `0.6.0` will make the pip install line current without another README rewrite of the source-install fallback.
- SADP remains an open RFC (PR #79) and is not described as merged.
- Local `npm run verify` is diagnostic. Trusted results come from CI on the exact head.
