'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');

const { auditAgentInstructions } = require('../harness/agent-instructions-audit');

const fixture = (name) => path.join(__dirname, 'fixtures/harness-audits', name);

test('agent instructions audit passes a complete fixture', () => {
  const report = auditAgentInstructions(fixture('agent-pass'));
  assert.equal(report.ok, true, report.failures.join('\n'));
});

test('agent instructions audit fails closed on missing routes and stale consumer paths', () => {
  const report = auditAgentInstructions(fixture('agent-fail'));
  assert.equal(report.ok, false);
  assert.ok(report.failures.some((item) => item.includes('lib/mcp/')));
  assert.ok(report.failures.some((item) => item.includes('scripts/apm-registry.js')));
  assert.ok(report.failures.some((item) => item.includes('docs/agents/')));
  assert.ok(report.failures.some((item) => item.includes('@AGENTS.md')));
  assert.ok(report.failures.some((item) => item.includes('spectra-validate.yml')));
  assert.ok(report.failures.some((item) => item.includes('GEMINI.md')));
  assert.ok(report.failures.some((item) => item.includes('specs/00-index.md')));
});

test('agent instructions audit passes on the live repository', () => {
  const report = auditAgentInstructions();
  assert.equal(report.ok, true, report.failures.join('\n'));
});
