'use strict';

const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const { createHash, generateKeyPairSync, sign } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const adapter = path.join(__dirname, '../.github/sdd/trusted_gate.py');
const python = process.platform === 'win32' ? 'python' : 'python3';
const env = { ...process.env };
if (process.platform === 'win32') {
  const execPath = execFileSync('git', ['--exec-path'], { encoding: 'utf8' }).trim();
  const gitBin = path.join(path.dirname(path.dirname(execPath)), 'bin');
  if (fs.existsSync(path.join(gitBin, 'openssl.exe'))) {
    env.Path = [process.env.Path || process.env.PATH, gitBin].join(path.delimiter);
  }
}
const head = 'a'.repeat(40);
const base = 'b'.repeat(40);
const revision = 'c'.repeat(40);
const repo = 'example/spectra';
const now = 1800000000;
const merge = 'e'.repeat(40);
const pr = { number: 63, state: 'open', mergeable: true, merge_commit_sha: merge, base: { ref: 'main', sha: base, repo: { full_name: repo } }, head: { sha: head } };

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'trusted-sdd-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const policy = { repo, appId: 123, verifierRevision: revision, maxAgeSeconds: 900,
    publicKey: publicKey.export({ type: 'spki', format: 'pem' }),
    required: ['TR-01'], exemptions: { 'TR-02': 'Not applicable to this component.' } };
  const write = (name, data) => fs.writeFileSync(path.join(dir, name), data);
  const bytes = JSON.stringify(policy);
  write('policy.json', bytes);
  write('pr.json', JSON.stringify(pr));
  const receipt = { schemaVersion: 2, repo, pr: 63, head, base, merge, verifierRevision: revision,
    policyDigest: createHash('sha256').update(bytes).digest('hex'), issuedAt: now - 60, runId: 'independent-1',
    results: [{ id: 'TR-01', verdict: 'PASS' }, { id: 'TR-02', verdict: 'EXEMPT', reason: policy.exemptions['TR-02'] }] };
  const put = (value) => {
    const raw = Buffer.from(JSON.stringify(value));
    write('receipt.json', raw);
    write('receipt.sig', sign(null, raw, privateKey));
  };
  put(receipt);
  const code = [
    'import importlib.util,json,pathlib,sys',
    'sys.dont_write_bytecode=True',
    's=importlib.util.spec_from_file_location("gate",sys.argv[1])',
    'g=importlib.util.module_from_spec(s);s.loader.exec_module(g)',
    'd=pathlib.Path(sys.argv[2]); p=g.load_policy(d/"policy.json")',
    'pr=json.loads((d/"pr.json").read_text()); args=(p,63,d/"receipt.json",d/"receipt.sig",1800000000)',
  ].join('\n');
  const run = (tail) => {
    const res = spawnSync(python, ['-I', '-c', code+'\n'+tail, adapter, dir], { encoding: 'utf8', env });
    assert.equal(res.status, 0, res.stderr);
    return JSON.parse(res.stdout);
  };
  return { write, put, receipt, policy, run, decision: () => run('print(json.dumps(g.decide(pr,*args)))') };
}

test('trusted gate evaluates only signed evidence for the current PR head', async (t) => {
  await t.test('independent verified receipt passes', (s) => assert.equal(fixture(s).decision().verdict, 'PASS'));
  await t.test('absent receipt stays pending', (s) => {
    const f = fixture(s);
    assert.equal(f.run('print(json.dumps(g.decide(pr,p,63,None,None,1800000000)))').verdict, 'PENDING');
  });
  await t.test('missing required result stays pending', (s) => {
    const f = fixture(s); f.put({ ...f.receipt, results: f.receipt.results.slice(1) });
    assert.equal(f.decision().verdict, 'PENDING');
  });
  await t.test('verified failure blocks', (s) => {
    const f = fixture(s); f.receipt.results[0].verdict = 'FAIL'; f.put(f.receipt);
    assert.equal(f.decision().verdict, 'FAIL');
  });
  await t.test('altered bytes are not accepted', (s) => {
    const f = fixture(s); f.write('receipt.json', JSON.stringify({ ...f.receipt, runId: 'other' }));
    assert.equal(f.decision().verdict, 'FAIL');
  });
  for (const [field, value] of Object.entries({ head: base, base: head, merge: head, pr: 64, repo: 'other/repo',
    verifierRevision: head, policyDigest: 'a'.repeat(64), issuedAt: now - 901 })) {
    await t.test('different '+field+' does not count', (s) => {
      const f = fixture(s); f.put({ ...f.receipt, [field]: value });
      assert.equal(f.decision().verdict, 'FAIL');
    });
  }
  await t.test('mandatory requirement cannot be exempted', (s) => {
    const f = fixture(s); f.receipt.results[0]={ id: 'TR-01', verdict: 'EXEMPT', reason: 'Reason' }; f.put(f.receipt);
    assert.equal(f.decision().verdict, 'FAIL');
  });
  await t.test('an entirely policy-exempt inventory is never a pass', (s) => {
    const f = fixture(s);
    f.policy.required=[];
    const bytes=JSON.stringify(f.policy);
    f.write('policy.json', bytes);
    f.put({ ...f.receipt, policyDigest: createHash('sha256').update(bytes).digest('hex'), results: f.receipt.results.slice(1) });
    assert.equal(f.decision().verdict, 'EXEMPT');
  });
});

test('trusted publisher binds one check to the current head in GitHub', async (t) => {
  for (const stale of [false, true]) {
    await t.test(stale ? 'no write for a superseded head' : 'matching App check on the exact head', (s) => {
      const f = fixture(s);
      const result = f.run([
        'calls=[]; writes=[]',
        'def api(method,path,body=None):',
        ' calls.append((method,path))',
        ' if method=="GET":',
        '  return {**pr,"head":{"sha":"d"*40}} if '+(stale?'True':'False')+' and len(calls)==2 else pr',
        ' writes.append(body);return {**body,"app":{"id":123},"id":432}',
        'try: result=g.publish(api,*args)',
        'except ValueError: result=None',
        'print(json.dumps({"result":result,"writes":writes}))',
      ].join('\n'));
      assert.equal(result.writes.length, stale ? 0 : 1);
      if (!stale) {
        assert.equal(result.writes[0].head_sha, head);
        assert.equal(result.writes[0].conclusion, 'success');
        assert.equal(result.result.checkId, 432);
      }
    });
  }
});

test('trusted gate binds the tested merge revision', async (t) => {
  await t.test('a receipt without a merge revision is not accepted', (s) => {
    const f = fixture(s); const { merge: _, ...old } = f.receipt; f.put({ ...old, schemaVersion: 1 });
    assert.equal(f.decision().verdict, 'FAIL');
  });
  for (const [name, snapshot] of Object.entries({
    'no test merge yet': { ...pr, merge_commit_sha: null },
    'base and head do not merge': { ...pr, mergeable: false },
  })) {
    await t.test(name + ' stays pending even with a signed receipt', (s) => {
      const f = fixture(s); f.write('pr.json', JSON.stringify(snapshot));
      const d = f.decision();
      assert.equal(d.verdict, 'PENDING');
      assert.equal(d.merge, null);
    });
  }
  await t.test('a receipt for another test merge fails after retarget', (s) => {
    const f = fixture(s); f.write('pr.json', JSON.stringify({ ...pr, base: { ...pr.base, sha: 'd'.repeat(40) }, merge_commit_sha: 'f'.repeat(40) }));
    assert.equal(f.decision().verdict, 'FAIL');
  });
  await t.test('the published check names the tested merge', (s) => {
    const f = fixture(s);
    const out = f.run(['writes=[]', 'def api(method,path,body=None):', ' if method=="GET": return pr', ' writes.append(body);return {**body,"app":{"id":123},"id":9}',
      'g.publish(api,*args)', 'print(json.dumps(writes[0]))'].join('\n'));
    assert.match(out.external_id, new RegExp(merge));
    assert.match(out.output.summary, new RegExp(merge));
  });
});
