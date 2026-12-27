# Verification record — 715 agent governance and harness audits

INV-SDD-001. Original base: `main` at `5cea8d777a5f50ef7f83c8773a45f571da317554`. Reconciled onto `main` at `5f4337f168d7235549b6c22972b266810a48a664` after the 0.6.0 release-preparation merge, preserving the planning-only first commit.

**Reviewer status: pending fresh code-owner review of the reconciled head.** This record does not claim independent review.

Spec Kit CLI was unavailable in this workspace. The planning packet was written to the Spec Kit file shape and committed first.

## Trace

| Requirement | Invariant | Task | Implementation | Test | Evidence | Result |
| --- | --- | --- | --- | --- | --- | --- |
| AC01 | AGENT-GOV-001 | T002 | `AGENTS.md` | test/agent-instructions-audit.test.js::agent instructions audit passes on the live repository | spectra-validate.yml | CI |
| AC02 | AGENT-GOV-001 | T003 | `CONTRIBUTING.md`, `.github/CODEOWNERS`, `.claude/agents/spectra-builder.md`, `.claude/commands/harness.md`, `.claude/commands/harnes.md`, `agents/spectra.chatAgent`, `SPECTRA-PROMPT.md` | test/agent-instructions-audit.test.js::agent instructions audit passes on the live repository<br>test/agent-governance.test.js::CLAUDE.md imports AGENTS.md as the single entry point | spectra-validate.yml | CI |
| AC03 | AGENT-GOV-001 | T004 | `harness/agent-instructions-audit.js`, `scripts/verify-repository.js`, `package.json`, `test/fixtures/harness-audits/agent-pass/AGENTS.md`, `test/fixtures/harness-audits/agent-pass/CLAUDE.md`, `test/fixtures/harness-audits/agent-fail/AGENTS.md`, `test/fixtures/harness-audits/agent-fail/CLAUDE.md` | test/agent-instructions-audit.test.js::agent instructions audit fails closed on missing routes and stale consumer paths<br>test/repository-harness.test.js::repository SPECTRA matrix and verification harness are internally consistent | spectra-validate.yml | CI |
| AC04 | README-001 | T005 | `harness/readme-audit.js`, `test/fixtures/harness-audits/readme-pass/AGENTS.md`, `test/fixtures/harness-audits/readme-fail/AGENTS.md`, `test/fixtures/harness-audits/readme-advisory/AGENTS.md` | test/readme-audit.test.js::readme audit reports unmigrated contract drift without failing default mode<br>test/readme-audit.test.js::readme audit fails unmigrated contract drift in strict mode<br>test/readme-audit.test.js::readme audit default mode passes on the live repository | spectra-validate.yml | CI |
| AC05 | HARN-001 | T006 | `harness/run-audits.js`, `harness/README.md`, `harness/spectra-matrix.json` | test/agent-instructions-audit.test.js::agent instructions audit passes a complete fixture<br>test/readme-audit.test.js::readme audit passes a migrated fixture<br>test/readme-audit.test.js::readme audit fails closed on broken relative links | spectra-validate.yml | CI |
| AC06 | INV-SDD-001 | T007 | `CHANGELOG.md` | test/sdd-change.test.js::a valid change is accepted | spectra-validate.yml | CI |

The `CI` rows are judged by `INV-SDD-001 trusted` from the `spectra-validate.yml` run for the exact head.

## Governance changes

- `AGENTS.md`: navigation, trust boundaries, MCP/APM/Agent Farm routes and INV-SDD-001 checklist.
- `SPECTRA-PROMPT.md`: CLI `.spectra/` file names.
- `.github/CODEOWNERS`: add `/lib/mcp/`, `/lib/trace/`, `/docs/agents/`, `/CONTRIBUTING.md`, `/docs/guides/agent-visibility.md`; remove missing `GEMINI.md`.
- `.claude/agents/spectra-builder.md`: commit-order, history and protected-file guardrails.
- `.claude/commands/harness.md`: document `node harness/run-audits.js`.
- `.claude/commands/harnes.md`: remove unused typo alias.
- `agents/spectra.chatAgent`: read `.spectra/00-vision.md`.
- `harness/README.md`: document both audits.
- `harness/spectra-matrix.json`: add `AGENT-GOV-001` and `README-001`.
- `harness/agent-instructions-audit.js`: deterministic agent-instructions audit.
- `harness/readme-audit.js`: deterministic README audit with advisory drift until migration.
- `harness/run-audits.js`: unified audit runner.
- `scripts/verify-repository.js`: hard-gate the agent-instructions audit; README structural checks fail closed; README contract drift stays advisory until migration.
- `package.json`: syntax-check the new harness scripts.
- `test/fixtures/harness-audits/agent-pass/AGENTS.md`: pass fixture for the agent-instructions audit.
- `test/fixtures/harness-audits/agent-pass/CLAUDE.md`: pass fixture for the `@AGENTS.md` import check.
- `test/fixtures/harness-audits/agent-fail/AGENTS.md`: fail fixture for missing navigation routes.
- `test/fixtures/harness-audits/agent-fail/CLAUDE.md`: fail fixture for a missing `@AGENTS.md` import.
- `test/fixtures/harness-audits/readme-pass/AGENTS.md`: README link target in the migrated fixture.
- `test/fixtures/harness-audits/readme-fail/AGENTS.md`: README link target in the broken-link fixture.
- `test/fixtures/harness-audits/readme-advisory/AGENTS.md`: README link target in the advisory-drift fixture.

## Local verification (diagnostic, not CI)

Results below are recorded after the merge of `origin/main` `5f4337f`. Historical checks on `a9833bc` do not apply to the reconciled head.

- `npm run verify`: repository verification passed, 424 tests, 423 pass, 1 skipped, 0 fail.
- `python3 .github/scripts/spectra_validator.py`: PASSED 2, ERRORS 0.
- `node harness/run-audits.js`: agent instructions passed; README audit passed with advisory drift because the README MCP wording is still unmigrated.
- `python3 -I .github/sdd/check_change.py origin/main HEAD`: run after the merge commit.

## Limits

- README.md and README.es.md still describe MCP as a future or unpublished package after the 0.6.0 version bump. That contract drift remains advisory until the separate README change aligns the documentation.
- Reconstruction of SPECTRA from specifications remains `NOT_TESTED`.
- APM profile evaluation remains `NOT_EVALUATED`.
