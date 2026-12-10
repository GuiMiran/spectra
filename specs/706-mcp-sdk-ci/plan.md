# Implementation Plan: Independent MCP SDK client in CI

**Branch**: `706-mcp-sdk-ci` | **Date**: 2026-12-10 | **Spec**: [spec.md](spec.md)

## Summary

Commit a lockfile-pinned manifest for the out-of-tree SDK client under `integration/mcp-sdk/`. Add a minimal read-only workflow that installs it outside the checkout with `npm ci --ignore-scripts` and runs `integration/mcp-sdk-client.mjs`. A repository test guards the workflow's permissions, pinning and install mode.

## Technical Context

YAML workflow, npm lockfile v3, `node:test`. Runner: `ubuntu-24.04`, preinstalled Node. Actions used: `actions/checkout@d23441a48e516b6c34aea4fa41551a30e30af803` (same pin as `sdd-change.yml`).

## Constitution Check

- Invariant 8: a new CI control under code-owned `.github/`. It is shown separately and needs code-owner review. No existing workflow, hook or evaluator changes.
- `lib/` dependency-free: preserved. The SDK lives only in `integration/mcp-sdk/`, which is not in the package `files`.
- Invariant 6: CI proves only that the independent client works against fixtures; it is not behavioural assurance for consumer projects.

## Project Structure

```text
.github/workflows/mcp-sdk-integration.yml
integration/mcp-sdk/package.json
integration/mcp-sdk/package-lock.json
test/mcp-sdk-ci.test.js
docs/guides/mcp-server.md, harness/spectra-matrix.json, CHANGELOG.md
specs/706-mcp-sdk-ci/{spec,plan,tasks,evidence}.md
```

## Complexity Tracking

None.
