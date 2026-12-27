# Tasks: Fail-closed governance
## Phase 1: Setup
- [x] T001 Freeze main and prior #83 revision; commit spec.md, plan.md, tasks.md together before changes (FR-001).
## Phase 2: Foundation
- [x] T002 Reapply pinned #83 non-spec proposal files preserving provenance; add A2 negative regression tests before strengthening code in test/agent-instructions-audit.test.js and test/readme-audit.test.js (FR-001, FR-006).
## Phase 3: User story 1 (P1)
- [x] T003 [US1] Test ownerless, malformed, missing owner routes and canonical trust change in test/agent-instructions-audit.test.js; confirm red (FR-002/003).
- [x] T004 [US1] Enforce named owner entries and canonical trust policy in harness/agent-instructions-audit.js; update fixtures (FR-002/003).
## Phase 4: User story 2 (P1)
- [x] T005 [US2] Test comment/fence-only route and missing/wrong/symlink target in test/agent-instructions-audit.test.js; confirm red (FR-004).
- [x] T006 [US2] Implement operative marker and contained route checks in harness/agent-instructions-audit.js; fixture targets (FR-004).
## Phase 5: User story 3 (P1)
- [x] T007 [US3] Test default and strict stale README failures in test/readme-audit.test.js; confirm red (FR-005).
- [x] T008 [US3] Align README.md and README.es.md source MCP sections; enforce strict default in harness/readme-audit.js, harness/run-audits.js and scripts/verify-repository.js (FR-005).
## Phase 6: Verification
- [x] T009 Update harness/README.md, matrix, changelog, protected governance list and evidence.md; narrow tests, npm run verify, SDD check, validator and require CI on exact head (FR-006).
- [ ] T010 Independent code-owner review and effective owner rules verification; no merge by author (FR-006).
Dependencies: T001→T002→T003/T005/T007 (different test regions; execute sequentially for clarity), then T004→T006→T008→T009→T010. MVP ownership and trust; remaining routes and documentation required for closure.

## Review follow-up (FR-004, FR-005, FR-006)
- [x] T011 [US2] Reproduce fake fenced closers in test/agent-instructions-audit.test.js, then repair harness/agent-instructions-audit.js and repeat valid fence cases.
- [x] T012 [US3] Reproduce missing/stale Spanish MCP instructions in test/readme-audit.test.js, then repair harness/readme-audit.js with symmetric positive references and explicit stale wording checks.
- [x] T013 Run narrow and full repository verification and base SDD check; update evidence.md. Await fresh independent review.
- [x] T014 [US3] Reproduce punctuation/length and soft-wrap bypasses in Spanish MCP paragraph and ensure unrelated roadmap paragraph does not trigger; harden paragraph-based stale claim detection (FR-005).
- [x] T015 Run narrow/full verification and exact base check; record evidence (FR-006). Obtain refreshed review for the new head.
- [x] T016 [US3] Reproduce literal-comment hiding in README with inline code, fenced/indented code, escaped syntax and HTML entities; add block/format/link and hidden-comment cases (FR-005).
- [x] T017 Vendor and verify pinned Markdown-it parser with license notices in harness/vendor/markdown-it-14.4.1.cjs and harness/vendor/markdown-it-NOTICES.md; implement projected Markdown tokens in harness/readme-markdown.js; migrate harness/readme-audit.js; document and trace via harness/README.md and harness/spectra-matrix.json (FR-005/006).
- [x] T018 Execute narrow/full checks, exact base SDD verification and record evidence; fresh CI/review required (FR-006).
- [x] T019 Verify the security-selected 14.4.1 bundle and exact component pins, replace earlier pin, record source evidence and run fresh full verification (FR-006).
- [x] T020 Reproduce non-HTTP and network-path link false positives; centralize local-link extraction in harness/readme-markdown.js and use it in both auditors, preserving relative missing-target failures (FR-005/006).
- [x] T021 Reproduce existing outside-file links and symbolic-link escapes; implement shared lexical and filesystem confinement for harness/readme-markdown.js, harness/readme-audit.js and scripts/verify-repository.js. Keep valid relative/root paths and reject real missing targets (FR-005/006).
