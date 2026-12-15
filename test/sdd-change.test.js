'use strict';

// SDD-001: INV-SDD-001 rejects non-compliant changes and accepts valid ones.
// Each negative case is one mutation of the same valid change, in a throwaway Git repository.
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const test = require('node:test');

const ROOT = path.join(__dirname, '..');
const CHECK = path.join(ROOT, '.github/sdd/check_change.py');
const EVIDENCE = path.join(ROOT, '.github/sdd/ci_evidence.py');
const GATE = '.github/workflows/sdd-gate.yml';
const SDD = '.github/workflows/sdd-change.yml';
const VALIDATE = '.github/workflows/spectra-validate.yml';
const F = 'specs/900-demo/';
const T1 = 'adds two numbers';

const real = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const baseFiles = () => ({
  ...Object.fromEntries([SDD, GATE, VALIDATE, '.github/CODEOWNERS', '.github/sdd/check_change.py',
    'docs/sdd-change-policy.md', 'harness/spectra-matrix.json'].map((p) => [p, real(p)])),
  'package.json': JSON.stringify({ name: 'x', version: '1.0.0', scripts: { test: 'node --test' } }),
  'CHANGELOG.md': '# Changelog\n\n## Unreleased\n\n- Earlier entry kept here.\n\n## [1.0.0]\n\n- First release.\n',
  'lib/old.js': 'old\n',
  'bin/cli.js': 'cli\n',
  'test/old.test.js': "test('old behaviour', () => {});\n",
});
const planning = () => ({
  [`${F}spec.md`]: '# Spec\n\n- **AC01**: The library MUST add two given numbers.\n',
  [`${F}plan.md`]: '# Plan\n\nAdd `lib/sum.js`.\n',
  [`${F}tasks.md`]: '# Tasks\n\n- [ ] T001 Add `lib/sum.js` (AC01)\n',
});
const row = (o = {}) => {
  const r = { req: 'AC01', inv: 'INV-SDD-001', task: 'T001', impl: '`lib/sum.js`', test: `test/sum.test.js::${T1}`, ev: 'spectra-validate.yml', res: 'CI', ...o };
  return `| ${Object.values(r).join(' | ')} |\n`;
};
const evidence = (rows = row(), extra = '') =>
  `# Evidence\n\n## Trace\n\n| Requirement | Invariant | Task | Implementation | Test | Evidence | Result |\n| --- | --- | --- | --- | --- | --- | --- |\n${rows}\n${extra}`;
const impl = () => ({
  'lib/sum.js': 'module.exports = (a, b) => a + b;\n',
  'test/sum.test.js': `test('${T1}', () => {});\n`,
  [`${F}tasks.md`]: '# Tasks\n\n- [x] T001 Add `lib/sum.js` (AC01)\n',
  [`${F}evidence.md`]: evidence(),
  'CHANGELOG.md': baseFiles()['CHANGELOG.md'].replace('## Unreleased\n\n', '## Unreleased\n\n- Add a function that sums two numbers.\n'),
});

function repo(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const config = path.join(dir, '.git', 'test-global-config');
  fs.mkdirSync(path.dirname(config));
  fs.writeFileSync(config, '');
  const env = { ...process.env, GIT_CONFIG_GLOBAL: config, GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' };
  execFileSync('git', ['config', '--file', config, '--add', 'safe.directory', fs.realpathSync(dir).split(path.sep).join('/')], { env });
  const git = (...a) => execFileSync('git', a, { cwd: dir, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const commit = (files) => {
    const symlinks = [];
    for (const [p, body] of Object.entries(files)) {
      const file = path.join(dir, p);
      fs.rmSync(file, { force: true });
      if (body === null) continue;
      fs.mkdirSync(path.dirname(file), { recursive: true });
      if (typeof body === 'object') {
        fs.writeFileSync(file, body.link);
        symlinks.push(p);
      } else fs.writeFileSync(file, body);
    }
    git('add', '-A');
    for (const p of symlinks) {
      const blob = git('hash-object', '-w', '--no-filters', '--', p);
      git('update-index', '--cacheinfo', `120000,${blob},${p}`);
    }
    git('commit', '-q', '--allow-empty', '-m', 'c');
    return git('rev-parse', 'HEAD');
  };
  git('init', '-q', '-b', 'main');
  return { dir, git, commit, base: commit(baseFiles()) };
}
const python = process.platform === 'win32' ? 'python' : 'python3';
const run = (dir, script, ...args) => {
  const config = path.join(dir, '.git', 'test-global-config');
  const env = { ...process.env, GIT_CONFIG_GLOBAL: config, GIT_CONFIG_NOSYSTEM: '1' };
  return spawnSync(python, ['-I', script, ...args], { cwd: dir, encoding: 'utf8', env });
};
const build = (t, { plan = {}, work = {} } = {}) => {
  const r = repo(t);
  r.commit({ ...planning(), ...plan });
  r.head = r.commit({ ...impl(), ...work });
  return r;
};
const passes = (r, head = r.head, base = r.base) => {
  const out = run(r.dir, CHECK, base, head);
  assert.equal(out.status, 0, out.stderr);
};
const rejects = (r, reason, head = r.head) => {
  const out = run(r.dir, CHECK, r.base, head);
  assert.equal(out.status, 1, `expected rejection, got: ${out.stdout}`);
  assert.match(out.stderr, /^INV-SDD-001: /, out.stderr);
  assert.match(out.stderr, reason);
};

test('a valid change is accepted', (t) => passes(build(t)));

test('a valid change is accepted after merging a newer main', (t) => {
  const r = build(t);
  r.git('checkout', '-q', '-b', 'newer', r.base);
  const base = r.commit({ 'lib/other.js': 'x\n' });
  r.git('checkout', '-q', 'main');
  r.git('merge', '-q', '--no-edit', 'newer');
  passes(r, r.git('rev-parse', 'HEAD'), base);
});

test('planning history violations are rejected', async (t) => {
  await t.test('implementation before specification', (s) => {
    const r = repo(s);
    r.commit({ 'lib/sum.js': 'x\n' });
    r.commit(planning());
    rejects(r, /start with|only change planning/, r.commit(impl()));
  });
  await t.test('implementation prepared on a side branch', (s) => {
    const r = repo(s);
    r.git('checkout', '-q', '-b', 'side');
    r.commit({ 'lib/sum.js': impl()['lib/sum.js'] });
    r.git('checkout', '-q', 'main');
    r.commit(planning());
    r.git('merge', '-q', '--no-edit', 'side');
    rejects(r, /not built on the planning commit/, r.commit(impl()));
  });
  for (const name of ['spec', 'plan', 'tasks']) {
    await t.test(`missing ${name}`, (s) => rejects(build(s, { plan: { [`${F}${name}.md`]: null } }), new RegExp(`missing regular .*${name}`)));
    await t.test(`empty ${name}`, (s) => rejects(build(s, { plan: { [`${F}${name}.md`]: '# Title\n' } }), /empty|declares no/));
  }
  await t.test('no commits', (s) => {
    const r = repo(s);
    rejects(r, /no change/, r.base);
  });
  await t.test('code mixed into the planning commit', (s) => rejects(build(s, { plan: { 'test/z.test.js': 'x\n' } }), /only change planning/));
  await t.test('reused change folder', (s) => {
    const r = repo(s);
    r.base = r.commit({ [`${F}old.md`]: 'old\n' });
    r.commit(planning());
    rejects(r, /fresh change/, r.commit(impl()));
  });
  await t.test('tasks without a task ID', (s) => rejects(build(s, { plan: { [`${F}tasks.md`]: '# Tasks\n\nAdd `lib/sum.js`.\n' } }), /declares no task/));
  await t.test('symlinked evidence', (s) => rejects(build(s, { work: { [`${F}evidence.md`]: { link: 'spec.md' } } }), /missing regular/));
  await t.test('specification without requirements', (s) => rejects(build(s, { plan: { [`${F}spec.md`]: '# Spec\n\nMake it better.\n' } }), /declares no requirement/));
  await t.test('requirement without content', (s) => rejects(build(s, { plan: { [`${F}spec.md`]: '# Spec\n\n- **AC01**: Works.\n' } }), /AC01 is too short/));
  await t.test('leftover template text', (s) => rejects(build(s, { plan: { [`${F}plan.md`]: '# Plan: [FEATURE NAME]\n\n`lib/sum.js`\n' } }), /template text/));
  await t.test('irrelevant planning', (s) => rejects(build(s, { plan: { [`${F}plan.md`]: '# Plan\n\nPaint it.\n', [`${F}tasks.md`]: '# Tasks\n\n- [ ] T001 Paint it\n' } }), /planning names none/));
  await t.test('requirement dropped after planning', (s) => rejects(build(s, { plan: { [`${F}spec.md`]: `${planning()[`${F}spec.md`]}- **AC02**: It MUST also subtract two numbers.\n` }, work: { [`${F}spec.md`]: planning()[`${F}spec.md`] } }), /dropped.*AC02/));
});

test('trace violations are rejected', async (t) => {
  const cases = {
    'no trace table': ['# Evidence\n\nAll done.\n', /no trace row/],
    'unknown requirement': [evidence(row() + row({ req: 'AC99' })), /unknown requirement AC99/],
    'unknown invariant': [evidence(row({ inv: 'INV-FAKE-999' })), /unknown invariant/],
    'unknown task': [evidence(row({ task: 'T999' })), /unknown task/],
    'missing implementation': [evidence(row() + row({ impl: '`lib/ghost.js`' })), /lib\/ghost\.js/],
    'implementation this change did not touch': [evidence(row({ impl: '`lib/sum.js`, `lib/old.js`' })), /lib\/old\.js is not part/],
    'missing test file': [evidence(row({ test: 'test/ghost.test.js::x' })), /missing test/],
    'missing test name': [evidence(row({ test: 'test/sum.test.js::ghost' })), /no test named/],
    'self-declared result': [evidence(row({ res: 'PASS' })), /result must be CI/],
    'unknown evidence source': [evidence(row({ ev: 'my laptop' })), /evidence must be/],
    'pending without a reason': [evidence(row() + row({ impl: '-', test: '-', ev: '-', res: 'PENDING' })), /result must be CI/],
    'everything pending': [evidence(row({ impl: '-', test: '-', ev: '-', res: 'PENDING: the owner must act on this' })), /nothing is verified/],
    'everything pending although traced': [evidence(row({ res: 'PENDING: the owner must act on this' })), /nothing is verified/],
    'verified row without implementation': [evidence(row() + row({ impl: '-' })), /names no implementation/],
  };
  for (const [name, [body, reason]] of Object.entries(cases)) {
    await t.test(name, (s) => rejects(build(s, { work: { [`${F}evidence.md`]: body } }), reason));
  }
  await t.test('changed file no row covers', (s) => rejects(build(s, { work: { 'lib/hidden.js': 'x\n' } }), /lib\/hidden\.js is not traced/));
  await t.test('traced file the planning never names', (s) => rejects(build(s, { work: { 'lib/extra.js': 'x\n', [`${F}evidence.md`]: evidence(row({ impl: '`lib/sum.js`, `lib/extra.js`' })) } }), /plan\.md or tasks\.md must name lib\/extra\.js/));
  await t.test('requirement without a row', (s) => rejects(build(s, { plan: { [`${F}spec.md`]: `${planning()[`${F}spec.md`]}- **AC02**: It MUST also subtract two numbers.\n` } }), /AC02 has no trace row/));
  await t.test('verified row with an unfinished task', (s) => rejects(build(s, { work: { [`${F}tasks.md`]: planning()[`${F}tasks.md`] } }), /T001 is not finished/));
});

test('a pending row with a reason is accepted beside verified rows', (t) => passes(build(t, {
  work: {
    [`${F}tasks.md`]: `${impl()[`${F}tasks.md`]}- [ ] T002 Owner step\n`,
    [`${F}evidence.md`]: evidence(row() + row({ task: 'T002', impl: '-', test: '-', ev: '-', res: 'PENDING: the owner must apply it' })),
  },
})));

test('changelog violations are rejected', async (t) => {
  const old = baseFiles()['CHANGELOG.md'];
  const exempt = 'Changelog-Exempt: internal refactor that no consumer can observe';
  await t.test('duplicate Unreleased is rejected', (s) => rejects(build(s, {
    work: { 'CHANGELOG.md': old.replace('## [1.0.0]', '## Unreleased\n\n- Add support for sums.\n\n## [1.0.0]') },
  }), /duplicate.*Unreleased/i));
  await t.test('placeholder release is rejected', (s) => rejects(build(s, { work: {
    'package.json': JSON.stringify({ name: 'x', version: '1.1.0', scripts: { test: 'node --test' } }),
    [`${F}plan.md`]: '`lib/sum.js` `package.json`\n',
    [`${F}evidence.md`]: evidence(row({ impl: '`lib/sum.js`, `package.json`' })),
    'CHANGELOG.md': old.replace('## [1.0.0]', '## [1.1.0]\n\n- TODO: add release notes\n\n## [1.0.0]'),
  } }), /release notes|section for 1\.1\.0/i));
  await t.test('missing entry', (s) => rejects(build(s, { work: { 'CHANGELOG.md': old } }), /CHANGELOG\.md needs/));
  await t.test('entry in a released section', (s) => rejects(build(s, { work: { 'CHANGELOG.md': `${old}- Late entry about sums.\n` } }), /CHANGELOG\.md needs/));
  await t.test('placeholder entry', (s) => rejects(build(s, { work: { 'CHANGELOG.md': old.replace('## Unreleased\n\n', '## Unreleased\n\n- TODO\n') } }), /CHANGELOG\.md needs/));
  await t.test('exemption without a reason', (s) => rejects(build(s, { work: { 'CHANGELOG.md': old, [`${F}evidence.md`]: evidence(row(), 'Changelog-Exempt: internal') } }), /CHANGELOG\.md needs/));
  const cli = { 'bin/cli.js': 'new\n', [`${F}plan.md`]: '`lib/sum.js` `bin/cli.js`\n' };
  await t.test('public CLI cannot be exempted', (s) => rejects(build(s, { work: { ...cli, 'CHANGELOG.md': old, [`${F}evidence.md`]: evidence(row({ impl: '`lib/sum.js`, `bin/cli.js`' }), exempt) } }), /CHANGELOG\.md needs/));
  await t.test('removed public file without a migration note', (s) => rejects(build(s, { work: { ...cli, 'bin/cli.js': null, [`${F}evidence.md`]: evidence(row({ impl: '`lib/sum.js`, `bin/cli.js`' })) } }), /removal or migration/));
  await t.test('version bump without its section', (s) => rejects(build(s, { work: { 'package.json': JSON.stringify({ name: 'x', version: '1.1.0', scripts: { test: 'node --test' } }), [`${F}plan.md`]: '`lib/sum.js` `package.json`\n', [`${F}evidence.md`]: evidence(row({ impl: '`lib/sum.js`, `package.json`' })) } }), /section for 1\.1\.0/));
});

test('changelog exemptions and releases are accepted', async (t) => {
  const old = baseFiles()['CHANGELOG.md'];
  await t.test('justified internal change', (s) => passes(build(s, { work: { 'CHANGELOG.md': old, [`${F}evidence.md`]: evidence(row(), 'Changelog-Exempt: internal refactor that no consumer can observe') } })));
  await t.test('release with its section', (s) => passes(build(s, { work: { 'CHANGELOG.md': old.replace('## Unreleased\n\n', '## Unreleased\n\n## [1.1.0]\n\n- Add a sum function.\n'), 'package.json': JSON.stringify({ name: 'x', version: '1.1.0', scripts: { test: 'node --test' } }), [`${F}plan.md`]: '`lib/sum.js` `package.json`\n', [`${F}evidence.md`]: evidence(row({ impl: '`lib/sum.js`, `package.json`' })) } })));
});

test('gate tampering is rejected', async (t) => {
  // Each case traces and declares the edited file, so only the tamper rule can reject it.
  const edit = (files, declare = true) => {
    const paths = Object.keys(files);
    return { work: { ...files, [`${F}plan.md`]: ['lib/sum.js', ...paths].join(' '), [`${F}evidence.md`]: evidence(row({ impl: ['lib/sum.js', ...paths].map((p) => `\`${p}\``).join(', ') }), declare ? `## Governance changes\n\n${paths.map((p) => `- \`${p}\`: reviewed separately`).join('\n')}\n` : '') } };
  };
  const swap = (p, a, b) => { assert.ok(real(p).includes(a), `${p} lacks ${a}`); return { [p]: real(p).replace(a, b) }; };
  await t.test('a declared harmless edit passes', (s) => passes(build(s, edit({ [GATE]: `${real(GATE)}# note\n` }))));
  for (const p of [GATE, SDD, '.github/sdd/check_change.py', '.github/CODEOWNERS']) {
    await t.test(`undeclared edit of ${p}`, (s) => rejects(build(s, edit({ [p]: `${real(p)}# note\n` }, false)), /Governance changes/));
  }
  for (const p of ['AGENTS.md', 'CLAUDE.md', '.claude/settings.json']) {
    await t.test(`undeclared edit of ${p}`, (s) => rejects(build(s, edit({ [p]: 'x\n' }, false)), /Governance changes/));
  }
  await t.test('undeclared change of npm scripts', (s) => rejects(build(s, edit({ 'package.json': JSON.stringify({ name: 'x', version: '1.0.0', scripts: { test: 'true' } }) }, false)), /Governance changes/));
  await t.test('undeclared test deletion', (s) => rejects(build(s, edit({ 'test/old.test.js': null }, false)), /Governance changes/));
  await t.test('gate deleted', (s) => rejects(build(s, edit({ [GATE]: null })), /sdd-gate/));
  await t.test('validator deleted', (s) => rejects(build(s, edit({ '.github/sdd/check_change.py': null })), /check_change/));
  await t.test('gate moved to the PR-controlled trigger', (s) => rejects(build(s, edit(swap(GATE, 'pull_request_target:', 'pull_request:'))), /sdd-gate/));
  await t.test('gate given write permission', (s) => rejects(build(s, edit(swap(GATE, 'contents: read', 'contents: write'))), /sdd-gate/));
  await t.test('gate ignoring failures', (s) => rejects(build(s, edit(swap(GATE, 'timeout-minutes:', 'continue-on-error: true\n    timeout-minutes:'))), /sdd-gate/));
  await t.test('gate made conditional', (s) => rejects(build(s, edit(swap(GATE, 'timeout-minutes:', 'if: false\n    timeout-minutes:'))), /sdd-gate/));
  await t.test('gate running PR code', (s) => rejects(build(s, edit(swap(GATE, 'set -euo pipefail', 'set -euo pipefail\n          npm test'))), /sdd-gate/));
  await t.test('change check without its validator', (s) => rejects(build(s, edit(swap(SDD, 'python3 -I', 'echo'))), /sdd-change/));
  await t.test('retarget trigger removed', (s) => rejects(build(s, edit(swap(SDD, ', edited', ''))), /sdd-change/));
  await t.test('retarget no longer refreshes CI results', (s) => rejects(build(s, edit(swap(VALIDATE, ', edited', ''))), /spectra-validate/));
  await t.test('test run removed from CI', (s) => rejects(build(s, edit(swap(VALIDATE, 'run: npm run verify', 'run: true'))), /spectra-validate/));
  await t.test('another workflow impersonating the check', (s) => rejects(build(s, edit({ '.github/workflows/fake.yml': 'jobs:\n  x:\n    name: INV-SDD-001\n' })), /fake\.yml/));
  await t.test('code owner pattern deleted', (s) => rejects(build(s, edit(swap('.github/CODEOWNERS', '/harness/ @GuiMiran\n', ''))), /CODEOWNERS must cover/));
  await t.test('code owner removed', (s) => rejects(build(s, edit(swap('.github/CODEOWNERS', '/.github/ @GuiMiran', '/.github/'))), /CODEOWNERS/));
});

test('CI evidence is bound to the commit, run and results', async (t) => {
  const baseline = build(t);
  const r = baseline;
  const good = (r) => ({
    run: { id: 7, run_attempt: 2, head_sha: r.head, event: 'pull_request', path: VALIDATE, status: 'completed', conclusion: 'success', html_url: 'https://example.test/7', repository: { full_name: 'o/r' } },
    jobs: { jobs: ['Verify Node contracts', 'Validate Spectra specs'].map((name) => ({ name, run_id: 7, run_attempt: 2, head_sha: r.head, status: 'completed', conclusion: 'success' })) },
    evidence: { schemaVersion: 1, headSha: r.head, runId: '7', runAttempt: '2', results: [{ file: 'test/sum.test.js', name: T1, status: 'pass' }] },
  });
  // The tested merge revision: a real commit whose parents are exactly (base, head).
  const mergeOf = (r, parents = [r.base, r.head]) => r.git('commit-tree', `${r.head}^{tree}`, ...parents.flatMap((p) => ['-p', p]), '-m', 'merge');
  const check = (change = () => {}, r = baseline) => {
    const d = good(r);
    d.evidence.mergeSha = mergeOf(r);
    change(d);
    const dir = fs.mkdtempSync(path.join(r.dir, 'in-'));
    for (const k of Object.keys(d)) if (d[k] !== undefined) fs.writeFileSync(path.join(dir, `${k}.json`), typeof d[k] === 'string' ? d[k] : JSON.stringify(d[k]));
    return run(r.dir, EVIDENCE, 'o/r', r.base, r.head, dir);
  };
  await t.test('real results are accepted and summarised', () => {
    const out = check();
    assert.equal(out.status, 0, out.stderr);
    const record = JSON.parse(out.stdout);
    assert.deepEqual([record.headSha, record.runId, record.runAttempt, record.verdict], [r.head, 7, 2, 'PASS']);
    assert.equal(record.trace[0].result, 'pass');
  });
  await t.test('incomplete required evidence never reports PASS', (s) => {
    const pending = build(s, { work: {
      [`${F}tasks.md`]: `${impl()[`${F}tasks.md`]}- [ ] T002 Await owner evidence\n`,
      [`${F}evidence.md`]: evidence([row(), row({
        task: 'T002', impl: '-', test: '-', ev: '-', res: 'PENDING: required independent review not recorded',
      })].join('\n')),
    } });
    const out = check(() => {}, pending);
    assert.equal(out.status, 0, out.stderr);
    const record = JSON.parse(out.stdout);
    assert.equal(record.verdict, 'PENDING');
    assert.equal(record.trace[1].result, 'pending');
  });
  const other = 'f'.repeat(40);
  const negative = {
    'missing artifact': [(d) => { d.evidence = undefined; }, /missing evidence\.json/],
    'malformed artifact': [(d) => { d.evidence = '{'; }, /malformed evidence\.json/],
    'wrong shape': [(d) => { d.evidence = []; }, /malformed|schema/],
    'unknown schema': [(d) => { d.evidence.schemaVersion = 2; }, /schema/],
    'no run': [(d) => { d.run = undefined; }, /missing run\.json/],
    'run of another commit': [(d) => { d.run.head_sha = other; }, /another commit/],
    'artifact reused from another commit': [(d) => { d.evidence.headSha = other; }, /another commit/],
    'artifact reused from another run': [(d) => { d.evidence.runId = '6'; }, /another run/],
    'artifact reused from another attempt': [(d) => { d.evidence.runAttempt = '1'; }, /another run/],
    'another workflow': [(d) => { d.run.path = '.github/workflows/fake.yml'; }, /workflow/],
    'another event': [(d) => { d.run.event = 'workflow_dispatch'; }, /workflow/],
    'another repository': [(d) => { d.run.repository.full_name = 'evil/r'; }, /repository/],
    'failed run': [(d) => { d.run.conclusion = 'failure'; }, /did not succeed/],
    'unfinished run': [(d) => { d.run.status = 'in_progress'; }, /did not succeed/],
    'missing required job': [(d) => { d.jobs.jobs.pop(); }, /Validate Spectra specs/],
    'skipped required job': [(d) => { d.jobs.jobs[0].conclusion = 'skipped'; }, /Verify Node contracts/],
    'no results': [(d) => { d.evidence.results = []; }, /no results/],
    'a failed test': [(d) => { d.evidence.results.push({ file: 'test/z.test.js', name: 'z', status: 'fail' }); }, /failed/],
    'traced test not executed': [(d) => { d.evidence.results[0].name = 'other'; }, /did not pass in CI/],
    'traced test skipped': [(d) => { d.evidence.results[0].status = 'skip'; }, /did not pass in CI/],
    'no tested merge recorded': [(d) => { delete d.evidence.mergeSha; }, /tested merge/],
    'tested merge is not a commit here': [(d) => { d.evidence.mergeSha = other; }, /tested merge/],
    'tested merge of another base (stale after retarget)': [(d) => { d.evidence.mergeSha = mergeOf(r, [r.git('rev-parse', `${r.head}~1`), r.head]); }, /tested merge/],
    'tested merge with swapped parents': [(d) => { d.evidence.mergeSha = mergeOf(r, [r.head, r.base]); }, /tested merge/],
    'tested merge without the head': [(d) => { d.evidence.mergeSha = mergeOf(r, [r.base]); }, /tested merge/],
  };
  for (const [name, [change, reason]] of Object.entries(negative)) {
    await t.test(name, () => {
      const out = check(change);
      assert.equal(out.status, 1, out.stdout);
      assert.match(out.stderr, /^INV-SDD-001: /, out.stderr);
      assert.match(out.stderr, reason);
    });
  }
});

test('the CI reporter records executed results and their provenance', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-rep-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dir, 'a.test.js'), "const t=require('node:test');t('ok',()=>{});t('bad',()=>{throw 1});t('later',{skip:true},()=>{});");
  const env = { ...process.env, HEAD_SHA: 'abc', GITHUB_SHA: 'def', GITHUB_RUN_ID: '7', GITHUB_RUN_ATTEMPT: '1' };
  delete env.NODE_TEST_CONTEXT;
  const reporter = pathToFileURL(path.join(ROOT, 'scripts/sdd-reporter.mjs')).href;
  const out = spawnSync(process.execPath, ['--test', `--test-reporter=${reporter}`, '--test-reporter-destination=stdout', 'a.test.js'], { cwd: dir, env, encoding: 'utf8' });
  const record = JSON.parse(out.stdout);
  assert.deepEqual([record.headSha, record.mergeSha, record.runId, record.runAttempt], ['abc', 'def', '7', '1']);
  const status = Object.fromEntries(record.results.map((x) => [`${x.file}::${x.name}`, x.status]));
  assert.deepEqual(status, { 'a.test.js::ok': 'pass', 'a.test.js::bad': 'fail', 'a.test.js::later': 'skip' });
});

test('the ruleset requires the real checks and an independent code-owner review', () => {
  const rules = Object.fromEntries(JSON.parse(real('.github/rulesets/main.json')).rules.map((x) => [x.type, x.parameters]));
  const contexts = rules.required_status_checks.required_status_checks.map((x) => x.context);
  for (const c of contexts) {
    assert.ok([SDD, GATE, VALIDATE].some((p) => new RegExp(`^    name: ${c}$`, 'm').test(real(p))), `no job named ${c}`);
  }
  assert.deepEqual(contexts.sort(), ['INV-SDD-001', 'INV-SDD-001 trusted', 'Validate Spectra specs', 'Verify Node contracts'].sort());
  assert.equal(rules.pull_request.require_code_owner_review, true);
  assert.equal(rules.pull_request.require_last_push_approval, true);
  assert.deepEqual(JSON.parse(real('.github/rulesets/main.json')).bypass_actors, []);
});
