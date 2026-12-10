'use strict';

// Change 707: under the INV-SDD-001 ruleset an approval must come from a code owner
// who did not push last. Two distinct owners keep an eligible reviewer for every
// pull request one of them pushes.

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.join(__dirname, '..');
const OWNERS = ['@GuiMiran', '@cyber-dogui'];
const lines = fs.readFileSync(path.join(ROOT, '.github/CODEOWNERS'), 'utf8').split('\n')
  .filter((line) => line.trim() && !line.startsWith('#')).map((line) => line.trim().split(/\s+/));

test('every CODEOWNERS pattern has both owners', () => {
  assert.ok(lines.length > 0);
  for (const [pattern, ...owners] of lines) {
    for (const owner of OWNERS) assert.ok(owners.includes(owner), `${pattern} must list ${owner}`);
  }
});

test('CODEOWNERS still covers every pattern INV-SDD-001 requires', () => {
  const source = fs.readFileSync(path.join(ROOT, '.github/sdd/check_change.py'), 'utf8');
  const owned = [...source.match(/OWNED = \(([\s\S]*?)\)/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  assert.ok(owned.length >= 5);
  for (const pattern of owned) assert.ok(lines.some(([p]) => p === pattern), `${pattern} must stay owned`);
});
