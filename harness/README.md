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
  `scripts/verify-repository.js`. Named owners, the canonical trust section and
  operative route targets are structural checks; actual remote owner eligibility,
  merge restrictions and semantic governance still require independent review.
- `harness/readme-audit.js` checks README structure and relative links as a hard
  gate. Its read-only Markdown projection uses the pinned [Markdown-it distribution and notices](vendor/markdown-it-NOTICES.md) to distinguish actual comments from literal code, escaped syntax and rendered text. The parser is used only in the Harness; no package installation or HTML rendering is required. The MCP drift rule is conservative block-level lint, not semantic validation; ambiguous raw HTML cannot supply positive contract evidence. Contract drift now fails the default runner and repository gate. Explicit API option `strict: false` is for historical diagnostics only, never the default or CI.

Run both audits with:

```bash
node harness/run-audits.js
node harness/run-audits.js --strict
```

Run the complete repository check with:

```bash
npm run verify
```
