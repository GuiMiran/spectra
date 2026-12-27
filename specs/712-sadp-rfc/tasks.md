# Tasks

- [x] T001 Write `docs/rfcs/0001-sadp.md` (AC01, AC02).
- [x] T002 Link the RFC from `docs/README.md` (AC01).
- [x] T003 Run the repository checks and confirm that only documentation changed, apart from `test/sadp-rfc.test.js` (AC03).
- [x] T004 Add `test/sadp-rfc.test.js` with tests for AC02 and a changed-file scope check for AC03.
- [x] T005 Record R05 replay rejection and R08–R09 evidence binding, and disclose the Spec Kit process gap.
- [x] T006 Define the verifier record, `REJECTED` versus `PENDING`, `source` + `id` replay identity, and fail-closed AC03 scope.
- [x] T007 Give evidence failures precedence over `REJECTED`, and keep the AC03 allow-list read-only and limited to a change-712 diff.
- [x] T008 Require an authenticated verifier record, and check AC03 with repository invariants that do not depend on Git history.
- [x] T009 Cover the verdict in the verifier-record integrity check, reject stale records, and record the trusted-gate diff check for AC03.
