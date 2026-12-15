'use strict';

// Characterization of `spectra trace` and `spectra verify` captured on the
// baseline (740ddfa) before the read-only extraction of change 704. The golden
// files under test/fixtures/mcp-project-golden/ must stay byte-identical: the
// extraction may move code, never change CLI output or persistence.
// Volatile values (today's date, the temporary project path) are normalized.

const assert = require('node:assert/strict');
const childProcess = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const CLI = path.join(__dirname, '..', 'bin', 'spectra.js');
const FIXTURE = path.join(__dirname, 'fixtures', 'mcp-project');
const GOLDEN = path.join(__dirname, 'fixtures', 'mcp-project-golden');

const SCENARIOS = {
  'trace': { args: ['trace'], file: '.spectra/12-trace.md' },
  'trace-src': { args: ['trace', '--src', 'src/billing'], file: '.spectra/12-trace.md' },
  'trace-bad-config': { args: ['trace'], setup: root => fs.writeFileSync(path.join(root, '.spectra', 'trace.config.json'), '{"schemaVersion":2}') },
  'trace-no-spectra': { args: ['trace'], setup: root => fs.rmSync(path.join(root, '.spectra'), { recursive: true }) },
  'verify-json': { args: ['verify', '--json'] },
  'verify-json-scoped': { args: ['verify', '--json', '--require', 'AC-001,AC-002'] },
  'verify-text': { args: ['verify'] },
  'verify-missing': { args: ['verify', '--json', '--evidence', '.spectra/none.json'] },
};

function copyFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'spectra-char-'));
  fs.cpSync(FIXTURE, root, { recursive: true });
  return root;
}

function normalize(text, root) {
  const today = new Date().toISOString().split('T')[0];
  const roots = [fs.realpathSync(root), root];
  const rootForms = roots.flatMap(value => [value, JSON.stringify(value).slice(1, -1)]);
  let normalized = text;
  for (const rootForm of rootForms) normalized = normalized.split(rootForm).join('<ROOT>');
  if (path.sep === '\\') {
    normalized = normalized.replace(/<ROOT>(?:\\+[^\s"'<>|]+)+/g, value => value.replace(/\\+/g, '/'));
  }
  return normalized.split(today).join('<TODAY>');
}

function capture(name) {
  const scenario = SCENARIOS[name];
  const root = copyFixture();
  try {
    if (scenario.setup) scenario.setup(root);
    const run = childProcess.spawnSync(process.execPath, [CLI, ...scenario.args], { cwd: root, encoding: 'utf8' });
    const out = {
      status: run.status,
      stdout: normalize(run.stdout, root),
      stderr: normalize(run.stderr, root),
    };
    if (scenario.file) out.file = normalize(fs.readFileSync(path.join(root, scenario.file), 'utf8'), root);
    return out;
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

for (const name of Object.keys(SCENARIOS)) {
  test(`CLI characterization: ${name} is unchanged`, () => {
    const expected = JSON.parse(fs.readFileSync(path.join(GOLDEN, `${name}.json`), 'utf8'));
    assert.deepEqual(capture(name), expected);
  });
}

test('CLI characterization: the golden set covers every scenario and nothing else', () => {
  const files = fs.readdirSync(GOLDEN).filter(file => file.endsWith('.json')).map(file => file.slice(0, -5)).sort();
  assert.deepEqual(files, Object.keys(SCENARIOS).sort());
});

module.exports = { SCENARIOS, capture };
