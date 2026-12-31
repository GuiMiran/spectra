'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const guide = fs.readFileSync(path.join(root, 'docs/guides/defence-traceability.md'), 'utf8');

function project(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'spectra-defence-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const write = (file, body) => {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), body);
  };
  const run = (...args) => spawnSync(process.execPath, [path.join(root, 'bin/spectra.js'), ...args], { cwd: dir, encoding: 'utf8' });
  assert.equal(run('init').status, 0);
  write('.spectra/11-acceptance-criteria.md', '# LAYER 11\n\n### AC-040: A new web shell raises an alert\n');
  write('src/detector.js', '// @spectra AC-040\nexports.detect = () => true;\n');
  const evidence = status => write('.spectra/evidence.json', JSON.stringify({ schemaVersion: 1, results: [{ id: 'AC-040', status }] }));
  // Artifact rows only: the trace header changes on every run.
  const traced = () => {
    assert.equal(run('trace').status, 0);
    return fs.readFileSync(path.join(dir, '.spectra/12-trace.md'), 'utf8').split('\n')
      .filter(line => line.startsWith('| src/')).map(line => line.replace(/iter-\d+/g, 'iter'));
  };
  return { write, run, evidence, traced };
}

test('defence guide maps every OWASP agentic risk to a layer and a check', () => {
  for (let n = 1; n <= 10; n += 1) {
    const id = `ASI${String(n).padStart(2, '0')}`;
    const rows = guide.split('\n').filter(line => line.startsWith(`| ${id} `));
    assert.equal(rows.length, 1, id);
    const [, , layer, check] = rows[0].split('|').map(cell => cell.trim());
    assert.match(layer, /^(0\d|1[0-2]) [a-z]+/, id);
    assert.ok(check.split(' ').length >= 5, id);
  }
});

test('defence guide limit: verify rejects failed evidence but accepts it once edited by hand', t => {
  const p = project(t);
  p.evidence('failed');
  assert.equal(p.run('verify', '--require', 'AC-040').status, 1);
  p.evidence('passed');
  assert.equal(p.run('verify', '--require', 'AC-040').status, 0);
  assert.match(guide, /\*\*Edited evidence\.\*\*/);
});

test('defence guide limit: trace misses an untagged file and a change in a tagged one', t => {
  const p = project(t);
  const before = p.traced();
  assert.ok(before.some(line => line.includes('src/detector.js')));
  p.write('src/backdoor.js', 'exports.run = command => command;\n');
  assert.deepEqual(p.traced(), before);
  p.write('src/detector.js', '// @spectra AC-040\nexports.detect = () => false;\n');
  assert.deepEqual(p.traced(), before);
  assert.match(guide, /\*\*An untagged file\.\*\*/);
  assert.match(guide, /\*\*A changed file that keeps its tag\.\*\*/);
});
