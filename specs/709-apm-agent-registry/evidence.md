# Evidence — change 709

GitHub Spec Kit CLI 1.5.1 installed from official revision 76b80b5f439b7413978c2b28c752a09f92918b3e.
Local Codex skills integration initialized; specification, clarification scan, plan, tasks and read-only consistency analysis completed before implementation. The generated integration scaffolding remains local, not part of this proposal. Applicable baseline: cd3b55db2b48df75720f2e675b9a0859a3fb7e45; AGENTS.md invariants 1–8, INV-SDD-001, ADR-0022, AGENT-ARCHITECTURE and AUTONOMY-MODEL. No unresolved specification conflict found; the scope remains A1. 5/5 acceptance IDs mapped to 7 completed tasks.

| Requirement | Invariant | Task | Implementation | Test | Evidence | Result |
| --- | --- | --- | --- | --- | --- | --- |
| AC01 | APM-001 | T003 | `docs/ecosystem/apm-public-registry.v1.json` | test/apm-registry.test.js::public snapshot contains 21 distinct pinned declarative profiles | spectra-validate.yml | CI |
| AC02 | APM-001 | T002 | `lib/ecosystem/apm-registry.js` | test/apm-registry.test.js::rejects malformed, duplicate or authority-granting metadata | spectra-validate.yml | CI |
| AC03 | APM-001 | T005 | `lib/ecosystem/apm-registry.js`, `scripts/apm-registry.js` | test/apm-registry.test.js::local overlay preserves counts and rejects identity or source collisions<br>test/apm-registry.test.js::local CLI reads explicit overlay and reports a gap without writing | spectra-validate.yml | CI |
| AC04 | APM-001 | T005 | `lib/ecosystem/apm-registry.js`, `scripts/apm-registry.js` | test/apm-registry.test.js::discovery returns exact candidates, overlap and explicit gap only | spectra-validate.yml | CI |
| AC05 | INV-SDD-001 | T007 | `harness/spectra-matrix.json`, `docs/ecosystem/APM-REGISTRY.md`, `docs/ecosystem/AGENT-ARCHITECTURE.md`, `docs/ecosystem/README.md`, `docs/architecture/README.md`, `docs/architecture/decisions/0028-apm-registry.md`, `CHANGELOG.md` | test/repository-harness.test.js::repository SPECTRA matrix and verification harness are internally consistent<br>test/repository-navigation.test.js::documentation indexes do not contain broken local Markdown links | spectra-validate.yml | CI |

## Diagnostic local results (not CI or independent evidence)
- The new test suite initially failed because the registry module did not yet exist.
- `node --test test/apm-registry.test.js`: five tests passed after implementation.
- `npm run verify`: 391 total; 390 passed, 0 failed, 1 skipped.
- Local private overlay composition was verified without disclosing its contents: only aggregate counts were inspected. The public test uses synthetic overlay metadata.
- Commit history and SDD check to be verified against base and candidate SHA. Actual CI and owner review pending; do not infer evaluation of agents from these contract tests.

## Governance changes
- `harness/spectra-matrix.json`: additive APM-001 requirement, evidence and artefact binding. No existing checks, workflows or policies weakened.
