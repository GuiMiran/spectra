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

const fs = require('node:fs');
const os = require('node:os');
function spanishReview(text,options) {
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'spectra-readme-review-'));
  try {
    fs.cpSync(fixture('readme-pass'),root,{recursive:true});
    fs.writeFileSync(path.join(root,'README.es.md'),'# SPECTRA\n\n'+text+'\n');
    return auditReadme(root,options);
  } finally { fs.rmSync(root,{recursive:true,force:true}); }
}
test('review G04 Spanish README must independently mention current MCP',()=>{
  for (const text of ['Documentación general.', 'El servidor MCP es una integración futura.', '<!-- spectra mcp -->']) {
    const report=spanishReview(text);
    assert.equal(report.ok,false,JSON.stringify(report));
    assert.equal(report.migrated,false);
    assert.ok(report.failures.some(f=>f.includes('README.es.md')));
  }
});
test('review G04 Spanish future-only wording fails despite current link',()=>{
  const report=spanishReview('El servidor MCP es una integración futura. [Guía](docs/guides/mcp-server.md)');
  assert.equal(report.ok,false,JSON.stringify(report));
});
test('review G04 Spanish current guide is accepted and diagnostic mode reports drift',()=>{
  assert.equal(spanishReview('Servidor MCP local de solo lectura: [Guía](docs/guides/mcp-server.md)').ok,true);
  const diagnostic=spanishReview('Documentación general.',{strict:false});
  assert.equal(diagnostic.ok,true);
  assert.equal(diagnostic.migrated,false);
  assert.ok(diagnostic.advisories.some(f=>f.includes('README.es.md')));
});

test('review G04 Spanish stale claims cannot hide after filenames or long clauses', () => {
  const current = fs.readFileSync(path.join(__dirname, '../README.es.md'), 'utf8')
    .split(/\r?\n/).find(line => line.startsWith('El servidor MCP local de solo lectura'));
  assert.ok(current);
  const claims = [
    current + ' Se trata de una integración futura.',
    'El servidor MCP (`node bin/spectra.js mcp`) es una integración futura.',
    'El servidor MCP ' + 'con documentación revisada y controles de solo lectura '.repeat(5) + 'es una integración futura. [Guía](docs/guides/mcp-server.md)',
    'El servidor MCP [guía](docs/guides/mcp-server.md)\nse publicará próximamente.',
    'La integración futura del servidor MCP se describe en [guía](docs/guides/mcp-server.md).',
  ];
  for (const claim of claims) {
    // The fixture contains the MCP guide but not every live README target.
    const normalized = claim.replace(/\[guía MCP\]/g, '[Guía]');
    const report = spanishReview(normalized);
    assert.ok(report.failures.some(f => f.includes('README.es.md still describes MCP as a future integration')), normalized + '\n' + JSON.stringify(report));
    assert.equal(report.migrated, false);
  }
});

test('review G04 Spanish paragraph scope accepts unrelated roadmap and hidden comments', () => {
  const current = 'El servidor MCP funciona: [Guía](docs/guides/mcp-server.md).';
  assert.equal(spanishReview(current + '\n\nLa interfaz de informes tendrá una integración futura.').ok, true);
  assert.equal(spanishReview(current + '\n\n<!-- El servidor MCP es una integración futura. -->').ok, true);
  const diagnostic = spanishReview(current + ' Es una integración futura.', { strict: false });
  assert.equal(diagnostic.ok, true);
  assert.equal(diagnostic.migrated, false);
  assert.ok(diagnostic.advisories.some(f => f.includes('future integration')));
});
