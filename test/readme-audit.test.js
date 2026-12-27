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

const validMcp = 'Servidor MCP actual: [Guía](docs/guides/mcp-server.md).';
const staleMcp = 'MCP es una integración futura.';
const literalCases = [
  ['review G04 visible stale MCP survives inline code', '`<!-- ' + staleMcp + ' -->`'],
  ['review G04 visible stale MCP survives escaped opener', '\\<!-- ' + staleMcp + ' -->'],
  ['review G04 visible stale MCP survives entity opener', '&lt;!-- ' + staleMcp + ' --&gt;'],
  ['review G04 visible stale MCP survives fenced code', '\x60\x60\x60md\n<!-- ' + staleMcp + ' -->\n\x60\x60\x60'],
  ['review G04 visible stale MCP survives indented code', '    <!-- ' + staleMcp + ' -->'],
  ['review G04 visible stale MCP survives unclosed inline literal', '`<!--` ' + staleMcp],
  ['review G04 visible stale MCP survives formatting and entities', '**M&#67;P** es una **integración** futura.'],
  ['review G04 visible stale MCP survives split text across a comment', 'M<!-- actual comment -->CP es una integración futura.'],
  ['review G04 visible stale MCP survives visible raw HTML remainder', '<!-- actual comment --> ' + staleMcp],
];
for (const [name, literal] of literalCases) {
  test(name, () => {
    const report = spanishReview(validMcp + '\n\n' + literal);
    assert.ok(report.failures.some(f => f.includes('README.es.md still describes MCP as a future integration')), JSON.stringify(report));
    assert.equal(report.migrated, false);
  });
}

test('review G04 real comments are not evidence and not visible claims', () => {
  assert.equal(spanishReview(validMcp + '\n\n<!-- ' + staleMcp + ' -->').ok, true);
  assert.equal(spanishReview(validMcp + '\n\n<!-- [missing](docs/missing.md) -->').ok, true);
  assert.equal(spanishReview('<!-- spectra mcp -->').ok, false);
  assert.equal(spanishReview('<div title="spectra mcp">Documentación</div>').ok, false);
});

test('review G04 parsed links support reference links and reject missing targets', () => {
  assert.equal(spanishReview('Servidor MCP: [Guía][mcp].\n\n[mcp]: docs/guides/mcp-server.md').ok, true);
  const report = spanishReview(validMcp + '\n\n[No existe][missing]\n\n[missing]: docs/missing.md');
  assert.ok(report.failures.some(f => f.includes('docs/missing.md')));
  assert.equal(spanishReview(validMcp + '\n\n`[ejemplo](docs/missing.md)`').ok, true);
});

test('README Markdown parser matches the pinned upstream distribution', () => {
  const crypto = require('node:crypto');
  const bytes = fs.readFileSync(path.join(__dirname, '../harness/vendor/markdown-it-14.4.1.cjs'));
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),
    '72d2494eeb669a395217cf41871b85aa644223fb2d54671f7bdce796eac7f289');
});

test('review G04 structured English stale claims and reference checks match Spanish', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'spectra-readme-en-review-'));
  try {
    fs.cpSync(fixture('readme-pass'), root, { recursive: true });
    const english = path.join(root, 'README.md');
    const base = fs.readFileSync(english, 'utf8');
    fs.writeFileSync(english, base + '\n\n`<!-- MCP server is a future integration. -->`\n');
    assert.ok(auditReadme(root).failures.some(f => f.includes('README.md still describes')));
    fs.writeFileSync(english, base + '\n\n<!-- MCP server is a future integration. -->\n');
    assert.equal(auditReadme(root).ok, true);
    fs.writeFileSync(english, '# SPECTRA\n\nAGENTS.md and harness use .spectra/.\n\n<!-- spectra mcp -->\n');
    assert.ok(auditReadme(root).failures.some(f => f.includes('README.md does not mention')));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('review G04 table row retains the MCP subject and stale status across cells', () => {
  const table = '| Servicio | Estado |\n| --- | --- |\n| MCP | integración futura |';
  assert.ok(spanishReview(validMcp + '\n\n' + table).failures.some(f => f.includes('README.es.md still describes MCP')));
  const independentRows = '| Servicio | Estado |\n| --- | --- |\n| MCP | Disponible |\n| Informes | integración futura |';
  assert.equal(spanishReview(validMcp + '\n\n' + independentRows).ok, true);
});

test('review G04 absolute URI and network-path links are not repository-relative files', () => {
  const links = [
    '<ftp://example.org/archive>',
    '<gopher://example.org/catalog>',
    '[External FTP](FTP://example.org/archive)',
    '[Phone](tel:+12345678)',
    '[Remote](//example.org/file)',
    '[Reference][uri]\n\n[uri]: urn:isbn:1234567890',
    '[Anchor](#spectra)',
  ];
  for (const link of links) assert.equal(spanishReview(validMcp + '\n\n' + link).ok, true, link);
});

test('review G04 shared local link classification preserves real missing-target checks', () => {
  const { projectMarkdown, localMarkdownLinks } = require('../harness/readme-markdown');
  const root = path.join(__dirname, '..');
  const markdown = '[guide](../guides/mcp-server.md?view=raw#client)\n\n[bad][ref]\n\n[ref]: ../missing.md\n\n![image](diagram%20one.png)\n\n[root](/docs/guides/mcp-server.md)\n\n[external](ssh://example.org/repo)\n\n<!-- [hidden](bad.md) -->\n\n`[sample](not-a-file.md)`';
  assert.deepEqual(localMarkdownLinks(root, 'docs/architecture/README.md', projectMarkdown(markdown)),
    ['docs/guides/mcp-server.md', 'docs/missing.md', 'docs/architecture/diagram one.png', 'docs/guides/mcp-server.md']);
  assert.ok(spanishReview(validMcp + '\n\n[bad](docs/missing.md)').failures.some(f => f.includes('docs/missing.md')));
});
