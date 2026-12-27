# Contributing to Spectra

> This document is written for both humans and AI agents.
> Repository navigation, change protocol and INV-SDD-001 live in `AGENTS.md`
> and `docs/sdd-change-policy.md`. Follow those files first.

---

## Who can contribute

- **Humans**: developers, architects, QA engineers, domain experts
- **AI agents**: any agent with Spectra skill loaded and a GitHub integration
- **Both together**: the preferred mode — human defines intent, agent generates layers

---

## What contributions are welcome

| Type | Description | Priority |
|------|-------------|----------|
| New examples | Complete 13-layer specs for real domains | ⭐ High |
| Layer improvements | Refinements to existing layer formats | ⭐ High |
| New domain templates | Starter specs for specific industries (healthcare, legal, finance...) | ⭐ High |
| SPECTRA-TRACE tooling | Scripts/actions that automate trace matrix updates | ⭐ High |
| Translations | README and MANIFESTO in new languages | Medium |
| Bug reports | Contradictions, ambiguities, or gaps in the framework | Medium |
| Skill improvements | Refinements to SKILL.md for better agent consumption | Medium |

---

## Contribution rules — these are Spectra invariants for the repo itself

```
INV-C01: Every contribution MUST include or update the relevant spec layers.
         Code without spec = rejected.

INV-C02: Every new example MUST be reconstructable from specs alone.
         Test: give specs to a fresh agent with zero context. Can it rebuild? If not — incomplete.

INV-C03: Every ID in a contribution MUST be unique across the entire repo.
         Check existing IDs before assigning new ones.

INV-C04: No technical implementation details in spec layers.
         No table names, endpoints, framework names, or design patterns.

INV-C05: The Domain Glossary (Layer 01) MUST define every term used in all other layers.
         No term used before it is defined.
```

---

## How to contribute — step by step

### For humans

1. **Fork** the repository
2. **Choose** what you want to contribute (see table above)
3. **If adding an example**: fill `SPECTRA-PROMPT.md` for your domain, paste into any LLM, save the 13 layers under `examples/your-project/`
4. **If improving a layer format**: edit the relevant file, update `SPEC-INDEX.md` if needed
5. **Run the validator** (see below) before opening a PR
6. **Open a Pull Request** with:
   - Title: `[TYPE] Short description` (e.g. `[EXAMPLE] Healthcare appointment booking`)
   - Description: what domain/problem this covers and why it's useful
   - Checklist (see below)

### For AI agents

Follow `AGENTS.md` and [INV-SDD-001](docs/sdd-change-policy.md) before any
implementation. Then:

1. Load `skills/SKILL.md` and read `MANIFESTO.md`.
2. Identify the contribution type (example / layer / template / tooling).
3. For a new example, generate the 13 layers in order and keep INV-C01 to INV-C05.
4. Start a fresh `specs/NNN-short-name/` packet. The first commit is planning Markdown only.
5. Run the local checks below. Do not treat a GitHub Action name as a substitute for those commands.
6. Open a pull request that names the contribution type, domain, layers and remaining `NOT_TESTED` or `NOT_EVALUATED` claims. Reconstruction stays unclaimed unless an isolated trial recorded otherwise.

---

## Pull Request checklist

Before opening a PR, follow `AGENTS.md` and `docs/sdd-change-policy.md`, then verify:

- [ ] INV-SDD-001 planning packet exists and the first commit was planning-only
- [ ] `INV-C01` — All new content has corresponding spec layers
- [ ] `INV-C02` — Reconstructability remains `NOT_TESTED` unless an isolated trial recorded a result
- [ ] `INV-C03` — All IDs are unique (no duplicates across the repo)
- [ ] `INV-C04` — No technical implementation in spec layers
- [ ] `INV-C05` — All terms used are defined in Layer 01 Glossary
- [ ] `npm run verify` passes
- [ ] `python3 -I .github/sdd/check_change.py origin/main HEAD` passes after commits exist
- [ ] `python3 .github/scripts/spectra_validator.py` reports zero errors
- [ ] SPECTRA-TRACE updated (if modifying an existing example)
- [ ] `SPEC-INDEX.md` updated (if adding new layers or examples)

---

## Directory structure for new examples

```
examples/
└── your-project-name/
    ├── 00-vision.md
    ├── 01-glossary.md
    ├── 02-stories.md
    ├── 03-business-rules.md
    ├── 04-invariants.md
    ├── 05-contracts.md
    ├── 06-policies.md
    ├── 07-events.md
    ├── 08-agents.md
    ├── 09-skills.md
    ├── 10-workflows.md
    ├── 11-acceptance-criteria.md
    ├── 12-trace.md
    └── SPEC-INDEX.md
```

All 13 layers are required. No exceptions.

---

## ID conventions for new examples

To avoid ID collisions across examples, prefix all IDs with your project code:

```
Project: healthcare-appointments → prefix: HA
  US-HA-001, BR-HA-001, INV-HA-001, SK-HA-001 ...

Project: ecommerce-returns → prefix: ER
  US-ER-001, BR-ER-001, INV-ER-001 ...
```

Core framework IDs (no prefix) are reserved for the framework itself.

---

## Questions and discussions

- **GitHub Issues**: for bugs, contradictions, or framework questions
- **GitHub Discussions**: for new ideas, domain questions, "how would I spec X"
- **Pull Requests**: for actual contributions

---

## License

By contributing, you agree that your contributions are licensed under CC BY-NC-ND 4.0 —
the same license as Spectra.

---

*Spectra grows through specs, not code. Every contribution that adds domain knowledge*
*to the framework makes every AI agent that uses Spectra smarter.*

*SPECTRA — Source · Product · Exhaustive · Contractual · Truth · Reconstructable · Agentic*
*https://github.com/GuiMiran/spectra*
