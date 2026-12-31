# Evidence

| Requirement | Invariant | Task | Implementation | Test | Evidence | Result |
| --- | --- | --- | --- | --- | --- | --- |
| AC01 | INV-SDD-001 | T001 | `docs/guides/defence-traceability.md`, `docs/README.md` | test/repository-navigation.test.js::documentation indexes do not contain broken local Markdown links | spectra-validate.yml | CI |
| AC02 | INV-SDD-001 | T001 | `docs/guides/defence-traceability.md` | test/defence-traceability.test.js::defence guide maps every OWASP agentic risk to a layer and a check | spectra-validate.yml | CI |
| AC03 | INV-SDD-001 | T002 | `docs/guides/defence-traceability.md`, `test/defence-traceability.test.js` | test/defence-traceability.test.js::defence guide limit: verify rejects failed evidence but accepts it once edited by hand<br>test/defence-traceability.test.js::defence guide limit: trace misses an untagged file and a change in a tagged one | spectra-validate.yml | CI |

## Limitations

- The tests check that the OWASP map is complete, not that each proposed check is adequate.
- The planning files were written by hand; the Spec Kit commands were not run.
- Drafted with an AI assistant from the owner's direction. No independent review yet.
