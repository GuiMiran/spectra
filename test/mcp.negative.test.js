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
function session(root) {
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
  const server = startServer({ root, input, output });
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
  assert.equal(toolError(s2.call('spectra_trace_forward', {})), '.spectra/trace.config.json must declare schemaVersion 1.');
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
  const s = session(root);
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
