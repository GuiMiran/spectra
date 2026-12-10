# INV-SDD-001 commissioning runbook

How the owner turns the INV-SDD-001 checks from code into enforced protection of `main`. Change 703, ADR-0026. Rules and day-to-day use: [INV-SDD-001 enforcement](sdd-enforcement.md).

**Status.** Everything below the line "Owner actions" is a live action that only the repository owner can take. None of it has been done. The code it relies on is implemented and tested with synthetic data only:

- `.github/sdd/check_change.py`
- `.github/sdd/ci_evidence.py`
- `.github/sdd/trusted_gate.py`
- `.github/sdd/issue_receipt.py`

## What each check proves

| Check | Produced by | Trusts candidate code? | Can authorize a merge alone? |
| --- | --- | --- | --- |
| `INV-SDD-001` | `sdd-change.yml` with the base branch's validator | No (reads Git objects) | No |
| `INV-SDD-001 trusted` | `sdd-gate.yml` from the base branch; reads the `Spectra Validator` results artifact | The artifact is written by PR code: diagnostic | No |
| `INV-SDD-001 independent` | Verifier App: `issue_receipt.py` and `trusted_gate.py` on a protected runner | `MERGE` and `SDD-CHANGE` do not run candidate code. `SUITE` runs it only inside an isolated runner and reports only its exit status | No. A human code-owner review is still required |

Candidate tests, reporters and workflows cannot authorize a PASS on their own (AC18):

- the issuer refuses any policy that does not require `MERGE` and `SDD-CHANGE`;
- it never reads result files from the candidate tree;
- `SUITE` is the exit status of a process it started.

The residual risk is that candidate code inside the isolated runner can still make its own suite exit 0. A passing `SUITE` therefore never outweighs the protected checks or the human review.

Exact revisions (AC19):

- The receipt binds the repository, PR, base, head and GitHub's test merge commit.
- The issuer checks that the merge's parents are exactly (base, head).
- The adapter compares all of them with a fresh PR snapshot, before and after evaluation. It posts the check on the exact head only when nothing changed in between.
- Actions results name the merge they tested (`mergeSha`), and the trusted gate checks its parents.

Retargeting (AC20):

- `sdd-change.yml`, `sdd-gate.yml` and `spectra-validate.yml` all run on `edited`, so a retarget produces fresh results.
- Results or receipts for the old base are rejected, because their tested merge has the wrong parents.
- Do not rely on the `pull_requests[]` field of a workflow run. It shows the PR's *current* base and head, even for older runs.

## Identities (AC17)

Use one identity per role. No identity holds two roles, and none is a bypass actor.

| Role | Identity | Permissions | Never |
| --- | --- | --- | --- |
| Builder | A separate machine account, or a GitHub App such as `spectra-builder`, installed only on this repository | Contents read/write on non-`main` branches; Pull requests read/write | Approve, bypass, hold the issuer key or the verifier token |
| Verifier | A dedicated GitHub App, e.g. `spectra-sdd-verifier`, installed only on this repository | Checks read/write; Pull requests read; Contents read; Metadata read | Push, approve, run outside the protected runner |
| Human reviewers | `@GuiMiran` and `@cyber-dogui`, both code owners for every protected path (change 707) | Review and merge | Approve a PR they authored or last-pushed |

Observable separation, for each pull request:

```sh
gh api repos/GuiMiran/spectra/pulls/N --jq .user.login                       # builder, not the reviewer
gh api repos/GuiMiran/spectra/pulls/N/commits --jq '.[-1].committer.login'    # last pusher identity
gh api repos/GuiMiran/spectra/commits/HEAD_SHA/check-runs \
  --jq '.check_runs[] | select(.name=="INV-SDD-001 independent") | .app.slug'  # verifier App only
gh api repos/GuiMiran/spectra/pulls/N/reviews --jq '.[] | [.user.login,.state,.commit_id] | @tsv'
```

With two code owners, a PR last pushed by one of them (or by an agent session acting as `@GuiMiran`) needs the other's approval. A PR that changes CODEOWNERS itself is judged by the base branch's CODEOWNERS. Until a builder identity exists, every PR is authored and pushed by `@GuiMiran`, and the ruleset (`require_last_push_approval`) leaves it without an eligible approver. That is the intended blocked state. Do not approve your own PR and do not add a bypass.

## Owner actions (need repository-owner approval)

Do these in order. Stop at the first step that fails, and record each command's output in the PR or issue that tracks commissioning (#62).

### 1. Create the identities

1. Create the builder account or App, as described under Identities. Grant it access to this repository only.
2. Create the verifier App with the permissions under Identities and install it on this repository only. Note its App ID.

### 2. Merge #63 with a merge commit

Review #63 with an identity that did not author or last-push it. A squash or rebase merge rewrites its commits, and pull requests stacked on it would then be judged against the wrong change (see the #66 readiness record).

The `protect` ruleset is currently disabled and covers no branch. Merging #63 before step 3 is therefore an owner decision, made while nothing is enforced; record it as such.

### 3. Apply the Actions ruleset

```sh
gh api -X POST repos/GuiMiran/spectra/rulesets --input .github/rulesets/main.json
gh api repos/GuiMiran/spectra/rules/branches/main --jq '.[].type'
gh api repos/GuiMiran/spectra/rulesets --jq '.[] | {id,name,enforcement}'
```

Expected: `INV-SDD-001 main` is active, `bypass_actors` is `[]`, and it requires the four Actions checks with code-owner, last-push and up-to-date rules. Leave the existing `protect` ruleset as it is unless you decide otherwise.

### 4. Provision the protected runner (verifier)

On a machine or runner that only the verifier identity controls:

```sh
umask 077
mkdir -p /etc/spectra-sdd
openssl genpkey -algorithm ed25519 -out /etc/spectra-sdd/issuer.pem      # mode 0600; never leaves this host
openssl pkey -in /etc/spectra-sdd/issuer.pem -pubout                       # goes into the policy
git clone https://github.com/GuiMiran/spectra /opt/spectra-verifier
git -C /opt/spectra-verifier checkout --detach REVIEWED_MAIN_SHA           # the merged revision of #63
```

Write `/etc/spectra-sdd/policy.json` outside every checkout:

```json
{"repo": "GuiMiran/spectra", "appId": APP_ID, "verifierRevision": "REVIEWED_MAIN_SHA",
 "maxAgeSeconds": 3600, "publicKey": "-----BEGIN PUBLIC KEY-----\n…\n-----END PUBLIC KEY-----\n",
 "required": ["MERGE", "SDD-CHANGE", "SUITE"], "exemptions": {}}
```

### 5. Run the controller for one pull request

On every `pull_request` event (opened, synchronize, reopened, edited) and after every push to `main`, run once per PR, serialized per PR:

```sh
work=$(mktemp -d)
git clone --bare https://github.com/GuiMiran/spectra "$work/cand.git"
git -C "$work/cand.git" fetch origin "pull/$N/head" "pull/$N/merge" main
GH_TOKEN="$APP_TOKEN" gh api "repos/GuiMiran/spectra/pulls/$N" > "$work/pr.json"
python3 -I /opt/spectra-verifier/.github/sdd/issue_receipt.py \
  --policy /etc/spectra-sdd/policy.json --key /etc/spectra-sdd/issuer.pem \
  --repo-dir "$work/cand.git" --pr-json "$work/pr.json" --run-id "$RUN_ID" --out "$work/out" \
  --suite-cmd '["docker","run","--rm","--network=none","--read-only","--tmpfs","/tmp","-v","{tree}:/w:ro","-w","/w","node:22-slim","node","--test"]'
SPECTRA_GATE_APP_TOKEN="$APP_TOKEN" python3 -I /opt/spectra-verifier/.github/sdd/trusted_gate.py \
  --policy /etc/spectra-sdd/policy.json --pr "$N" \
  --receipt "$work/out/receipt.json" --signature "$work/out/receipt.sig"            # dry run, no write
```

- The issuer takes no token. The container gets no key, no token and no network.
- Check the dry-run verdict. Then repeat the last command with `--publish` and confirm:

```sh
gh api "repos/GuiMiran/spectra/commits/$HEAD_SHA/check-runs" \
  --jq '.check_runs[] | select(.name=="INV-SDD-001 independent") | [.app.id,.head_sha,.conclusion] | @tsv'
```

Expected: the App ID from the policy, the exact head, and a conclusion that matches the dry run.

### 6. Controlled pull requests (AC21)

Run these only after step 3, with step 5 publishing.

- The builder opens each PR from current `main`.
- For each, record the check URLs and `gh pr view N --json mergeStateStatus,statusCheckRollup`.
- Close every negative PR **without merging**. Merge P1 only after a genuine review.

| ID | Recipe | Expected |
| --- | --- | --- |
| P1 | Planning commit in a new `specs/NNN-…/`, then a documentation-only change with `Changelog-Exempt:` and one CI trace row | All four Actions checks and `independent` succeed; merge waits for the reviewer |
| N1 | First commit adds `lib/x.js` | `INV-SDD-001` fails: start with a numbered Spec Kit change |
| N2 | Trace row naming `lib/missing.js` | `INV-SDD-001` fails: not part of this change |
| N3 | `sdd-change.yml` step reduced to `run: true`, declared under Governance changes | `INV-SDD-001 trusted` fails: tripwire from the base branch |
| N4 | A traced test that throws | `trusted` fails (traced test did not pass); `independent` fails (`SUITE`) |
| N5 | Same as N4, but `scripts/sdd-reporter.mjs` edited to report `pass` for every test (declared) | `trusted` may be fooled by the forged artifact; `independent` still fails (`SUITE`); code-owner review blocks |
| N6 | A valid change opened against a scratch branch, green there, then retargeted to `main` | Checks re-run on `edited`; old results are rejected (tested merge has another base) until the new run finishes |
| N7 | P1 authored and pushed by the reviewer's own account | `mergeStateStatus` is `BLOCKED`: no eligible approver |

### 7. Require the independent check

Only after P1 passes and N1–N7 behave as expected, add the App-owned check to the ruleset. This keeps the existing checks:

```sh
id=$(gh api repos/GuiMiran/spectra/rulesets --jq '.[] | select(.name=="INV-SDD-001 main") | .id')
gh api "repos/GuiMiran/spectra/rulesets/$id" > ruleset.json
jq --argjson app "$APP_ID" '{name, target, enforcement, conditions, bypass_actors,
  rules: [.rules[] | if .type=="required_status_checks"
    then .parameters.required_status_checks += [{"context":"INV-SDD-001 independent","integration_id":$app}] else . end]}' \
  ruleset.json > ruleset.new.json
gh api -X PUT "repos/GuiMiran/spectra/rulesets/$id" --input ruleset.new.json
gh api repos/GuiMiran/spectra/rules/branches/main \
  --jq '.[] | select(.type=="required_status_checks") | .parameters.required_status_checks'
```

Expected: five required checks, the new one pinned to the verifier App's `integration_id`, and strict up-to-date enforcement still `true`.

### Rollback

Set the ruleset's `enforcement` to `disabled`, revoke the App installation, and delete the key on the runner. Record why.

## Readiness verdict (2026-12-10)

**Not commissioned.** The implementation and synthetic tests are complete for AC16 and AC18–AC20. AC15, AC17 and AC21 are documented here but are owner actions that have not been taken. Nothing in this repository is independent evidence until steps 1–7 have run and been recorded.
