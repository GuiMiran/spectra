# Evidence

| Requirement | Invariant | Task | Implementation | Test | Evidence | Result |
| --- | --- | --- | --- | --- | --- | --- |
| AC01 | INV-SDD-001 | T002 | `docs/README.md`, `docs/rfcs/0001-sadp.md` | test/repository-navigation.test.js::documentation indexes do not contain broken local Markdown links | spectra-validate.yml | CI |
| AC02 | INV-SDD-001 | T001 | `docs/rfcs/0001-sadp.md`, `test/sadp-rfc.test.js` | test/sadp-rfc.test.js::SADP RFC presents itself as a profile, credits prior work and states its limits<br>test/sadp-rfc.test.js::SADP RFC requires replay rejection and binds evidence to the submitted result<br>test/sadp-rfc.test.js::SADP RFC records the verifier verdict and defines REJECTED separately from PENDING | spectra-validate.yml | CI |
| AC03 | INV-SDD-001 | T003 | `docs/README.md`, `docs/rfcs/0001-sadp.md`, `test/sadp-rfc.test.js` | test/sadp-rfc.test.js::SADP change stays within documentation, specs/712-sadp-rfc and test/sadp-rfc.test.js | spectra-validate.yml | CI |

## Local run

`npm run verify` on Linux with Node 22: 386 tests, 385 passed, 0 failed, 1 skipped. Diagnostic only; CI decides.
After adding `test/sadp-rfc.test.js`, `npm run verify` on Linux with Node 24: 388 tests, 387 passed, 0 failed, 1 skipped. Diagnostic only; CI decides.
After merging `origin/main` at `f76a5b5`, `npm run verify` on Linux with Node 22: 401 tests, 400 passed, 0 failed, 1 skipped. Diagnostic only; CI decides.
After merging `origin/main` at `5cea8d7` and addressing the Copilot review, `npm run verify` on Linux with Node 22: 412 tests, 411 passed, 0 failed, 1 skipped. Diagnostic only; CI decides.
After addressing the remaining review threads, `npm run verify` on Linux with Node 22: 413 tests, 412 passed, 0 failed, 1 skipped. Diagnostic only; CI decides.

## Limitations

- The automated tests cover the index link and check that the RFC contains the statements AC02
  names: that it is a profile, credits FIPA ACL, CloudEvents and A2A, disclaims novelty, states its limits,
  requires replay rejection keyed by `source` + `id`, binds evidence to the submitted result, requires
  `sadpcriterion` to be authorized by `sadpspec`, records the verdict in a verifier record, and defines
  `REJECTED` separately from `PENDING`. They do not judge whether the framing is sound or the sources
  are accurate, and they do not check external links. That review stays with the reviewer.
- AC03 is checked by `test/sadp-rfc.test.js` without network access. When Git can name the merge-base
  and the diff includes a change-712 path, the test fails if any changed path is outside
  `docs/rfcs/0001-sadp.md`, `docs/README.md`, `specs/712-sadp-rfc/` and `test/sadp-rfc.test.js`. A later
  unrelated change does not inherit that allow-list. The trusted gate still checks the exact pull
  request diff with full history. The test also checks that `package.json`, `bin/spectra.js` and the
  runtime directories add no SADP implementation. The RFC sentence that the change adds no command,
  schema, layer or permission remains a documentation claim.
- Spec Kit process gap, disclosed and not rewritten: `docs/sdd-change-policy.md` requires Spec Kit
  specify, plan, tasks and consistency analysis, and says existing work without that process should
  recover through a fresh change. This change already has planning-first history (`cfefde2` contains only
  `spec.md`, `plan.md` and `tasks.md`) and `check_change.py` accepts that history. Spec Kit CLI
  1.5.2.dev0 was available when the draft was written, but those commands were not run; the planning
  files were written by hand. This update does not rewrite that history and does not open a fresh
  `specs/NNN-*` change. The owner decides whether the disclosed gap is acceptable for this draft.
- Sources: the FIPA page, the CloudEvents specification and the LatentMAS paper were read through
  automated extraction, the last one in part. NACP was read at commit `3cb636d`, not executed. A2A and
  Interlat were checked from search extracts. The Microsoft AI draft was seen only through press reports.
- Drafted with an AI assistant from the owner's direction. No independent review yet.
