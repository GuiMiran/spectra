# Research decisions

- Reuse the SPECTRA APM design and ecosystem ownership rather than a new repository.
- Store only metadata and provenance; do not copy instructions or trust tool declarations.
- Statistically pinned inventory instead of live scraping: reproducible review, no network.
- Explicit local overlay instead of publishing nonpublic sources; no auto-discovery.
- Declared capability tags are curated hypotheses for search, never proof of suitability.
- Existing runtime is planning-only; a separate accepted execution contract would be needed.
- Overlay reads open the supplied path without following a symbolic link, so a substituted link cannot disclose another file's metadata. Platforms without no-follow open fail closed.
