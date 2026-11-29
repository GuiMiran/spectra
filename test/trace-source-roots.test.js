'use strict';

const assert = require('node:assert/strict');
const childProcess = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const { DEFAULT_SOURCE_ROOTS, SourceRootsError, resolveSourceRoots, resolveTraceFile } = require('../lib/trace/source-roots');

const CLI = path.join(__dirname, '..', 'bin', 'spectra.js');

function project(t, files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'spectra-trace-roots-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const all = {
    '.spectra/02-stories.md': '| US-001 | As a user I log in | MUST |\n| US-002 | As a user I log out | MUST |\n',
    '.spectra/11-acceptance-criteria.md': '| AC-001 | login works | US-001 |\n',
    ...files,
  };
  for (const [rel, content] of Object.entries(all)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), content, 'utf8');
  }
  return root;
}

function trace(root, args = []) {
  const result = childProcess.spawnSync(process.execPath, [CLI, 'trace', ...args], { cwd: root, encoding: 'utf8' });
  const out = result.stdout.replace(/\x1b\[[0-9;]*m/g, '');
  const linked = Number(/Artifact linked\s+(\d+)/.exec(out)?.[1]);
  const traceFile = path.join(root, '.spectra', '12-trace.md');
  return { ...result, out, linked, traceMd: fs.existsSync(traceFile) ? fs.readFileSync(traceFile, 'utf8') : '' };
}

const MONOREPO = {
  'packages/core/src/login.ts': '// @spectra US-001\nexport const login = 1;\n',
  'packages/core/dist/login.js': '// @spectra US-001\n',
  'packages/web/src/logout.ts': '// @spectra US-002\n',
  'packages/web/node_modules/dep/index.js': '// @spectra US-999\n',
};

test('without flag or config the built-in roots are unchanged and monorepo packages are not scanned', t => {
  assert.deepEqual([...DEFAULT_SOURCE_ROOTS], ['src', 'lib', 'app', 'components', 'pages', 'api', 'services']);
  const root = project(t, { ...MONOREPO, 'src/app.ts': '// @spectra US-001\n' });
  const r = trace(root);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.linked, 1);
  assert.doesNotMatch(r.out, /Source roots/);
  assert.match(r.traceMd, /src\/app\.ts/);
  assert.doesNotMatch(r.traceMd, /packages\//);
});

test('repeated --src scans the given roots and links declarations found there', t => {
  const root = project(t, MONOREPO);
  const r = trace(root, ['--src', 'packages/core/src', '--src', 'packages/web/src']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.linked, 2);
  assert.match(r.out, /Source roots packages\/core\/src, packages\/web\/src \(--src\)/);
  assert.match(r.traceMd, /packages\/core\/src\/login\.ts/);
  assert.doesNotMatch(r.traceMd, /dist\/login\.js|US-999/);
});

test('mixed layouts retain root-level links when both source roots are explicit', t => {
  const root = project(t, { 'src/login.ts': MONOREPO['packages/core/src/login.ts'],
    'packages/web/src/logout.ts': MONOREPO['packages/web/src/logout.ts'] });
  const r = trace(root, ['--src', 'src', '--src', 'packages/web/src']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.linked, 2);
  assert.match(r.traceMd, /src\/login\.ts/);
  assert.match(r.traceMd, /packages\/web\/src\/logout\.ts/);
});

test('trace resolves only regular files within the selected project boundary', t => {
  const parent = project(t, { 'scope/src/valid.ts': '', 'other.ts': '' });
  const root = fs.realpathSync(path.join(parent, 'scope'));
  assert.equal(resolveTraceFile(root, path.join(root, 'src', 'valid.ts')), path.join(root, 'src', 'valid.ts'));
  assert.equal(resolveTraceFile(root, path.join(root, 'src')), null);
  assert.throws(() => resolveTraceFile(root, path.join(parent, 'other.ts')), SourceRootsError);
});

test('.spectra/trace.config.json declares roots and excluded directory names', t => {
  const root = project(t, {
    ...MONOREPO,
    '.spectra/trace.config.json': JSON.stringify({ schemaVersion: 1, sourceRoots: ['packages'], exclude: ['node_modules', 'dist'] }),
  });
  const r = trace(root);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.linked, 2);
  assert.match(r.out, /\(\.spectra\/trace\.config\.json\)/);
  assert.match(r.out, /Excluded dirs node_modules, dist/);
  assert.doesNotMatch(r.traceMd, /US-999|dist\/login\.js/, 'excluded directories are not scanned and produce no orphans');
});

test('--src takes precedence over the config file', t => {
  const root = project(t, { ...MONOREPO, '.spectra/trace.config.json': JSON.stringify({ schemaVersion: 1, sourceRoots: ['packages'] }) });
  const r = trace(root, ['--src', 'packages/web/src']);
  assert.equal(r.linked, 1);
  assert.match(r.out, /\(--src\)/);
});

test('overlapping roots never count the same file twice', t => {
  const root = project(t, MONOREPO);
  const r = trace(root, ['--src', 'packages/core', '--src', 'packages/core/src']);
  assert.equal(r.status, 0, r.stderr);
  const row = r.traceMd.split('\n').find(line => line.startsWith('| US-001'));
  assert.equal((row.match(/packages\/core\/src\/login\.ts/g) || []).length, 1, row);
});

test('roots outside the project are refused, including through symlinks', t => {
  const root = project(t, MONOREPO);
  for (const bad of ['../elsewhere', '/etc', 'packages/../../x']) {
    const r = trace(root, ['--src', bad]);
    assert.equal(r.status, 1, bad);
    assert.match(r.out, /source root (must be relative|escapes the project)/, bad);
  }
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'spectra-outside-'));
  t.after(() => fs.rmSync(outside, { recursive: true, force: true }));
  fs.symlinkSync(outside, path.join(root, 'linked'));
  const r = trace(root, ['--src', 'linked']);
  assert.equal(r.status, 1);
  assert.match(r.out, /outside the project through a link/);
});

test('missing configured roots are reported, not silently ignored', t => {
  const root = project(t, MONOREPO);
  const r = trace(root, ['--src', 'packages/core/src', '--src', 'packages/nope']);
  assert.equal(r.status, 0);
  assert.match(r.out, /Source root not found: packages\/nope/);
});

test('invalid configuration fails closed with a precise message', t => {
  const cases = [
    ['{nope', /not valid JSON/],
    [JSON.stringify({ sourceRoots: ['src'] }), /schemaVersion 1/],
    [JSON.stringify({ schemaVersion: 1, sourceRoots: [] }), /must not be empty/],
    [JSON.stringify({ schemaVersion: 1, sourceRoots: [3] }), /array of non-empty strings/],
    [JSON.stringify({ schemaVersion: 1, roots: ['src'] }), /unknown fields: roots/],
    [JSON.stringify({ schemaVersion: 1, exclude: ['a/b'] }), /directory names, not paths/],
  ];
  for (const [content, message] of cases) {
    const root = project(t, { '.spectra/trace.config.json': content });
    assert.throws(() => resolveSourceRoots({ projectRoot: root, spectraDir: path.join(root, '.spectra') }), (e) => e instanceof SourceRootsError && message.test(e.message));
    const r = trace(root);
    assert.equal(r.status, 1, content);
  }
});
