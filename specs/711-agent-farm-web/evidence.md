# Evidence — change 711

GitHub Spec Kit 1.5.1 installed from official revision 76b80b5f439b7413978c2b28c752a09f92918b3e. Local Codex integration, template resolution, clarification scan, plan setup, tasks setup and read-only consistency scan completed before implementation. Integration scaffolding remains local. The planning-only commit precedes implementation. Baseline a7e26d593186feb7284d4f1f9d6c8ad842e2dc22 (change 709, PR #76); AGENTS.md invariants 1–8, INV-SDD-001, ADR-0028, APM-001 and autonomy model. 5/5 acceptance IDs and five tasks mapped; no new authority.

| Requirement | Invariant | Task | Implementation | Test | Evidence | Result |
| --- | --- | --- | --- | --- | --- | --- |
| AC01 | APM-WEB-001 | T002 | `docs/agents/registry-view.mjs`, `docs/agents/app.mjs` | test/agent-farm-web.test.js::public view preserves canonical profile identity and counts | spectra-validate.yml | CI |
| AC02 | APM-WEB-001 | T003 | `docs/agents/registry-view.mjs`, `docs/agents/app.mjs`, `docs/agents/index.html`, `docs/agents/style.css` | test/agent-farm-web.test.js::filters are conjunctive and empty matches are explicit<br>test/agent-farm-web.test.js::catalog provides only fixed public fetch and declarative controls | spectra-validate.yml | CI |
| AC03 | APM-WEB-001 | T002 | `docs/agents/registry-view.mjs`, `docs/agents/app.mjs` | test/agent-farm-web.test.js::comparison reports shared and exclusive exact labels only | spectra-validate.yml | CI |
| AC04 | APM-001 | T003 | `docs/agents/registry-view.mjs`, `docs/agents/app.mjs`, `docs/agents/index.html` | test/agent-farm-web.test.js::public view fails closed on private or malformed metadata<br>test/agent-farm-web.test.js::catalog provides only fixed public fetch and declarative controls | spectra-validate.yml | CI |
| AC05 | INV-SDD-001 | T005 | `docs/index.html`, `docs/ecosystem/APM-REGISTRY.md`, `docs/agents/index.html`, `docs/agents/style.css`, `harness/spectra-matrix.json`, `CHANGELOG.md` | test/agent-farm-web.test.js::catalog provides only fixed public fetch and declarative controls<br>test/repository-harness.test.js::repository SPECTRA matrix and verification harness are internally consistent | spectra-validate.yml | CI |

## Diagnostic local results (not CI or independent evidence)
- The five new contract tests initially failed because the implementation was absent; all passed once implemented.
- `node --test test/agent-farm-web.test.js`: 5 passing.
- `npm run verify`: 396 total, 395 passed, 1 skipped (out-of-tree independent MCP SDK client), 0 failed.
- `node --check docs/agents/app.mjs`: syntax OK.
- Real browser smoke was attempted with local Playwright, but installed Chromium wrapper points to a missing executable. Responsive layout, keyboard navigation and real browser rendering remain PENDING until an independent browser run; static tests are not browser evidence.
- This change is stacked on PR #76; main-targeted CI and independent owner review are pending after the parent is approved and merged. No deployment, agent execution or qualification is claimed.

## Governance changes
- `harness/spectra-matrix.json`: additive APM-WEB-001 requirement, ownership, artifacts and tests; no weakening of existing controls.
