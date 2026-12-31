# Documentation

Start with the section that matches the job. Repository-wide agent navigation
and change rules are in [`../AGENTS.md`](../AGENTS.md).

## Architecture

- [Architecture index](architecture/README.md)
- [Controlled Evolution](architecture/controlled-evolution.md)
- [Mother prompt evolution](architecture/prompt-evolution.md)
- [Architecture decisions](architecture/decisions/)

## Guides

- [INV-SDD-001 enforcement](guides/sdd-enforcement.md) — prepare a change, protect `main`, and the limits of the checks.
- [INV-SDD-001 commissioning runbook](guides/sdd-commissioning.md) — identities, activation sequence, controlled pull requests and owner-only actions.
- [Adoption protocol 1.0.0](guides/adoption-protocol.md) — scope, provenance, agent routes, trace and evidence; separate from GUIDO assessment.
- [Greenfield adoption](guides/adoption-greenfield.md) — reviewed intent to domain layers and a first acceptance slice.
- [Brownfield adoption](guides/adoption-brownfield.md) — existing baseline to observed rules, unknowns and a bounded change plan.
- [A1 read-only contracts](guides/a1-contracts.md) — bounded inventory/evidence/unscored assessment schemas and lineage checks; not a complete A1 loop.
- [A1 recorded-evidence/live-audit projection](guides/a1-projection.md) — byte-pinned real evidence and fresh auditor results for the same source commit, without scoring or execution.
- [A1 measured gaps and review proposals](architecture/decisions/0021-a1-gap-review.md) — scoped gap report and existing read-only dry-run planner.

- [External suite / Runtime evaluation](guides/external-runtime-evaluation.md) — host-approved external cases and a separately pinned execution boundary; synthetic CI controls only.

- [Frozen Stage 2 public controls](guides/stage2-public-controls.md) — execute coupled-requirement controls and audit the fault matrix.
- [Umbral](guides/umbral.md) — synthetic HTTP control for rejected release transitions and unchanged state.
- [Rounding and idempotency controls](guides/contract-controls.md) — synthetic boundary and duplicate-write checks, separate from Umbral.

- [Budget-matched best-of-n runner](guides/best-of-n-runner.md) — host-adapter execution and a no-model deterministic demo.

- [Evidence-closed evaluation](guides/evidence-closed-evaluation.md) — inventories, continuity, prefix metrics, comparison contracts and instruction security.

- [Evidence and read-only planning](guides/evidence-and-read-only-planning.md) - record executed evidence and prepare a bounded agent-planning artifact.
- [Allure ingestion](guides/allure-ingestion.md) — import result files into versioned evidence and gaps.
- [Native TRX ingestion](guides/trx-ingestion.md) — import .NET results against an independent inventory without mandatory Allure.
- [Stage 2 trust assessment](guides/stage2-trust-assessment.md) — assess policy, evidence, repeatability, and integrated results.
- [Defence and agent traceability](guides/defence-traceability.md) — test defences and agent limits, map OWASP agentic risks, and see what SPECTRA does not detect.
- [Evaluator and signal-path assurance](guides/evaluator-assurance.md) — replay, known-answer, metamorphic and evidence-path checks; Azure YAML task audit.

- [Quickstart](guides/quickstart.md) — select an adoption route and scaffold the canonical `.spectra/` layers.
- [Agent visibility](guides/agent-visibility.md) — expose Spectra instructions to agent runtimes.
- [Read-only MCP server](guides/mcp-server.md) — experimental local stdio server for specs, trace, gaps and recorded evidence; unreleased.
- [OpenSpec integration](guides/openspec-integration.md)
- [npm availability](guides/npm-availability.md)
- [Publishing](guides/publishing.md)
- [Variable reference](guides/variable-reference.md)

## Examples

- [Modular platform](ejemplos/plataforma-modular/README.md) — core contracts and module specification indexes.
- [GastroFlow agent test pilot](guides/gastroflow-agent-test-pilot.md) — Universal Test Architect proposal and pilot scope.

## Reference and reports

- [Adoption protocol validation](reports/adoption-protocol-validation.md) — local tooling checks and explicit consumer-evaluation limits.
- [Framework comparison](reference/framework-comparison.md)
- [OpenSpec comparison](reference/openspec-comparison.md)
- [GastroFlow demo and results](https://github.com/GuiMiran/GastroFlow)
- [Distribution summary](reports/distribution-summary.md)
- [Spectra report](reports/spectra-report.md)

## Planning

- [QA brief delivery ledger](planning/qa-brief-delivery.md) — implemented controls and remaining experiments from the October briefs.

- [Product backlog](planning/product-backlog.md) — evidence-first roadmap for the product and delivery pipeline.
- [Ecosystem backlog](planning/ecosystem-backlog.md) — future cross-repository work and completed delivery history.

## Proposals (RFC)

- [RFC 0001 · SADP](rfcs/0001-sadp.md) — draft governance profile that ties agent messages to a specification, a criterion and evidence; not implemented.

## GUIDO ecosystem

Start at the [central governance hub](ecosystem/README.md) for component
ownership, agent entry, traceability, baseline pins and version observations.

- [Ecosystem index](ecosystem/README.md)
- [Responsibility map](ecosystem/RESPONSIBILITY-MAP.md)
- [Component contracts](ecosystem/COMPONENT-CONTRACTS.md)
- [Agent architecture](ecosystem/AGENT-ARCHITECTURE.md)
- [Autonomy model](ecosystem/AUTONOMY-MODEL.md)
- [Canonical multi-root workspace policy](ecosystem/WORKSPACE-POLICY.md)
- [Security remediation plan](ecosystem/SECURITY-REMEDIATION-PLAN.md)

## Prompts and templates

- [Universal prompt](prompts/universal.md) — generate SPECTRA specifications for any domain.
- [Prompt maestro (ES)](prompts/maestro-es.md) — expand Spanish business rules into the full specification set.
- [Business configuration](templates/negocio.md) — template for `config/negocio.md`.

## Website assets

- [Landing page](website/index.html)
- [Spanish business catalogue](website/catalogo-sdd-negocios-espana.html)

The builder-agent profile lives in [`../agents/spectra.chatAgent`](../agents/spectra.chatAgent).
The repository-level SPECTRA matrix and verification harness live in [`../harness/`](../harness/).
