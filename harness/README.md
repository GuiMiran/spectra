# Repository Verification Harness

This directory contains the repository-level SPECTRA matrix. It is distinct
from a consumer project's `.spectra/12-trace.md`:

- `.spectra/12-trace.md` traces a consumer domain specification to its implementation;
- `harness/spectra-matrix.json` traces this repository's architectural requirements to owned artefacts and independent evidence.

Each matrix entry has a stable identifier, one owner, implementation artefacts,
evidence artefacts, and one or more verification commands. The harness validates
the schema, duplicate identifiers, referenced paths, local documentation links,
and the minimal root-document policy.

Two deterministic audits also live here:

- `harness/agent-instructions-audit.js` checks agent navigation, companion
  governance files and consumer `.spectra/` references. It is a hard gate in
  `scripts/verify-repository.js`.
- `harness/readme-audit.js` checks README structure and relative links as a hard
  gate. Contract drift that still exists before a README migration is reported
  as advisory unless `--strict` is used or the README text is already migrated.

Run both audits with:

```bash
node harness/run-audits.js
node harness/run-audits.js --strict
```

Run the complete repository check with:

```bash
npm run verify
```
