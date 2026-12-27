# SADP RFC: a verifiable governance profile for agent messages

Agents can exchange content that people cannot read. Existing standards already separate a message's
metadata from its content. What SPECTRA can add is a rule for when the outcome of such an exchange may
be accepted. This change publishes that rule as a proposal for discussion.

## Requirements

- **AC01**: The RFC MUST be published under `docs/rfcs/` and be reachable from the documentation index without broken links.
- **AC02**: The RFC MUST present SADP as a profile over existing standards, credit prior work, and state what it does not prove.
- **AC03**: The change MUST stay within `docs/rfcs/0001-sadp.md`, `docs/README.md`, `specs/712-sadp-rfc/` and `test/sadp-rfc.test.js`: no CLI, schema, runtime, network, permission or agent-instruction change.

## Boundaries

Out of scope: an implementation, a JSON Schema, a transport, a codec, a registry service, any licence
change, and adoption of the RFC. Acceptance of the RFC would need its own change and an ADR.

## Domain context

- Invariant 3 of `AGENTS.md`: no network, credentials or execution without a reviewed boundary.
- Invariant 6 of `AGENTS.md`: a trace declaration is not behavioural evidence.
- `docs/ecosystem/AGENT-ARCHITECTURE.md`: proposal-only stage for agent capabilities.
- Gap: SPECTRA has no layer or contract for messages between agents. The RFC proposes one; it does not add it.
