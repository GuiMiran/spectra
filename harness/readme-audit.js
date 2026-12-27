'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { projectMarkdown } = require('./readme-markdown');

const DEFAULT_ROOT = path.join(__dirname, '..');
const README_FILES = ['README.md', 'README.es.md'];

function exists(root, relativePath) {
  return fs.existsSync(path.join(root, relativePath));
}

function read(root, relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

function markdownLinks(root, relativePath, projection) {
  const file = path.join(root, relativePath);
  return projection.destinations
    .map(target => target.split('#')[0])
    .filter(target => target && !/^(https?:|mailto:)/i.test(target))
    .map(target => {
      // The parser normalizes link URLs. Decode file paths for local checks;
      // malformed percent encodings remain literal and fail if absent.
      try { return decodeURIComponent(target); } catch { return target; }
    })
    .map(target => path.relative(root, path.resolve(path.dirname(file), target)));
}

function hasMcpReference(projection) {
  return projection.blocks.some(({ reference }) =>
    /\bspectra(?:\.js)?[ \t]+mcp\b/i.test(reference) || /\bmcp-server\.md\b/i.test(reference)
  );
}

function collectDrift(english, spanish) {
  const drift = [];
  const englishFuture = /\bMCP\s+server\s+is\s+a\s+future\s+integration\b/i;
  const spanishFuture = /(?:integraci[oó]n\s+futura|futura\s+integraci[oó]n|pr[oó]ximamente|pendiente\s+de\s+implementaci[oó]n|todav[ií]a\s+no\s+(?:est[aá]\s+disponible|existe))/i;
  // Conservative block-scoped lint, not natural-language inference.
  // Analyze visible Markdown text/code, not raw comment delimiters.
  const spanishStale = spanish.blocks.some(({ diagnostic }) =>
    /\bMCP\b/i.test(diagnostic) && (spanishFuture.test(diagnostic) || englishFuture.test(diagnostic))
  );
  if (english.blocks.some(({ diagnostic }) => englishFuture.test(diagnostic))) {
    drift.push('README.md still describes the MCP server as a future integration.');
  }
  if (!hasMcpReference(english)) {
    drift.push('README.md does not mention the local read-only spectra mcp server.');
  }
  if (!hasMcpReference(spanish)) {
    drift.push('README.es.md does not mention the local read-only spectra mcp server or its guide.');
  }
  if (spanishStale) {
    drift.push('README.es.md still describes MCP as a future integration.');
  }
  if (spanish.blocks.some(({ diagnostic }) => /@spectra-framework\/mcp-server/.test(diagnostic))) {
    drift.push('README.es.md still advertises the unpublished @spectra-framework/mcp-server package.');
  }
  return drift;
}

function auditReadme(root = DEFAULT_ROOT, options = {}) {
  const strict = options.strict !== false;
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

  const projections = { 'README.md': projectMarkdown(english), 'README.es.md': projectMarkdown(spanish) };
  for (const relativePath of README_FILES) {
    for (const target of markdownLinks(root, relativePath, projections[relativePath])) {
      if (!exists(root, target)) failures.push(`${relativePath} links to missing local path: ${target}.`);
    }
  }

  const drift = collectDrift(projections['README.md'], projections['README.es.md']);
  const migrated = drift.length === 0;
  if (drift.length > 0) {
    if (strict) failures.push(...drift);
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
  const report = auditReadme(DEFAULT_ROOT, { strict: true });
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  if (!report.ok) process.exitCode = 1;
}

module.exports = { auditReadme };
