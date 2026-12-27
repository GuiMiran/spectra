'use strict';

const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_ROOT = path.join(__dirname, '..');
const README_FILES = ['README.md', 'README.es.md'];

function exists(root, relativePath) {
  return fs.existsSync(path.join(root, relativePath));
}

function read(root, relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

function markdownLinks(root, relativePath) {
  const file = path.join(root, relativePath);
  const source = fs.readFileSync(file, 'utf8');
  return [...source.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)]
    .map(match => match[1].split('#')[0])
    .filter(target => target && !/^(https?:|mailto:)/.test(target))
    .map(target => path.relative(root, path.resolve(path.dirname(file), target)));
}

function isMigrated(english, spanish) {
  const englishReady = !/MCP server is a future integration/i.test(english)
    && (/spectra mcp/.test(english) || /mcp-server\.md/.test(english) || /guides\/mcp-server\.md/.test(english));
  const spanishReady = !/@spectra-framework\/mcp-server/.test(spanish);
  return englishReady && spanishReady;
}

function collectDrift(english, spanish) {
  const drift = [];
  if (/MCP server is a future integration/i.test(english)) {
    drift.push('README.md still describes the MCP server as a future integration.');
  }
  if (!/spectra mcp/.test(english) && !/mcp-server\.md/.test(english) && !/guides\/mcp-server\.md/.test(english)) {
    drift.push('README.md does not mention the local read-only spectra mcp server.');
  }
  if (/@spectra-framework\/mcp-server/.test(spanish)) {
    drift.push('README.es.md still advertises the unpublished @spectra-framework/mcp-server package.');
  }
  return drift;
}

function auditReadme(root = DEFAULT_ROOT, options = {}) {
  const strict = Boolean(options.strict);
  const failures = [];
  const advisories = [];

  for (const relativePath of README_FILES) {
    if (!exists(root, relativePath)) failures.push(`${relativePath} is missing.`);
  }
  if (failures.length > 0) {
    return { name: 'readme-audit', ok: false, migrated: false, failures, advisories };
  }

  const english = read(root, 'README.md');
  const spanish = read(root, 'README.es.md');

  if (!/^# SPECTRA$/m.test(english)) failures.push('README.md must keep the SPECTRA title.');
  if (!english.includes('AGENTS.md')) failures.push('README.md must link or name AGENTS.md.');
  if (!/harness/i.test(english)) failures.push('README.md must mention the repository harness.');
  if (!english.includes('.spectra/')) failures.push('README.md must mention the .spectra/ consumer layout.');
  if (!/^# SPECTRA$/m.test(spanish)) failures.push('README.es.md must keep the SPECTRA title.');

  for (const relativePath of README_FILES) {
    for (const target of markdownLinks(root, relativePath)) {
      if (!exists(root, target)) failures.push(`${relativePath} links to missing local path: ${target}.`);
    }
  }

  const migrated = isMigrated(english, spanish);
  const drift = collectDrift(english, spanish);
  if (drift.length > 0) {
    if (strict || migrated) failures.push(...drift);
    else advisories.push(...drift);
  }

  return {
    name: 'readme-audit',
    ok: failures.length === 0,
    migrated,
    failures,
    advisories,
  };
}

if (require.main === module) {
  const report = auditReadme(DEFAULT_ROOT, { strict: process.argv.includes('--strict') });
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  if (!report.ok) process.exitCode = 1;
}

module.exports = { auditReadme };
