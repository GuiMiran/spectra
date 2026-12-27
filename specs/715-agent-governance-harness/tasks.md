# Tasks: Agent governance and harness audits

**Input**: `specs/715-agent-governance-harness/spec.md`, `plan.md`

## Phase 1: Planning

- [x] T001 Commit planning Markdown only in `specs/715-agent-governance-harness/spec.md`, `plan.md` and `tasks.md` (AC06)

## Phase 2: Navigation and companion files

- [x] T002 Update `AGENTS.md` trust boundaries, MCP/APM/Agent Farm routes, directory contracts, `npm run verify` rows and the INV-SDD-001 checklist (AC01)
- [x] T003 Update `CONTRIBUTING.md`, `.github/CODEOWNERS`, `.claude/agents/spectra-builder.md`, `.claude/commands/harness.md`, `docs/guides/agent-visibility.md`, `agents/spectra.chatAgent`, `docs/prompts/universal.md` and `SPECTRA-PROMPT.md`; remove `.claude/commands/harnes.md` if unused (AC02)

## Phase 3: Harness audits

- [x] T004 Add `harness/agent-instructions-audit.js` and fail-closed coverage in `test/agent-instructions-audit.test.js` with fixtures in `test/fixtures/harness-audits/` (AC03, AC05)
- [x] T005 Add `harness/readme-audit.js` and pass/fail plus advisory-mode coverage in `test/readme-audit.test.js` with fixtures in `test/fixtures/harness-audits/` (AC04, AC05)
- [x] T006 Add `harness/run-audits.js`, wire both audits through `scripts/verify-repository.js`, syntax-check them from `package.json`, and document them in `harness/README.md`, `harness/spectra-matrix.json` and `.claude/commands/harness.md` (AC03, AC04, AC05)

## Phase 4: Evidence

- [x] T007 Update `CHANGELOG.md` for public consumer paths, write `specs/715-agent-governance-harness/evidence.md` with `CI` rows and every governance path, then run `npm run verify`, `python3 .github/scripts/spectra_validator.py`, `python3 -I .github/sdd/check_change.py origin/main HEAD` and `node harness/run-audits.js` (AC06)

## Dependencies

T001 → T002/T003 → T004/T005 → T006 → T007.
