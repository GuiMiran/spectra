'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const readmes = ['README.md', 'README.es.md'];
const cliCommands = [
  'init',
  'status',
  'trace',
  'validate',
  'verify',
  'mcp',
  'ingest-allure',
  'ingest-trx',
  'agent plan',
  'evolve',
  'evolution-status',
  'prompt-status',
];
const mcpTools = [
  'spectra_spec',
  'spectra_invariants',
  'spectra_trace_forward',
  'spectra_trace_reverse',
  'spectra_gaps',
  'spectra_evidence',
  'spectra_verify_recorded',
];

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

function localMarkdownTargets(relativePath) {
  const file = path.join(root, relativePath);
  const source = fs.readFileSync(file, 'utf8');
  return [...source.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)]
    .map(match => match[1].split('#')[0])
    .filter(target => target && !/^(https?:|mailto:)/.test(target))
    .map(target => path.resolve(path.dirname(file), target));
}

test('README audits have no broken relative links', () => {
  for (const readme of readmes) {
    for (const target of localMarkdownTargets(readme)) {
      assert.equal(fs.existsSync(target), true, `${readme} links to missing path: ${target}`);
    }
  }
});

test('README audits reject the bogus MCP package and unpublished pip pin', () => {
  for (const readme of readmes) {
    const source = read(readme);
    assert.equal(source.includes('@spectra-framework/mcp-server'), false, `${readme} still names the unpublished MCP package`);
    assert.equal(source.includes('spectra-sdd==0.5.0'), false, `${readme} still pins unpublished PyPI 0.5.0`);
    assert.match(source, /0\.4\.0/);
    assert.match(source, /pip install \.|pip install spectra-sdd|python -m pip install \.|python -m pip install spectra-sdd/);
  }
});

function documentedCliPattern(command) {
  const escaped = command.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(' ', '\\s+');
  return new RegExp(`spectra\\s+${escaped}(?![\\w-])`);
}

test('README audits document the real CLI commands', () => {
  for (const readme of readmes) {
    const source = read(readme);
    for (const command of cliCommands) {
      assert.match(source, documentedCliPattern(command), `${readme} is missing CLI command spectra ${command}`);
    }
    assert.match(source, /spectra\s+--help(?![\w-])/);
    assert.match(source, /spectra\s+--version(?![\w-])/);
  }
});

test('CLI command audit rejects incidental substrings', () => {
  const sample = 'spectra evolution-status\nspectra --help\nspectra --version\n';
  assert.equal(documentedCliPattern('status').test(sample), false);
  assert.equal(documentedCliPattern('evolve').test(sample), false);
  assert.equal(documentedCliPattern('evolution-status').test(sample), true);
});

test('README audits describe MCP as experimental and read-only', () => {
  for (const readme of readmes) {
    const source = read(readme);
    assert.match(source, /spectra mcp --root/);
    assert.match(source, /docs\/guides\/mcp-server\.md/);
    for (const tool of mcpTools) {
      assert.match(source, new RegExp(tool), `${readme} is missing MCP tool ${tool}`);
    }
    assert.match(source, /read-only|solo lectura/i);
    assert.match(source, /assurance [`']?PASS|[`']?PASS[`']? de assurance/i);
    assert.equal(/future integration|integraci[oó]n futura/i.test(source), false, `${readme} still calls MCP a future integration`);
  }
});

test('README audits document APM Registry and Agent Farm without claiming SADP merged', () => {
  for (const readme of readmes) {
    const source = read(readme);
    assert.match(source, /docs\/ecosystem\/apm-public-registry\.v1\.json/);
    assert.match(source, /docs\/ecosystem\/APM-REGISTRY\.md/);
    assert.match(source, /NOT_EVALUATED/);
    assert.match(source, /node scripts\/apm-registry\.js/);
    assert.match(source, /docs\/agents\//);
    assert.match(source, /https:\/\/guimiran\.github\.io\/spectra\/agents\//);
    assert.equal(/SADP.{0,40}(merged|fusionad)/i.test(source), false, `${readme} claims SADP is merged`);
  }
});

test('README audits document INV-SDD-001 and trust boundaries', () => {
  for (const readme of readmes) {
    const source = read(readme);
    assert.match(source, /INV-SDD-001/);
    assert.match(source, /docs\/sdd-change-policy\.md/);
    assert.match(source, /docs\/guides\/sdd-enforcement\.md/);
    assert.match(source, /Trust Boundar|L[ií]mites de confianza|Non-Goals|No objetivos/i);
    assert.match(source, /NOT_EVALUATED/);
    assert.match(source, /does not execute|no ejecuta|never writes|nunca escribe/i);
  }
});

test('English README keeps the 13-layer diagram and drops misleading assets', () => {
  const source = read('README.md');
  assert.match(source, /00 · Vision & Context/);
  assert.match(source, /12 · SPECTRA-TRACE/);
  assert.equal(source.includes('docs/assets/flow.svg'), false);
  assert.equal(source.includes('docs/assets/barrio-modular.svg'), false);
  assert.equal(source.includes('### 2. Paste into any LLM'), false);
  assert.match(source, /```mermaid/);
  assert.match(source, /docs\/guides\/quickstart\.md/);
  assert.match(source, /CHANGELOG\.md/);
  assert.match(source, /AGENTS\.md/);
  assert.match(source, /CONTRIBUTING\.md/);
  assert.match(source, /--src/);
  assert.match(source, /0\.5\.1/);
  assert.match(source, /lib\/mcp\//);
  assert.match(source, /lib\/trace\//);
  assert.match(source, /lib\/ecosystem\//);
  assert.match(source, /docs\/ecosystem\//);
  assert.match(source, /specs\//);
  assert.match(source, /schemas\//);
  assert.match(source, /\.github\/sdd\//);
});

test('harness matrix registers both README audits', () => {
  const matrix = JSON.parse(read('harness/spectra-matrix.json'));
  const entry = matrix.entries.find(item => item.id === 'README-001');
  assert.ok(entry, 'README-001 must exist in the harness matrix');
  for (const artifact of ['README.md', 'README.es.md']) {
    assert.equal(entry.artifacts.includes(artifact), true, `README-001 must name ${artifact}`);
  }
  assert.equal(entry.evidence.includes('test/readme-contracts.test.js'), true);
  assert.equal(entry.verify.includes('npm run verify'), true);
});
