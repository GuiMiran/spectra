'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const snapshot = require('../docs/ecosystem/apm-public-registry.v1.json');
const { validateRegistry, combineRegistries, discover } = require('../lib/ecosystem/apm-registry');

const copy = v => JSON.parse(JSON.stringify(v));
const overlay = () => ({ schemaVersion: 1, visibility: 'PRIVATE', profiles: [{
  ...copy(snapshot.profiles[0]), id: 'synthetic-private-profile',
  repository: 'Example/private', path: 'agents/profile.md', capabilities: ['development'],
}] });

test('public snapshot contains 21 distinct pinned declarative profiles', () => {
  const validated = validateRegistry(snapshot);
  assert.equal(validated.profiles.length, 21);
  const counts = {};
  for (const p of validated.profiles) {
    counts[p.repository] = (counts[p.repository] || 0) + 1;
    assert.equal(p.state, 'DECLARED');
    assert.equal(p.evaluation, 'NOT_EVALUATED');
    assert.equal(p.runtime, 'NOT_VERIFIED');
  }
  assert.deepEqual(counts, {
    'GuiMiran/guido-agentic-pipeline': 5, 'GuiMiran/guido-autonomous-runtime': 11,
    'GuiMiran/guido-sdd-migration-effort-scale': 1, 'GuiMiran/spectra': 4,
  });
});

test('rejects malformed, duplicate or authority-granting metadata', () => {
  for (const change of [
    r => { r.schemaVersion = 2; },
    r => { r.profiles[0].revision = 'main'; },
    r => { r.profiles[0].path = '../secret'; },
    r => { r.profiles[0].path = '/absolute'; },
    r => { r.profiles[0].path = '.github//agents/a.md'; },
    r => { r.profiles[0].repository = 'owner/../bad'; },
    r => { r.profiles[0].evaluation = 'PASS'; },
    r => { r.profiles[0].runtime = 'RUNNING'; },
    r => { r.profiles[0].permissions = ['shell']; },
    r => { r.profiles[0].capabilities = ['development', 'development']; },
    r => { r.profiles.push(copy(r.profiles[0])); },
    r => { r.profiles.push({ ...copy(r.profiles[0]), id: 'other-id' }); },
    r => { r.profiles = Array(1025).fill(r.profiles[0]); },
    r => { r.command = 'not-executed'; },
  ]) {
    const bad = copy(snapshot);
    change(bad);
    assert.throws(() => validateRegistry(bad), /Invalid APM/);
  }
  assert.throws(() => validateRegistry(null), /Invalid APM/);
});

test('local overlay preserves counts and rejects identity or source collisions', () => {
  const privateData = overlay();
  const before = JSON.stringify(snapshot);
  const result = combineRegistries(snapshot, privateData);
  assert.deepEqual(result.counts, { public: 21, private: 1, total: 22 });
  assert.equal(result.authority, 'NONE');
  assert.equal(JSON.stringify(snapshot), before);
  const bad = overlay();
  bad.profiles[0].id = snapshot.profiles[0].id;
  assert.throws(() => combineRegistries(snapshot, bad), /Invalid APM/);
  const source = overlay();
  source.profiles[0].repository = snapshot.profiles[0].repository.toUpperCase();
  source.profiles[0].path = snapshot.profiles[0].path;
  assert.throws(() => combineRegistries(snapshot, source), /Invalid APM/);
  assert.throws(() => combineRegistries(snapshot, snapshot), /Invalid APM/);
});

test('discovery returns exact candidates, overlap and explicit gap only', () => {
  const result = discover(snapshot, 'development', overlay());
  assert.equal(result.status, 'OVERLAP');
  assert.equal(result.authority, 'NONE');
  assert.ok(result.candidates.every(p => p.capabilities.includes('development')));
  assert.deepEqual(result.candidates.map(p => p.id), result.candidates.map(p => p.id).sort());
  assert.deepEqual(discover(snapshot, 'no-such-capability').candidates, []);
  assert.equal(discover(snapshot, 'no-such-capability').status, 'GAP');
  assert.equal(discover(snapshot, 'simulation').status, 'CANDIDATE');
  assert.throws(() => discover(snapshot, '*'), /Invalid APM/);
});

test('local CLI reads explicit overlay and reports a gap without writing', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'spectra-apm-'));
  try {
    const file = path.join(dir,'overlay.json');
    fs.writeFileSync(file, JSON.stringify(overlay()));
    const before = fs.readFileSync(file);
    const script = path.join(__dirname,'../scripts/apm-registry.js');
    const run = (...args) => spawnSync(process.execPath, [script,...args], { encoding: 'utf8' });
    const good = run('--overlay',file,'--capability','development');
    assert.equal(good.status, 0, good.stderr);
    assert.equal(JSON.parse(good.stdout).counts.total, 22);
    assert.deepEqual(fs.readFileSync(file), before);
    assert.deepEqual(fs.readdirSync(dir), ['overlay.json']);
    const gap = run('--capability','missing');
    assert.equal(JSON.parse(gap.stdout).status,'GAP');
    for (const args of [['--overlay'],['--unknown'],['--overlay',file,'--overlay',file],
      ['--overlay',path.join(dir,'missing')]]) {
      const bad = run(...args);
      assert.notEqual(bad.status,0);
      assert.equal(bad.stdout,'');
      assert.doesNotMatch(bad.stderr,/synthetic-private-profile/);
    }
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
});
