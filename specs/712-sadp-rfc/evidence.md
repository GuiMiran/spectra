# Evidence

| Requirement | Invariant | Task | Implementation | Test | Evidence | Result |
| --- | --- | --- | --- | --- | --- | --- |
| AC01 | INV-SDD-001 | T002 | `docs/README.md`, `docs/rfcs/0001-sadp.md` | test/repository-navigation.test.js::documentation indexes do not contain broken local Markdown links | spectra-validate.yml | CI |
| AC02 | INV-SDD-001 | T001 | `docs/rfcs/0001-sadp.md` | - | - | PENDING: human review of framing and sources |
| AC03 | INV-SDD-001 | T003 | `docs/README.md`, `docs/rfcs/0001-sadp.md` | - | - | PENDING: reviewer confirms documentation-only diff |

## Local run

`npm run verify` on Linux with Node 22: 386 tests, 385 passed, 0 failed, 1 skipped. Diagnostic only; CI decides.

## Limitations

- The automated test covers the index link. It does not check the content of the RFC or its external links.
- Spec Kit CLI 1.5.2.dev0 was available, but the planning files were written by hand following the policy;
  its specify, plan, tasks and analyze commands were not run. The reviewer decides whether that is acceptable.
- Sources: the FIPA page, the CloudEvents specification and the LatentMAS paper were read through
  automated extraction, the last one in part. NACP was read at commit `3cb636d`, not executed. A2A and
  Interlat were checked from search extracts. The Microsoft AI draft was seen only through press reports.
- Drafted with an AI assistant from the owner's direction. No independent review yet.
