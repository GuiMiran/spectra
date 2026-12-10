'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');

function assertExists(relativePath) {
  assert.equal(fs.existsSync(path.join(root, relativePath)), true, `${relativePath} must exist`);
}

function localMarkdownTargets(relativePath) {
  const file = path.join(root, relativePath);
  const source = fs.readFileSync(file, 'utf8');
  return [...source.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)]
    .map(match => match[1].split('#')[0])
    .filter(target => target && !/^(https?:|mailto:)/.test(target))
    .map(target => path.resolve(path.dirname(file), target));
}

test('agent navigation contract exposes all architectural entry points', () => {
  [
    'AGENTS.md',
    'bin/spectra.js',
    'lib/evolution/index.js',
    'test',
    'evals',
    'templates/evolution.config.json',
    'docs/README.md',
    'docs/architecture/README.md',
    'docs/architecture/controlled-evolution.md',
    'docs/architecture/decisions/0001-controlled-evolution-superagents.md',
  ].forEach(assertExists);
});

test('documentation indexes do not contain broken local Markdown links', () => {
  ['README.md', 'README.es.md', 'docs/README.md', 'docs/architecture/README.md']
    .flatMap(localMarkdownTargets)
    .forEach(target => assert.equal(fs.existsSync(target), true, `broken documentation link: ${target}`));
});

test('architecture decision records have unique numbers', () => {
  const dir = path.join(root, 'docs', 'architecture', 'decisions');
  const seen = {};
  for (const file of fs.readdirSync(dir).filter(name => /^\d{4}-.+\.md$/.test(name))) {
    const number = file.slice(0, 4);
    assert.equal(seen[number], undefined, `ADR-${number} is used by ${seen[number]} and ${file}`);
    seen[number] = file;
  }
});

test('AGENTS.md routes MCP server changes to existing owners and evidence', () => {
  const agents = fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8');
  const row = agents.split('\n').find(line => line.startsWith('|') && line.includes('0027-read-only-mcp-server.md'));
  assert.ok(row, 'AGENTS.md must contain a task row for the read-only MCP server');
  for (const required of ['lib/mcp/', 'docs/guides/mcp-server.md', 'npm run verify']) {
    assert.ok(row.includes(required), `MCP row must mention ${required}`);
  }
  const paths = [...row.matchAll(/`([^`]+)`/g)].map(match => match[1]).filter(value => /[/.]/.test(value) && !value.includes(' '));
  assert.ok(paths.length >= 4, 'MCP row must name its paths in backticks');
  paths.forEach(assertExists);
  assert.match(agents, /`lib\/mcp\/` owns the opt-in read-only MCP adapter/);
});
