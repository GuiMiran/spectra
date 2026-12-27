# SPECTRA

**SPEC**ifications + **TRA**ceability: the name describes the two connected
capabilities. Specifications state the intended domain behaviour; traceability
links those statements to decisions, implementation and acceptance checks.
Links alone are not proof: executed, scoped evidence is needed before claiming
that behaviour has been verified.

> **S**ource · **P**roduct · **E**xhaustive · **C**ontractual · **T**ruth · **R**econstructable · **A**gentic

**The specification framework designed to be consumed by AI, not humans.**

[![License: CC BY-NC-ND 4.0](https://img.shields.io/badge/License-CC%20BY--NC--ND%204.0-lightgrey.svg)](LICENSE)
[![Version](https://img.shields.io/npm/v/@guimiran/spectra)](https://www.npmjs.com/package/@guimiran/spectra)

[🇪🇸 Versión en español](README.es.md) ·
[Quickstart](docs/guides/quickstart.md) ·
[Changelog](CHANGELOG.md) ·
[AGENTS.md](AGENTS.md) ·
[Contributing](CONTRIBUTING.md)

[GUIDO SDD ecosystem governance hub](docs/ecosystem/README.md): component
responsibilities, agent entry, traceability and versioned baseline inventory.

[Authorship and provenance](docs/ecosystem/AUTHORSHIP.md): project attribution and the records
used to distinguish individual contributions.

---

## Trust boundaries and non-goals

Spectra structures domain specifications, computes declared trace, and checks
**recorded** evidence. It does not execute a consumer project's tests, and it
does not treat a declaration as behavioural proof.

| Spectra does | Spectra does not |
| --- | --- |
| Scaffold and validate `.spectra/` layers 00–12 | Execute consumer tests or grant an assurance `PASS` from recorded evidence alone |
| Compute SPECTRA-TRACE from specs and `@spectra` tags | Write files, run a shell, or open the network from `spectra mcp` |
| Ingest Allure or TRX results that a trusted runner already produced | Publish or evaluate APM profiles; registry rows stay `NOT_EVALUATED` |
| Fail closed on missing, skipped, or mismatched recorded evidence | Merge proposals, deploy, or treat SADP (draft RFC) as an implemented protocol |

```mermaid
flowchart LR
  subgraph consumer["Consumer project"]
    specs["Specs (.spectra/00-11)"] --> trace["SPECTRA-TRACE (12)"]
    runner["Independent test runner"] --> evidence["Recorded evidence"]
    evidence --> verify["spectra verify (recorded evidence)"]
    specs --> mcp["Read-only MCP"]
    evidence --> mcp
  end
  subgraph repository["SPECTRA repository"]
    plan["Spec Kit planning"] --> gate["INV-SDD-001 + trusted CI"]
    apm["APM public registry"] --> farm["Agent Farm (static catalog)"]
  end
```

These are separate boundaries: repository CI checks change governance, the
consumer CLI checks recorded evidence, and MCP/APM expose read-only data.
Neither the diagram nor a declared profile grants execution authority.

---

## 60-second quickstart

From a project that already has a trusted `spectra` CLI on `PATH`:

```bash
spectra init
spectra validate
spectra trace
spectra verify
```

`init` scaffolds `.spectra/`. `validate` checks layer quality and cross-references.
`trace` writes the declared matrix. `verify` checks recorded acceptance evidence
and fails closed when that evidence is missing. The longer route, including
adoption records, is in the [quickstart guide](docs/guides/quickstart.md).

---

## The problem

You give a task to an AI agent. You explain what you want. It builds something. But it guesses the business rules, ignores regulations, invents the exceptions. Ten messages later you're correcting it at every step.

This is not an AI problem. It's a context problem.

**AI doesn't fail because it's incapable. It fails because it doesn't know what you know.**

---

## The solution

Spectra is a framework for writing domain specifications that an AI agent can consume directly. Its layers, identifiers and contracts aim to reduce hidden assumptions and make gaps reviewable.

It's not technical documentation. Not a README. Not code comments.

It's a proposed **domain source of truth**: business rules, invariants, contracts, regulations and decisions structured in 13 layers for consistent agent context.

```
You define the domain  →  Spectra structures the specs  →  AI builds, maintains and evolves the system
```

---

## Installation

### Via npm (recommended)

```bash
npm install -g @guimiran/spectra
spectra init
```

Registry snapshot (2026-12-27): [npm](https://www.npmjs.com/package/@guimiran/spectra)
latest is `0.5.0`; the repository prepares `0.6.0`, which is not yet a
public release. Repeatable `spectra trace --src` landed in source version
`0.5.1` and is available from a reviewed source checkout. Check
`npm view @guimiran/spectra version` and `spectra --version` before using
features in this README.

### Via pip

Registry snapshot (2026-12-27): [PyPI](https://pypi.org/project/spectra-sdd/)
lists `spectra-sdd` `0.4.0`. Use a reviewed checkout for the bundled current CLI:

```bash
python -m pip install .
spectra --version
spectra init
```

Only after verifying that `0.6.0` is published on PyPI, install that wheel:

```bash
python -m pip install spectra-sdd==0.6.0
spectra --version
spectra init
```

Requires Python 3.9+ and Node.js 18+ on PATH. The wheel bundles the same
CLI; it does not download npm packages at runtime. Choose one installation
method per environment because both provide `spectra`.
See the [distribution guide](docs/guides/distribution-0.5.0.md).

### Via Git

Clone Spectra to an explicit directory. The consumer project does not need to
sit beside that clone:

```bash
git clone https://github.com/GuiMiran/spectra.git /path/to/spectra
cd /path/to/your-project
node /path/to/spectra/bin/spectra.js init
```

---

## How it works

### Adopt in a new or existing project

Follow the versioned [adoption protocol](docs/guides/adoption-protocol.md):
[greenfield](docs/guides/adoption-greenfield.md) starts from intent;
[brownfield](docs/guides/adoption-brownfield.md) freezes an existing baseline,
extracts observed rules and keeps desired changes and unknowns explicit.
The opt-in [consumer AGENTS.md template](templates/adoption/AGENTS.template.md)
routes builders and auditors to specifications, code, tests and evidence.
Adoption, scoped GUIDO diagnostics and organizational ratings are separate.
These are documented procedures and templates, not an automatic migration command.

### Fill the universal prompt, then generate the layers

1. Open `SPECTRA-PROMPT.md` and fill the variables: project name, sector, regulations, users, modules, known rules, regulatory constraints.
2. Send the filled prompt to an LLM. It generates structured specs — not code, but machine-readable business knowledge.
3. Save the generated layers under `.spectra/` and keep them as the domain source of truth.
4. Give those specs to the implementing agent as context. The agent can reference invariants and business rules, expose missing trace or acceptance links, and produce a candidate that independent tests can evaluate.
5. When a business rule changes, update the spec first, identify its linked elements and verify the resulting code change independently.

---

## What makes Spectra different

| | Traditional docs | OpenSpec | GitHub Spec Kit | **Spectra** |
|---|---|---|---|---|
| **Audience** | Humans | Coding agents | Coding agents | Domain agents |
| **Describes** | How it works | How code evolves | How to build features | What the system IS |
| **Legal regulations** | Rarely | ❌ | ❌ | ✅ Required |
| **Boolean invariants** | ❌ | ❌ | ❌ | ✅ |
| **Explicit reconstruction test** | ❌ | ❌ | ❌ | ✅ |
| **Bidirectional traceability** | ❌ | ❌ | ❌ | ✅ SPECTRA-TRACE |
| **Layer** | On top of code | On top of code | On top of code | **Before code** |

**Spectra complements OpenSpec and GitHub Spec Kit — they are different layers. Spectra goes first.**

```
Spectra (domain)  →  OpenSpec / GitHub Spec Kit (construction)  →  Your code
```

1. **First**: Use Spectra to define your domain (business rules, invariants, regulations)
2. **Then**: Use OpenSpec or Spec Kit to implement features with that domain as context
3. **Result**: Agents receive explicit domain constraints and their output can be evaluated against them

See [OpenSpec comparison](docs/reference/openspec-comparison.md) and
[framework comparison](docs/reference/framework-comparison.md).

---

## The 13 layers

```
Static layers — define the domain
──────────────────────────────────────────────────────────────
00 · Vision & Context         ← what it is and who it's for
01 · Domain Glossary          ← the canonical language
02 · User Stories             ← what users need
03 · Business Rules           ← every rule with regulatory source
04 · Invariants               ← always-true conditions
05 · Operation Contracts      ← pre/postconditions per operation
06 · Decision Policies        ← IF/THEN trees
07 · Domain Events            ← facts and their consequences
08 · Agents                   ← autonomous actors
09 · Skills                   ← atomic invocable capabilities
10 · Workflows                ← agent and skill orchestration
11 · Acceptance Criteria      ← tests in natural language
──────────────────────────────────────────────────────────────
Live layer — updated by the agent every iteration
──────────────────────────────────────────────────────────────
12 · SPECTRA-TRACE            ← bidirectional traceability matrix
```

Every layer has an exact format. Every element has a unique ID. Everything is cross-referenced.

**SPECTRA-TRACE** is the key innovation: a bidirectional matrix the agent updates automatically at the end of every iteration.

- **Spec → evidence** (forward): reports whether a requirement has both a declared artifact link and an acceptance-criterion link
- **Code → Spec** (reverse): reports `@spectra` tags that do not resolve to a specification ID

By default `spectra trace` scans `src`, `lib`, `app`, `components`, `pages`, `api` and `services`. For monorepos pass `--src packages/core/src --src packages/web/src`, or commit `.spectra/trace.config.json` with `{ "schemaVersion": 1, "sourceRoots": ["packages"], "exclude": ["node_modules", "dist"] }` ([ADR-0024](docs/architecture/decisions/0024-trace-source-roots.md)). `--src` requires Spectra `>=0.5.1` or a source checkout; it is not in the npm `0.5.0` CLI.

These are static traceability checks. An `@spectra` tag is a declaration, not proof that behaviour is correct; independent tests are still required.

---

## CLI reference

| Command | Purpose |
| --- | --- |
| `spectra init` | Scaffold `.spectra/` with the 13 layers |
| `spectra status` | Show which layers are filled versus pending |
| `spectra trace` | Scan specs and code, then write `.spectra/12-trace.md` |
| `spectra validate` | Validate spec quality and cross-references |
| `spectra verify` | Check recorded acceptance evidence and fail closed |
| `spectra mcp --root <dir>` | Start the experimental read-only MCP server on stdio |
| `spectra ingest-allure` | Import Allure results into recorded evidence and gaps |
| `spectra ingest-trx` | Import native TRX results against a trusted inventory |
| `spectra agent plan` | Create a bounded read-only plan for human approval |
| `spectra evolve` | Run controlled evolution of declarative agent definitions |
| `spectra evolution-status` | Show active evolution versions and audit health |
| `spectra prompt-status` | Show the audited active Mother prompt version |
| `spectra --help` | Show command help |
| `spectra --version` | Show the installed version |

---

## Recorded evidence and read-only planning

SPECTRA-TRACE records declared links. Independent test results can now be
recorded separately and checked as a fail-closed acceptance gate:

```bash
spectra verify
spectra verify --require AC-001,AC-002
```

The experimental planning boundary validates an allow-listed task and context:

```bash
spectra agent plan --task task.json --context context.json --provider dry-run
```

The bundled `dry-run` and `null` providers do not call an AI model. They have
no network, credential, shell, or source-write capability, and every plan
requires human approval. See the
[evidence and read-only planning guide](docs/guides/evidence-and-read-only-planning.md)
and [ADR-0002](docs/architecture/decisions/0002-evidence-and-read-only-planning.md).

Native .NET TRX results can also be imported using `spectra ingest-trx` with a
trusted expected inventory, explicit run ID and full commit. Allure is optional;
see the [TRX ingestion guide](docs/guides/trx-ingestion.md). Missing, skipped and
unexpected results cannot produce PASS. Unmapped tests remain visible gaps.

---

## Agent and ecosystem surfaces

### Read-only MCP server

`spectra mcp --root <dir>` starts an experimental, local, read-only stdio MCP
server implemented in `lib/mcp/`. It is available from a source checkout of
this repository (or when installed from a verified build). No registry publication or separate MCP package is implied. It grants no write or execution authority.

The server exposes seven tools: `spectra_spec`, `spectra_invariants`,
`spectra_trace_forward`, `spectra_trace_reverse`, `spectra_gaps`,
`spectra_evidence`, and `spectra_verify_recorded`. It never writes, never runs
a shell, and never uses the network. Recorded-evidence tools never return an
assurance `PASS`. See the [MCP server guide](docs/guides/mcp-server.md).

### APM Agent Registry v1

The [public APM registry](docs/ecosystem/apm-public-registry.v1.json) lists 21
declared profiles. Every profile is `NOT_EVALUATED`. Discovery is read-only:

```bash
node scripts/apm-registry.js
```

See [APM Registry v1](docs/ecosystem/APM-REGISTRY.md). A declared profile is
not a running agent and grants no execution authority.

### Agent Farm public catalog

Browse the same public snapshot in [`docs/agents/`](docs/agents/) or at
https://guimiran.github.io/spectra/agents/. The catalog is a read-only view of
declared metadata. It does not execute agents.

### SADP governance proposal

[SADP](docs/rfcs/0001-sadp.md) is a draft RFC included in this repository
(PR #79), **not adopted or implemented**. It proposes verifiable governance
for agent messages, not a shipped messaging protocol.

---

## Governance: INV-SDD-001

Every improvement or correction in this repository follows
[INV-SDD-001](docs/sdd-change-policy.md): planning Markdown first, then
implementation, then CI-backed evidence. Pull-request enforcement is described
in the [SDD enforcement guide](docs/guides/sdd-enforcement.md). Trace
declarations are not behavioural evidence.

---

## Controlled Agent Evolution (MVP)

Spectra can turn measured trace, coverage-map, Allure and TRX gaps into a
versioned organization of specialist agents:

```bash
spectra evolve --init-config
spectra trace
spectra evolve --objective "Close critical evidence gaps" --iterations 3
spectra evolution-status
```

The loop is `Objective → Meta-Intelligence → Architect → Agent Factory →
Orchestrator → structured sandbox → Evaluator → Root-Cause Analysis → Evolution
Engine → Registry`. Every candidate is evaluated against the active baseline and
is promoted only when it improves the configured metrics and passes all safety
gates.

The MVP evolves declarative agent definitions only. It cannot change source
code, limits, credentials, evaluation rules, or controls. MCP, PR creation,
and re-execution remain disabled in the evolution loop until separately
reviewed adapters and approval boundaries are provided. The local read-only
MCP server is a separate, opt-in adapter.

See [Controlled Evolution](docs/architecture/controlled-evolution.md) and
[ADR-0001](docs/architecture/decisions/0001-controlled-evolution-superagents.md).

---

## Controlled Mother prompt evolution

An opt-in runner compares versioned Mother instructions against an active
baseline on evaluator-owned known and heldout cases. A trusted host supplies
the model adapter, governance and policy. Passing candidates become proposals
by default; an existing policy can permit promotion for the next run. Use
`spectra prompt-status --json` to inspect the active version and audit chain.
The repository also ships an authorized adapter client, a GAME-04 pilot suite,
and a scheduled workflow trigger for recurring comparisons. See
[Mother prompt evolution](docs/architecture/prompt-evolution.md).

## Making Spectra Visible to Agents

### In VS Code / Copilot

Add to `.instructions.md` in your project:

```markdown
## Spectra Framework

This project uses Spectra for domain specification:
- Read specs from .spectra/ before making changes
- Respect invariants in 04-invariants.md
- Apply business rules from 03-business-rules.md
- Update 12-trace.md at the end of each iteration
```

### As Direct Context

Simply include specs in your project:
```
my-project/
├── .spectra/           ← Agent reads automatically
│   ├── 00-vision.md
│   ├── 01-glossary.md
│   └── ...
└── src/
```

### Via MCP (Model Context Protocol)

The local read-only MCP server is available from a reviewed source checkout: run `node bin/spectra.js mcp --root /path/to/project` (or `spectra mcp --root /path/to/project` when installed from a verified build). It does not grant write or execution authority. See [MCP guide](docs/guides/mcp-server.md) for prerequisites and client configuration. No package publication is implied.

Start the experimental read-only server from a source checkout:

```bash
node /path/to/spectra/bin/spectra.js mcp --root /path/to/your-project
```

See [complete visibility guide](docs/guides/agent-visibility.md) and the
[MCP server guide](docs/guides/mcp-server.md).

## Repository navigation for agents

[`AGENTS.md`](AGENTS.md) is the entry point for agents and maintainers. It maps
tasks to their owning code, contracts, tests, and verification commands so a
fresh agent can work without guessing where knowledge belongs.

---

## Demo and results

- [GastroFlow](https://github.com/GuiMiran/GastroFlow) is the external implementation demo for Spectra's Spec Driven Development catalogue. Its source code, specifications, tests, and setup instructions live in their own repository.

A current-format, synthetic fixture is required before making repeatable reconstruction claims.

The reconstruction hypothesis should be tested by giving the same frozen specification to independent agents and measuring behavioural equivalence with evaluator-owned tests. Structural identity is not required and is not claimed.

---

## Modular platform (example)

How a large product is organised from a spec catalogue: a shared core, licensed horizontal modules and sector verticals, connected by events. Includes the core contract and a per-client profitability model.

See [modular platform](docs/ejemplos/plataforma-modular/README.md) (Spanish).

---

## Repo structure

```
spectra/
├── README.md                     ← you are here
├── README.es.md                  ← Spanish version
├── AGENTS.md                     ← navigation and change contract for agents
├── CONTRIBUTING.md               ← contribution invariants
├── CHANGELOG.md                  ← release notes
├── MANIFESTO.md                  ← the 7 principles of SPECTRA
├── SPECTRA-PROMPT.md             ← universal prompt (fill and use)
├── docs/                         ← architecture, guides, reference, reports
│   ├── agents/                   ← Agent Farm public catalog
│   └── ecosystem/                ← GUIDO SDD hub and APM registry
├── harness/                      ← repository SPECTRA matrix and verifier
├── layers/
│   └── 12-trace.md               ← SPECTRA-TRACE · bidirectional matrix
├── schemas/                      ← versioned JSON contracts
├── specs/                        ← Spec Kit change packets
├── examples/
│   └── EJEMPLO-RELLENADO-SAAS-GESTION.md
├── lib/mcp/                      ← read-only MCP server
├── lib/trace/                    ← pure trace computation
├── lib/ecosystem/                ← APM registry
├── .github/sdd/                  ← INV-SDD-001 validators
└── test/                         ← deterministic behavioural evidence
```

The repository-level matrix and verification harness are in
[`harness/`](harness/). Run `npm run verify` to validate its paths, root policy,
documentation links, syntax, and test suite.

---

## License

CC BY-NC-ND 4.0 — read it, use it, credit it. No derivatives. No commercial use without permission.

Copyright © 2025 Guido Miranda Mercado. All rights reserved.

---

*Spectra was built with AI, describes how to build with AI, and is the manual AI uses to maintain itself. That recursion is not accidental — it's the point.*
