# Changelog

## Unreleased

- Harden governance audits with named-owner, canonical trust-policy and contained route controls; require current bilingual MCP documentation by default.

- Align consumer agent prompts and `SPECTRA-PROMPT.md` with the CLI `.spectra/` layout, including `00-vision.md` instead of `specs/00-index.md`.

## [0.6.0]

- Bundle `docs/` and `scripts/apm-registry.js` in the `spectra-sdd` wheel and sdist so APM discovery and the Agent Farm catalog ship with both npm and PyPI.
- Publish `spectra-sdd` to PyPI from the Release workflow through OIDC Trusted Publishing, only after npm integrity is confirmed in finalize.
- Add the public Agent Farm catalog for browsing pinned APM profile metadata and comparing declared capability tags without executing agents.

- Harden APM validation after review: accept safe punctuation in repository names, reject sparse capability arrays, and exercise exact registry and local overlay boundaries.

- Add read-only APM profile registry and exact capability discovery, with a pinned public snapshot and explicit local-only private overlays. Profile existence never grants execution authority or establishes evaluation.

- Redact recorded test names in MCP evidence responses while preserving result IDs and statuses.
- Preserve fixture bytes and emit portable trace paths on Windows. The SDD
  tests use an isolated Git configuration file instead of the null device.
- Experimental, opt-in `spectra mcp --root <dir>`: a local stdio MCP server with
  seven read-only tools for specs, invariants, forward/reverse trace, gaps and
  recorded evidence (ADR-0027). No writes, commands, network or environment
  access; evidence responses never report an assurance PASS. Not released.
- `spectra mcp` hardening: evidence files must be authorized with repeatable
  `--evidence` at startup; evidence errors never quote file content; trace tools
  scan sources within entry, file, byte and time limits; the MCP initialization
  lifecycle is enforced. `spectra trace` and `spectra verify` are unchanged.
- `spectra mcp` review fixes: responses respect stdout backpressure; trace
  configuration errors are content-free; reverse trace accepts equivalent path
  spellings; the 512 KiB limit covers the complete serialized tool result.
- `spectra trace` and `spectra verify` now delegate to `lib/trace/compute.js`,
  `lib/trace/render.js` and `lib/verification/report.js`; output and
  `.spectra/12-trace.md` persistence are unchanged (characterization tests).
- Add a standalone adapter for verifying signed SDD evidence and publishing an exact-commit check. It requires separate commissioning.
- Keep the SDD gate non-green while required evidence is pending, and reject ambiguous or placeholder release notes.
- Enforce `INV-SDD-001` on this repository's pull requests: resolvable trace, CI results bound to the
  commit, gate protection and changelog checks (ADR-0026). No CLI or format changes.
- Add an advisory Umbral evidence demo and regression tests. No release policy changes.

## [0.5.1]

- `spectra trace` accepts repeatable `--src <dir>` and an optional
  `.spectra/trace.config.json` (`schemaVersion`, `sourceRoots`, `exclude`) so
  monorepos and workspaces are scanned (ADR-0024). The default root list is
  unchanged; roots and source files resolving outside the project fail closed.
- Add an explicit authorship and provenance note without changing licensing or
  attributing third-party contributions to the project maintainer.
- Clarify the SPECTRA name as SPECifications + TRAceability, with executed
  evidence distinct from declared links.
- Documented `spectra-adoption` protocol 1.0.0 with greenfield/brownfield routes,
  opt-in consumer AGENTS.md and adoption-record templates, and separate GUIDO
  inventory/diagnostic/rating boundaries. No new adoption CLI or evaluator.
- English GUIDO SDD governance hub in SPECTRA: agent entry, diagrams, component
  responsibilities and cross-repository traceability.
- Versioned five-component baseline inventory; compatibility NOT_VERIFIED.
- Bounded metadata observation and scheduled/manual documentation-only PRs;
  no automatic pin upgrades, cross-repository writes, merge or deployment.

## [0.5.0]

- Native TRX ingestion with a trusted expected inventory; Allure remains optional.
- A1 contracts, pinned same-commit audit projection and bounded dry-run gap review.
- Experimental Python distribution bundles the same Node CLI. It requires
  Node.js 18+ and does not fetch npm packages at runtime.

Compatibility notes:

- `spectra status` changes display labels and deduplicates spec IDs. Scripts
  parsing the old human-readable output must be updated.
- `spectra validate` recognizes additional draft markers. Existing drafts may
  be classified differently; review validation output before upgrading CI.
- A1 evidence is scoped and unscored; this release assigns no GUIDO level and
  does not execute repository changes.
