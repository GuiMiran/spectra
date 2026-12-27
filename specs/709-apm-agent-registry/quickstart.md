# Quickstart (planned)

Run `node scripts/apm-registry.js` for the public JSON summary and profile list. Pass `--capability development` to find candidates; pass `--overlay /private/path/registry.json` only from a trusted local shell to include an owner-controlled private snapshot. The overlay path must be a regular PRIVATE JSON file; a symbolic link, including one substituted immediately before open, is rejected with a generic error and no stdout. Output may contain private metadata; never send it to public CI or logs. A missing capability yields a gap, not an agent-creation request.
