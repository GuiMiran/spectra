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

[🇪🇸 Versión en español](README.es.md)

[GUIDO SDD ecosystem governance hub](docs/ecosystem/README.md): component
responsibilities, agent entry, traceability and versioned baseline inventory.

[Authorship and provenance](docs/ecosystem/AUTHORSHIP.md): project attribution and the records
used to distinguish individual contributions.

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

### Via pip

Install the bundled CLI from PyPI once the `0.6.0` wheel is published:

```bash
python -m pip install spectra-sdd==0.6.0
spectra init
```

To try the same version directly from a checkout of this repository, run
`python -m pip install .` from its root.

Requires Python 3.9+ and Node.js 18+ on PATH. The wheel bundles the same
CLI; it does not download npm packages at runtime. Choose one installation
method per environment because both provide `spectra`.
See the [distribution guide](docs/guides/distribution-0.5.0.md).

### Via Git

```bash
git clone https://github.com/GuiMiran/spectra.git
cd your-project
node ../spectra/bin/spectra.js init
```

---

## How it works

![Spectra flow](docs/assets/flow.svg)

### Adopt in a new or existing project

Follow the versioned [adoption protocol](docs/guides/adoption-protocol.md):
[greenfield](docs/guides/adoption-greenfield.md) starts from intent;
[brownfield](docs/guides/adoption-brownfield.md) freezes an existing baseline,
extracts observed rules and keeps desired changes and unknowns explicit.
The opt-in [consumer AGENTS.md template](templates/adoption/AGENTS.template.md)
routes builders and auditors to specifications, code, tests and evidence.
Adoption, scoped GUIDO diagnostics and organizational ratings are separate.
These are documented procedures and templates, not an automatic migration command.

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

**Spectra doesn't compete with OpenSpec or GitHub Spec Kit — they are different layers. Spectra goes first.**

```
Spectra (domain)  →  OpenSpec / GitHub Spec Kit (construction)  →  Your code
```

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

By default `spectra trace` scans `src`, `lib`, `app`, `components`, `pages`, `api` and `services`. For monorepos pass `--src packages/core/src --src packages/web/src`, or commit `.spectra/trace.config.json` with `{ "schemaVersion": 1, "sourceRoots": ["packages"], "exclude": ["node_modules", "dist"] }` ([ADR-0024](docs/architecture/decisions/0024-trace-source-roots.md)).

These are static traceability checks. An `@spectra` tag is a declaration, not proof that behaviour is correct; independent tests are still required.

---

## Using with OpenSpec or GitHub Spec Kit

Spectra **complements** OpenSpec and GitHub Spec Kit — they work on different layers:

```
Spectra (domain)  →  OpenSpec / GitHub Spec Kit (construction)  →  Your code
```

1. **First**: Use Spectra to define your domain (business rules, invariants, regulations)
2. **Then**: Use OpenSpec or Spec Kit to implement features with that domain as context
3. **Result**: Agents receive explicit domain constraints and their output can be evaluated against them

See detailed comparison in [OpenSpec comparison](docs/reference/openspec-comparison.md).

---

### 1. Fill the universal prompt

Open `SPECTRA-PROMPT.md` and fill the variables: project name, sector, regulations, users, modules, known rules, regulatory constraints.

### 2. LLM generates the 13 layers

Send the filled prompt to an LLM (Claude, GPT-4, Gemini). It generates structured specs — not code, but machine-readable business knowledge.

### 3. Agent builds with specs as context

With specs in context, the agent can:
- Receive the same explicit domain constraints in each session
- Reference invariants and business rules while generating code
- Expose missing trace or acceptance links for review
- Produce a candidate that can be evaluated with an independent oracle

### 4. You evolve specs, AI evolves the system

When a business rule changes, update the spec first, identify its linked elements and verify the resulting code change independently.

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

---

## Controlled Agent Evolution (MVP)

Native .NET TRX results can also be imported using `spectra ingest-trx` with a
trusted expected inventory, explicit run ID and full commit. Allure is optional;
see the [TRX ingestion guide](docs/guides/trx-ingestion.md). Missing, skipped and
unexpected results cannot produce PASS. Unmapped tests remain visible gaps.

Spectra can now turn measured trace, coverage-map, Allure and TRX gaps into a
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
code, limits, credentials, evaluation rules, or controls. MCP, PR creation, and
re-execution are explicit extension stages but remain disabled until separately
reviewed adapters and approval boundaries are provided.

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

See [complete visibility guide](docs/guides/agent-visibility.md).

## Repository navigation for agents

[`AGENTS.md`](AGENTS.md) is the entry point for agents and maintainers. It maps
tasks to their owning code, contracts, tests, and verification commands so a
fresh agent can work without guessing where knowledge belongs.

---

### 2. Paste into any LLM

Claude, GPT-4o, Gemini — any frontier model generates the 13 layers from the filled prompt.

### 3. Save specs in your repo

The specs live alongside your code. They are the source of truth — not documentation about the system, but the system itself.

### 4. Agent builds with specs as context

With specs in context, the agent builds, respects invariants, detects conflicts with business rules, and can fully reconstruct the system if something breaks.

---

## Demo and results

- [GastroFlow](https://github.com/GuiMiran/GastroFlow) is the external implementation demo for Spectra's Spec Driven Development catalogue. Its source code, specifications, tests, and setup instructions live in their own repository.

A current-format, synthetic fixture is required before making repeatable reconstruction claims.

The reconstruction hypothesis should be tested by giving the same frozen specification to independent agents and measuring behavioural equivalence with evaluator-owned tests. Structural identity is not required and is not claimed.

---

## Modular platform (example)

How a large product is organised from a spec catalogue: a shared core, licensed horizontal modules and sector verticals, connected by events. Includes the core contract and a per-client profitability model.

![Modular neighbourhood](docs/assets/barrio-modular.svg)

See [modular platform](docs/ejemplos/plataforma-modular/README.md) (Spanish).

---

## Repo structure

```
spectra/
├── README.md                     ← you are here
├── README.es.md                  ← Spanish version
├── AGENTS.md                     ← navigation and change contract for agents
├── MANIFESTO.md                  ← the 7 principles of SPECTRA
├── SPECTRA-PROMPT.md             ← universal prompt (fill and use)
├── docs/                         ← architecture, guides, reference, reports
├── harness/                      ← repository SPECTRA matrix and verifier
├── layers/
│   └── 12-trace.md               ← SPECTRA-TRACE · bidirectional matrix
├── examples/
│   └── EJEMPLO-RELLENADO-SAAS-GESTION.md
├── lib/                          ← runtime modules
└── test/                         ← deterministic behavioural evidence
```

---

## Framework comparison

| Framework | Layer | Business domain | Regulations | Invariants | Gap detection | AI-native |
|---|---|---|---|---|---|---|
| **Spectra** | Domain | ✅ | ✅ | ✅ | ✅ Bidirectional | ✅ |
| OpenSpec | Construction | ❌ | ❌ | ❌ | ❌ | Partial |
| GitHub Spec Kit | Construction | ❌ | ❌ | ❌ | ❌ | Partial |
| BDD/Cucumber | Behaviour | Partial | ❌ | ❌ | ❌ | ❌ |
| RTM/DOORS | Traceability | ❌ | Reference | ❌ | Partial | ❌ |
| ADR/MADR | Decisions | Partial | ❌ | ❌ | ❌ | ❌ |

Full breakdown → [framework comparison](docs/reference/framework-comparison.md)

The repository-level matrix and verification harness are in
[`harness/`](harness/). Run `npm run verify` to validate its paths, root policy,
documentation links, syntax, and test suite.

---

## License

CC BY-NC-ND 4.0 — read it, use it, credit it. No derivatives. No commercial use without permission.

Copyright © 2025 Guido Miranda Mercado. All rights reserved.

---

*Spectra was built with AI, describes how to build with AI, and is the manual AI uses to maintain itself. That recursion is not accidental — it's the point.*
