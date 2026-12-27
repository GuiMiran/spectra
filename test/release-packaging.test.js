'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

function extractReleaseNotes(changelog, version) {
  const title = `## [${version}]`;
  const lines = [];
  let active = false;
  for (const line of changelog.split(/\n/)) {
    if (line.startsWith('## ')) active = line === title;
    if (active && line !== title) lines.push(line);
  }
  return lines.join('\n');
}

test('package.json version is 0.6.0 and setup.py reads that version', () => {
  const pkg = JSON.parse(read('package.json'));
  const setup = read('setup.py');
  assert.equal(pkg.name, '@guimiran/spectra');
  assert.equal(pkg.version, '0.6.0');
  assert.match(setup, /VERSION = json\.loads\(\(ROOT \/ "package\.json"\)\.read_text\(encoding="utf-8"\)\)\["version"\]/);
  assert.match(setup, /name="spectra-sdd"/);
  assert.match(setup, /version=VERSION/);
});

test('CHANGELOG 0.6.0 notes extract with the release workflow heading rule', () => {
  const changelog = read('CHANGELOG.md');
  const workflow = read('.github/workflows/release.yml');
  assert.match(changelog, /^## Unreleased$/m);
  assert.match(changelog, /^## \[0\.6\.0\]$/m);
  assert.match(workflow, /awk -v title="## \[\$version\]"/);
  assert.match(workflow, /\/\^## \/ \{ active = \(\$0 == title\) \}/);
  const notes = extractReleaseNotes(changelog, '0.6.0');
  const extracted = execFileSync('awk', [
    '-v', 'title=## [0.6.0]',
    '/^## / { active = ($0 == title) }\nactive && $0 != title { print }',
    path.join(root, 'CHANGELOG.md'),
  ], { encoding: 'utf8' });
  assert.equal(extracted.trim(), notes.trim());
  assert.match(extracted, /spectra-sdd/);
  assert.match(extracted, /APM/);
  assert.match(extracted, /[^ \t\r\n]/);
});

test('Python packaging includes docs and the APM registry script', () => {
  const setup = read('setup.py');
  const manifest = read('MANIFEST.in');
  assert.match(setup, /DIRECTORIES = \("bin", "lib", "templates", "schemas", "layers", "docs"\)/);
  assert.match(setup, /scripts\/apm-registry\.js/);
  assert.match(manifest, /^graft docs$/m);
  assert.match(manifest, /^include scripts\/apm-registry\.js$/m);
  for (const file of [
    'docs/ecosystem/apm-public-registry.v1.json',
    'docs/agents/index.html',
    'scripts/apm-registry.js',
  ]) {
    assert.equal(fs.existsSync(path.join(root, file)), true, file);
  }
});

test('publishing guide documents npm and PyPI Trusted Publisher setup for release.yml', () => {
  const guide = read('docs/guides/publishing.md');
  assert.match(guide, /@guimiran\/spectra/);
  assert.match(guide, /spectra-sdd/);
  assert.match(guide, /GuiMiran/);
  assert.match(guide, /release\.yml/);
  assert.match(guide, /stage-only/);
  assert.match(guide, /id-token: write/);
  assert.match(guide, /Environment name: leave empty/);
  assert.match(guide, /Environment name: `pypi`/);
  assert.match(guide, /Restrict its deployment branches to `main`/);
});

test('pinned Python build backend is declared for reproducible release builds', () => {
  const pyproject = read('pyproject.toml');
  assert.match(pyproject, /setuptools==82\.0\.1/);
  assert.match(pyproject, /wheel==0\.48\.0/);
  assert.match(read('setup.py'), /python_requires=">=3.9"/);
});

test('release workflow builds Python distributions in validate and publishes PyPI only after finalize', () => {
  const workflow = read('.github/workflows/release.yml');
  const validate = workflow.slice(workflow.indexOf('  validate:'), workflow.indexOf('  prepare-tag:'));
  const finalize = workflow.slice(workflow.indexOf('  finalize:'), workflow.indexOf('  publish-pypi:'));
  const pypi = workflow.slice(workflow.indexOf('  publish-pypi:'));
  assert.match(validate, /python -m build --outdir/);
  assert.match(validate, /SOURCE_DATE_EPOCH=\$\(git log -1 --pretty=%ct\)/);
  assert.match(validate, /member\.pax_headers = \{\}/);
  assert.match(validate, /docs\/ecosystem\/apm-public-registry\.v1\.json/);
  assert.match(validate, /docs\/agents\/index\.html/);
  assert.match(validate, /scripts\/apm-registry\.js/);
  assert.match(validate, /contents: read/);
  assert.doesNotMatch(validate, /id-token: write/);
  assert.match(finalize, /Confirm npm integrity before creating the GitHub Release/);
  assert.match(pypi, /needs: \[validate, finalize\]/);
  assert.match(pypi, /inputs\.mode == 'finalize'/);
  assert.match(pypi, /environment: pypi/);
  assert.match(pypi, /id-token: write/);
  assert.match(pypi, /pypa\/gh-action-pypi-publish@release\/v1/);
  assert.match(pypi, /skip-existing: true/);
  assert.match(pypi, /spectra-sdd\/\$VERSION\/json/);
  assert.doesNotMatch(workflow, /PYPI_TOKEN|TWINE_PASSWORD|password:/);
});

test('release workflow skips PyPI publish only when wheel and sdist hashes both match', () => {
  const workflow = read('.github/workflows/release.yml');
  const pypi = workflow.slice(workflow.indexOf('  publish-pypi:'));
  assert.match(pypi, /digests/);
  assert.match(pypi, /sha256/);
  assert.match(pypi, /PyPI release is incomplete/);
  assert.match(pypi, /skip=false\\n" if missing else "skip=true/);
  assert.match(pypi, /unexpected or mismatched files/);
  assert.doesNotMatch(pypi, /200\)\n\s+echo "skip=true"/);
});
