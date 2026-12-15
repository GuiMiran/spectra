'use strict';

// Read-only SPECTRA-TRACE computation shared by `spectra trace` (which then
// persists the rendered layer) and the read-only MCP adapter (which never
// persists). Extracted verbatim from bin/spectra.js cmdTrace() in change 704;
// the CLI characterization test pins the observable behaviour.
// This module only reads files. It never writes, executes or reads the environment.

const fs = require('node:fs');
const path = require('node:path');
const { resolveSourceRoots, resolveTraceFile } = require('./source-roots');

const SPEC_LAYERS = Object.freeze([
  ['00', 'vision'],
  ['01', 'glossary'],
  ['02', 'stories'],
  ['03', 'business-rules'],
  ['04', 'invariants'],
  ['05', 'contracts'],
  ['06', 'policies'],
  ['07', 'events'],
  ['08', 'agents'],
  ['09', 'skills'],
  ['10', 'workflows'],
  ['11', 'acceptance-criteria'],
]);
const TRACE_LAYER = '12-trace.md';
const ACCEPTANCE_LAYER = '11-acceptance-criteria.md';

const ID_PATTERNS = Object.freeze({
  US: /\bUS-\d{3}\b/g,
  BR: /\bBR-\d{3}\b/g,
  INV: /\bINV-\d{3}\b/g,
  OP: /\bOP-\d{3}\b/g,
  POL: /\bPOL-\d{3}\b/g,
  EVT: /\bEVT-\d{3}\b/g,
  AG: /\bAG-\d{3}\b/g,
  SK: /\bSK-\d{3}\b/g,
  WF: /\bWF-\d{3}\b/g,
  AC: /\bAC-\d{3}\b/g,
});
const SOURCE_FILE = /\.(js|ts|jsx|tsx|py|rb|go|java|cs|php)$/;

function inferArtifactType(filePath) {
  if (/\/hooks\//.test(filePath) || /\buse[A-Z]/.test(path.basename(filePath))) return 'hook';
  if (/\/components\/|\.jsx$|\.tsx$/.test(filePath)) return 'component';
  if (/\/utils\/|\/helpers\//.test(filePath)) return 'util';
  if (/\/services\/|\/api\//.test(filePath)) return 'service';
  if (/\/config\//.test(filePath)) return 'config';
  if (/\.(test|spec)\.(js|ts|jsx|tsx)$/.test(filePath)) return 'test';
  return 'function';
}

// Previous persisted trace: iteration history, forward statuses and last metrics.
function readPreviousTrace(spectraDir) {
  const traceFile = path.join(spectraDir, TRACE_LAYER);
  let iterNum = 1;
  let prevIterRows = [];
  const prevFwdStatus = {};
  let prevMetrics = null;

  if (fs.existsSync(traceFile)) {
    const prev = fs.readFileSync(traceFile, 'utf8');
    // Only match actual Iteration Log rows (have a date as second column)
    const iterRows = prev.match(/\| iter-\d+ \| \d{4}-\d{2}-\d{2}[^\n]*/g) || [];
    prevIterRows = iterRows;
    // Use max iter number (not count) so re-runs don't skip numbers
    iterRows.forEach(row => {
      const m = row.match(/\| iter-(\d+)/);
      if (m) iterNum = Math.max(iterNum, parseInt(m[1]) + 1);
    });

    // Parse previous forward matrix statuses (to detect closed/regressions)
    (prev.match(/\| (?:US|BR|INV|OP|POL|EVT|AG|SK|WF|AC)-\d{3}[^\n]*/g) || []).forEach(row => {
      const cols = row.split('|').map(s => s.trim()).filter(Boolean);
      if (cols[0] && cols[4]) prevFwdStatus[cols[0]] = cols[4];
    });

    // Parse last iteration row for trend calculation
    if (iterRows.length > 0) {
      const cols = iterRows[iterRows.length - 1].split('|').map(s => s.trim()).filter(Boolean);
      // | iter-N | date | specs_impl | coverage | critical_gaps | major_gaps | orphans | note |
      if (cols.length >= 7) {
        const m = (cols[2] || '').match(/(\d+)\/(\d+)/);
        prevMetrics = {
          impl: m ? parseInt(m[1]) : null,
          coverage: parseFloat(cols[3]) || null,
          critical: parseInt(cols[4]) || null,
          major: parseInt(cols[5]) || null,
          orphans: parseInt(cols[6]) || null,
        };
      }
    }
  }

  return { traceFile, iterNum, iterLabel: `iter-${iterNum}`, prevIterRows, prevFwdStatus, prevMetrics };
}

// Spec IDs declared in layers 00-11 and AC linkage from layer 11.
function readSpecifications(spectraDir) {
  const specMap = {}; // id → { type, desc, layer, priority }

  SPEC_LAYERS.forEach(([num, slug]) => {
    const file = path.join(spectraDir, `${num}-${slug}.md`);
    if (!fs.existsSync(file)) return;
    const clean = fs.readFileSync(file, 'utf8')
      .replace(/<!--[\s\S]*?-->/g, '') // strip HTML comments (removes example ID hints)
      .replace(/```[\s\S]*?```/g, '')
      .replace(/`[^`]+`/g, '');
    Object.entries(ID_PATTERNS).forEach(([type, rx]) => {
      (clean.match(rx) || []).forEach(id => {
        if (!specMap[id]) {
          const line = clean.split('\n').find(l => l.includes(id)) || '';
          const desc = line.replace(/[|#*`]/g, '').replace(id, '').trim().slice(0, 50) || '—';
          const prio = line.includes('MUST') ? 'MUST' : line.includes('SHOULD') ? 'SHOULD' : 'COULD';
          specMap[id] = { type, desc, layer: `${num}-${slug}.md`, priority: prio };
        }
      });
    });
  });

  const specIds = Object.keys(specMap).sort();
  const traceableIds = specIds.filter(id => specMap[id].type !== 'AC');

  const acMap = {};
  const acFile = path.join(spectraDir, ACCEPTANCE_LAYER);
  if (fs.existsSync(acFile)) {
    const acClean = fs.readFileSync(acFile, 'utf8').replace(/```[\s\S]*?```/g, '');
    acClean.split('\n').forEach(line => {
      const acIds = line.match(/\bAC-\d{3}\b/g) || [];
      if (!acIds.length) return;
      Object.keys(ID_PATTERNS).filter(t => t !== 'AC').forEach(type => {
        (line.match(new RegExp(`\\b${type}-\\d{3}\\b`, 'g')) || []).forEach(sid => {
          if (!acMap[sid]) acMap[sid] = [];
          acIds.forEach(ac => { if (!acMap[sid].includes(ac)) acMap[sid].push(ac); });
        });
      });
    });
  }

  return {
    specMap,
    specIds,
    traceableIds,
    acMap,
    totalDefinitions: specIds.length,
    total: traceableIds.length,
  };
}

class ScanLimitError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ScanLimitError';
  }
}

// Optional scan budget (change 704, FR-016). The CLI passes none and keeps its
// historical unbounded behaviour; the MCP adapter always passes one.
function scanBudget(limits) {
  if (!limits) return null;
  const now = limits.now || Date.now;
  const started = now();
  const used = { entries: 0, files: 0, bytes: 0 };
  const fail = what => { throw new ScanLimitError(`Source scan exceeded the ${what}; narrow the source roots.`); };
  const clock = () => { if (now() - started > limits.deadlineMs) fail(`time limit (${limits.deadlineMs} ms)`); };
  return {
    entries(count) {
      used.entries += count;
      if (used.entries > limits.maxEntries) fail(`directory entry limit (${limits.maxEntries})`);
      clock();
    },
    file(size) {
      used.files += 1;
      if (used.files > limits.maxFiles) fail(`source file limit (${limits.maxFiles})`);
      if (size > limits.maxFileBytes) fail(`per-file byte limit (${limits.maxFileBytes})`);
      used.bytes += size;
      if (used.bytes > limits.maxTotalBytes) fail(`total byte limit (${limits.maxTotalBytes})`);
      clock();
    },
  };
}

// Reverse scan of `@spectra` declarations. Throws SourceRootsError on escapes
// and ScanLimitError when an optional budget is exceeded.
function scanSources(specs, { projectRoot, sourceRoots, limits }) {
  const budget = scanBudget(limits);
  const realProject = fs.realpathSync(projectRoot);
  const excludedDirs = new Set(sourceRoots.exclude);
  const scannedFiles = new Set();
  const traced = {}; // spec_id → [files]
  const orphans = []; // { file, id, type }

  function scanFile(full) {
    if (!SOURCE_FILE.test(path.basename(full))) return;
    const real = resolveTraceFile(realProject, full);
    if (!real) return;
    if (scannedFiles.has(real)) return; // overlapping roots never double-count a file
    scannedFiles.add(real);
    if (budget) budget.file(fs.statSync(real).size); // checked before the file is read
    const content = fs.readFileSync(real, 'utf8');
    (content.match(/@spectra\s+([\w:-]+)/g) || []).forEach(ref => {
      const id = ref.replace('@spectra', '').trim().toUpperCase();
      const relPath = path.relative(projectRoot, full).split(path.sep).join('/');
      if (specs.specMap[id]) {
        if (!traced[id]) traced[id] = [];
        traced[id].push(relPath);
      } else {
        orphans.push({ file: relPath, id, type: inferArtifactType(relPath) });
      }
    });
  }
  function scanDir(dir) {
    if (!fs.existsSync(dir)) return;
    if (fs.statSync(dir).isFile()) { scanFile(dir); return; }
    const items = fs.readdirSync(dir, { withFileTypes: true });
    if (budget) budget.entries(items.length);
    items.forEach(item => {
      const full = path.join(dir, item.name);
      if (item.isDirectory()) { if (!excludedDirs.has(item.name)) scanDir(full); return; }
      scanFile(full);
    });
  }

  sourceRoots.roots.forEach(root => scanDir(path.join(projectRoot, root)));
  return { traced, orphans };
}

// Gap classification, metrics and iteration comparison.
function summarizeTrace(specs, scan, previous) {
  const { specMap, specIds, traceableIds, acMap, total } = specs;
  const { traced, orphans } = scan;

  const artifactLinked = traceableIds.filter(id => traced[id]);
  const acceptanceLinked = traceableIds.filter(id => acMap[id]?.length);
  const evidenceReady = traceableIds.filter(id => traced[id] && acMap[id]?.length);
  const declaredTraceCoverage = total > 0 ? Math.round((artifactLinked.length / total) * 100) : 0;
  const coverage = total > 0 ? Math.round((evidenceReady.length / total) * 100) : 0;
  const isEvidenceReady = id => specMap[id]?.type !== 'AC' && !!traced[id] && !!acMap[id]?.length;

  function severity(id) {
    const spec = specMap[id];
    if (spec.type === 'AC' || isEvidenceReady(id)) return '—';
    if (spec.type === 'INV') return 'CRITICAL';
    if (spec.type === 'SK') return 'CRITICAL';
    if (spec.type === 'BR' && spec.priority === 'MUST') return 'MAJOR';
    if (spec.type === 'US' && spec.priority === 'MUST') return 'MAJOR';
    if (spec.type === 'WF') return 'MAJOR';
    return 'MINOR';
  }
  function status(id) {
    if (specMap[id].type === 'AC') return 'CRITERION';
    if (isEvidenceReady(id)) return 'EVIDENCE';
    if (traced[id]) return 'PARTIAL';
    return 'PENDING';
  }

  const criticalIds = traceableIds.filter(id => severity(id) === 'CRITICAL');
  const majorIds = traceableIds.filter(id => severity(id) === 'MAJOR');
  const minorIds = traceableIds.filter(id => severity(id) === 'MINOR');

  const closedItems = [];
  const regressions = [];
  specIds.forEach(id => {
    const prev = previous.prevFwdStatus[id] || '';
    if (!prev) return;
    if (specMap[id].type === 'AC') return;
    const nowImpl = isEvidenceReady(id);
    const wasPending = prev.includes('PENDING') || prev.includes('PARTIAL');
    const wasImpl = prev.includes('EVIDENCE') || (prev.includes('IMPL') && !prev.includes('PARTIAL'));
    if (wasPending && nowImpl) closedItems.push(id);
    if (wasImpl && !nowImpl) regressions.push(id);
  });

  return {
    artifactLinked,
    acceptanceLinked,
    evidenceReady,
    declaredTraceCoverage,
    coverage,
    criticalIds,
    majorIds,
    minorIds,
    closedItems,
    regressions,
    severity,
    status,
    isEvidenceReady,
  };
}

/**
 * Complete read-only trace model for a project. Nothing is persisted.
 * @param {{ projectRoot: string, cliRoots?: string[], today?: string }} options
 */
function computeTrace({ projectRoot, cliRoots = [], today = new Date().toISOString().split('T')[0], limits }) {
  const spectraDir = path.join(projectRoot, '.spectra');
  const previous = readPreviousTrace(spectraDir);
  const specs = readSpecifications(spectraDir);
  const sourceRoots = resolveSourceRoots({ projectRoot, spectraDir, cliRoots });
  const scan = scanSources(specs, { projectRoot, sourceRoots, limits });
  const summary = summarizeTrace(specs, scan, previous);
  return { today, spectraDir, previous, specs, sourceRoots, scan, summary };
}

module.exports = {
  ACCEPTANCE_LAYER,
  ID_PATTERNS,
  SPEC_LAYERS,
  ScanLimitError,
  TRACE_LAYER,
  computeTrace,
  inferArtifactType,
  readPreviousTrace,
  readSpecifications,
  scanSources,
  summarizeTrace,
};
