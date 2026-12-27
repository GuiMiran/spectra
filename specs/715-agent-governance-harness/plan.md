# Implementation Plan: Agent governance and harness audits

**Branch**: `715-agent-governance-harness` | **Date**: 2026-12-27 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/715-agent-governance-harness/spec.md`

## Summary

Update the repository navigation and companion agent files so they match the merged read-only MCP server, APM registry and Agent Farm catalog. Add two zero-dependency audits under `harness/` and run them from the existing repository verifier. README contract drift that still exists on `main` is reported, not used to fail `npm run verify`, until the README text is migrated.

## Technical Context

**Language/Version**: Node.js CommonJS, `engines` `>=18`.

**Primary Dependencies**: none. Audits read repository files only.

**Testing**: `node --test` fixtures for pass and fail cases, live repository checks, `npm run verify`.

**Constraints**: no network, no writes from audits, no workflow edits, no README rewrite in this change.

## Constitution Check

- Inv. 1: CLI commands and `.spectra/` formats stay unchanged.
- Inv. 2: `bin/` is untouched.
- Inv. 3: controlled evolution is untouched. The MCP route documents the separate read-only stdio server.
- Inv. 4: no new runtime decision; existing ADR-0027 and ADR-0028 remain the records.
- Inv. 5: `AGENTS.md`, harness docs and CODEOWNERS update together.
- Inv. 6: audits check declared routes and document contracts; they do not claim behavioural PASS.
- Inv. 7: current README MCP wording conflicts with merged MCP docs. This change records that gap in the README audit instead of rewriting README here.
- Inv. 8: `AGENTS.md`, `CLAUDE.md` is unchanged, `.claude/`, `agents/`, `SPECTRA-PROMPT.md`, `harness/` and `.github/CODEOWNERS` are security-sensitive and listed for code-owner review.

## Design

1. Rewrite `AGENTS.md` navigation, trust boundaries, directory contracts and the INV-SDD-001 checklist.
2. Point `CONTRIBUTING.md`, `.claude/agents/spectra-builder.md`, `docs/guides/agent-visibility.md`, `agents/spectra.chatAgent`, `docs/prompts/universal.md` and `SPECTRA-PROMPT.md` at the same contract.
3. Extend `.github/CODEOWNERS` and drop the missing `GEMINI.md` entry after confirming no test requires it.
4. Remove `.claude/commands/harnes.md` after confirming no test requires the typo alias.
5. Add `harness/agent-instructions-audit.js`, `harness/readme-audit.js` and `harness/run-audits.js`.
6. Call the agent-instructions audit as a hard failure from `scripts/verify-repository.js`. Call the README audit from the same verifier: structural failures always fail; contract drift fails only when the README is migrated or `--strict` is requested.
7. Add `test/agent-instructions-audit.test.js` and `test/readme-audit.test.js` with fixtures under `test/fixtures/harness-audits/`.
8. Trace the new harness checks in `harness/spectra-matrix.json` and document them in `harness/README.md` and `.claude/commands/harness.md`.
9. Record public consumer prompt changes in `CHANGELOG.md`.

## Project Structure

```text
specs/715-agent-governance-harness/
├── spec.md
├── plan.md
├── tasks.md
└── evidence.md
AGENTS.md
CONTRIBUTING.md
CHANGELOG.md
SPECTRA-PROMPT.md
.github/CODEOWNERS
.claude/agents/spectra-builder.md
.claude/commands/harness.md
.claude/commands/harnes.md
agents/spectra.chatAgent
docs/guides/agent-visibility.md
docs/prompts/universal.md
harness/README.md
harness/spectra-matrix.json
harness/agent-instructions-audit.js
harness/readme-audit.js
harness/run-audits.js
scripts/verify-repository.js
package.json
test/agent-instructions-audit.test.js
test/readme-audit.test.js
test/fixtures/harness-audits/
```

## Complexity Tracking

No constitution violations. README rewrite stays in the separate change 714.
