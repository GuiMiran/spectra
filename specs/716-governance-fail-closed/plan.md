# Implementation Plan: Fail-closed governance
**Branch**: `716-governance-fail-closed` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)
## Summary
Carry forward #83's public audit/navigation work from pinned head after actual Spec Kit planning, excluding its prior change packet. Add bounded structured checks and ratify README contract at the same time. Do not modify the source PR or agent permissions.
## Technical Context
Node.js 18+; existing dependency-free fs/path/Node test API, local files only. Existing repository verification CLI, no new service/network. Linear scans on existing local policy and path checks; no broad discovery. Scope: PR #83 files + narrow README MCP text and regression tests.
## Constitution Check
INV-SDD-001 first commit spec/plan/tasks only; subsequent tests before fix, trace, exact SHA CI and independent code-owner review. No behavior changes to external CLI, permissions, release or evolution. No actual GitHub enforcement inferred; no arbitrary natural language safety claim. All gates satisfied at design; acceptance pending review.
## Project Structure
`harness/agent-instructions-audit.js`, `harness/readme-audit.js`, `harness/run-audits.js`, `scripts/verify-repository.js`, `test/*audit.test.js`, `test/fixtures/harness-audits/`, `AGENTS.md`, `.github/CODEOWNERS`, `README.md`, `README.es.md`, original #83 companion files, matrix and changelog.
## Design
- Parse non-comment CODEOWNERS rules, require named @handle or @org/team tokens, disallow ownerless rules across file, required exact patterns. Remote eligibility separately reviewed.
- Strip HTML comments and fenced code for operative markers; require an exact canonical trust section matching protected AGENTS wording, checked route type and no symlink ancestor. Do not claim arbitrary prose interpretation.
- Fix both README MCP sections with source-checkout syntax. Make strict default, enforce strict in repo verifier; explicit advisory call only for historical diagnostic.
- Add red fixtures for G01–G05 on #83 source first, then implement; run narrow then full verify, validator and SDD gate. Prior #83 history referenced, not rewritten.

### Exact adopted and strengthened file scope (from pinned #83 and FR-002–005)
- `.claude/agents/spectra-builder.md`
- `.claude/commands/harnes.md`
- `.claude/commands/harness.md`
- `.github/CODEOWNERS`
- `AGENTS.md`
- `CHANGELOG.md`
- `CONTRIBUTING.md`
- `README.es.md`
- `README.md`
- `SPECTRA-PROMPT.md`
- `agents/spectra.chatAgent`
- `docs/guides/agent-visibility.md`
- `docs/prompts/universal.md`
- `harness/README.md`
- `harness/agent-instructions-audit.js`
- `harness/readme-audit.js`
- `harness/run-audits.js`
- `harness/spectra-matrix.json`
- `package.json`
- `scripts/verify-repository.js`

### Review follow-up at 8bc4fc41
Bugbot G02 showed fake closing fences with trailing info text could expose fenced routes. Require a matching delimiter, sufficient length and whitespace-only suffix for closing. Bugbot G04 showed Spanish documentation could omit its own MCP route. Require a current MCP reference independently in both languages and reject concrete legacy/future-only wording. Preserve the existing strict/advisory distinction and structural scope; no new authority or broader parser.

### Review follow-up at d2663e14
Bugbot G04 identified a length and punctuation bypass in the Spanish future-claim detector. Define the bounded diagnostic unit as a Markdown paragraph (blank-line delimited, with soft wraps joined). Within a paragraph mentioning MCP, reject the existing explicit future/unavailable markers without an arbitrary length limit or a period delimiter; independent paragraphs can describe unrelated roadmap items. Ignore HTML comments consistently. This is a conservative structural lint, not semantic interpretation; keep independent current references and strict/advisory modes. Exercise the real README paragraph, long/soft-wrapped claims and unrelated roadmap paragraphs.

### Review follow-up at 8d8eeb65
Bugbot G04 identified that a raw regular-expression comment stripper erases visible literal Markdown comments inside code or escaped text. Replace this with Markdown-it 14.4.1's pinned, offline browser/CJS-compatible distribution under `harness/vendor/markdown-it-14.4.1.cjs` plus `harness/vendor/markdown-it-NOTICES.md` (upstream MIT and bundled component notices, archive integrity and SHA-256). The lexer runs only in the repository Harness; no runtime npm dependency, install, rendering, network, or permissions change. `harness/readme-markdown.js` collects visible inline/code blocks, link destinations and conservative raw HTML diagnostics; remove only lexed, complete actual HTML comments, never escaped/code/entity literals. No positive reference from ambiguous raw HTML. `harness/readme-audit.js` uses that projection for bilingual MCP contract and real Markdown link checks. Treat explicit future markers in a paragraph as structural drift, not semantic interpretation. Test parser provenance, literal delimiters, escaping, entities, formatted and split phrases, raw HTML remainder, actual comments, reference links and old package snippets. Record decision in docs/architecture/decisions/0029-readme-markdown-audit.md; update README-001 matrix and harness documentation. Scope limited to FR-005/006.

### Security pin follow-up at 9f4f4081
The additional npm advisory audit identified parser availability risks in the first pin, 14.1.1 (GHSA-r7fv-28h4-cvq7, GHSA-gfr2-rv44-r23c, GHSA-vfgh-jcmw-g37q and related smartquotes/linkify advisories). Temporarily return the PR to draft, replace that bundle with patched 14.4.1, verify the registry archive and bundle hash, match all bundled source map contents to exact component releases, audit those pins separately, and rerun the full suite including independent MCP SDK. Do not retain the old vendor blob in the final tree.

### Link classification review
Bugbot found parsed non-HTTP URI autolinks classified as local files. Use one shared projection-based link classifier in `harness/readme-markdown.js`, `harness/readme-audit.js` and `scripts/verify-repository.js`: all absolute URI schemes, protocol-relative URLs and pure anchors are not repository-relative paths and are never fetched; strip URI query/fragment metadata and resolve single-slash GitHub repository-root links within the checkout. Keep the existing indexed-document set except both READMEs (owned by auditReadme), and check parsed links in the remaining indexes. Test explicit/reference/autolinks, external scheme casing, protocol-relative URLs, images and missing relative paths.

### Link-confinement review at f897fa7b
Bugbot showed that root-relative and ordinary relative Markdown links may escape the checkout via dot segments. Preserve URI classification, valid normalized in-repository parent links and missing-target diagnostics, but enforce lexical repository containment after decoding and normalization before any filesystem probe. Centralize verification in `harness/readme-markdown.js`; reject symbolic-link targets or ancestors (including internal links, matching the agent-policy safety boundary), and reject non-file/non-directory filesystem objects. Both `harness/readme-audit.js` and `scripts/verify-repository.js` must consume the same fail-closed validator. Regression fixtures contain actual external files and symlinked paths, valid nested links, and both encoded and plain traversal. No parser, runtime or permission change.
