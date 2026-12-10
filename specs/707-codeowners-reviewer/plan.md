# Implementation Plan: Eligible code-owner reviewer

**Branch**: `707-codeowners-reviewer` | **Date**: 2026-12-10 | **Spec**: [spec.md](spec.md)

## Summary

Append `@cyber-dogui` to every pattern in `.github/CODEOWNERS`. Add `test/codeowners.test.js`, which requires both owners on every pattern and coverage of the patterns INV-SDD-001 needs. Note the two-owner rule in `docs/guides/sdd-commissioning.md`.

## Constitution Check

- Invariant 8: a security-sensitive control. It is listed under Governance changes and needs owner review.
- INV-SDD-001: this is a fresh numbered change; the planning commit comes first.

## Project Structure

```text
.github/CODEOWNERS
test/codeowners.test.js
docs/guides/sdd-commissioning.md
specs/707-codeowners-reviewer/{spec,plan,tasks,evidence}.md
```
