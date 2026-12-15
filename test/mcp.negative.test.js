'use strict';

// Change 704 · negative controls for the read-only MCP server: containment,
// limits, protocol errors, no persistence, no host-path or environment leakage,
// and a static denial of write/process/network/environment APIs.

const assert = require('node:assert/strict');
const childProcess = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { PassThrough } = require('node:stream');
const test = require('node:test');

const { startServer } = require('../lib/mcp');
const { createWorkspace } = require('../lib/mcp/workspace');
const { MAX_RESULT_BYTES, SOURCE_ROOTS_ERROR } = require('../lib/mcp/tools');
const { readSpecifications } = require('../lib/trace/compute');
const { Writable } = require('node:stream');

const ROOT = path.join(__dirname, '..');
const CLI = path.join(ROOT, 'bin', 'spectra.js');
const FIXTURE = path.join(__dirname, 'fixtures', 'mcp-project');
const SECRET = 'TOP-SECRET-OUTSIDE-ROOT-4f1c';

function sandbox(t) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'spectra-mcp-neg-'));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const root = path.join(base, 'project');
  fs.cpSync(FIXTURE, root, { recursive: true });
  const outside = path.join(base, 'outside');
  fs.mkdirSync(outside);
  fs.writeFileSync(path.join(outside, 'secret.json'), JSON.stringify({ schemaVersion: 1, results: [{ id: 'AC-001', status: 'passed', test: SECRET }] }));
  fs.writeFileSync(path.join(outside, '04-invariants.md'), `| INV-777 | ${SECRET} |\n`);
  return { base, root, outside };
}

// In-process session over streams; responses collected synchronously per line.
function session(root, options = {}) {
  const input = new PassThrough();
  const output = new PassThrough();
  const lines = [];
  let buffer = '';
  output.on('data', chunk => {
    buffer += chunk.toString('utf8');
    let index;
    while ((index = buffer.indexOf('\n')) !== -1) {
      lines.push(JSON.parse(buffer.slice(0, index)));
      buffer = buffer.slice(index + 1);
    }
  });
  const server = startServer({ root, input, output, ...options });
  let id = 0;
  const api = {
    lines,
    raw(text) { input.write(text); return lines[lines.length - 1]; },
    request(method, params) {
      id += 1;
      input.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
      return lines.find(line => line.id === id);
    },
    call(name, args) { return api.request('tools/call', { name, arguments: args }); },
    close: () => server.close(),
  };
  api.request('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'neg', version: '0' } });
  input.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`);
  return api;
}

const toolError = response => {
  assert.equal(response.result.isError, true, JSON.stringify(response));
  return response.result.content[0].text;
};

function inventory(dir) {
  const files = {};
  (function walk(current) {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      const rel = path.relative(dir, full);
      if (entry.isSymbolicLink()) files[rel] = `link:${fs.readlinkSync(full)}`;
      else if (entry.isDirectory()) { files[`${rel}/`] = 'dir'; walk(full); }
      else files[rel] = crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex');
    }
  })(dir);
  return files;
}

test('the workspace root is mandatory and must be an existing directory', t => {
  const { root } = sandbox(t);
  assert.throws(() => createWorkspace(undefined), /workspace root is required/);
  assert.throws(() => createWorkspace(path.join(root, 'nope')), /existing directory/);
  assert.throws(() => createWorkspace(path.join(root, 'src', 'billing', 'invoice.py')), /existing directory/);
  for (const args of [['mcp'], ['mcp', '--root'], ['mcp', '--root', path.join(root, 'nope')]]) {
    const run = childProcess.spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', input: '' });
    assert.equal(run.status, 1, args.join(' '));
    assert.equal(run.stdout, '', 'stdout is reserved for the protocol');
    assert.match(run.stderr, /^spectra mcp: /);
  }
});

test('path arguments cannot leave the workspace root', t => {
  const { root, outside } = sandbox(t);
  fs.symlinkSync(path.join(outside, 'secret.json'), path.join(root, '.spectra', 'linked-evidence.json'));
  fs.symlinkSync(outside, path.join(root, 'escape'));
  const s = session(root);
  t.after(s.close);
  const attempts = [
    '../outside/secret.json',
    'src/../../outside/secret.json',
    path.join(outside, 'secret.json'),
    '/etc/passwd',
    'C:\\Windows\\win.ini',
    '.spectra/evidence.json\u0000.txt',
    '.spectra/linked-evidence.json',
    'escape/secret.json',
    'x'.repeat(1025),
  ];
  for (const attempt of attempts) {
    for (const tool of ['spectra_evidence', 'spectra_verify_recorded']) {
      const response = s.call(tool, { path: attempt, ...(tool === 'spectra_verify_recorded' ? { require: ['AC-001'] } : {}) });
      const text = response.error ? response.error.message : toolError(response);
      assert.ok(!text.includes(SECRET), `${tool} ${attempt}`);
    }
    const reverse = s.call('spectra_trace_reverse', { file: attempt });
    assert.ok(reverse.error || reverse.result.isError, `reverse ${attempt}`);
  }
  assert.ok(!JSON.stringify(s.lines).includes(SECRET));
  // '..' is refused even when the result would stay inside the root.
  assert.match(toolError(s.call('spectra_evidence', { path: 'src/../.spectra/evidence.json' })), /must not contain '\.\.' segments/);
});

test('symlinked .spectra directories or layers outside the root are refused', t => {
  for (const variant of ['dir', 'layer', 'config']) {
    const { root, outside } = sandbox(t);
    const spectra = path.join(root, '.spectra');
    if (variant === 'dir') {
      fs.cpSync(spectra, path.join(outside, 'spectra-copy'), { recursive: true });
      fs.rmSync(spectra, { recursive: true });
      fs.symlinkSync(path.join(outside, 'spectra-copy'), spectra);
    } else if (variant === 'layer') {
      fs.rmSync(path.join(spectra, '04-invariants.md'));
      fs.symlinkSync(path.join(outside, '04-invariants.md'), path.join(spectra, '04-invariants.md'));
    } else {
      fs.writeFileSync(path.join(outside, 'trace.config.json'), '{"schemaVersion":1}');
      fs.symlinkSync(path.join(outside, 'trace.config.json'), path.join(spectra, 'trace.config.json'));
    }
    const s = session(root);
    for (const tool of ['spectra_spec', 'spectra_invariants', 'spectra_trace_forward', 'spectra_trace_reverse', 'spectra_gaps', 'spectra_verify_recorded']) {
      assert.match(toolError(s.call(tool, {})), /resolves outside the workspace root/, `${variant} ${tool}`);
    }
    assert.ok(!JSON.stringify(s.lines).includes(SECRET), variant);
    s.close();
  }
});

test('missing .spectra, invalid trace config and missing acceptance layer are tool errors', t => {
  const a = sandbox(t);
  fs.rmSync(path.join(a.root, '.spectra'), { recursive: true });
  const s1 = session(a.root);
  assert.match(toolError(s1.call('spectra_gaps', {})), /No \.spectra\/ directory/);
  s1.close();

  const b = sandbox(t);
  fs.writeFileSync(path.join(b.root, '.spectra', 'trace.config.json'), '{"schemaVersion":2}');
  const s2 = session(b.root);
  assert.equal(toolError(s2.call('spectra_trace_forward', {})), SOURCE_ROOTS_ERROR);
  s2.close();

  const c = sandbox(t);
  fs.rmSync(path.join(c.root, '.spectra', '11-acceptance-criteria.md'));
  const s3 = session(c.root);
  const text = toolError(s3.call('spectra_verify_recorded', {}));
  assert.match(text, /Acceptance-criteria layer does not exist: <root>/);
  assert.ok(!text.includes(fs.realpathSync(c.root)));
  s3.close();
});

test('size limits are enforced as explicit errors', t => {
  const { root } = sandbox(t);
  fs.writeFileSync(path.join(root, '.spectra', 'big.json'), ' '.repeat(1024 * 1024 + 1));
  const rows = [];
  for (const type of ['BR', 'US', 'INV', 'OP']) {
    for (let n = 0; n < 1000; n += 1) rows.push(`| ${type}-${String(n).padStart(3, '0')} | ${'a long description of the rule '.repeat(3)} | MUST |`);
  }
  fs.writeFileSync(path.join(root, '.spectra', '03-business-rules.md'), rows.join('\n'));
  const s = session(root, { evidence: ['.spectra/big.json'] });
  t.after(s.close);
  assert.match(toolError(s.call('spectra_evidence', { path: '.spectra/big.json' })), /exceeds 1048576 bytes/);
  assert.match(toolError(s.call('spectra_trace_forward', {})), /Result exceeds 524288 bytes/);

  const before = s.lines.length;
  s.raw(`${'x'.repeat(1024 * 1024 + 10)}\n`);
  assert.equal(s.lines[before].error.code, -32600);
  assert.match(s.lines[before].error.message, /exceeds 1048576 bytes/);
  assert.deepEqual(s.request('ping').result, {}, 'the server keeps serving after an oversized line');
});

test('malformed protocol input and invalid arguments are rejected', t => {
  const { root } = sandbox(t);
  const s = session(root);
  t.after(s.close);
  const codeOf = text => { const before = s.lines.length; s.raw(`${text}\n`); return s.lines[before].error.code; };
  assert.equal(codeOf('{not json'), -32700);
  assert.equal(codeOf('[{"jsonrpc":"2.0","id":1,"method":"ping"}]'), -32600);
  assert.equal(codeOf('{"jsonrpc":"1.0","id":1,"method":"ping"}'), -32600);
  assert.equal(codeOf('{"jsonrpc":"2.0","id":{},"method":"ping"}'), -32600);
  assert.equal(s.request('resources/list').error.code, -32601);
  assert.equal(s.request('tools/call', { name: 'spectra_write_file', arguments: {} }).error.code, -32602);
  assert.equal(s.request('tools/call', { name: 'spectra_gaps', arguments: [] }).error.code, -32602);
  const invalid = [
    ['spectra_gaps', { verbose: true }],
    ['spectra_spec', { id: 'BR-1' }],
    ['spectra_spec', { type: 'XX' }],
    ['spectra_verify_recorded', { expectedCommit: 'abc123' }],
    ['spectra_verify_recorded', { require: [] }],
    ['spectra_verify_recorded', { require: ['AC-001', 'AC-001'] }],
    ['spectra_verify_recorded', { require: ['ac-001; rm -rf /'] }],
    ['spectra_evidence', { path: 7 }],
  ];
  for (const [name, args] of invalid) {
    assert.equal(s.call(name, args).error.code, -32602, `${name} ${JSON.stringify(args)}`);
  }
});

test('no tool call changes the workspace, and host paths and environment never leak', t => {
  const { root } = sandbox(t);
  const before = inventory(root);
  const run = childProcess.spawnSync(process.execPath, [CLI, 'mcp', '--root', root], {
    encoding: 'utf8',
    env: { ...process.env, SPECTRA_TEST_SECRET: SECRET },
    input: [
      { id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'inv', version: '0' } } },
      { method: 'notifications/initialized' },
      { id: 2, method: 'tools/list' },
      ...['spectra_spec', 'spectra_invariants', 'spectra_trace_forward', 'spectra_trace_reverse', 'spectra_gaps', 'spectra_evidence', 'spectra_verify_recorded']
        .map((name, index) => ({ id: 10 + index, method: 'tools/call', params: { name, arguments: {} } })),
      { id: 30, method: 'tools/call', params: { name: 'spectra_evidence', arguments: { path: '.spectra/none.json' } } },
      { id: 31, method: 'tools/call', params: { name: 'spectra_verify_recorded', arguments: { path: '.spectra/none.json' } } },
      { id: 32, method: 'tools/call', params: { name: 'spectra_evidence', arguments: { path: '../x' } } },
    ].map(message => JSON.stringify({ jsonrpc: '2.0', ...message })).join('\n') + '\n',
  });
  assert.equal(run.status, 0, run.stderr);
  const responses = run.stdout.trim().split('\n').map(line => JSON.parse(line));
  assert.equal(responses.length, 12);
  // The seven tools must actually run (ids 10-16), otherwise the inventory proves nothing.
  assert.deepEqual(responses.filter(r => r.id >= 10 && r.id <= 16).map(r => r.result && r.result.isError), Array(7).fill(false));
  assert.equal(responses.find(r => r.id === 2).result.tools.length, 7);
  assert.deepEqual(inventory(root), before, 'file inventory and hashes are unchanged');
  assert.ok(!run.stdout.includes(SECRET), 'environment values are never returned');
  assert.ok(!run.stdout.includes(fs.realpathSync(root)), 'host paths are masked');
  assert.ok(!run.stdout.includes(os.tmpdir()), 'no temporary host path is returned');
  assert.equal(run.stderr, '');
});

// Static negative control: the read-only boundary may not import or call
// mutation, process, network, dynamic-code or environment APIs.
const BOUNDARY_FILES = [
  'lib/mcp/index.js', 'lib/mcp/protocol.js', 'lib/mcp/tools.js', 'lib/mcp/workspace.js',
  'lib/trace/compute.js', 'lib/trace/render.js', 'lib/trace/source-roots.js',
  'lib/verification/report.js', 'lib/verification/evidence.js', 'lib/verification/specs.js',
];
const ALLOWED_REQUIRES = new Set(['fs', 'node:fs', 'path', 'node:path']);
const FORBIDDEN = [
  /process\.env/, /child_process/, /worker_threads/, /\beval\s*\(/, /new\s+Function\b/, /\bfetch\s*\(/,
  /\bfs\.(write|append|mkdir|mkdtemp|rm|rmdir|unlink|rename|copy|cp|symlink|link|chmod|chown|truncate|utimes|open|createWriteStream)\w*/,
  /\b(writeFile|appendFile|createWriteStream)\w*/,
];

function boundaryViolations(source) {
  const violations = [];
  for (const match of source.matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    const target = match[1];
    if (!target.startsWith('.') && !ALLOWED_REQUIRES.has(target)) violations.push(`require ${target}`);
  }
  for (const rule of FORBIDDEN) if (rule.test(source)) violations.push(String(rule));
  return violations;
}

test('static control detects planted violations (control of the control)', () => {
  assert.ok(boundaryViolations("require('child_process').exec('ls')").length > 0);
  assert.ok(boundaryViolations("const net = require('node:net')").length > 0);
  assert.ok(boundaryViolations("fs.writeFileSync('x', 'y')").length > 0);
  assert.ok(boundaryViolations('const token = process.env.TOKEN').length > 0);
  assert.ok(boundaryViolations('eval("1")').length > 0);
  assert.deepEqual(boundaryViolations("const fs = require('node:fs'); fs.readFileSync('x')"), []);
});

test('read-only boundary modules use no write, process, network or environment APIs', () => {
  for (const file of BOUNDARY_FILES) {
    assert.deepEqual(boundaryViolations(fs.readFileSync(path.join(ROOT, file), 'utf8')), [], file);
  }
});

// ── Hardening (change 704, FR-014..FR-017) ─────────────────────────────────

const LEAKS = ['API_KEY', 'sk-live', 'ghp_TOKEN', 'STATUS-SECRET', 'PASSWORD-SECRET', 'tok-SECRET'];
const assertNoLeak = (value, label) => {
  const text = JSON.stringify(value);
  for (const leak of LEAKS) assert.ok(!text.includes(leak), `${label} leaks ${leak}`);
};

test('evidence tools read only files the operator authorized at startup', t => {
  const { root } = sandbox(t);
  fs.writeFileSync(path.join(root, '.env'), 'API_KEY=sk-live-SUPERSECRET123\n');
  fs.writeFileSync(path.join(root, '.spectra', 'alt.json'), JSON.stringify({ schemaVersion: 1, results: [{ id: 'AC-001', status: 'passed' }] }));
  const s = session(root);
  for (const candidate of ['.env', '.spectra/12-trace.md', '.spectra/alt.json', 'src/billing/invoice.py']) {
    assert.match(toolError(s.call('spectra_evidence', { path: candidate })), /not an authorized evidence file/, candidate);
    assert.match(toolError(s.call('spectra_verify_recorded', { path: candidate, require: ['AC-001'] })), /not an authorized evidence file/, candidate);
  }
  assert.equal(s.call('spectra_evidence', {}).result.isError, false, 'the default evidence file stays authorized');
  assertNoLeak(s.lines, 'default allowlist');
  s.close();

  const custom = session(root, { evidence: ['.spectra/alt.json'] });
  assert.equal(custom.call('spectra_evidence', { path: '.spectra/alt.json' }).result.isError, false);
  assert.match(toolError(custom.call('spectra_evidence', {})), /not an authorized evidence file/, 'an explicit list replaces the default');
  custom.close();

  for (const bad of [['../outside/secret.json'], ['/etc/passwd'], [''], ['.spectra/../.env']]) {
    assert.throws(() => startServer({ root, input: new PassThrough(), output: new PassThrough(), evidence: bad }), /evidence/i, String(bad));
  }
  const run = childProcess.spawnSync(process.execPath, [CLI, 'mcp', '--root', root, '--evidence', '../x.json'], { encoding: 'utf8', input: '' });
  assert.equal(run.status, 1);
  assert.equal(run.stdout, '');
  assert.match(run.stderr, /^spectra mcp: .*evidence/i);
});

test('evidence errors and values never echo file content', t => {
  const { root } = sandbox(t);
  const write = (name, body) => fs.writeFileSync(path.join(root, '.spectra', name), body);
  write('raw.json', 'API_KEY=sk-live-SUPERSECRET123\n');
  write('trailing.json', '{"a":"sk-live-x"} API_KEY');
  write('values.json', JSON.stringify({
    schemaVersion: 1,
    run: { commit: 'ghp_TOKENVALUE0001' },
    results: [
      { id: 'AC-001', status: 'sk-STATUS-SECRET', test: 'x' },
      { id: 'db-PASSWORD-SECRET', status: 'passed' },
      { id: 'db-PASSWORD-SECRET', status: 'passed' },
    ],
  }));
  const privateTestName = 'PRIVATE-RECORDED-TEST-NAME';
  write('valid.json', JSON.stringify({
    schemaVersion: 1,
    run: { commit: 'ghp_TOKENVALUE0001', command: 'API_KEY=1 npm test' },
    results: [{ id: 'tok-SECRET-1', status: 'passed', test: `t${'y'.repeat(1000)}` }, { id: 'AC-001', status: 'passed', test: privateTestName }],
  }));
  const files = ['raw.json', 'trailing.json', 'values.json', 'valid.json'].map(name => `.spectra/${name}`);
  const s = session(root, { evidence: files });
  t.after(s.close);
  for (const file of files) {
    const evidence = s.call('spectra_evidence', { path: file });
    const verify = s.call('spectra_verify_recorded', { path: file, require: ['AC-001'], expectedCommit: '1'.repeat(40) });
    assertNoLeak(evidence, `evidence ${file}`);
    assert.ok(!JSON.stringify(evidence).includes(privateTestName), file);
    assert.ok(!JSON.stringify(verify).includes(privateTestName), file);
    assertNoLeak(verify, `verify ${file}`);
    for (const error of evidence.result.structuredContent.errors) {
      assert.match(error.code, /^[A-Z_]+$/);
      assert.ok(!error.message.includes('"'), `${file}: message is fixed text`);
    }
  }
  const raw = s.call('spectra_evidence', { path: '.spectra/raw.json' }).result.structuredContent;
  assert.equal(raw.state, 'invalid');
  assert.deepEqual(raw.errors.map(error => error.code), ['INVALID_JSON']);
  const valid = s.call('spectra_evidence', { path: '.spectra/valid.json' }).result.structuredContent;
  assert.equal(valid.run.commit, null);
  assert.equal(valid.run.command, undefined, 'run.command is not returned');
  assert.deepEqual(valid.results.map(result => result.test), [null, null]);
  const verify = s.call('spectra_verify_recorded', { path: '.spectra/valid.json', require: ['AC-001'], expectedCommit: '1'.repeat(40) }).result.structuredContent;
  assert.equal(verify.recordedCommit, null);
  assert.equal(verify.provenance, 'PENDING');
  assert.ok(verify.reasons.includes('INVALID_RECORDED_COMMIT'));
});

function sourceTree(root, count, { bytes = 0, ext = 'py' } = {}) {
  const dir = path.join(root, 'src', 'gen');
  fs.mkdirSync(dir, { recursive: true });
  const body = `# @spectra BR-001\n${'#'.repeat(bytes)}`;
  for (let n = 0; n < count; n += 1) fs.writeFileSync(path.join(dir, `f${n}.${ext}`), body);
}

test('MCP source scanning enforces entry, file, per-file and total byte limits', t => {
  // Exercise each count and byte limit independently of filesystem speed.
  // The wall-clock limit is tested separately with an advancing clock.
  t.mock.method(Date, 'now', () => 0);
  const cases = [
    ['source files', root => sourceTree(root, 5001), /source file limit \(5000\)/],
    ['directory entries', root => sourceTree(root, 20001, { ext: 'txt' }), /directory entry limit \(20000\)/],
    ['bytes per file', root => fs.writeFileSync(path.join(root, 'src', 'big.py'), `# @spectra US-001\n${'#'.repeat(1024 * 1024)}`), /per-file byte limit \(1048576\)/],
    ['total bytes', root => sourceTree(root, 17, { bytes: 1000 * 1024 }), /total byte limit \(16777216\)/],
  ];
  for (const [name, build, message] of cases) {
    const { root } = sandbox(t);
    build(root);
    const s = session(root);
    for (const tool of ['spectra_trace_forward', 'spectra_trace_reverse', 'spectra_gaps', 'spectra_invariants']) {
      assert.match(toolError(s.call(tool, {})), message, `${name}: ${tool}`);
    }
    s.close();
    const cli = childProcess.spawnSync(process.execPath, [CLI, 'trace'], { cwd: root, encoding: 'utf8' });
    assert.equal(cli.status, 0, `${name}: spectra trace keeps its unbounded behaviour`);
  }
});

test('scan time limit is enforced with an injected clock', () => {
  const { computeTrace, ScanLimitError } = require('../lib/trace/compute');
  let clock = 0;
  const limits = { maxEntries: 100, maxFiles: 100, maxFileBytes: 1024 * 1024, maxTotalBytes: 1024 * 1024, deadlineMs: 50, now: () => { clock += 30; return clock; } };
  assert.throws(() => computeTrace({ projectRoot: FIXTURE, limits }), error => error instanceof ScanLimitError && /time limit \(50 ms\)/.test(error.message));
  assert.doesNotThrow(() => computeTrace({ projectRoot: FIXTURE }), 'no limits: unchanged behaviour');
});

test('the initialization lifecycle is enforced', t => {
  const { root } = sandbox(t);
  const input = new PassThrough();
  const output = new PassThrough();
  const lines = [];
  output.on('data', chunk => chunk.toString('utf8').split('\n').filter(Boolean).forEach(line => lines.push(JSON.parse(line))));
  const server = startServer({ root, input, output });
  t.after(() => server.close());
  let id = 0;
  const send = message => input.write(`${JSON.stringify({ jsonrpc: '2.0', ...message })}\n`);
  const request = (method, params) => { id += 1; send({ id, method, params }); return lines.find(line => line.id === id); };
  const init = { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'lc', version: '0' } };

  send({ method: 'notifications/initialized' });
  assert.equal(request('tools/list').error.code, -32600, 'premature initialized notification is ignored');
  assert.equal(request('tools/call', { name: 'spectra_gaps', arguments: {} }).error.code, -32600);
  assert.deepEqual(request('ping').result, {}, 'ping is always allowed');
  assert.ok(request('initialize', init).result);
  assert.equal(request('tools/list').error.code, -32600, 'tools wait for notifications/initialized');
  assert.equal(request('initialize', init).error.code, -32600, 'a second initialize is rejected');
  send({ method: 'notifications/initialized' });
  assert.equal(request('tools/list').result.tools.length, 7);
  assert.equal(request('initialize', init).error.code, -32600, 'initialize after ready is rejected');
});

// ── Review fixes (change 704, FR-021..FR-024) ──────────────────────────────

test('responses respect stdout backpressure: dispatch pauses until drain', t => {
  const { root } = sandbox(t);
  const input = new PassThrough();
  const written = [];
  const callbacks = [];
  // highWaterMark 1: every write reports backpressure until its callback runs.
  const output = new Writable({ highWaterMark: 1, write(chunk, _enc, done) { written.push(chunk.toString('utf8')); callbacks.push(done); } });
  const server = startServer({ root, input, output });
  t.after(() => server.close());
  const pings = Array.from({ length: 50 }, (_, i) => JSON.stringify({ jsonrpc: '2.0', id: i + 1, method: 'ping' })).join('\n');
  input.write(`${pings}\n`);
  assert.equal(written.length, 1, 'only one response is written while the client is not reading');
  assert.equal(input.isPaused(), true, 'input is paused under backpressure');
  for (let guard = 0; callbacks.length && guard < 200; guard += 1) callbacks.shift()();
  const ids = written.join('').split('\n').filter(Boolean).map(line => JSON.parse(line).id);
  assert.deepEqual(ids, Array.from({ length: 50 }, (_, i) => i + 1), 'all requests are answered in order after drain');
  assert.equal(input.isPaused(), false, 'input resumes once the queue is empty');
});

test('trace configuration errors are content-free at the MCP boundary', t => {
  const { root } = sandbox(t);
  fs.writeFileSync(path.join(root, '.spectra', 'trace.config.json'), JSON.stringify({ schemaVersion: 1, [SECRET]: true, sourceRoots: [`/abs/${SECRET}`] }));
  const s = session(root);
  t.after(s.close);
  for (const tool of ['spectra_trace_forward', 'spectra_trace_reverse', 'spectra_gaps', 'spectra_invariants']) {
    const text = toolError(s.call(tool, {}));
    assert.equal(text, SOURCE_ROOTS_ERROR, tool);
    assert.ok(!text.includes(SECRET) && !text.includes(fs.realpathSync(root)), `${tool} leaks configuration content`);
  }
});

test('reverse trace matches equivalent spellings of the same file', t => {
  const { root } = sandbox(t);
  const s = session(root);
  t.after(s.close);
  const rows = file => JSON.parse(s.call('spectra_trace_reverse', { file }).result.content[0].text);
  const expected = rows('src/utils/legacy.go');
  assert.deepEqual(expected.orphans.map(row => row.spec), ['BR-999']);
  for (const spelling of ['./src/utils/legacy.go', 'src//utils/legacy.go', 'src/utils/./legacy.go']) {
    assert.deepEqual(rows(spelling), expected, spelling);
  }
  assert.ok(rows('src/billing/invoice.py').traced.length > 0);
  assert.deepEqual(rows('./src/billing/invoice.py').traced, rows('src/billing/invoice.py').traced);
});

test('the result limit applies to the serialized tool result, not only the payload', t => {
  const { root } = sandbox(t);
  const rows = [];
  for (const type of ['BR', 'US']) {
    for (let n = 0; n < 1000; n += 1) rows.push(`| ${type}-${String(n).padStart(3, '0')} | ${'a long description of the rule '.repeat(3)} | MUST |`);
  }
  fs.writeFileSync(path.join(root, '.spectra', '03-business-rules.md'), rows.join('\n'));
  // Precondition: the payload alone is under the limit, but twice it is over.
  const specs = readSpecifications(path.join(root, '.spectra'));
  const definitions = specs.specIds.map(id => ({ id, type: specs.specMap[id].type, description: specs.specMap[id].desc, layer: specs.specMap[id].layer, priority: specs.specMap[id].priority }));
  const payloadBytes = Buffer.byteLength(JSON.stringify({ definitions }), 'utf8');
  assert.ok(payloadBytes < MAX_RESULT_BYTES && payloadBytes * 2 > MAX_RESULT_BYTES, `fixture payload ${payloadBytes} bytes`);
  const s = session(root);
  t.after(s.close);
  assert.match(toolError(s.call('spectra_spec', {})), /Result exceeds 524288 bytes/);
  const small = s.call('spectra_spec', { id: 'BR-001' });
  assert.equal(small.result.isError, false);
  assert.ok(Buffer.byteLength(JSON.stringify(small.result), 'utf8') <= MAX_RESULT_BYTES);
});
