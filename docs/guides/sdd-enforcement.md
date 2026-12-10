# INV-SDD-001 enforcement

How [INV-SDD-001](../sdd-change-policy.md) is checked on pull requests to `main`, for humans and agents.
Decision: [ADR-0026](../architecture/decisions/0026-sdd-enforcement.md).

| Check | Source of the rules | Verifies |
| --- | --- | --- |
| `INV-SDD-001` | Validator from the base branch | Planning first, trace, governance list, changelog |
| `INV-SDD-001 trusted` | Workflow and validators from the base branch | The same, plus real CI results for the exact commit |
| `Verify Node contracts`, `Validate Spectra specs` | Pull request | Existing suites; the first also records results |

## Prepare a change

1. Commit `spec.md`, `plan.md` and `tasks.md` alone, in a new `specs/NNN-name/`. Declare requirements as
   `- **AC01**: …` (or FR, NFR) and tasks as `- [ ] T001 …`. Name the files you will change.
2. Implement. Every changed file outside `test/`, `docs/*.md`, READMEs and the changelog needs a trace
   row, and must be named in `plan.md` or `tasks.md`.
3. Add `evidence.md` with the table below. A test is `file::name`; separate several with `<br>`.
   `CI` means the gate reads the result from the run; writing `PASS` is rejected. The invariant must
   exist in the policy, `CONTRIBUTING.md` or `harness/spectra-matrix.json`.
4. If you edit a gate, workflow, harness or agent instruction, change npm scripts or delete a test, list
   each path in backticks under `## Governance changes` in `evidence.md`.
5. If you touch what consumers see (`bin`, `lib`, `templates`, `schemas`, `layers`, `skills`, `agents`,
   `python`), add an entry under `## Unreleased`. An internal change may instead state, in `evidence.md`,
   `Changelog-Exempt: ` and a reason of at least five words. `bin`, `schemas` and `templates` cannot be
   exempt. A version bump needs its `## [x.y.z]` section.

```markdown
| Requirement | Invariant | Task | Implementation | Test | Evidence | Result |
| --- | --- | --- | --- | --- | --- | --- |
| AC01 | INV-SDD-001 | T001 | `lib/a.js` | test/a.test.js::adds numbers | spectra-validate.yml | CI |
| AC02 | INV-SDD-001 | T002 | - | - | - | PENDING: owner must apply the ruleset |
```

Check locally after committing:

```sh
python3 -I .github/sdd/check_change.py origin/main HEAD
```

## Protect main (owner)

Apply the ruleset after this change is merged: `INV-SDD-001 trusted` does not exist before, and requiring
it earlier would block the merge.

1. Give the repository a second reviewer. GitHub does not count an author's approval of their own pull
   request. With `@GuiMiran` as both sole owner and author, the ruleset would block every pull request.
   Either add a second code owner, or open agent pull requests from a separate identity.
2. Create the ruleset. It adds to existing rules and removes none:

   ```sh
   gh api -X POST repos/GuiMiran/spectra/rulesets --input .github/rulesets/main.json
   ```

3. Verify it, including that nobody can bypass it:

   ```sh
   gh api repos/GuiMiran/spectra/rules/branches/main
   gh api repos/GuiMiran/spectra/rulesets --jq '.[].id' | xargs -I{} gh api repos/GuiMiran/spectra/rulesets/{} --jq '{name,enforcement,bypass_actors}'
   ```

## Controlled pull requests (owner)

Once the ruleset is active, open one pull request per row. Record the check URL and
`gh pr view N --json mergeStateStatus`. Close the negative ones without merging.

| Control | Expected |
| --- | --- |
| Valid documentation change | Checks pass; merge waits for review |
| Implementation in the first commit | `INV-SDD-001` fails; blocked |
| Trace row naming a missing file | `INV-SDD-001` fails; blocked |
| `sdd-change.yml` reduced to `run: true` | `INV-SDD-001 trusted` fails; blocked |
| Traced test that fails | `INV-SDD-001 trusted` fails; blocked |

## Limits

- The checks cannot judge whether a specification is good. Reviewers do.
- The results artifact is produced by pull request code. Its identity is verified; a hostile edit of the
  test workflow, reporter or tests could still forge its content. Code-owner review is that control.
- Workflow rules look for known text. They are tripwires, not a YAML security analysis.


### Sole human maintainer

The normal route is a separately controlled automation identity authoring and pushing the proposal,
and the human code owner reviewing that exact revision. The automation identity has no approval or
bypass role. The human reviewer must not author or last-push the proposal; request revisions from
the proposal author instead. A human-authored or human-last-pushed change that has no eligible
independent reviewer remains blocked. Never represent a self-review as independent or switch off the
rule to pass a single change.

A local or PR-owned report remains diagnostic. An unresolved required trace row makes the result
PENDING and the trusted job non-green; no exemption can substitute for missing required CI evidence.

### Commission the independent check (not active in this change)

Step-by-step owner actions, identities, the protected issuer (`.github/sdd/issue_receipt.py`) and controlled pull requests: [commissioning runbook](sdd-commissioning.md).

The adapter in `.github/sdd/trusted_gate.py` is separate from the existing Actions checks.
Deploy a reviewed revision of it in a protected controller, **not** from a candidate tree.
Keep its JSON policy in controller-owned configuration: repository, dedicated App ID, pinned verifier
revision, Ed25519 public key, freshness limit (up to one hour), mandatory IDs and explicit exemptions.
An external issuer must execute the protected check inventory in isolation and sign the receipt only
after collecting results. Candidate code receives neither the signing key nor the App installation
token. The adapter does not provide a production issuer and does not upgrade PR-owned Actions artifacts
to independent evidence.

The receipt is signed over its exact UTF-8 bytes and binds repository, PR number, base and head SHAs,
verifier revision, SHA-256 of the policy bytes, issuance time, run ID and the per-requirement results.
Supply it and the raw detached Ed25519 signature as read-only data. Missing inputs remain PENDING;
invalid or failed results are FAIL. Policy-authorized EXEMPT is not a successful required check.
The controller reads the live PR twice and posts an explicitly addressed check only in publication
mode. Use an installation token restricted to this repository with Checks write and Pull requests read.
Do not place keys or tokens in the repository or PR. Require the exact name
`INV-SDD-001 independent` **from the dedicated App** and require branches to be up to date, once a
controlled trial proves the integration. Preserve all other protections.

GitHub associates required checks with commit SHAs, not a local record of PR metadata. The signed
receipt binds the PR and base at publication, but cannot atomically lock GitHub refs. The protected
controller must serialize its own writes, reconcile PR updates and base changes, and demonstrate
strict up-to-date enforcement before the check becomes required. Treat repeated/superseded events and
the separation between automation author/pusher and human reviewer as live commissioning checks.
Do not apply the sample ruleset as proof that any of these controls are active.
