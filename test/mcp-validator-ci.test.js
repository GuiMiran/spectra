'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const sdkDir = process.env.SPECTRA_SDK_DIR;

test('Spectra Validator runs repository verification on Node 18, 20 and 22', () => {
  const workflow = fs.readFileSync(path.join(root, '.github/workflows/spectra-validate.yml'), 'utf8');
  const primary = workflow.slice(workflow.indexOf('  node-verify:'), workflow.indexOf('  node-compat:'));
  const matrix = workflow.slice(workflow.indexOf('  node-compat:'), workflow.indexOf('  spectra-validate:'));
  assert.match(primary, /node-version: 20/);
  assert.match(primary, /run: npm run verify\b/);
  assert.match(primary, /--test-reporter=\.\/scripts\/sdd-reporter\.mjs/);
  assert.match(matrix, /node: \[18, 22\]/);
  assert.match(matrix, /run: \|\r?\n\s+npm run verify\b/);
  assert.equal((workflow.match(/run: npm run verify\b/g) || []).length, 1, 'keep the gate marker unique to the required job');
});

test('independent MCP SDK client runs against the tested merge', {
  skip: !sdkDir && 'SDK is installed out of tree by Spectra Validator',
}, () => {
  const output = execFileSync(process.execPath, ['integration/mcp-sdk-client.mjs', '--sdk-dir', sdkDir], {
    cwd: root, encoding: 'utf8', timeout: 60_000,
  });
  const summary = JSON.parse(output);
  assert.equal(summary.result, 'PASS');
});
