# Feature Specification: APM capability qualification

**Branch**: 710-apm-capability-qualification | **Created**: 2026-12-23 | **Status**: Planning only — blocked by review and merger of change 709 (PR #76)
**Source**: [Issue #77](https://github.com/GuiMiran/spectra/issues/77); APM-001, ADR-0028 and A1 autonomy boundary.

## User scenarios

### US1 — Record a scoped assessment without a false certification (P1)
As a quality engineer, I need a reproducible link from a declared profile and capability to an observed task and evidence.
- **AC01**: Define a closed, versioned assessment record with exact registry ID, profile source repository/revision/blob, declared capability, implementation repository/revision, task and scope identifiers, harness check ID, evidence SHA-256, observation kind and outcome. For submitted evidence, validate bytes against the digest and identity against the selected registry; distinguish static, mocked, directly exercised and reviewed evidence. Do not equate any diagnostic record with authorization.
- **AC02**: Missing, stale, mismatched, unsupported or untrusted evidence is NOT_EVALUATED (with a reason); preserve observed FAIL on valid bound failing evidence. A reported PASS remains a scoped observation, not a qualification. No record may award itself independent status; meaningful qualification is a separate authorized review outside this tool. No automatic registry status updates or scores.

### US2 — Find gaps before designing additional profiles (P2)
As a maintainer, I want to compare coverage and proposed reuse without mistaking declaration for verified behavior.
- **AC03**: Return deterministic, exact capability coverage (declared candidates, overlap, gap, bound diagnostic evidence with scope, excluded out-of-domain candidates with reason). No new profile creation, compatibility scoring or runtime selection. Do not silently erase failures or collapse distinct source identities.

### US3 — Protect the evidence boundary (P1)
- **AC04**: Negative controls for wrong profile/blob/revision/task, changed evidence bytes, expired or future evidence, self-asserted independent review, unsupported claims, no-op checks, duplicate/malformed records and non-public input to the public view. Use synthetic fixtures only in public source and CI; private overlays/receipts are explicit local-only inputs, never logged, committed or uploaded. Invalid inputs return generic errors. Perform no network requests or execution of profile contents.
- **AC05**: Add a harness trace and ADR for the read-only assessment boundary; establish deterministic tests, independent review and exact-head CI before integration. Actual agent assessments and reviewer acceptance stay pending until authorized evidence exists.

## Success criteria and non-goals
A receipt cannot turn DECLARED into a qualified or active agent. Unknown is not FAIL, and static or mocked data cannot prove direct behavior. A current profile's identity is not an alias for a component name. Existing 21 public profiles remain unchanged, no private identities appear in public artifacts. No external discovery, dispatch, training, self-modification, reproduction, credentials, deployment or scoring. A1 proposal-only.

## Clarification
The initial contract is offline evidence characterization, not independent review authentication or a new execution harness. Any future authentication mechanism must reuse an authorized, separately reviewed verifier and trust policy. A timestamp and digest are not authentication. Freshness uses an explicit reference date and reviewed assessment window, never a hidden or automatic promotion. No claims are made about agent intelligence or improvement.
