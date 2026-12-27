# ADR-0028 — APM read-only profile registry

Status: proposed, pending owner review. Date: 2026-12-22.

## Context
The ecosystem contains multiple declarative agent profiles with overlapping
capability descriptions. Their existence is not independent evaluation or
evidence of live execution. A1 is the current autonomy target.

## Decision
Implement an offline registry within SPECTRA (not a new component), with
pinned public profile references, explicit local private overlays and
deterministic exact-match discovery. Treat every profile as DECLARED,
NOT_EVALUATED and NOT_VERIFIED. No authority is transferred from source
profiles. Keep sensitive source metadata out of the public distribution.

## Consequences
The registry exposes coverage hypotheses and overlaps before new profiles
are proposed. It deliberately does not install agents, assert compatibility,
dispatch actions, create descendants or implement the future full
AgentManifest. External discovery and independent qualification are separate
changes. See [registry guide](../../ecosystem/APM-REGISTRY.md).
