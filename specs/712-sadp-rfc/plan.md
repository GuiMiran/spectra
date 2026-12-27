# Plan

Baseline: `main` at cd3b55d. Governing rule: INV-SDD-001.

1. Write `docs/rfcs/0001-sadp.md` with status, prior work, attributes, rules, bindings, acceptance
   criteria, threats, limits and open questions.
2. Link it from `docs/README.md`.
3. Record evidence. The index link is checked by `test/repository-navigation.test.js`.
4. Add `test/sadp-rfc.test.js` so AC02 and AC03 have CI results instead of PENDING rows. The AC02 tests
   check that the RFC contains the statements that requirement names, including replay rejection and
   evidence bound to the submitted result. The AC03 test checks the changed-file scope against the
   allow-list in `spec.md`, and falls back to repository invariants when a shallow clone cannot name
   the merge-base. Whether the framing and sources are sound stays with human review.

No ADR: an RFC in draft is a proposal, not a durable decision.
No changelog entry: nothing a package consumer can call changes.

Scope note: step 4 adds one file under `test/`. The change is documentation plus that test,
not documentation only; no CLI, schema, runtime, network, permission or agent instruction changes.
