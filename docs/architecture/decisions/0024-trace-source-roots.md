# ADR-0024 — Configurable source roots for `spectra trace`

Status: proposed for maintainer review. Date: 2026-11-29.

## Context

`spectra trace` scanned a fixed list of top-level directories (`src`, `lib`,
`app`, `components`, `pages`, `api`, `services`). Monorepos and workspaces keep
code under paths such as `packages/*/src`, so a consumer with correct `@spectra`
declarations was reported as having zero artifact-linked specs, inflating
CRITICAL and MAJOR gaps. Observed in the SoQATest brownfield adoption (gap
G-001), where 56 declared IDs under `packages/*/src` were invisible.

## Decision

- Add a repeatable `--src <dir>` option to `spectra trace`.
- Add an optional `.spectra/trace.config.json`:
  `{ "schemaVersion": 1, "sourceRoots": ["packages/core/src"], "exclude": ["node_modules", "dist"] }`.
- Precedence: `--src` > config `sourceRoots` > built-in defaults. Without flag
  and config the root list stays the same. Custom roots replace, not extend,
  the defaults; mixed layouts must explicitly list both sets.
- Roots must be relative and stay inside the project, including after symlink
  resolution; violations and malformed config fail with exit code 1.
- Only regular files resolving inside the project are read. These safety
  checks also apply to the default roots, so layouts relying on external
  symlinks are not backward-compatible.
- `exclude` holds directory names skipped anywhere below the roots.
- Overlapping roots never count a file twice. Configured roots that do not
  exist are reported as warnings.
- Resolution lives in `lib/trace/source-roots.js`; `bin/spectra.js` only
  delegates.

## Consequences

Trace coverage in workspaces reflects declarations that exist. The change does
not alter what a trace link means: a declaration is still not behavioural
evidence, and `spectra verify` remains the evidence gate. The `12-trace.md`
format is unchanged; the roots used are printed on the console only when they
are not the defaults.
