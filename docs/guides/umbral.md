# Umbral: synthetic release-transition control

Umbral is a local SPECTRA/GUIDO evaluation fixture, not a production release
gate. Its example contract permits `PreReady → Ready → Release` but rejects
`PreReady → Release` with HTTP 409 and `TRANSITION_NOT_ALLOWED`, preserving
the resource state.

Run it from the repository root with Node.js 18 or later:

```sh
node evals/umbral.mjs
```

The script starts a temporary HTTP server bound to loopback, prints one JSON
record per variant and exits nonzero if observations differ from expectations.
The existing `npm run verify` CI job exercises it through the Node test suite.

| Variant | Valid-path smoke | Smoke plus rejection checks |
| --- | --- | --- |
| Reference | Pass | Pass |
| Direct jump permitted | Pass | Fail |
| Rejection returns the expected error but changes the state | Pass | Fail |
| Rejection returns the wrong domain error | Pass | Fail |

The independent GET before and after the attempt catches a state change even
when the rejected POST returns the expected status and domain code. This only
checks observable state at readback time: it does not establish transactional
rollback or the absence of downstream effects. The experiment uses no remote
API, credentials, production release policy or agent.

## Can a green report be wrong?

Run `node evals/umbral-evidence.mjs` in a Git checkout. Look at rejects-but-writes:
the API reports a conflict, yet a second read exposes the forbidden state change.
The evaluator ignores the reported gate and recomputes a decision per variant.
Only the reference is eligible. Try --review to simulate changed acceptance
criteria: the reference now requires HUMAN_REVIEW and failures remain visible.
A successful demo process means calibration ran, not that all candidates passed.

The evaluate function takes records for ONE candidate and a separately supplied
expected context. Missing checks give NO_EVIDENCE; wrong run/revision, duplicate
records or invalid types cannot pass. Fixture crashes abort the demo. Treat any
missing report or process error as inconclusive, never approval.

This is independent decision logic, not independent custody. It trusts fixture
predicates. HEAD is a label, not proof of a clean checkout. The review flag is
manual. Before enforcing in CI, protect the observer and policy, derive review
from a trusted diff, bind artifacts to an immutable build and attempt, and retain
raw observations. No deployment, remote agent, Azure or SoQATest integration.
See [change 702](../../specs/702-umbral-evidence/evidence.md).
