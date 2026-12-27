'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { projectMarkdown, localMarkdownLinkFailures } = require('../harness/readme-markdown');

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

function visibleContract(source) {
  return projectMarkdown(source).blocks.map(block => block.reference).join('\n');
}

test('README audits have no broken relative links', () => {
  for (const readme of readmes) {
    assert.deepEqual(localMarkdownLinkFailures(root, readme, projectMarkdown(read(readme))), []);
  }
});

test('README audits reject the bogus MCP package and unpublished pip pin', () => {
  for (const readme of readmes) {
    const source = read(readme);
    const projection = projectMarkdown(source);
    const visible = visibleContract(source);
    assert.equal(projection.blocks.some(block => block.diagnostic.includes('@spectra-framework/mcp-server')), false,
      `${readme} still names the unpublished MCP package`);
    assert.equal(visible.includes('spectra-sdd==0.5.0'), false, `${readme} still pins unpublished PyPI 0.5.0`);
    assert.match(visible, /2026-12-27/);
    assert.match(visible, /0\.4\.0/);
    assert.match(visible, /0\.5\.0/);
    assert.match(visible, /0\.6\.0/);
    assert.match(visible, /python -m pip install \.(?:\s|$)/);
    assert.match(visible, /spectra --version/);
    assert.ok(projection.destinations.includes('https://pypi.org/project/spectra-sdd/'));
    assert.ok(projection.destinations.includes('https://www.npmjs.com/package/@guimiran/spectra'));
  }
});

function documentedCliPattern(command) {
  const escaped = command.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(' ', '\\s+');
  return new RegExp(`\\bspectra[ \\t]+${escaped}(?![\\w-])`);
}

test('README audits document the real CLI commands', () => {
  for (const readme of readmes) {
    const source = visibleContract(read(readme));
    for (const command of cliCommands) {
      assert.match(source, documentedCliPattern(command), `${readme} is missing CLI command spectra ${command}`);
    }
    assert.match(source, /spectra\s+--help(?![\w-])/);
    assert.match(source, /spectra\s+--version(?![\w-])/);
  }
});

test('CLI command audit rejects incidental substrings', () => {
  const sample = visibleContract('spectra evolution-status\nspectra --help\nspectra --version\nnotspectra status\n\n<!-- spectra status -->');
  assert.equal(documentedCliPattern('status').test(sample), false);
  assert.equal(documentedCliPattern('evolve').test(sample), false);
  assert.equal(documentedCliPattern('evolution-status').test(sample), true);
  assert.equal(documentedCliPattern('init').test(visibleContract('<!-- spectra init -->')), false);
});

test('README audits describe MCP as experimental and read-only', () => {
  for (const readme of readmes) {
    const source = visibleContract(read(readme));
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

test('README audits document APM Registry, Agent Farm and the SADP draft RFC', () => {
  const snapshot = JSON.parse(read('docs/ecosystem/apm-public-registry.v1.json'));
  assert.ok(snapshot.profiles.every(profile => profile.evaluation === 'NOT_EVALUATED'));
  for (const readme of readmes) {
    const source = visibleContract(read(readme));
    assert.match(source, /docs\/ecosystem\/apm-public-registry\.v1\.json/);
    assert.match(source, /docs\/ecosystem\/APM-REGISTRY\.md/);
    assert.match(source, /NOT_EVALUATED/);
    assert.match(source, new RegExp(`\\b${snapshot.profiles.length}\\b`));
    assert.match(source, /node scripts\/apm-registry\.js/);
    assert.match(source, /docs\/agents\//);
    assert.match(source, /https:\/\/guimiran\.github\.io\/spectra\/agents\//);
    assert.ok(projectMarkdown(read(readme)).destinations.includes('docs/rfcs/0001-sadp.md'));
    assert.match(source, /SADP/);
    assert.match(source, /not adopted or implemented|no adoptado ni implementado/i);
  }
});

test('README audits document INV-SDD-001 and trust boundaries', () => {
  for (const readme of readmes) {
    const source = visibleContract(read(readme));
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
  for (const readme of readmes) {
    const diagram = read(readme).match(/```mermaid\r?\n([\s\S]*?)```/)?.[1];
    assert.ok(diagram, `${readme} must show the bounded architecture`);
    for (const edge of [/specs\[.*?\] --> trace/, /runner\[.*?\] --> evidence/, /evidence --> verify/,
      /plan\[.*?\] --> gate/, /apm\[.*?\] --> farm/, /specs --> mcp/]) {
      assert.match(diagram, edge);
    }
    assert.doesNotMatch(diagram, /gate\s*-->\s*(?:mcp|apm)|mcp\s*-->\s*farm/);
  }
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

const priorReadmeArtifacts = [
  'README.md', 'README.es.md', 'harness/readme-audit.js',
  'harness/readme-markdown.js', 'harness/vendor/markdown-it-14.4.1.cjs',
  'harness/vendor/markdown-it-NOTICES.md', 'harness/run-audits.js',
  'scripts/verify-repository.js',
];
const priorReadmeEvidence = ['test/readme-audit.test.js', 'test/repository-navigation.test.js'];

function assertReadmeMatrix(matrix) {
  const entries = matrix.entries.filter(item => item.id === 'README-001');
  assert.equal(entries.length, 1, 'README-001 must exist exactly once');
  const entry = entries[0];
  for (const artifact of priorReadmeArtifacts) {
    assert.ok(entry.artifacts.includes(artifact), `README-001 must retain ${artifact}`);
  }
  for (const evidence of [...priorReadmeEvidence, 'test/readme-contracts.test.js']) {
    assert.ok(entry.evidence.includes(evidence), `README-001 must retain or add ${evidence}`);
  }
  for (const routine of ['node harness/run-audits.js', 'npm run verify']) {
    assert.ok(entry.verify.includes(routine), `README-001 must retain ${routine}`);
  }
  assert.equal(matrix.entries.filter(item => item.id === 'AGENT-GOV-001').length, 1);
}

test('harness matrix registers both README audits', () => {
  assertReadmeMatrix(JSON.parse(read('harness/spectra-matrix.json')));
});

test('README matrix controls reject duplicate IDs and removed prior evidence', () => {
  const entry = {
    id: 'README-001', artifacts: [...priorReadmeArtifacts],
    evidence: [...priorReadmeEvidence, 'test/readme-contracts.test.js'],
    verify: ['node harness/run-audits.js', 'npm run verify'],
  };
  const governance = { id: 'AGENT-GOV-001' };
  assert.doesNotThrow(() => assertReadmeMatrix({ entries: [entry, governance] }));
  assert.throws(() => assertReadmeMatrix({ entries: [entry, entry, governance] }), /exactly once/);
  const weakened = { ...entry, evidence: ['test/readme-contracts.test.js'] };
  assert.throws(() => assertReadmeMatrix({ entries: [weakened, governance] }), /retain or add/);
});
