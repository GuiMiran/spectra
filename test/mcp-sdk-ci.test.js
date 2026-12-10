'use strict';

// Change 706 · guards for the CI job that runs the official MCP SDK client
// against the read-only server. The workflow is a security-sensitive control
// (invariant 8): it must stay read-only, pinned and lockfile-installed, and the
// SDK must never become a dependency of the published package.

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.join(__dirname, '..');
const WORKFLOW = '.github/workflows/mcp-sdk-integration.yml';
const SDK = '@modelcontextprotocol/sdk';
const SDK_VERSION = '1.32.2';
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('the SDK client manifest pins one exact SDK version with a lockfile', () => {
  const manifest = JSON.parse(read('integration/mcp-sdk/package.json'));
  assert.equal(manifest.private, true);
  assert.deepEqual(manifest.dependencies, { [SDK]: SDK_VERSION });
  assert.equal(manifest.devDependencies, undefined);
  const lock = JSON.parse(read('integration/mcp-sdk/package-lock.json'));
  assert.equal(lock.lockfileVersion, 3);
  assert.deepEqual(lock.packages[''].dependencies, { [SDK]: SDK_VERSION });
  const locked = lock.packages[`node_modules/${SDK}`];
  assert.equal(locked.version, SDK_VERSION);
  for (const [name, entry] of Object.entries(lock.packages)) {
    if (name === '' || entry.link) continue;
    assert.match(entry.integrity || '', /^sha512-/, `${name} must carry an integrity hash`);
    assert.match(entry.resolved || '', /^https:\/\/registry\.npmjs\.org\//, `${name} must resolve from the npm registry`);
  }
  assert.ok(read('docs/guides/mcp-server.md').includes(`${SDK}@${SDK_VERSION}`), 'guide documents the locked version');
});

test('the published package keeps no runtime or dev dependencies', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
  assert.ok(!pkg.files.some(entry => entry.startsWith('integration')), 'integration/ is not published');
});

test('the SDK workflow is read-only, pinned and installs from the lockfile without scripts', () => {
  const yaml = read(WORKFLOW);
  assert.match(yaml, /^permissions:\n {2}contents: read\n/m, 'top-level read-only permissions');
  assert.ok(!/permissions:[\s\S]*?(write|id-token)/.test(yaml.replace(/^permissions:\n {2}contents: read\n/m, '')), 'no write or OIDC permissions');
  assert.ok(!/secrets\./.test(yaml), 'no secrets');
  assert.ok(!/pull_request_target/.test(yaml), 'no privileged pull_request_target trigger');
  const uses = [...yaml.matchAll(/uses:\s*(\S+)/g)].map(match => match[1]);
  assert.ok(uses.length > 0);
  for (const action of uses) assert.match(action, /^[\w.-]+\/[\w.-]+@[0-9a-f]{40}$/, `${action} must be pinned by commit SHA`);
  assert.match(yaml, /persist-credentials: false/);
  assert.match(yaml, /timeout-minutes: \d+/);
  assert.match(yaml, /npm ci --prefix "\$RUNNER_TEMP\/mcp-sdk" --ignore-scripts/);
  assert.ok(!/npm (install|i) /.test(yaml), 'never npm install (unlocked)');
  assert.match(yaml, /node integration\/mcp-sdk-client\.mjs --sdk-dir "\$RUNNER_TEMP\/mcp-sdk"/);
});
