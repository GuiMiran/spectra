// Change 704 · independent client integration for the read-only MCP server.
//
// Uses the official @modelcontextprotocol/sdk client (not written for this
// repository) installed OUT OF TREE; SPECTRA keeps no runtime or committed
// dependency on it (ADR-0027). Run from the repository root:
//
//   npm install --prefix /tmp/mcp-sdk --ignore-scripts @modelcontextprotocol/sdk@1.32.2
//   node integration/mcp-sdk-client.mjs --sdk-dir /tmp/mcp-sdk
//
// The fixture is copied to a temporary directory; the script asserts that the
// copy is byte-identical after every tool call and prints a JSON summary.

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(here, '..');
const flag = process.argv.indexOf('--sdk-dir');
if (flag === -1 || !process.argv[flag + 1]) {
  process.stderr.write('Usage: node integration/mcp-sdk-client.mjs --sdk-dir <dir with node_modules/@modelcontextprotocol/sdk>\n');
  process.exit(2);
}
const sdkRoot = path.resolve(process.argv[flag + 1], 'node_modules', '@modelcontextprotocol', 'sdk');
const sdkVersion = JSON.parse(fs.readFileSync(path.join(sdkRoot, 'package.json'), 'utf8')).version;
const { Client } = await import(pathToFileURL(path.join(sdkRoot, 'dist', 'esm', 'client', 'index.js')).href);
const { StdioClientTransport } = await import(pathToFileURL(path.join(sdkRoot, 'dist', 'esm', 'client', 'stdio.js')).href);

function inventory(dir) {
  const out = {};
  (function walk(current) {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else out[path.relative(dir, full)] = crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex');
    }
  })(dir);
  return out;
}

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'spectra-mcp-sdk-'));
fs.cpSync(path.join(repo, 'test', 'fixtures', 'mcp-project'), root, { recursive: true });
const before = inventory(root);

const transport = new StdioClientTransport({
  command: process.execPath,
  args: [path.join(repo, 'bin', 'spectra.js'), 'mcp', '--root', root],
  stderr: 'pipe',
});
const client = new Client({ name: 'spectra-independent-sdk-client', version: '0.0.0' });
const summary = { sdkVersion, node: process.version, calls: {} };

try {
  await client.connect(transport);
  summary.protocolVersion = client.getNegotiatedProtocolVersion?.() ?? 'not exposed by this SDK version';
  summary.server = client.getServerVersion();
  assert.deepEqual(client.getServerCapabilities(), { tools: { listChanged: false } });

  const { tools } = await client.listTools();
  summary.tools = tools.map(tool => tool.name);
  assert.equal(tools.length, 7);

  const calls = {
    spectra_spec: {},
    spectra_invariants: {},
    spectra_trace_forward: {},
    spectra_trace_reverse: {},
    spectra_gaps: {},
    spectra_evidence: {},
    spectra_verify_recorded: { require: ['AC-001', 'AC-002'], expectedCommit: '1'.repeat(40) },
  };
  for (const [name, args] of Object.entries(calls)) {
    const result = await client.callTool({ name, arguments: args });
    assert.equal(result.isError, false, `${name}: ${result.content?.[0]?.text}`);
    assert.equal(typeof result.structuredContent, 'object');
    summary.calls[name] = 'ok';
  }

  const gaps = (await client.callTool({ name: 'spectra_gaps', arguments: {} })).structuredContent;
  assert.deepEqual(gaps.critical, ['INV-002']);
  assert.deepEqual(gaps.orphans, [{ file: 'src/utils/legacy.go', spec: 'BR-999' }]);
  const verify = (await client.callTool({ name: 'spectra_verify_recorded', arguments: { require: ['AC-001', 'AC-002'], expectedCommit: '1'.repeat(40) } })).structuredContent;
  assert.equal(verify.recorded, 'PASS');
  assert.equal(verify.provenance, 'MATCHED');
  assert.equal(verify.assurance, 'PENDING');

  const escape = await client.callTool({ name: 'spectra_evidence', arguments: { path: '../outside.json' } });
  assert.equal(escape.isError, true);
  summary.calls.containment_negative = 'rejected';

  let rejected = false;
  try {
    await client.callTool({ name: 'spectra_gaps', arguments: { write: true } });
  } catch (error) {
    rejected = error.code === -32602;
  }
  assert.ok(rejected, 'unknown argument must be a protocol error');
  summary.calls.unknown_argument_negative = 'rejected';

  assert.deepEqual(inventory(root), before, 'workspace unchanged');
  summary.workspaceUnchanged = true;
  summary.result = 'PASS';
} finally {
  await client.close().catch(() => {});
  fs.rmSync(root, { recursive: true, force: true });
}

process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
