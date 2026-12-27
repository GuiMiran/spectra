Apply local AGENTS.md and docs/sdd-change-policy.md to $ARGUMENTS. Start or resume the Spec Kit change. Resolve affected Spectra invariants and trace links first. Stop if tooling, scope or permissions are missing. Verify and record evidence. Never self-approve.

Run the repository harness with `npm run verify`. For the two deterministic audits, run `node harness/run-audits.js`. Add `--strict` to fail README contract drift even when the README text is not yet migrated. The agent-instructions audit is a hard gate inside `scripts/verify-repository.js`.
