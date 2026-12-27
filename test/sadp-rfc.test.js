'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const rfcPath = path.join(root, 'docs', 'rfcs', '0001-sadp.md');
const ALLOWED = [
  /^docs\/README\.md$/,
  /^docs\/rfcs\/0001-sadp\.md$/,
  /^test\/sadp-rfc\.test\.js$/,
  /^specs\/712-sadp-rfc\//,
];
const RUNTIME_ROOTS = ['bin', 'lib', 'schemas', 'layers', 'templates', 'python', 'scripts', 'agents', 'skills'];

function rfc() {
  return fs.readFileSync(rfcPath, 'utf8');
}

// Body of the "## <number>. <title>" section, up to the next level-two heading.
function section(source, heading) {
  const start = source.search(new RegExp(`^## \\d+\\. ${heading}\\s*$`, 'm'));
  assert.notEqual(start, -1, `RFC 0001 must keep the section "${heading}"`);
  const rest = source.slice(start).replace(/^.*\n/, '');
  const end = rest.search(/^## /m);
  return end === -1 ? rest : rest.slice(0, end);
}

function git(args) {
  return spawnSync('git', args, { cwd: root, encoding: 'utf8' });
}

function namesFromDiff(base) {
  const diff = git(['diff', '--name-only', '--no-renames', base, 'HEAD']);
  if (diff.status !== 0) return null;
  return diff.stdout.split('\n').map(line => line.trim()).filter(Boolean);
}

function changedPaths() {
  const bases = [
    process.env.GITHUB_BASE_SHA,
    process.env.GITHUB_BASE_REF && `origin/${process.env.GITHUB_BASE_REF}`,
    'origin/main',
    'main',
  ].filter(Boolean);

  for (const base of bases) {
    const mergeBase = git(['merge-base', base, 'HEAD']);
    if (mergeBase.status !== 0) continue;
    const names = namesFromDiff(mergeBase.stdout.trim());
    if (names) return names;
  }

  const parents = git(['rev-list', '--parents', '-n', '1', 'HEAD']);
  if (parents.status === 0) {
    const parts = parents.stdout.trim().split(/\s+/);
    if (parts.length === 3) {
      const names = namesFromDiff(parts[1]);
      if (names) return names;
    }
  }

  const shallow = git(['rev-parse', '--is-shallow-repository']);
  if (shallow.status === 0 && shallow.stdout.trim() === 'true') {
    git(['fetch', '--no-tags', '--unshallow', 'origin']);
    git(['fetch', '--no-tags', 'origin', 'main']);
    const mergeBase = git(['merge-base', 'origin/main', 'HEAD']);
    if (mergeBase.status === 0) {
      const names = namesFromDiff(mergeBase.stdout.trim());
      if (names) return names;
    }
  }

  return null;
}

function walk(relativeDir, found) {
  const absolute = path.join(root, relativeDir);
  if (!fs.existsSync(absolute)) return;
  for (const entry of fs.readdirSync(absolute, { withFileTypes: true })) {
    const relative = path.join(relativeDir, entry.name);
    if (entry.isDirectory()) walk(relative, found);
    else found.push(relative.replaceAll('\\', '/'));
  }
}

function assertRuntimeSurfaceHasNoSadpImplementation() {
  const packageJson = fs.readFileSync(path.join(root, 'package.json'), 'utf8');
  const cli = fs.readFileSync(path.join(root, 'bin', 'spectra.js'), 'utf8');
  assert.doesNotMatch(packageJson, /sadp/i, 'package.json must not add a SADP command or script');
  assert.doesNotMatch(cli, /sadp/i, 'bin/spectra.js must not add a SADP command');

  const files = [];
  RUNTIME_ROOTS.forEach(dir => walk(dir, files));
  const hits = files.filter(file => /(^|\/)sadp([./-]|$)/i.test(file));
  assert.deepEqual(hits, [], 'runtime surfaces must not add SADP implementation files');
}

test('SADP RFC presents itself as a profile, credits prior work and states its limits', () => {
  const source = rfc();
  assert.match(source, /^# RFC 0001 .*\bgovernance profile\b/m, 'the title must present SADP as a governance profile');
  assert.match(section(source, 'What SADP proposes'), /SADP is \*\*a governance profile\*\*/);

  const priorWork = section(source, 'What is not new');
  ['FIPA ACL', 'CloudEvents', 'A2A'].forEach(name => {
    assert.match(priorWork, new RegExp(`^\\| \\[\\*{0,2}${name}\\b`, 'm'), `prior work must credit ${name}`);
  });

  assert.match(source, /\bnot a claim of novelty\b/, 'the RFC must say it does not claim novelty');
  assert.match(section(source, 'Threats and limits'), /^SADP does not detect, translate or certify neuralese\.$/m);
});

test('SADP RFC requires replay rejection and binds evidence to the submitted result', () => {
  const rules = section(rfc(), 'Rules');
  assert.match(rules, /SADP-R05[\s\S]*MUST reject a replayed envelope, a duplicate envelope/);
  assert.match(rules, /`source` \+ `id` pair was already processed or is not fresh/);
  assert.match(rules, /Deduplication MUST use that pair, not `id` alone/);
  assert.match(rules, /SADP-R08[\s\S]*`sadpcriterion` MUST be a criterion authorized by the specification and revision named in `sadpspec`/);
  assert.match(rules, /SADP-R08[\s\S]*content digest, commit or result identifier/);
  assert.match(rules, /Evidence produced for one result MUST NOT be reused to accept a different result/);
  assert.match(rules, /SADP-R09[\s\S]*exact submitted message or result, the named specification revision and the named criterion/);
  assert.match(rules, /The verdict is recorded by the verifier, not carried as a sender claim in the result message/);
});

test('SADP RFC records the verifier verdict and defines REJECTED separately from PENDING', () => {
  const source = rfc();
  const rules = section(source, 'Rules');
  assert.match(rules, /`REJECTED` MUST be used when readable, fresh evidence bound to the submitted result shows that the named criterion was not met/);
  assert.match(rules, /`PENDING` MUST be used when evidence is missing, unreadable, stale, or not bound to the submitted result/);
  assert.match(rules, /Missing evidence is `PENDING`, never `ACCEPTED` and never `REJECTED`/);
  assert.match(source, /^### Verifier record$/m);
  assert.match(source, /The result message does not carry the verdict/);
  assert.match(source, /That record MUST bind the verdict to the message `source` and `id`, `sadpdigest`, `sadpspec`,/);
});

test('SADP change stays within documentation, specs/712-sadp-rfc and test/sadp-rfc.test.js', () => {
  assert.match(
    section(rfc(), 'Relation to SPECTRA'),
    /^This RFC adds no command, schema, layer or permission\./m,
  );

  const changed = changedPaths();
  assert.ok(changed, 'AC03 requires a complete changed-file list against the merge-base');
  const unexpected = changed.filter(file => !ALLOWED.some(pattern => pattern.test(file)));
  assert.deepEqual(
    unexpected,
    [],
    `AC03 allows only docs/README.md, docs/rfcs/0001-sadp.md, specs/712-sadp-rfc/ and test/sadp-rfc.test.js; unexpected: ${unexpected.join(', ')}`,
  );

  assertRuntimeSurfaceHasNoSadpImplementation();
});
