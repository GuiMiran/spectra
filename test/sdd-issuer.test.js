'use strict';

// Change 703 (AC16, AC18, AC19): the protected issuer of signed SDD receipts.
// Synthetic repositories and keys only. The issuer's receipt must verify with
// the existing adapter (trusted_gate.py), and candidate-controlled material
// must never authorize a PASS on its own.

const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const { generateKeyPairSync } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.join(__dirname, '..');
const SDD = path.join(ROOT, '.github/sdd');
const F = 'specs/900-demo/';
const T1 = 'adds two numbers';
const repoName = 'example/spectra';
const real = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const python = process.platform === 'win32' ? 'python' : 'python3';
// Python reports Windows file permissions without the POSIX 0600 semantics required by the issuer.
const requiresPosixKey = { skip: process.platform === 'win32' && 'issuer requires POSIX private-key permissions' };

function gitRepo(dir) {
  const config = path.join(dir, '.git', 'test-global-config');
  fs.mkdirSync(path.dirname(config), { recursive: true });
  fs.writeFileSync(config, '');
  const env = { ...process.env, GIT_CONFIG_GLOBAL: config, GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' };
  execFileSync('git', ['config', '--file', config, '--add', 'safe.directory', fs.realpathSync(dir).split(path.sep).join('/')], { env });
  const git = (...a) => execFileSync('git', a, { cwd: dir, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const commit = (files) => {
    for (const [p, body] of Object.entries(files)) {
      const file = path.join(dir, p);
      fs.rmSync(file, { force: true });
      if (body === null) continue;
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, body);
    }
    git('add', '-A');
    git('commit', '-q', '--allow-empty', '-m', 'c');
    return git('rev-parse', 'HEAD');
  };
  git('init', '-q', '-b', 'main');
  return { dir, git, commit, env };
}

// A candidate repository holding a valid INV-SDD-001 change (same shape as test/sdd-change.test.js).
function candidate(root, { firstCommit, testBody = `const test=require('node:test');test('${T1}', () => {});\n`, extra = {} } = {}) {
  const r = gitRepo(path.join(root, 'candidate'));
  r.base = r.commit({
    ...Object.fromEntries(['.github/workflows/sdd-change.yml', '.github/workflows/sdd-gate.yml', '.github/workflows/spectra-validate.yml',
      '.github/CODEOWNERS', '.github/sdd/check_change.py', 'docs/sdd-change-policy.md', 'harness/spectra-matrix.json'].map((p) => [p, real(p)])),
    'package.json': JSON.stringify({ name: 'x', version: '1.0.0', scripts: { test: 'node --test' } }),
    'CHANGELOG.md': '# Changelog\n\n## Unreleased\n\n- Earlier entry kept here.\n\n## [1.0.0]\n\n- First release.\n',
  });
  r.commit(firstCommit || {
    [`${F}spec.md`]: '# Spec\n\n- **AC01**: The library MUST add two given numbers.\n',
    [`${F}plan.md`]: '# Plan\n\nAdd `lib/sum.js`.\n',
    [`${F}tasks.md`]: '# Tasks\n\n- [ ] T001 Add `lib/sum.js` (AC01)\n',
  });
  r.head = r.commit({
    'lib/sum.js': 'module.exports = (a, b) => a + b;\n',
    'test/sum.test.js': testBody,
    [`${F}tasks.md`]: '# Tasks\n\n- [x] T001 Add `lib/sum.js` (AC01)\n',
    [`${F}evidence.md`]: `# Evidence\n\n| Requirement | Invariant | Task | Implementation | Test | Evidence | Result |\n| --- | --- | --- | --- | --- | --- | --- |\n| AC01 | INV-SDD-001 | T001 | \`lib/sum.js\` | test/sum.test.js::${T1} | spectra-validate.yml | CI |\n`,
    'CHANGELOG.md': '# Changelog\n\n## Unreleased\n\n- Add a function that sums two numbers.\n- Earlier entry kept here.\n\n## [1.0.0]\n\n- First release.\n',
    ...extra,
  });
  r.merge = r.git('commit-tree', `${r.head}^{tree}`, '-p', r.base, '-p', r.head, '-m', 'GitHub test merge');
  return r;
}

function setup(t, options = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-issuer-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  // Protected verifier checkout: a pinned revision of the SDD tools.
  const verifier = gitRepo(path.join(root, 'verifier'));
  const revision = verifier.commit(Object.fromEntries(['check_change.py', 'trusted_gate.py', 'issue_receipt.py']
    .filter((f) => fs.existsSync(path.join(SDD, f))).map((f) => [`.github/sdd/${f}`, fs.readFileSync(path.join(SDD, f), 'utf8')])));
  const cand = candidate(root, options.candidate);
  verifier.git('config', '--global', '--add', 'safe.directory', fs.realpathSync(cand.dir).split(path.sep).join('/'));
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const keyDir = path.join(root, 'protected');
  fs.mkdirSync(keyDir, { mode: 0o700 });
  const key = path.join(keyDir, 'issuer.pem');
  fs.writeFileSync(key, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 });
  const policy = { repo: repoName, appId: 123, verifierRevision: options.revision || revision, maxAgeSeconds: 900,
    publicKey: publicKey.export({ type: 'spki', format: 'pem' }), required: options.required || ['MERGE', 'SDD-CHANGE', 'SUITE'], exemptions: {} };
  fs.writeFileSync(path.join(keyDir, 'policy.json'), JSON.stringify(policy));
  const pr = { number: 63, state: 'open', mergeable: true, merge_commit_sha: options.merge ? options.merge(cand) : cand.merge,
    base: { ref: 'main', sha: cand.base, repo: { full_name: repoName } }, head: { sha: cand.head } };
  fs.writeFileSync(path.join(keyDir, 'pr.json'), JSON.stringify(pr));
  const out = path.join(root, 'out');
  const issue = ({ suite = [process.execPath, '--test'], keyPath = key, extraEnv = {} } = {}) => spawnSync(python, ['-I',
    path.join(verifier.dir, '.github/sdd/issue_receipt.py'), '--policy', path.join(keyDir, 'policy.json'), '--key', keyPath,
    '--repo-dir', cand.dir, '--pr-json', path.join(keyDir, 'pr.json'), '--run-id', 'issuer-1', '--out', out,
    ...(suite ? ['--suite-cmd', JSON.stringify(suite)] : [])], { encoding: 'utf8', env: { ...verifier.env, ...extraEnv } });
  // Verify the issued receipt with the verifier's own adapter against the same PR snapshot.
  const decide = () => {
    const code = ['import importlib.util,json,pathlib,sys,time', 'sys.dont_write_bytecode=True',
      's=importlib.util.spec_from_file_location("gate",sys.argv[1]);g=importlib.util.module_from_spec(s);s.loader.exec_module(g)',
      'd=pathlib.Path(sys.argv[2]);o=pathlib.Path(sys.argv[3]);p=g.load_policy(d/"policy.json");pr=json.loads((d/"pr.json").read_text())',
      'print(json.dumps(g.decide(pr,p,63,o/"receipt.json",o/"receipt.sig",int(time.time()))))'].join('\n');
    const res = spawnSync(python, ['-I', '-c', code, path.join(verifier.dir, '.github/sdd/trusted_gate.py'), keyDir, out], { encoding: 'utf8' });
    assert.equal(res.status, 0, res.stderr);
    return JSON.parse(res.stdout);
  };
  const receipt = () => JSON.parse(fs.readFileSync(path.join(out, 'receipt.json'), 'utf8'));
  return { root, cand, key, keyDir, out, issue, decide, receipt, verifier };
}

test('the issuer signs a receipt the adapter verifies for the exact head, base and merge', requiresPosixKey, (t) => {
  const s = setup(t);
  const res = s.issue();
  assert.equal(res.status, 0, res.stderr);
  const r = s.receipt();
  assert.deepEqual([r.schemaVersion, r.head, r.base, r.merge], [2, s.cand.head, s.cand.base, s.cand.merge]);
  assert.deepEqual(r.results, [{ id: 'MERGE', verdict: 'PASS' }, { id: 'SDD-CHANGE', verdict: 'PASS' }, { id: 'SUITE', verdict: 'PASS' }]);
  assert.equal(s.decide().verdict, 'PASS');
});

test('without an isolated suite runner the inventory stays pending', requiresPosixKey, (t) => {
  const s = setup(t);
  assert.equal(s.issue({ suite: null }).status, 0);
  assert.deepEqual(s.receipt().results.map((x) => x.id), ['MERGE', 'SDD-CHANGE']);
  assert.equal(s.decide().verdict, 'PENDING');
});

test('the issuer refuses to run outside its pinned revision or with an exposed key', async (t) => {
  await t.test('verifier checkout differs from the policy revision', (s) => {
    const x = setup(s, { revision: 'c'.repeat(40) });
    const res = x.issue();
    assert.equal(res.status, 2);
    assert.match(res.stderr, /verifier revision/);
    assert.ok(!fs.existsSync(path.join(x.out, 'receipt.json')));
  });
  await t.test('key readable by others', (s) => {
    const x = setup(s);
    fs.chmodSync(x.key, 0o644);
    const res = x.issue();
    assert.equal(res.status, 2);
    assert.match(res.stderr, /signing key/);
  });
  await t.test('key stored inside the candidate checkout', (s) => {
    const x = setup(s);
    const inside = path.join(x.cand.dir, 'issuer.pem');
    fs.copyFileSync(x.key, inside);
    fs.chmodSync(inside, 0o600);
    const res = x.issue({ keyPath: inside });
    assert.equal(res.status, 2);
    assert.match(res.stderr, /signing key/);
  });
  await t.test('policy without the protected checks', (s) => {
    const x = setup(s, { required: ['SUITE'] });
    const res = x.issue();
    assert.equal(res.status, 2);
    assert.match(res.stderr, /MERGE and SDD-CHANGE/);
  });
});

test('candidate-controlled material cannot authorize a pass', requiresPosixKey, async (t) => {
  await t.test('a failing suite fails even when the candidate ships passing reports', (s) => {
    const x = setup(s, { candidate: { testBody: `const test=require('node:test');test('${T1}', () => { throw new Error('no'); });\n`, extra: {
      'sdd-evidence.json': JSON.stringify({ schemaVersion: 1, results: [{ file: 'test/sum.test.js', name: T1, status: 'pass' }] }),
      'receipt.json': JSON.stringify({ verdict: 'PASS' }),
    } } });
    assert.equal(x.issue().status, 0);
    assert.deepEqual(x.receipt().results.find((r) => r.id === 'SUITE'), { id: 'SUITE', verdict: 'FAIL' });
    assert.equal(x.decide().verdict, 'FAIL');
  });
  await t.test('a passing suite cannot outvote the protected change check', (s) => {
    const x = setup(s, { candidate: { firstCommit: { 'lib/early.js': 'x\n', [`${F}spec.md`]: '# Spec\n\n- **AC01**: The library MUST add two given numbers.\n' } } });
    assert.equal(x.issue().status, 0);
    const results = Object.fromEntries(x.receipt().results.map((r) => [r.id, r.verdict]));
    assert.deepEqual(results, { MERGE: 'PASS', 'SDD-CHANGE': 'FAIL', SUITE: 'PASS' });
    assert.equal(x.decide().verdict, 'FAIL');
  });
  await t.test('the suite runs without the issuer environment', (s) => {
    const x = setup(s, { candidate: { testBody: `const test=require('node:test');test('${T1}', () => { if (process.env.SPECTRA_GATE_APP_TOKEN || process.env.ISSUER_SECRET) throw new Error('leak'); });\n` } });
    assert.equal(x.issue({ extraEnv: { SPECTRA_GATE_APP_TOKEN: 'tok', ISSUER_SECRET: 'k' } }).status, 0);
    assert.equal(x.receipt().results.find((r) => r.id === 'SUITE').verdict, 'PASS');
  });
});

test('the issuer verifies the tested merge revision', async (t) => {
  await t.test('a test merge with the wrong parents fails', requiresPosixKey, (s) => {
    const x = setup(s, { merge: (c) => c.git('commit-tree', `${c.head}^{tree}`, '-p', c.head, '-p', c.base, '-m', 'swapped') });
    assert.equal(x.issue().status, 0);
    assert.deepEqual(x.receipt().results[0], { id: 'MERGE', verdict: 'FAIL' });
    assert.equal(x.decide().verdict, 'FAIL');
  });
  await t.test('a missing test merge issues nothing', requiresPosixKey, (s) => {
    const x = setup(s, { merge: () => null });
    const res = x.issue();
    assert.equal(res.status, 2);
    assert.match(res.stderr, /test merge/);
    assert.ok(!fs.existsSync(path.join(x.out, 'receipt.json')));
  });
});
