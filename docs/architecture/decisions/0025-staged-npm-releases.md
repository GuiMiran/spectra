# ADR-0025 — Staged npm releases with an immutable Git tag

Status: proposed for maintainer review. Date: 2026-11-29.

SPECTRA uses one workflow for validation, tag creation and npm staging,
with permissions scoped to each job. Validation and tarball smoke tests
run before any write. CI-created tags are not expected to trigger another
workflow. npm Trusted Publishing is configured with stage-only permission;
only a maintainer's independent approval makes the package public.

The npm registry integrity must match the tarball rebuilt from the tag before
finalization creates a public GitHub Release. A tag remains immutable even if
staging or approval fails. This policy affects npm release orchestration only,
not SPECTRA runtime or downstream compatibility claims.

See the [publishing guide](../../guides/publishing.md).
