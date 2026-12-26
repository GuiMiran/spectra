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
const nofollowSupported = Boolean(fs.constants.O_NOFOLLOW);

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
    if (nofollowSupported) {
      assert.equal(good.status, 0, good.stderr);
      assert.equal(JSON.parse(good.stdout).counts.total, 22);
    } else {
      assert.notEqual(good.status, 0);
      assert.equal(good.stdout, '');
      assert.equal(good.stderr, 'APM registry: invalid argument, snapshot or unreadable local overlay.\n');
      assert.doesNotMatch(good.stderr, /synthetic-private-profile/);
    }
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

test('repository names allow initial punctuation but reject dot segments', () => {
  for (const repository of ['Example/.github','Example/_private','Example/-tools']) {
    const data = overlay();
    data.profiles[0].repository = repository;
    assert.equal(combineRegistries(snapshot,data).counts.total,22);
    assert.ok(discover(snapshot,'development',data).candidates.some(p=>p.repository===repository));
  }
  for (const repository of ['Example/.','Example/..','Example/../x','Example/','Example/a b']) {
    const data = overlay();
    data.profiles[0].repository = repository;
    assert.throws(()=>validateRegistry(data),/Invalid APM/);
  }
});

test('sparse capability arrays are rejected without normalizing holes', () => {
  for (const capabilities of [new Array(1), ['development', , 'testing']]) {
    const data = overlay();
    data.profiles[0].capabilities = capabilities;
    assert.throws(()=>validateRegistry(data),/Invalid APM/);
  }
});

function distinctRegistry(visibility, count) {
  const marker = visibility.toLowerCase();
  return { schemaVersion:1, visibility, profiles:Array.from({length:count},(_,i)=>({
    ...copy(snapshot.profiles[0]),id:marker+'-synthetic-'+i,
    repository:'Example/synthetic',path:'agents/'+marker+'-'+i+'.md',
  })) };
}

test('standalone registry accepts 1024 distinct records and rejects 1025', () => {
  for (const visibility of ['PUBLIC','PRIVATE']) {
    assert.equal(validateRegistry(distinctRegistry(visibility,1024)).profiles.length,1024);
    assert.throws(()=>validateRegistry(distinctRegistry(visibility,1025)),/Invalid APM/);
  }
});

test('combined registries enforce the 1024 total independent of uniqueness', () => {
  const pub=distinctRegistry('PUBLIC',512);
  const priv=distinctRegistry('PRIVATE',512);
  assert.deepEqual(combineRegistries(pub,priv).counts,{public:512,private:512,total:1024});
  const excess=distinctRegistry('PRIVATE',513);
  assert.equal(validateRegistry(excess).profiles.length,513);
  assert.throws(()=>combineRegistries(pub,excess),/Invalid APM/);
});

function assertOverlayRejected(file) {
  const script=path.join(__dirname,'../scripts/apm-registry.js');
  const result=spawnSync(process.execPath,[script,'--overlay',file],{encoding:'utf8',timeout:10000});
  assert.equal(result.error,undefined);
  assert.equal(result.status,1);
  assert.equal(result.stdout,'');
  assert.equal(result.stderr,'APM registry: invalid argument, snapshot or unreadable local overlay.\n');
  assert.ok(!result.stderr.includes(file));
  assert.doesNotMatch(result.stderr,/synthetic-private-profile/);
}

test('overlay CLI rejects oversized malformed non-private and non-regular input without disclosure', () => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'spectra-apm-review-'));
  try {
    const file=path.join(dir,'private-marker.json');
    const json=JSON.stringify(overlay());
    const limit=1048576;
    fs.writeFileSync(file,json+' '.repeat(limit-Buffer.byteLength(json)));
    const script=path.join(__dirname,'../scripts/apm-registry.js');
    const valid=spawnSync(process.execPath,[script,'--overlay',file],{encoding:'utf8',timeout:10000});
    if (nofollowSupported) {
      assert.equal(valid.status,0,valid.stderr);
      assert.equal(JSON.parse(valid.stdout).counts.total,22);
    } else {
      assertOverlayRejected(file);
    }
    fs.appendFileSync(file,' ');
    assert.equal(fs.statSync(file).size,limit+1);
    assertOverlayRejected(file);
    fs.writeFileSync(file,'{"id":"synthetic-private-profile",');
    assertOverlayRejected(file);
    fs.writeFileSync(file,JSON.stringify({...overlay(),visibility:'PUBLIC'}));
    assertOverlayRejected(file);
    fs.writeFileSync(file,JSON.stringify({...overlay(),schemaVersion:2}));
    assertOverlayRejected(file);
    assertOverlayRejected(dir);
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
});

test('overlay CLI rejects a symlink to a valid private file without disclosure', t => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'spectra-apm-symlink-'));
  try {
    const file=path.join(dir,'private-marker.json'), link=path.join(dir,'link.json');
    fs.writeFileSync(file,JSON.stringify(overlay()));
    try { fs.symlinkSync(file,link,'file'); }
    catch (error) {
      if (process.platform==='win32' && ['EPERM','EACCES','ENOTSUP'].includes(error.code)) {
        t.skip('Windows runner lacks symlink creation privilege'); return;
      }
      throw error;
    }
    assertOverlayRejected(link);
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
});

test('overlay CLI rejects a symlink substituted immediately before open', t => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'spectra-apm-race-'));
  try {
    const file=path.join(dir,'overlay.json'), target=path.join(dir,'secret.json');
    const secret=overlay();
    secret.profiles[0].id='swapped-secret-profile';
    fs.writeFileSync(file,JSON.stringify(overlay()));
    fs.writeFileSync(target,JSON.stringify(secret));
    try { fs.symlinkSync(target,path.join(dir,'probe-link.json'),'file'); fs.unlinkSync(path.join(dir,'probe-link.json')); }
    catch (error) {
      if (process.platform==='win32' && ['EPERM','EACCES','ENOTSUP'].includes(error.code)) {
        t.skip('Windows runner lacks symlink creation privilege'); return;
      }
      throw error;
    }
    const script=path.join(__dirname,'../scripts/apm-registry.js');
    const helper=`
      const fs=require('node:fs');
      const file=${JSON.stringify(file)};
      const target=${JSON.stringify(target)};
      const orig=fs.openSync;
      fs.openSync=function(pathname, flags, mode) {
        if (pathname===file) {
          try { fs.unlinkSync(file); } catch {}
          fs.symlinkSync(target, file);
        }
        return orig.call(fs, pathname, flags, mode);
      };
      process.argv=[process.execPath, ${JSON.stringify(script)}, '--overlay', file];
      require(${JSON.stringify(script)});
    `;
    const result=spawnSync(process.execPath,['-e',helper],{encoding:'utf8',timeout:10000});
    assert.equal(result.error,undefined);
    assert.equal(result.status,1);
    assert.equal(result.stdout,'');
    assert.equal(result.stderr,'APM registry: invalid argument, snapshot or unreadable local overlay.\n');
    assert.ok(!result.stderr.includes(file));
    assert.ok(!result.stdout.includes('swapped-secret-profile'));
    assert.doesNotMatch(result.stderr,/swapped-secret-profile|synthetic-private-profile/);
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
});

test('overlay CLI accepts a regular private file only when no-follow open is supported', () => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'spectra-apm-nofollow-'));
  try {
    const file=path.join(dir,'overlay.json');
    fs.writeFileSync(file,JSON.stringify(overlay()));
    const script=path.join(__dirname,'../scripts/apm-registry.js');
    const result=spawnSync(process.execPath,[script,'--overlay',file],{encoding:'utf8',timeout:10000});
    if (nofollowSupported) {
      assert.equal(result.status,0,result.stderr);
      assert.equal(JSON.parse(result.stdout).counts.total,22);
    } else {
      assertOverlayRejected(file);
    }
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
});
