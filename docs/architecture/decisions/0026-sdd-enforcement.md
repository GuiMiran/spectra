# ADR-0026 — Base-side enforcement of INV-SDD-001

Status: proposed for maintainer review. Date: 2026-12-06. Change: `specs/703-sdd-enforcement`.

The INV-SDD-001 check ran from a workflow the pull request could edit, and accepted self-reported
evidence. A commit cannot contain its own SHA, so evidence bound to a commit cannot be committed in it.

Decision:

- `evidence.md` maps requirement, invariant, task, implementation and test. CI supplies the results.
- A `pull_request_target` workflow judges the change with the base branch's validators. It has read-only
  permissions, fetches pull request objects and never executes them.
- It accepts results only from the validator run of the exact head commit, as reported by the GitHub API.
- The existing `pull_request` check stays, so this change is still judged by the previous rules.
- The ruleset is versioned in `.github/rulesets/main.json`; only the owner applies it.

Consequences: changes to the gate take effect one merge later. Independent review needs a second
identity. Adding a step that runs pull request code to the trusted workflow would be a vulnerability.

Rejected: committing results (stale by construction); a third-party policy service (new dependency and
trust boundary); `workflow_run` (needs write access to report a status).

See the [enforcement guide](../../guides/sdd-enforcement.md).
