# Evidence

| Requirement | Invariant | Task | Implementation | Test | Evidence | Result |
| --- | --- | --- | --- | --- | --- | --- |
| AC01 | INV-SDD-001 | T002 | `docs/README.md`, `docs/rfcs/0001-sadp.md` | test/repository-navigation.test.js::documentation indexes do not contain broken local Markdown links | spectra-validate.yml | CI |
| AC02 | INV-SDD-001 | T001 | `docs/rfcs/0001-sadp.md`, `test/sadp-rfc.test.js` | test/sadp-rfc.test.js::SADP RFC presents itself as a profile, credits prior work and states its limits | spectra-validate.yml | CI |
| AC03 | INV-SDD-001 | T003 | `docs/README.md`, `docs/rfcs/0001-sadp.md` | test/sadp-rfc.test.js::SADP RFC states it adds no command, schema, layer or permission | spectra-validate.yml | CI |

## Local run

`npm run verify` on Linux with Node 22: 386 tests, 385 passed, 0 failed, 1 skipped. Diagnostic only; CI decides.
After adding `test/sadp-rfc.test.js`, `npm run verify` on Linux with Node 24: 388 tests, 387 passed, 0 failed, 1 skipped. Diagnostic only; CI decides.
After merging `origin/main` at `f76a5b5`, `npm run verify` on Linux with Node 22: 401 tests, 400 passed, 0 failed, 1 skipped. Diagnostic only; CI decides.

## Limitations

- The automated tests cover the index link and check that the RFC contains the statements AC02 and AC03
  name: that it is a profile, credits FIPA ACL, CloudEvents and A2A, disclaims novelty, states its limits
  and adds no command, schema, layer or permission. They do not judge whether the framing is sound or the
  sources are accurate, and they do not check external links. That review stays with the reviewer.
- AC03 asked for a documentation-only change. Adding `test/sadp-rfc.test.js` adds one test file, so the
  diff is documentation plus that test. No CLI, schema, runtime, network, permission or agent instruction
  changes. The reviewer decides whether the test file is acceptable under AC03.
- Spec Kit CLI 1.5.2.dev0 was available, but the planning files were written by hand following the policy;
  its specify, plan, tasks and analyze commands were not run. The reviewer decides whether that is acceptable.
- Sources: the FIPA page, the CloudEvents specification and the LatentMAS paper were read through
  automated extraction, the last one in part. NACP was read at commit `3cb636d`, not executed. A2A and
  Interlat were checked from search extracts. The Microsoft AI draft was seen only through press reports.
- Drafted with an AI assistant from the owner's direction. No independent review yet.
