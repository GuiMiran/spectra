'use strict';

const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_ROOT = path.join(__dirname, '..');

function read(root, relativePath) {
  const file = path.join(root, relativePath);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
}

function exists(root, relativePath) {
  return fs.existsSync(path.join(root, relativePath));
}

function requireText(failures, source, needle, message) {
  if (!source.includes(needle)) failures.push(message);
}

function codeownersEntries(text) {
  return text.split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line && !line.startsWith('#'))
    .map(line => line.split(/\s+/)[0]);
}

function deadTopLevelFiles(root, patterns) {
  return patterns.filter(pattern => {
    const normalized = pattern.replace(/^\//, '');
    if (!normalized || normalized.includes('/') || /[*?\[]/.test(normalized)) return false;
    return !exists(root, normalized);
  });
}

function auditAgentInstructions(root = DEFAULT_ROOT) {
  const failures = [];
  const agents = read(root, 'AGENTS.md');
  const claude = read(root, 'CLAUDE.md');
  const contributing = read(root, 'CONTRIBUTING.md');
  const owners = read(root, '.github/CODEOWNERS');
  const chatAgent = read(root, 'agents/spectra.chatAgent');

  if (!agents) failures.push('AGENTS.md is missing.');
  requireText(failures, agents, 'lib/mcp/', 'AGENTS.md must route the read-only MCP server through lib/mcp/.');
  requireText(failures, agents, 'scripts/apm-registry.js', 'AGENTS.md must route APM through scripts/apm-registry.js.');
  requireText(failures, agents, 'docs/agents/', 'AGENTS.md must route Agent Farm through docs/agents/.');
  requireText(failures, agents, 'INV-SDD-001', 'AGENTS.md must keep the INV-SDD-001 checklist.');
  requireText(failures, agents, 'check_change.py', 'AGENTS.md must name check_change.py in the INV-SDD-001 checklist.');
  requireText(failures, agents, 'evidence.md', 'AGENTS.md must name evidence.md in the INV-SDD-001 checklist.');
  requireText(failures, agents, 'npm run verify', 'AGENTS.md must name npm run verify.');
  requireText(failures, agents, 'NOT_TESTED', 'AGENTS.md must keep fail-closed NOT_TESTED wording.');

  if (!/^@AGENTS\.md$/m.test(claude)) failures.push('CLAUDE.md must import @AGENTS.md.');

  if (!contributing) failures.push('CONTRIBUTING.md is missing.');
  if (!contributing.includes('AGENTS.md') || !contributing.includes('INV-SDD-001')) {
    failures.push('CONTRIBUTING.md must reference AGENTS.md and INV-SDD-001.');
  }
  if (/Run spectra-validate\.yml/i.test(contributing)) {
    failures.push('CONTRIBUTING.md must not instruct agents to Run spectra-validate.yml.');
  }

  const patterns = codeownersEntries(owners);
  for (const needed of ['/lib/mcp/', '/lib/trace/', '/docs/agents/']) {
    if (!patterns.includes(needed)) failures.push(`.github/CODEOWNERS must cover ${needed}.`);
  }
  for (const dead of deadTopLevelFiles(root, patterns)) {
    failures.push(`.github/CODEOWNERS lists missing top-level file: ${dead}.`);
  }

  if (!chatAgent) failures.push('agents/spectra.chatAgent is missing.');
  if (!chatAgent.includes('.spectra/')) {
    failures.push('agents/spectra.chatAgent must reference .spectra/.');
  }
  if (chatAgent.includes('specs/00-index.md')) {
    failures.push('agents/spectra.chatAgent must not reference stale specs/00-index.md.');
  }

  return {
    name: 'agent-instructions-audit',
    ok: failures.length === 0,
    failures,
    advisories: [],
  };
}

if (require.main === module) {
  const report = auditAgentInstructions();
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  if (!report.ok) process.exitCode = 1;
}

module.exports = { auditAgentInstructions };
