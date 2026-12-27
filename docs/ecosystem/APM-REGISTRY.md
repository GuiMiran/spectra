# APM Registry v1 — declared profiles only

APM is a read-only SPECTRA registry and discovery module. It is not a package
installer, agent runtime, approval service, evaluator, or evolution engine.
This first version remains proposal-only at A1.

The [public registry](apm-public-registry.v1.json) records 21 named profile
definitions observed on 2026-12-22 in four public repositories. Each source
has an immutable commit and blob SHA; capability labels are curated from
profile descriptions and may overlap. The snapshot is not exhaustive and
does not measure active processes, model instances, or compatibility.
Six dynamic role templates from SPECTRA's evolution engine are intentionally
excluded, as are code-only modules, documentation aliases and task prompts.

## Local read-only use

From the repository root:

```sh
node scripts/apm-registry.js
node scripts/apm-registry.js --capability development
node scripts/apm-registry.js --capability memory
node scripts/apm-registry.js --overlay /owner/private/registry.json
```

The optional local overlay must use the same schema with visibility
`PRIVATE`; it is never discovered automatically or uploaded by this module.
The overlay path must be a regular file: symbolic links are not followed,
including a link substituted immediately before open.
Do not commit private snapshots or use this overlay command in public CI:
the response may include private provenance. Only public metadata ships in
the package. Invalid input fails with a generic error; no remote reads or
file writes are performed. The core module `lib/ecosystem/apm-registry.js`
exports validation, merge and exact capability discovery.

| Field | Meaning |
| --- | --- |
| id | Stable profile identity, not a running agent ID |
| repository, revision, path, blob | Source reference at observation, not verified compatibility |
| capabilities | Declared capability tags; candidate search only |
| state | DECLARED |
| evaluation | NOT_EVALUATED |
| runtime | NOT_VERIFIED |

Results distinguish CANDIDATE, OVERLAP and GAP; none grants tools or execution.
The combined inventory reports public/private/total counts and each profile's
visibility. Identity and repository/path collisions fail closed. Maximum
1024 records; private JSON input is limited to 1 MiB. No model version or
profile version is invented if one was not established.

## Public catalog

[Agent Farm](../agents/index.html) is a static presentation of this exact
public registry. It supports search, filters and comparison of declared tags;
comparison is not compatibility, qualification, lineage or execution. No
private overlay or action endpoint is exposed.

## Next step
Review tags and evaluate selected profiles with independent evidence, then
bind approved capabilities through Runtime's own policy. The future full
AgentManifest (typed inputs/outputs, tool contracts, permissions and
evaluation acceptance criteria) is not implemented by this metadata
snapshot. See [agent architecture](AGENT-ARCHITECTURE.md) and
[ADR-0028](../architecture/decisions/0028-apm-registry.md).
