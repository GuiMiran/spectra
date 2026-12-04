'use strict';

// AGENT-001: this repository's own Claude Code setup stays wired to its contract.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const frontMatter = (text) => {
  const block = /^---\n([\s\S]*?)\n---/.exec(text);
  const field = (k) => (block ? new RegExp(`^${k}:\\s*(.+)$`, 'm').exec(block[1])?.[1].trim() : undefined);
  return { name: field('name'), description: field('description'), tools: (field('tools') || '').split(',').map((t) => t.trim()).filter(Boolean) };
};

test('CLAUDE.md imports AGENTS.md as the single entry point', () => {
  assert.match(read('CLAUDE.md'), /^@AGENTS\.md$/m);
});

test('the Stop hook runs the repository harness before an agent finishes', () => {
  const settings = JSON.parse(read('.claude/settings.json'));
  const commands = (settings.hooks?.Stop || []).flatMap((h) => h.hooks || []).map((h) => h.command || '');
  assert.ok(commands.some((c) => c.includes('scripts/verify-repository.js')), 'no Stop hook runs scripts/verify-repository.js');
});

test('repository sub-agents declare name, description and tools; the auditor cannot write', () => {
  const dir = path.join(ROOT, '.claude/agents');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md'));
  assert.ok(files.length >= 3, 'expected builder, auditor and adopter agents');
  for (const f of files) {
    const meta = frontMatter(fs.readFileSync(path.join(dir, f), 'utf8'));
    assert.ok(meta.name && meta.description && meta.tools.length, `${f}: missing name, description or tools`);
    assert.equal(meta.name, path.basename(f, '.md'), `${f}: name must match the file name`);
  }
  const auditor = frontMatter(read('.claude/agents/spectra-auditor.md'));
  for (const t of ['Edit', 'Write', 'NotebookEdit', 'MultiEdit']) assert.ok(!auditor.tools.includes(t), `auditor may not use ${t}`);
});

test('repository skills have front matter and their local links resolve', () => {
  const dir = path.join(ROOT, '.claude/skills');
  for (const name of fs.readdirSync(dir)) {
    const file = path.join(dir, name, 'SKILL.md');
    const text = fs.readFileSync(file, 'utf8');
    const meta = frontMatter(text);
    assert.equal(meta.name, name, `${name}: front-matter name must match its folder`);
    assert.ok(meta.description, `${name}: missing description`);
    for (const [, target] of text.matchAll(/\]\((?!https?:|#|mailto:)([^)\s#]+)/g)) {
      assert.ok(fs.existsSync(path.resolve(path.dirname(file), target)), `${name}: broken link ${target}`);
    }
  }
});
