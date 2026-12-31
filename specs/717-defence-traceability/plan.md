# Plan

Baseline: `main` at 707be42. Governing rule: INV-SDD-001.

1. Write `docs/guides/defence-traceability.md`: principles, OWASP map, limits.
2. Link it from `docs/README.md`.
3. Add `test/defence-traceability.test.js`: the map is complete, and the limits are reproduced against
   `lib/verification/` and `spectra trace`. If a limit is fixed later, its test fails and the guide must change.

No ADR: guidance, not an architectural decision. No changelog entry: no public path changes.
