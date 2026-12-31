# Defence and agent traceability guide

Guido asked to add the principles from a review of SPECTRA against cyberattacks and forensics. The
review found that SPECTRA can show whether a defence was specified and tested, but cannot reconstruct
an attack. No guide says so today, and readers could assume more.

## Requirements

- **AC01**: The guide MUST be published under `docs/guides/` and be reachable from the documentation index without broken links.
- **AC02**: The guide MUST relate each OWASP agentic risk, ASI01 to ASI10, to a SPECTRA layer and a check the reader could run.
- **AC03**: The guide MUST state what SPECTRA does not detect, and tests MUST reproduce the stated limits on the current code.

## Boundaries

Documentation and tests only. No CLI, schema, runtime, permission or agent-instruction change.
`MANIFESTO.md` stays as it is, by the owner's decision. The guide does not claim OWASP compliance,
forensic validity or protection from attacks.

## Domain context

- Invariant 6 of `AGENTS.md`: a trace declaration is not behavioural evidence.
- `docs/guides/evaluator-assurance.md`: end-to-end signal canary, reused rather than repeated.
