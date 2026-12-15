'use strict';

// Change 704 · read-only MCP server: protocol, tools, CLI agreement and
// evidence semantics. The server runs as a separate process over stdio.

const assert = require('node:assert/strict');
const childProcess = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const CLI = path.join(__dirname, '..', 'bin', 'spectra.js');
const FIXTURE = path.join(__dirname, 'fixtures', 'mcp-project');
const COMMIT = '1111111111111111111111111111111111111111';
const TOOL_NAMES = [
  'spectra_spec', 'spectra_invariants', 'spectra_trace_forward', 'spectra_trace_reverse',
  'spectra_gaps', 'spectra_evidence', 'spectra_verify_recorded',
];

function project(t, mutate) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'spectra-mcp-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.cpSync(FIXTURE, root, { recursive: true });
  if (mutate) mutate(root);
  return root;
}

// Minimal stdio session: writes JSON-RPC lines and resolves responses by id.
function session(t, root) {
  const child = childProcess.spawn(process.execPath, [CLI, 'mcp', '--root', root], { stdio: ['pipe', 'pipe', 'pipe'] });
  t.after(() => child.kill());
  const pending = new Map();
  const received = [];
  let buffer = '';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', chunk => {
    buffer += chunk;
    let index;
    while ((index = buffer.indexOf('\n')) !== -1) {
      const message = JSON.parse(buffer.slice(0, index));
      buffer = buffer.slice(index + 1);
      received.push(message);
      const waiter = pending.get(message.id);
      if (waiter) { pending.delete(message.id); waiter(message); }
    }
  });
  let nextId = 1;
  const api = {
    received,
    send(raw) { child.stdin.write(`${typeof raw === 'string' ? raw : JSON.stringify(raw)}\n`); },
    request(method, params) {
      const id = nextId++;
      return new Promise(resolve => {
        pending.set(id, resolve);
        api.send({ jsonrpc: '2.0', id, method, ...(params === undefined ? {} : { params }) });
      });
    },
    async init(protocolVersion = '2025-06-18') {
      const response = await api.request('initialize', { protocolVersion, capabilities: {}, clientInfo: { name: 'spectra-test', version: '0' } });
      api.send({ jsonrpc: '2.0', method: 'notifications/initialized' });
      return response;
    },
    async call(name, args = {}) {
      return api.request('tools/call', { name, arguments: args });
    },
  };
  return api;
}

const payload = response => {
  assert.equal(response.result.isError, false, response.result.content?.[0]?.text);
  return response.result.structuredContent;
};

// Parse the forward and reverse matrices that `spectra trace` persists.
function cliTrace(root) {
  const run = childProcess.spawnSync(process.execPath, [CLI, 'trace'], { cwd: root, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  const md = fs.readFileSync(path.join(root, '.spectra', '12-trace.md'), 'utf8');
  const section = (start, end) => md.slice(md.indexOf(start), md.indexOf(end));
  const rows = text => text.split('\n').filter(line => /^\| [A-Za-z]/.test(line) && !/^\| (spec_id|artifact) /.test(line))
    .map(line => line.split('|').slice(1, -1).map(cell => cell.trim()));
  const forward = rows(section('## [2] Forward Matrix', '## [3] Reverse Matrix')).map(cells => ({
    id: cells[0], type: cells[1], priority: cells[3], status: cells[4].replace(/^\S+\s/, ''),
    artifacts: cells[5] === '—' ? [] : cells[5].split(', '),
    acceptance: cells[6] === '—' ? [] : cells[6].split(', '),
    severity: cells[7] === '—' ? null : cells[7],
  }));
  const reverse = rows(section('## [3] Reverse Matrix', '## [4] Gap Report')).map(cells => ({
    file: cells[0], spec: cells[3], status: cells[4].replace(/^\S+\s/, ''),
  }));
  const metric = name => Number(new RegExp(`\\| ${name}\\s+\\| (\\d+)`).exec(md)[1]);
  return { forward, reverse, metric };
}

test('initialize negotiates the protocol and declares only tools', async t => {
  const s = session(t, project(t));
  assert.deepEqual((await s.request('ping')).result, {}, 'ping is allowed before initialization');
  assert.equal((await s.request('tools/list')).error.code, -32600, 'tools are unavailable before initialize');
  const init = await s.init('2025-06-18');
  assert.equal(init.result.protocolVersion, '2025-06-18');
  assert.deepEqual(init.result.capabilities, { tools: { listChanged: false } });
  assert.equal(init.result.serverInfo.name, 'spectra');
  const other = session(t, project(t));
  assert.equal((await other.init('1999-01-01')).result.protocolVersion, '2025-11-25');
});

test('tools/list exposes the seven read-only tools with strict schemas', async t => {
  const s = session(t, project(t));
  await s.init();
  const { tools } = (await s.request('tools/list')).result;
  assert.deepEqual(tools.map(tool => tool.name), TOOL_NAMES);
  for (const tool of tools) {
    assert.equal(tool.inputSchema.type, 'object');
    assert.equal(tool.inputSchema.additionalProperties, false);
    assert.equal(tool.annotations.readOnlyHint, true);
    assert.equal(tool.annotations.destructiveHint, false);
  }
});

test('notifications get no response and the stream stays in order', async t => {
  const s = session(t, project(t));
  await s.init();
  s.send({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: 99 } });
  const ping = await s.request('ping');
  assert.deepEqual(ping.result, {});
  assert.equal(s.received.filter(message => message.id === undefined || message.id === null).length, 0);
});

test('forward, reverse and gap results agree with the matrix spectra trace writes', async t => {
  const mcpRoot = project(t);
  const cliRoot = project(t);
  const s = session(t, mcpRoot);
  await s.init();
  const forward = payload(await s.call('spectra_trace_forward'));
  const reverse = payload(await s.call('spectra_trace_reverse'));
  const gaps = payload(await s.call('spectra_gaps'));
  const cli = cliTrace(cliRoot);

  assert.deepEqual(
    forward.rows.map(({ id, type, priority, status, artifacts, acceptance, severity }) => ({ id, type, priority, status, artifacts, acceptance, severity })),
    cli.forward,
  );
  assert.deepEqual(
    [...reverse.traced, ...reverse.orphans].map(({ file, spec, status }) => ({ file, spec, status })),
    cli.reverse,
  );
  assert.equal(gaps.metrics.totalDefinitions, cli.metric('Total definitions'));
  assert.equal(gaps.metrics.evidenceReady, cli.metric('Evidence-ready specs'));
  assert.equal(gaps.metrics.orphans, cli.metric('Artifacts without spec'));
  assert.equal(gaps.metrics.critical, cli.metric('CRITICAL gaps'));
  assert.equal(gaps.metrics.major, cli.metric('MAJOR gaps'));
  assert.equal(gaps.metrics.minor, cli.metric('MINOR gaps'));
  assert.deepEqual(gaps.critical, ['INV-002']);
  assert.deepEqual(gaps.orphans, [{ file: 'src/utils/legacy.go', spec: 'BR-999' }]);
  assert.deepEqual(gaps.closed, ['BR-001']);
  assert.deepEqual(gaps.regressions, ['INV-002']);
  assert.equal(gaps.iteration, 'iter-2');
});

test('spec, invariants and filters return declared definitions as data', async t => {
  const s = session(t, project(t));
  await s.init();
  const all = payload(await s.call('spectra_spec'));
  assert.equal(all.count, 9);
  assert.ok(!all.definitions.some(def => def.id === 'BR-123'), 'commented example IDs are ignored as in the CLI');
  assert.deepEqual(payload(await s.call('spectra_spec', { type: 'AC' })).definitions.map(def => def.id), ['AC-001', 'AC-002', 'AC-003']);
  assert.deepEqual(payload(await s.call('spectra_spec', { id: 'BR-002' })).definitions.map(def => def.priority), ['SHOULD']);
  const invariants = payload(await s.call('spectra_invariants')).invariants;
  assert.deepEqual(invariants.map(row => [row.id, row.status, row.severity]), [['INV-001', 'EVIDENCE', null], ['INV-002', 'PENDING', 'CRITICAL']]);
  assert.deepEqual(payload(await s.call('spectra_trace_forward', { id: 'US-001' })).rows.map(row => row.artifacts), [['src/billing/invoice.py']]);
  assert.deepEqual(payload(await s.call('spectra_trace_reverse', { file: 'src/utils/legacy.go' })).orphans.map(row => row.spec), ['BR-999']);
});

test('recorded verification report equals spectra verify --json for the same scope', async t => {
  const root = project(t);
  const s = session(t, root);
  await s.init();
  for (const scope of [[], ['AC-001', 'AC-002']]) {
    const mcp = payload(await s.call('spectra_verify_recorded', scope.length ? { require: scope } : {}));
    const args = ['verify', '--json', ...(scope.length ? ['--require', scope.join(',')] : [])];
    const cli = JSON.parse(childProcess.spawnSync(process.execPath, [CLI, ...args], { cwd: root, encoding: 'utf8' }).stdout);
    const real = fs.realpathSync(root);
    const relative = value => (value === 'explicit' ? value : path.relative(real, value).split(path.sep).join('/'));
    assert.deepEqual(mcp.report, { ...cli, requiredSource: relative(cli.requiredSource), evidenceFile: relative(cli.evidenceFile) });
  }
});

const EVIDENCE_CASES = [
  { name: 'complete, matching commit', args: { require: ['AC-001', 'AC-002'], expectedCommit: COMMIT }, expect: { recorded: 'PASS', provenance: 'MATCHED', assurance: 'PENDING' } },
  { name: 'complete, no expected commit', args: { require: ['AC-001', 'AC-002'] }, expect: { recorded: 'PASS', provenance: 'PENDING', assurance: 'PENDING' } },
  { name: 'complete, mismatched commit', args: { require: ['AC-001', 'AC-002'], expectedCommit: '2'.repeat(40) }, expect: { recorded: 'PASS', provenance: 'MISMATCHED', assurance: 'FAIL' } },
  { name: 'failed result in default scope', args: { expectedCommit: COMMIT }, expect: { recorded: 'FAIL', provenance: 'MATCHED', assurance: 'FAIL' } },
  { name: 'insufficient scope (missing ID)', args: { require: ['AC-001', 'AC-004'], expectedCommit: COMMIT }, expect: { recorded: 'FAIL', assurance: 'FAIL' } },
  { name: 'skipped result', evidence: { schemaVersion: 1, run: { commit: COMMIT }, results: [{ id: 'AC-001', status: 'skipped' }] }, args: { require: ['AC-001'], expectedCommit: COMMIT }, expect: { recorded: 'FAIL', assurance: 'FAIL' } },
  { name: 'no recorded commit', evidence: { schemaVersion: 1, results: [{ id: 'AC-001', status: 'passed' }] }, args: { require: ['AC-001'], expectedCommit: COMMIT }, expect: { recorded: 'PASS', provenance: 'PENDING', assurance: 'PENDING' } },
  { name: 'short (ambiguous) recorded commit', evidence: { schemaVersion: 1, run: { commit: '1111111' }, results: [{ id: 'AC-001', status: 'passed' }] }, args: { require: ['AC-001'], expectedCommit: COMMIT }, expect: { recorded: 'PASS', provenance: 'MISMATCHED', assurance: 'FAIL' } },
  { name: 'malformed JSON', raw: '{"schemaVersion":1,', args: { require: ['AC-001'], expectedCommit: COMMIT }, expect: { recorded: 'FAIL', assurance: 'FAIL', state: 'invalid' } },
  { name: 'wrong schema', evidence: { schemaVersion: 2, results: [] }, args: { require: ['AC-001'] }, expect: { recorded: 'FAIL', assurance: 'FAIL', state: 'invalid' } },
  { name: 'absent evidence file', remove: true, args: { require: ['AC-001'], expectedCommit: COMMIT }, expect: { recorded: 'FAIL', assurance: 'FAIL', state: 'missing' } },
];

test('evidence semantics never yield an assurance PASS', async t => {
  for (const scenario of EVIDENCE_CASES) {
    const root = project(t, dir => {
      const file = path.join(dir, '.spectra', 'evidence.json');
      if (scenario.remove) fs.rmSync(file);
      if (scenario.raw) fs.writeFileSync(file, scenario.raw);
      if (scenario.evidence) fs.writeFileSync(file, JSON.stringify(scenario.evidence));
    });
    const s = session(t, root);
    await s.init();
    const result = payload(await s.call('spectra_verify_recorded', scenario.args));
    for (const [key, value] of Object.entries(scenario.expect)) {
      const actual = key === 'state' ? result.report.state : result[key];
      assert.equal(actual, value, `${scenario.name}: ${key}`);
    }
    assert.equal(result.independentExecution, 'NOT_PERFORMED', scenario.name);
    assert.notEqual(result.assurance, 'PASS', scenario.name);
    assert.ok(result.reasons.includes('INDEPENDENT_EXECUTION_NOT_PERFORMED'), scenario.name);
  }
});

test('evidence tool reports recorded results without executing anything', async t => {
  const s = session(t, project(t));
  await s.init();
  const evidence = payload(await s.call('spectra_evidence'));
  assert.equal(evidence.state, 'valid');
  assert.equal(evidence.path, '.spectra/evidence.json');
  assert.equal(evidence.run.commit, COMMIT);
  assert.deepEqual(evidence.results.map(item => item.status), ['passed', 'passed', 'failed']);
  assert.equal(evidence.independentExecution, 'NOT_PERFORMED');
  const verify = payload(await s.call('spectra_verify_recorded', { require: ['AC-001'] }));
  assert.deepEqual(verify.declared, { 'AC-001': ['BR-001', 'US-001'] });
});
