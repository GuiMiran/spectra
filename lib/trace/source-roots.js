'use strict';

// Resolves which directories `spectra trace` scans for `@spectra` declarations.
// Precedence: repeated `--src <dir>` > `.spectra/trace.config.json` > built-in
// defaults. With neither flag nor config the behaviour is unchanged.
// Roots are confined to the project directory (no `..`, no absolute paths, no
// symlink escapes) because trace output must stay a description of this project.

const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_SOURCE_ROOTS = Object.freeze(['src', 'lib', 'app', 'components', 'pages', 'api', 'services']);
const CONFIG_FILE = 'trace.config.json';
const MAX_ROOTS = 64;

class SourceRootsError extends Error {
  constructor(message) {
    super(message);
    this.name = 'SourceRootsError';
  }
}

function readTraceConfig(spectraDir) {
  const file = path.join(spectraDir, CONFIG_FILE);
  if (!fs.existsSync(file)) return null;
  let config;
  try {
    config = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    throw new SourceRootsError(`.spectra/${CONFIG_FILE} is not valid JSON: ${error.message}`);
  }
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    throw new SourceRootsError(`.spectra/${CONFIG_FILE} must be a JSON object.`);
  }
  if (config.schemaVersion !== 1) {
    throw new SourceRootsError(`.spectra/${CONFIG_FILE} must declare schemaVersion 1.`);
  }
  const allowed = new Set(['schemaVersion', 'sourceRoots', 'exclude']);
  const unknown = Object.keys(config).filter(key => !allowed.has(key));
  if (unknown.length) throw new SourceRootsError(`.spectra/${CONFIG_FILE} has unknown fields: ${unknown.join(', ')}.`);
  for (const field of ['sourceRoots', 'exclude']) {
    if (config[field] === undefined) continue;
    if (!Array.isArray(config[field]) || config[field].some(value => typeof value !== 'string' || value.trim() === '')) {
      throw new SourceRootsError(`.spectra/${CONFIG_FILE} field ${field} must be an array of non-empty strings.`);
    }
  }
  if (config.sourceRoots !== undefined && config.sourceRoots.length === 0) {
    throw new SourceRootsError(`.spectra/${CONFIG_FILE} sourceRoots must not be empty; remove the field to use the defaults.`);
  }
  return config;
}

function isWithin(projectRoot, target) {
  const relative = path.relative(projectRoot, target);
  return relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

function resolveTraceFile(realProject, file) {
  if (!fs.existsSync(file)) return null;
  const real = fs.realpathSync(file);
  if (!isWithin(realProject, real)) {
    throw new SourceRootsError(`Source file resolves outside the project through a link: ${path.relative(realProject, file)}`);
  }
  return fs.statSync(real).isFile() ? real : null;
}

function confine(projectRoot, root, origin) {
  if (path.isAbsolute(root)) throw new SourceRootsError(`${origin}: source root must be relative to the project: ${root}`);
  const normalized = path.normalize(root).replace(/[\\/]+$/, '');
  if (normalized === '..' || normalized.startsWith(`..${path.sep}`)) {
    throw new SourceRootsError(`${origin}: source root escapes the project: ${root}`);
  }
  const absolute = path.resolve(projectRoot, normalized);
  if (fs.existsSync(absolute)) {
    const real = fs.realpathSync(absolute);
    const realProject = fs.realpathSync(projectRoot);
    if (!isWithin(realProject, real)) {
      throw new SourceRootsError(`${origin}: source root resolves outside the project through a link: ${root}`);
    }
  }
  return normalized === '' ? '.' : normalized.split(path.sep).join('/');
}

/**
 * @param {{ projectRoot: string, spectraDir: string, cliRoots?: string[] }} options
 * @returns {{ roots: string[], exclude: string[], origin: 'cli'|'config'|'default', missing: string[] }}
 */
function resolveSourceRoots({ projectRoot, spectraDir, cliRoots = [] }) {
  const config = readTraceConfig(spectraDir);
  let origin = 'default';
  let requested = DEFAULT_SOURCE_ROOTS;
  if (cliRoots.length) {
    origin = 'cli';
    requested = cliRoots;
  } else if (config?.sourceRoots) {
    origin = 'config';
    requested = config.sourceRoots;
  }
  if (requested.length > MAX_ROOTS) throw new SourceRootsError(`At most ${MAX_ROOTS} source roots are supported.`);
  const label = origin === 'cli' ? '--src' : origin === 'config' ? `.spectra/${CONFIG_FILE}` : 'defaults';
  const roots = [...new Set(requested.map(root => confine(projectRoot, root, label)))];
  const exclude = [...new Set(config?.exclude ?? [])];
  for (const name of exclude) {
    if (name.includes('/') || name.includes('\\')) {
      throw new SourceRootsError(`.spectra/${CONFIG_FILE} exclude entries are directory names, not paths: ${name}`);
    }
  }
  const missing = origin === 'default' ? [] : roots.filter(root => !fs.existsSync(path.join(projectRoot, root)));
  return { roots, exclude, origin, missing };
}

module.exports = { DEFAULT_SOURCE_ROOTS, CONFIG_FILE, SourceRootsError, readTraceConfig, resolveSourceRoots, resolveTraceFile };
