'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');

const { auditReadme } = require('../harness/readme-audit');

const fixture = (name) => path.join(__dirname, 'fixtures/harness-audits', name);

test('readme audit passes a migrated fixture', () => {
  const report = auditReadme(fixture('readme-pass'));
  assert.equal(report.ok, true, report.failures.join('\n'));
  assert.equal(report.migrated, true);
  assert.deepEqual(report.advisories, []);
});

test('readme audit fails closed on broken relative links', () => {
  const report = auditReadme(fixture('readme-fail'));
  assert.equal(report.ok, false);
  assert.ok(report.failures.some((item) => item.includes('docs/missing.md')));
});

test('readme audit reports unmigrated contract drift only in explicit diagnostic mode', () => {
  const report = auditReadme(fixture('readme-advisory'), { strict: false });
  assert.equal(report.ok, true, report.failures.join('\n'));
  assert.equal(report.migrated, false);
  assert.ok(report.advisories.length > 0);
});

test('readme audit fails unmigrated contract drift in strict mode', () => {
  const report = auditReadme(fixture('readme-advisory'), { strict: true });
  assert.equal(report.ok, false);
  assert.ok(report.failures.some((item) => item.includes('future integration')));
});

test('readme audit default mode passes on the live repository', () => {
  const report = auditReadme();
  assert.equal(report.ok, true, report.failures.join('\n'));
  if (!report.migrated) assert.ok(report.advisories.length > 0);
});

test('G04 default audit rejects regression to obsolete MCP documentation', () => {
  const report = auditReadme(fixture('readme-advisory'));
  assert.equal(report.ok, false, JSON.stringify(report));
});
