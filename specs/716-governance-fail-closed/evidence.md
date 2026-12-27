# Verification record — 716

Base `bd4ade89aef0cd8a190eeea3106df78a50c15cd0`; prior proposal #83 head `898d3aa2f7e46bbaf763483ea73032654602b2d9` adopted after new planning commit, excluding its older spec packet. Original branch unchanged.

Spec Kit CLI 1.5.1 installed; `specify init --here --integration codex --integration-options=--skills --script sh --force --non-interactive` succeeded in actual checkout. This assistant followed installed specify, clarify, plan, tasks, analyze and implement skills (no separate agent dispatch); ran template resolver, prerequisites, setup-plan, setup-tasks and analysis prerequisite scripts, wrote planning documents and committed only the three required Markdown files first. Clarify: no material ambiguity beyond recorded scope decisions; analysis: FR-001–006 mapped to tasks and no unresolved constitution conflict. Generated local scaffold not committed.

Independent reviewer pending. CI rows refer to exact-head CI evidence, not local self-declared PASS.

## Trace
| Requirement | Invariant | Task | Implementation | Test | Evidence | Result |
| --- | --- | --- | --- | --- | --- | --- |
| FR-001 | AGENT-GOV-001 | T002 | `.claude/agents/spectra-builder.md`, `.claude/commands/harnes.md`, `.claude/commands/harness.md`, `.github/CODEOWNERS`, `AGENTS.md`, `CONTRIBUTING.md`, `SPECTRA-PROMPT.md`, `agents/spectra.chatAgent`, `docs/guides/agent-visibility.md`, `docs/prompts/universal.md`, `harness/README.md`, `package.json` | test/agent-instructions-audit.test.js::agent instructions audit passes on the live repository | spectra-validate.yml | CI |
| FR-002 | AGENT-GOV-001 | T004 | `harness/agent-instructions-audit.js`, `.github/CODEOWNERS` | test/agent-instructions-audit.test.js::G01 ownerless or invalid owner rules are rejected | spectra-validate.yml | CI |
| FR-003 | AGENT-GOV-001 | T004 | `AGENTS.md`, `harness/agent-instructions-audit.js` | test/agent-instructions-audit.test.js::G03 canonical trust boundary cannot be replaced by contrary authority | spectra-validate.yml | CI |
| FR-004 | AGENT-GOV-001 | T006 | `harness/agent-instructions-audit.js`, `AGENTS.md` | test/agent-instructions-audit.test.js::G02 HTML comments and fenced code cannot supply operative route markers<br>test/agent-instructions-audit.test.js::G05 a missing, wrong-kind or symlinked route cannot pass | spectra-validate.yml | CI |
| FR-005 | README-001 | T008 | `README.md`, `README.es.md`, `harness/readme-audit.js`, `harness/run-audits.js`, `scripts/verify-repository.js` | test/readme-audit.test.js::G04 default audit rejects regression to obsolete MCP documentation<br>test/readme-audit.test.js::readme audit default mode passes on the live repository | spectra-validate.yml | CI |
| FR-006 | HARN-001 | T009 | `harness/spectra-matrix.json`, `CHANGELOG.md`, `harness/README.md` | test/repository-harness.test.js::repository SPECTRA matrix and verification harness are internally consistent | spectra-validate.yml | CI |

| FR-004 | AGENT-GOV-001 | T011 | `harness/agent-instructions-audit.js` | test/agent-instructions-audit.test.js::review G02 fence with trailing info text cannot close a block<br>test/agent-instructions-audit.test.js::review G02 valid closing fence preserves following operative route | spectra-validate.yml | CI |
| FR-005 | README-001 | T012 | `harness/readme-audit.js` | test/readme-audit.test.js::review G04 Spanish README must independently mention current MCP<br>test/readme-audit.test.js::review G04 Spanish future-only wording fails despite current link<br>test/readme-audit.test.js::review G04 Spanish current guide is accepted and diagnostic mode reports drift | spectra-validate.yml | CI |

| FR-005 | README-001 | T014 | `harness/readme-audit.js` | test/readme-audit.test.js::review G04 Spanish stale claims cannot hide after filenames or long clauses<br>test/readme-audit.test.js::review G04 Spanish paragraph scope accepts unrelated roadmap and hidden comments | spectra-validate.yml | CI |

| FR-005 | README-001 | T016 | `test/readme-audit.test.js` | test/readme-audit.test.js::review G04 visible stale MCP survives inline code<br>test/readme-audit.test.js::review G04 visible stale MCP survives escaped opener<br>test/readme-audit.test.js::review G04 visible stale MCP survives fenced code<br>test/readme-audit.test.js::review G04 visible stale MCP survives formatting and entities | spectra-validate.yml | CI |
| FR-005 | README-001 | T017 | `harness/readme-markdown.js`, `harness/readme-audit.js`, `harness/vendor/markdown-it-14.4.1.cjs`, `harness/vendor/markdown-it-NOTICES.md`, `harness/spectra-matrix.json`, `harness/README.md`, `docs/architecture/decisions/0029-readme-markdown-audit.md`, `docs/architecture/README.md` | test/readme-audit.test.js::README Markdown parser matches the pinned upstream distribution<br>test/readme-audit.test.js::review G04 real comments are not evidence and not visible claims<br>test/readme-audit.test.js::review G04 parsed links support reference links and reject missing targets<br>test/readme-audit.test.js::review G04 structured English stale claims and reference checks match Spanish<br>test/readme-audit.test.js::review G04 table row retains the MCP subject and stale status across cells | spectra-validate.yml | CI |

| FR-006 | README-001 | T019 | `harness/vendor/markdown-it-14.4.1.cjs`, `harness/vendor/markdown-it-NOTICES.md`, `harness/readme-markdown.js` | test/readme-audit.test.js::README Markdown parser matches the pinned upstream distribution<br>test/readme-audit.test.js::review G04 real comments are not evidence and not visible claims | spectra-validate.yml | CI |

| FR-005 | README-001 | T020 | `harness/readme-markdown.js`, `harness/readme-audit.js`, `scripts/verify-repository.js`, `docs/architecture/decisions/0029-readme-markdown-audit.md` | test/readme-audit.test.js::review G04 absolute URI and network-path links are not repository-relative files<br>test/readme-audit.test.js::review G04 shared local link classification preserves real missing-target checks | spectra-validate.yml | CI |

| FR-005 | README-001 | T021 | `harness/readme-markdown.js`, `harness/readme-audit.js`, `scripts/verify-repository.js`, `harness/spectra-matrix.json`, `docs/architecture/decisions/0029-readme-markdown-audit.md` | test/readme-audit.test.js::review G04 README rejects existing external targets after path normalization<br>test/readme-audit.test.js::review G04 README rejects file and directory symlink routes without following them<br>test/readme-audit.test.js::review G04 shared index validator rejects escapes and preserves contained navigation | spectra-validate.yml | CI |

## Governance changes
- `.claude/agents/spectra-builder.md`: carried forward reviewed proposal or bounded audit hardening; independent review required.
- `.claude/commands/harnes.md`: carried forward reviewed proposal or bounded audit hardening; independent review required.
- `.claude/commands/harness.md`: carried forward reviewed proposal or bounded audit hardening; independent review required.
- `.github/CODEOWNERS`: carried forward reviewed proposal or bounded audit hardening; independent review required.
- `AGENTS.md`: carried forward reviewed proposal or bounded audit hardening; independent review required.
- `SPECTRA-PROMPT.md`: carried forward reviewed proposal or bounded audit hardening; independent review required.
- `agents/spectra.chatAgent`: carried forward reviewed proposal or bounded audit hardening; independent review required.
- `harness/README.md`: carried forward reviewed proposal or bounded audit hardening; independent review required.
- `harness/agent-instructions-audit.js`: carried forward reviewed proposal or bounded audit hardening; independent review required.
- `harness/readme-audit.js`: carried forward reviewed proposal or bounded audit hardening; independent review required.
- `harness/run-audits.js`: carried forward reviewed proposal or bounded audit hardening; independent review required.
- `harness/spectra-matrix.json`: carried forward reviewed proposal or bounded audit hardening; independent review required.
- `package.json`: carried forward reviewed proposal or bounded audit hardening; independent review required.
- `scripts/verify-repository.js`: carried forward reviewed proposal or bounded audit hardening; independent review required.
- `test/fixtures/harness-audits/agent-fail/AGENTS.md`: carried forward reviewed proposal or bounded audit hardening; independent review required.
- `test/fixtures/harness-audits/agent-fail/CLAUDE.md`: carried forward reviewed proposal or bounded audit hardening; independent review required.
- `test/fixtures/harness-audits/agent-pass/AGENTS.md`: carried forward reviewed proposal or bounded audit hardening; independent review required.
- `test/fixtures/harness-audits/agent-pass/CLAUDE.md`: carried forward reviewed proposal or bounded audit hardening; independent review required.
- `test/fixtures/harness-audits/readme-advisory/AGENTS.md`: carried forward reviewed proposal or bounded audit hardening; independent review required.
- `test/fixtures/harness-audits/readme-fail/AGENTS.md`: carried forward reviewed proposal or bounded audit hardening; independent review required.
- `test/fixtures/harness-audits/readme-pass/AGENTS.md`: carried forward reviewed proposal or bounded audit hardening; independent review required.

- `harness/readme-markdown.js`: bounded lexer projection replacing raw comment stripping; protected audit; independent review required.
- `harness/vendor/markdown-it-14.4.1.cjs`: unmodified upstream npm distribution with SHA-256 verified; new protected third-party executable; independent review required.
- `harness/vendor/markdown-it-NOTICES.md`: source integrity, pin, provenance and upstream license notices; independent review required.

## Diagnostic evidence and limits
- A2 RED: 5 failing new tests on the original proposal; GREEN: 14/14 narrow tests including G01–G05.
- Full local `npm run verify`: 437 tests, 436 passed, 1 skipped, 0 failed on Node 24.24.0. Validator: 2 passed, 0 warnings, 0 errors. Unified audit: both passed with migrated contract. These are local diagnostics recorded separately from CI. No active agent qualification, merge or release authorization. No remote owner permission or semantic prose claims inferred from structural lint. Observed active GitHub ruleset 29202741 requires codeowner/last push review, resolved threads and 4 status checks, no bypass actors; reviewer must check eligibility and actual head.
- #82 remains separate; minimal bilingual MCP wording fixes are necessary to enable permanent strict default.

## Review follow-up — PR #84
- Reviewed head `8bc4fc41b4ca42a53901f4e9b190c99ec1060417`: Cursor Bugbot identified G02 fake fenced closers and G04 asymmetric Spanish MCP checks. RED: 19 narrow tests, 4 failed as expected, 15 passed. GREEN: 19/19 narrow tests. Full local `npm run verify`: 442 tests, 441 passed, 1 skipped, 0 failed. SPECTRA validator: 2 passed, 0 warnings, 0 errors (examples absent, example check skipped). Unified audits: both passed. Fresh exact-head CI and independent review remain required. No authority or branch protection expanded.

## Second review follow-up — PR #84
- Reviewed head `d2663e141737ca09de97876f0b99575ab51eeb1e`: Bugbot G04 identified a period/length blind spot in the Spanish drift check. RED: 11 narrow tests, 9 passed, 2 failed as expected; GREEN: 11/11 narrow tests, including mutations of the real README paragraph, long/soft-wrapped claims, marker before MCP, unrelated roadmap and hidden comment cases. Full local `npm run verify`: 444 tests, 443 passed, 1 SDK integration test skipped because SPECTRA_SDK_DIR is absent, 0 failed. SPECTRA validator: 2 passed, 0 warnings, 0 errors (examples absent). Unified audits: both passed. The previous PR head recorded 442/442 passing on GitHub (including SDK); fresh exact-head CI and refreshed independent review are still required. Paragraph lint remains conservative, not a general natural-language evaluator; no change to permissions or rules.

## Third review follow-up — PR #84
- Reviewed head `8d8eeb65ec51f877bdf3e7b728a4ff289847e6dc`: Bugbot G04 identified that raw comment stripping removes visible literals. RED: 22 narrow tests, 14 passed, 8 failed as expected; GREEN after expanded cases: 25/25 narrow tests. All 458 repository tests passed with 0 skipped and 0 failed on Node 24.24.0, using the existing locked independent SDK installed outside the checkout with `npm ci --ignore-scripts`. Both unified audits and repository validator passed (2 passed, 0 warnings, 0 errors; absent examples not validated). Vendor archive SHA-512 verified against npm registry integrity; bundle SHA-256 verified against its copied bytes and regression test. The scope is a pinned offline repository-only Markdown lexer and conservative block-level diagnostic, not HTML rendering or general semantic verification. Fresh exact-head CI and independent review remain required; no merge or protection changes.


## Parser supply-chain follow-up — PR #84
- At head `9f4f4081d25c758bbe3c8d9639e0a13fa75fc2df`, an additional npm advisory audit found known availability vulnerabilities in Markdown-it 14.1.1. No merge occurred; PR returned to draft. Selected 14.4.1 on the patched 14.x line and removed old bundle from final tree. Verified registry archive SHA-512 and exact copied bundle SHA-256 `72d2494eeb669a395217cf41871b85aa644223fb2d54671f7bdce796eac7f289`. Matched all 18 bundled source-map entries byte-for-byte against mdurl 2.0.0, uc.micro 2.1.0, entities 4.5.0, linkify-it 5.0.4 and punycode.js 2.3.1; retained their license notices. npm audit on a separate temporary lock explicitly pinning these component releases plus Markdown-it 14.4.1 reported 0 known vulnerabilities on 2026-12-27. This is advisory coverage at the time, not a proof of absence of security issues. Narrow verification 25/25, full local 458/458 passed with the locked independent MCP SDK, zero failures and zero skipped; both audits passed, validator 2 passed/0 warnings/0 errors. Fresh CI and review on new exact head remain required; no protected branch or runtime authority change.


## Markdown link follow-up — PR #84
- After pin hardening, Bugbot flagged non-HTTP URI autolinks classified as local files in the prior parser commit. RED: 27 narrow tests, 25 passed, 2 failed as expected; GREEN: 27/27 narrow tests. Both the README audit and general indexed-document verifier use one parsed local-link classifier: absolute schemes and protocol-relative URLs are not fetched or checked as files; anchors and query metadata are not file paths; single-slash GitHub links resolve within the repository root. Actual broken local links still fail. The locked-parser/SDK full local suite: 460 tests, 460 passed, 0 failed, 0 skipped; repository verifier passed. New exact-head CI and independent review remain required.


## Repository link-confinement follow-up — PR #84
- Reviewed head `f897fa7be97d2ea2710cd10e08c027ab0ea1f7d2`: Bugbot identified that root-relative paths could normalize outside the checkout and pass if the external file existed. RED: 29 narrow tests, 27 passed, 2 failed as expected; GREEN after adding a shared indexed-document case: 30/30 narrow tests. Both auditors now use a single fail-closed local-link validator: decoded and normalized candidate paths must be repository-contained before filesystem probes; symlink targets and ancestors and non-file/non-directory objects are rejected without following links. Valid normalized in-repository parent/root paths and missing-target checks remain. Test fixtures use existing external files, encoded and ordinary traversal, sibling checkout paths and internal/external symlinks. Scope is static repository audit, not a filesystem sandbox for concurrent mutation. The pinned Markdown-it 14.4.1 distribution is unchanged. Full local `npm run verify` with the locked independent MCP SDK: 463 passed, 0 failed, 0 skipped; unified audits passed and SPECTRA validator: 2 passed, 0 warnings, 0 errors (examples absent, example check skipped). Fresh exact-head CI and independent review remain required. No runtime permission, merge or branch protection change.
