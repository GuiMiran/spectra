# Evidence

Spec Kit CLI 1.5.0. Baseline 249f0be reproduced 124 failures on Windows, including custody digests and Git initialization against `os.devNull`. The same baseline passed 384 tests on Ubuntu. CI and reviewer evidence are pending.

| Requirement | Invariant | Task | Implementation | Test | Evidence | Result |
| --- | --- | --- | --- | --- | --- | --- |
| AC01 | INV-SDD-001 | T001 | `.gitattributes` | `test/a1-projection.test.js` | `npm run verify` | Pending CI |
| AC02 | INV-SDD-001 | T002 | `test/sdd-change.test.js`, `test/sdd-issuer.test.js` | `test/sdd-change.test.js`, `test/sdd-issuer.test.js` | `npm run verify` | Pending CI |
| AC03 | INV-SDD-001 | T003 | `lib/trace/compute.js`, `lib/trace/source-roots.js`, `lib/mcp/tools.js`, `lib/mcp/workspace.js`, `bin/spectra.js` | `test/trace-characterization.test.js`, `test/trace-source-roots.test.js`, `test/mcp.server.test.js` | `npm run verify` | Pending CI |

The focused trace tests compare portable relative paths while preserving the original golden files.

The signed-receipt issuer requires POSIX private-key permissions. Tests that must pass that boundary are skipped on Windows and remain enabled on POSIX. The Windows suite still checks signed receipt verification and the issuer's early rejection cases.
