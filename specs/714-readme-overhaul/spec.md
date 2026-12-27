# Feature Specification: README overhaul for agentic engineers

**Feature Branch**: `714-readme-overhaul`

**Created**: 2026-12-27

**Status**: Draft

**Input**: Overhaul `README.md` and fix `README.es.md` so humans and coding agents see the shipped Spectra surfaces on `main` at `5cea8d7`, without claiming unpublished packages or unmerged proposals.

## Governing context

- Baseline revision: `5cea8d777a5f50ef7f83c8773a45f571da317554` (`origin/main`).
- Rules loaded: `AGENTS.md` invariants 1–8; INV-SDD-001 (`docs/sdd-change-policy.md`); `docs/guides/sdd-enforcement.md`; HARN-001, SPEC-001, TRACE-001, MCP-001, APM-001, APM-WEB-001, SDD-001.
- Verified facts on this baseline: CLI `0.5.1` in `package.json`; npm latest `@guimiran/spectra@0.5.0`; PyPI `spectra-sdd` only `0.4.0`; `spectra mcp --root <dir>` exists in `lib/mcp/` with seven read-only tools; APM public registry has 21 declared profiles, all `NOT_EVALUATED`; Agent Farm catalog lives in `docs/agents/` and https://guimiran.github.io/spectra/agents/; SADP RFC is open as PR #79 and is not merged.
- Issue #714 is not present on GitHub; the change number is the requested Spec Kit folder.

## Reconciliation clarification — 2026-12-27

The original baseline above is historical. Against main `d8675ec1d851ea3a47b0371dddf654274d1e8ed4`, #81 prepared 0.6.0 (not a registry publication), #79 merged the SADP **draft RFC** (not adopted, not implemented), and #84 installed the fail-closed README audit and its single README-001 entry alongside AGENT-GOV-001. Direct registry checks still return npm latest 0.5.0 and PyPI 0.4.0. The dated snapshot is descriptive, not a timeless install claim. Use a reviewed checkout for current capabilities and check both registries before using published 0.6.0. Retain all #84 protections and reuse the canonical Markdown projection and link verifier, rather than a second regex-based path resolver. Do not equate the independent repository PR gate with consumer evidence verification or imply that MCP drives Agent Farm. These clarifications supersede only the stale baseline assumptions; no requirement IDs are removed.

## User Scenarios & Testing

### User Story 1 - Trust the README facts (Priority: P1)

A developer or coding agent reads `README.md` or `README.es.md` and follows install, MCP, trace, and Git instructions that match the repository and the public registries.

**Why this priority**: False install and MCP instructions send people to packages and flags that do not exist.

**Independent Test**: Read both READMEs and compare them with `bin/spectra.js --help`, npm/PyPI versions, and `docs/guides/mcp-server.md`.

**Acceptance Scenarios**:

1. **Given** the English README MCP section, **When** a reader looks for how to start MCP, **Then** they see `spectra mcp --root <dir>` as an experimental read-only local stdio server with the seven shipped tools, usable from a source checkout, with no writes, shell, or network, and no assurance `PASS`.
2. **Given** the Spanish README MCP section, **When** a reader looks for a client config, **Then** they do not see `npx @spectra-framework/mcp-server`, and pip instructions match the published PyPI version.

---

### User Story 2 - Discover shipped agent surfaces (Priority: P1)

An agentic engineer opening the repository can find MCP, APM, Agent Farm, INV-SDD-001, the full CLI, and the trust boundary without hunting through `docs/`.

**Why this priority**: Those surfaces shipped after the current README was written.

**Independent Test**: Confirm the English README names each surface and links the owning guide or artifact.

**Acceptance Scenarios**:

1. **Given** `README.md`, **When** a reader scans the top of the file, **Then** they see architecture, trust boundaries, a 60-second quickstart, and navigation to quickstart, changelog, `AGENTS.md`, and `CONTRIBUTING.md`.
2. **Given** `README.md`, **When** a reader looks for agent discovery, **Then** they see MCP, APM Registry v1, and Agent Farm, and they see that the merged SADP RFC is a draft, not an adopted or implemented protocol.

---

### User Story 3 - Keep the audits from drifting (Priority: P2)

A maintainer runs the repository harness and the README contract tests fail if either README reintroduces the known false claims or drops a required shipped surface.

**Why this priority**: The previous README drifted because nothing executable checked it.

**Independent Test**: `node --test test/readme-contracts.test.js` and `npm run verify`.

**Acceptance Scenarios**:

1. **Given** the updated READMEs, **When** the README contract tests run, **Then** relative links resolve, the twelve CLI commands are documented, and the forbidden MCP package name is absent.
2. **Given** the harness matrix, **When** `npm run verify` runs, **When** the README audit entry is present, **Then** both README files and the contract test are named as evidence.

### Edge Cases

- PyPI still publishes only `0.4.0` while this change is open; the README must not pin `spectra-sdd==0.5.0`.
- npm latest remains `0.5.0`, which does not include `--src`; the README must say `--src` needs `>=0.5.1` or a source checkout.
- Git clone instructions must not assume the Spectra checkout is a sibling of the consumer project.
- `docs/assets/flow.svg` overclaims reconstruction and autonomous correct decisions; the English README must not keep that image as the how-it-works diagram.

## Requirements

### Functional Requirements

- **AC01**: English README MCP text describes `spectra mcp --root <dir>` as the experimental read-only stdio server with the seven tools, source-checkout use, no writes/shell/network, and no assurance PASS.
- **AC02**: Spanish README removes `@spectra-framework/mcp-server` and aligns MCP plus pip install instructions with the same facts as the English README.
- **AC03**: English and Spanish pip sections give a dated PyPI observation (`0.4.0` on 2026-12-27), distinguish source `0.6.0` from publication, link the registry, and give `pip install .` from source plus conditional `pip install spectra-sdd==0.6.0` only after verifying publication.
- **AC04**: English README states that `spectra trace --src` requires `>=0.5.1` or a source checkout and is absent from npm `0.5.0`.
- **AC05**: English README removes the orphaned numbered block that started at `### 2.` and contradicted the later reconstruction claim.
- **AC06**: English Git install instructions name an explicit clone path and do not assume sibling folders.
- **AC07**: English README adds Agent and Ecosystem surfaces for read-only MCP, APM Registry v1 with 21 `NOT_EVALUATED` profiles, and the Agent Farm catalog, with an accurate link to the merged SADP draft RFC, explicitly not adopted or implemented.
- **AC08**: English README adds a Governance section for `INV-SDD-001` linking `docs/sdd-change-policy.md` and `docs/guides/sdd-enforcement.md`.
- **AC09**: English README includes a CLI reference covering `init`, `status`, `trace`, `validate`, `verify`, `mcp`, `ingest-allure`, `ingest-trx`, `agent plan`, `evolve`, `evolution-status`, `prompt-status`, `--help`, and `--version`.
- **AC10**: English README top navigation links `docs/guides/quickstart.md`, `CHANGELOG.md`, `AGENTS.md`, and `CONTRIBUTING.md`.
- **AC11**: English README repository tree includes `lib/mcp/`, `lib/trace/`, `lib/ecosystem/`, `docs/agents/`, `docs/ecosystem/`, `specs/`, `schemas/`, and `.github/sdd/`.
- **AC12**: English README includes a Mermaid architecture diagram distinguishing consumer specs/trace and recorded evidence verification, the separate repository INV-SDD-001 gate, read-only MCP, and APM Registry feeding Agent Farm; it grants no implied execution or gate dependency.
- **AC13**: English README includes Trust Boundaries and Non-Goals stating no test execution, no MCP writes, no assurance PASS from recorded evidence, and APM profiles remain `NOT_EVALUATED`.
- **AC14**: English README includes a 60-second Quickstart of `init`, `validate`, `trace`, and `verify`.
- **AC15**: English README drops `docs/assets/flow.svg` and the mixed-Spanish `docs/assets/barrio-modular.svg`, keeps the 13-layer ASCII diagram, and consolidates duplicate OpenSpec comparison tables.
- **AC16**: `test/readme-contracts.test.js` checks both README audits: relative links, forbidden MCP package, real CLI commands, MCP read-only status, APM, Agent Farm, INV-SDD-001, and trust boundaries.
- **AC17**: `harness/spectra-matrix.json` extends the existing unique README-001 control with `test/readme-contracts.test.js` under `npm run verify`, keeping all base audit artifacts, tests, and routines; negative controls reject a duplicate ID or lost evidence.

## Success Criteria

- **SC-001**: `python3 -I .github/sdd/check_change.py origin/main HEAD` accepts the change with zero `PENDING` trace rows.
- **SC-002**: `npm run verify` and `python3 .github/scripts/spectra_validator.py` pass on the implementation head.
- **SC-003**: Neither README contains `@spectra-framework/mcp-server` or `pip install spectra-sdd==0.5.0`.

## Assumptions

- This change updates documentation, a contract test, and the harness matrix. It does not change CLI behaviour, publish packages, or merge SADP.
- Spanish README receives the same factual corrections and the same shipped-surface sections so both public entry points stay aligned.
- Spec Kit 1.5.1 is used locally; integration scaffolding stays untracked.
