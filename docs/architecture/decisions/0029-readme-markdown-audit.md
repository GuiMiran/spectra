# ADR-0029: Tokenized README audit

**Status:** Proposed (PR #84; independent review required).

## Context

The README gate is strict by default. PR #84 review identified that removing raw HTML comment patterns from Markdown erases visible literal claims inside code and escaped text. Handwritten punctuation, length and comment heuristics repeatedly left structural blind spots.

## Decision

Use an unmodified, pinned Markdown-it 14.4.1 UMD distribution from npm, with archive integrity, bundle SHA-256 and upstream license notices in the [vendor record](../../../harness/vendor/markdown-it-NOTICES.md). Tokenize local README files in the repository Harness only. Do not render HTML, load plugins, fetch content, add an installed npm dependency, or change CLI/runtime authority.

Separate actual comments from visible inline text, code spans, fenced/indented code and real link destinations. Strip only complete lexer-identified leading HTML comments; retain ambiguous raw HTML as conservative diagnostic input, never as positive MCP evidence. Evaluate the existing explicit stale markers within projected Markdown blocks. Preserve strict default, diagnostic-only advisory mode, and local link validation (including reference-style links and image destinations). Use one local-link classifier for the README and remaining repository indexes; absolute URI schemes and network-path references are not local files, and no external destinations are fetched. Check decoded, normalized local paths against the repository boundary before filesystem probes; reject symbolic-link targets and ancestors and non-file/non-directory objects. Both README and indexed-document validators use the same fail-closed check. Legitimate in-repository parent/root paths remain valid. This is a static checkout audit, not a sandbox for concurrent filesystem mutation. The hash is verified by an independent test and the repository checks run on supported Node versions.

## Consequences

The audit recognizes Markdown syntax without implementing another Markdown parser. The checked-in bundle adds size and a pinned third-party maintenance responsibility. Updated pins require independent code-owner review, checksum and license verification; the CLI runtime modules and package dependency list remain unchanged. The gate is structural lint, not an unrestricted natural-language or HTML rendering/semantic proof. Ambiguous HTML may require clearer Markdown documentation to pass. No merge or release authorization follows from a structural PASS.
