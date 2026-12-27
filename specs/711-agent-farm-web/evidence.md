# Evidence — change 711

GitHub Spec Kit 1.5.1 installed from official revision 76b80b5f439b7413978c2b28c752a09f92918b3e. Local Codex integration, template resolution, clarification scan, plan setup, tasks setup and read-only consistency scan completed before implementation. Integration scaffolding remains local. The planning-only commit precedes implementation. Original stacked baseline a7e26d593186feb7284d4f1f9d6c8ad842e2dc22 (change 709, PR #76). After PR #76 merged, `origin/main` at f76a5b53bb206b8125c9a5d33b6c9a340234af99 was merged into this branch without rewriting planning history. AGENTS.md invariants 1–8, INV-SDD-001, ADR-0028, APM-001 and autonomy model. 5/5 acceptance IDs and six tasks mapped; no new authority.

| Requirement | Invariant | Task | Implementation | Test | Evidence | Result |
| --- | --- | --- | --- | --- | --- | --- |
| AC01 | APM-WEB-001 | T002 | `docs/agents/registry-view.mjs`, `docs/agents/app.mjs` | test/agent-farm-web.test.js::public view preserves canonical profile identity and counts<br>test/agent-farm-web.test.js::catalog app renders public snapshot counts, cards and pinned sources | spectra-validate.yml | CI |
| AC02 | APM-WEB-001 | T003 | `docs/agents/registry-view.mjs`, `docs/agents/app.mjs`, `docs/agents/index.html`, `docs/agents/style.css` | test/agent-farm-web.test.js::filters are conjunctive and empty matches are explicit<br>test/agent-farm-web.test.js::catalog provides only fixed public fetch and declarative controls<br>test/agent-farm-web.test.js::catalog app filters cards, shows empty results and restores them on reset | spectra-validate.yml | CI |
| AC03 | APM-WEB-001 | T002 | `docs/agents/registry-view.mjs`, `docs/agents/app.mjs` | test/agent-farm-web.test.js::comparison reports shared and exclusive exact labels only<br>test/agent-farm-web.test.js::catalog app compares two distinct profiles and rejects a repeated selection | spectra-validate.yml | CI |
| AC04 | APM-001 | T006 | `docs/agents/registry-view.mjs`, `docs/agents/app.mjs`, `docs/agents/index.html` | test/agent-farm-web.test.js::public view fails closed on private or malformed metadata<br>test/agent-farm-web.test.js::public view matches merged registry repository and capability rules<br>test/agent-farm-web.test.js::catalog provides only fixed public fetch and declarative controls<br>test/agent-farm-web.test.js::catalog app rejects private, malformed and unavailable snapshots without rendering them | spectra-validate.yml | CI |
| AC05 | INV-SDD-001 | T005 | `docs/index.html`, `docs/ecosystem/APM-REGISTRY.md`, `docs/agents/index.html`, `docs/agents/style.css`, `harness/spectra-matrix.json`, `CHANGELOG.md` | test/agent-farm-web.test.js::catalog provides only fixed public fetch and declarative controls<br>test/repository-harness.test.js::repository SPECTRA matrix and verification harness are internally consistent | spectra-validate.yml | CI |

## Diagnostic local results (not CI or independent evidence)
- The original five contract tests initially failed because the implementation was absent; they passed once implemented.
- PR #78 Copilot review found that those tests never executed `docs/agents/app.mjs`. Follow-up tests now load the module against a minimal in-process DOM and stubbed same-origin fetch, covering rendering, filtering, empty results, reset, comparison and snapshot rejection. No external DOM package was added.
- After merging change 709, presentation validation was aligned with the merged registry: repository names may start with punctuation except `.` and `..`, and sparse capability arrays are rejected.
- `node --test test/agent-farm-web.test.js`: 10 passing.
- `npm run verify`: 409 total, 408 passed, 1 skipped (out-of-tree independent MCP SDK client), 0 failed.
- `node --check docs/agents/app.mjs`: syntax OK.
- `python3 -I .github/sdd/check_change.py origin/main HEAD` is required after each commit; CI results for the exact successor-PR commit remain the trusted evidence.
- Real browser smoke was attempted earlier with local Playwright, but installed Chromium wrapper points to a missing executable. Responsive layout, keyboard navigation and real browser rendering remain diagnostic gaps; the Node DOM tests are not a substitute for an independent browser run.
- Independent owner review is pending on the successor pull request to `main`. No deployment, agent execution or qualification is claimed.

## Governance changes
- `harness/spectra-matrix.json`: additive APM-WEB-001 requirement, ownership, artifacts and tests; no weakening of existing controls.
