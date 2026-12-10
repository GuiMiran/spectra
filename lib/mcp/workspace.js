'use strict';

// Workspace containment for the read-only MCP adapter (ADR-0027).
// Every file the adapter reads must resolve, after symlinks, inside the
// configured root. This module only reads metadata and file contents.

const fs = require('node:fs');
const path = require('node:path');
const { SPEC_LAYERS, TRACE_LAYER } = require('../trace/compute');
const { CONFIG_FILE } = require('../trace/source-roots');

const DEFAULT_EVIDENCE = '.spectra/evidence.json';
const LIMITS = Object.freeze({
  pathLength: 1024,
  evidenceEntries: 32,
  layerBytes: 4 * 1024 * 1024,
  evidenceBytes: 1024 * 1024,
});

class WorkspaceError extends Error {
  constructor(message) {
    super(message);
    this.name = 'WorkspaceError';
  }
}

function isWithin(realRoot, target) {
  const relative = path.relative(realRoot, target);
  return relative === '' || (relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative));
}

/**
 * @param {string} rootOption workspace root
 * @param {{ evidence?: string[] }} [options] operator-authorized evidence files (root-relative);
 *   an explicit list replaces the default `.spectra/evidence.json`.
 */
function createWorkspace(rootOption, options = {}) {
  if (typeof rootOption !== 'string' || rootOption.trim() === '') {
    throw new WorkspaceError('A workspace root is required: spectra mcp --root <dir>.');
  }
  if (rootOption.includes('\0')) throw new WorkspaceError('Workspace root contains a NUL byte.');
  const requested = path.resolve(rootOption);
  if (!fs.existsSync(requested) || !fs.statSync(requested).isDirectory()) {
    throw new WorkspaceError('Workspace root must be an existing directory.');
  }
  const realRoot = fs.realpathSync(requested);

  // Lexical validation of a relative path; returns its absolute location without touching the disk.
  function lexical(relativePath, label) {
    if (typeof relativePath !== 'string' || relativePath.length === 0) {
      throw new WorkspaceError(`${label} must be a non-empty relative path.`);
    }
    if (relativePath.length > LIMITS.pathLength) throw new WorkspaceError(`${label} exceeds ${LIMITS.pathLength} characters.`);
    if (relativePath.includes('\0')) throw new WorkspaceError(`${label} contains a NUL byte.`);
    if (path.isAbsolute(relativePath) || path.win32.isAbsolute(relativePath)) {
      throw new WorkspaceError(`${label} must be relative to the workspace root.`);
    }
    if (relativePath.split(/[\\/]+/).includes('..')) {
      throw new WorkspaceError(`${label} must not contain '..' segments.`);
    }
    const absolute = path.join(realRoot, path.normalize(relativePath));
    if (!isWithin(realRoot, absolute)) throw new WorkspaceError(`${label} escapes the workspace root.`);
    return absolute;
  }

  // Validate a caller-supplied relative path and return its absolute location.
  function resolveInside(relativePath, label = 'path') {
    return checkReal(lexical(relativePath, label), label);
  }

  // Existing entries must resolve inside the root; absent entries are reported as absent.
  function checkReal(absolute, label) {
    let real;
    try {
      real = fs.realpathSync(absolute);
    } catch {
      // Absent or dangling: nothing is read from it.
      return { absolute, exists: false, relative: path.relative(realRoot, absolute) || '.' };
    }
    if (!isWithin(realRoot, real)) throw new WorkspaceError(`${label} resolves outside the workspace root.`);
    return { absolute, real, exists: true, relative: path.relative(realRoot, absolute) || '.' };
  }

  // Evidence files are fixed by the operator at startup, never chosen by a tool caller.
  const requestedEvidence = options.evidence && options.evidence.length ? options.evidence : [DEFAULT_EVIDENCE];
  if (requestedEvidence.length > LIMITS.evidenceEntries) {
    throw new WorkspaceError(`At most ${LIMITS.evidenceEntries} evidence files may be authorized.`);
  }
  // Lexical at startup; containment after symlinks is checked again at every use.
  const authorizedEvidence = new Set(requestedEvidence.map(entry => path.relative(realRoot, lexical(entry, 'Evidence path'))));

  function authorizeEvidence(relativePath) {
    const absolute = lexical(relativePath, 'Evidence path');
    if (!authorizedEvidence.has(path.relative(realRoot, absolute))) {
      throw new WorkspaceError('Evidence path is not an authorized evidence file; the operator configures them with --evidence at startup.');
    }
    return checkReal(absolute, 'Evidence path');
  }

  function requireRegularFile(entry, label, maxBytes) {
    const stat = fs.statSync(entry.real);
    if (!stat.isFile()) throw new WorkspaceError(`${label} is not a regular file.`);
    if (stat.size > maxBytes) throw new WorkspaceError(`${label} exceeds ${maxBytes} bytes.`);
  }

  // Preflight every file the shared trace/verify code reads under .spectra/.
  function preflightSpectra() {
    const dir = checkReal(path.join(realRoot, '.spectra'), '.spectra');
    if (!dir.exists || !fs.statSync(dir.real).isDirectory()) {
      throw new WorkspaceError('No .spectra/ directory found in the workspace root.');
    }
    const names = [...SPEC_LAYERS.map(([num, slug]) => `${num}-${slug}.md`), TRACE_LAYER, CONFIG_FILE];
    for (const name of names) {
      const label = `.spectra/${name}`;
      const entry = checkReal(path.join(realRoot, '.spectra', name), label);
      if (entry.exists) requireRegularFile(entry, label, LIMITS.layerBytes);
    }
    return path.join(realRoot, '.spectra');
  }

  function preflightEvidence(relativePath) {
    const entry = authorizeEvidence(relativePath);
    if (entry.exists) requireRegularFile(entry, 'Evidence path', LIMITS.evidenceBytes);
    return entry;
  }

  function toRelative(absolute) {
    if (typeof absolute !== 'string') return absolute;
    const relative = path.relative(realRoot, absolute);
    return isWithin(realRoot, absolute) ? (relative || '.') : '<outside-root>';
  }

  return {
    root: realRoot,
    authorizedEvidence: [...authorizedEvidence],
    defaultEvidence: DEFAULT_EVIDENCE, // used when a tool omits `path`; must itself be authorized
    resolveInside,
    preflightSpectra,
    preflightEvidence,
    toRelative,
  };
}

module.exports = { DEFAULT_EVIDENCE, LIMITS, WorkspaceError, createWorkspace };
