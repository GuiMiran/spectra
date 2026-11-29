#!/usr/bin/env node

'use strict';

const fs   = require('fs');
const path = require('path');

// ── ANSI helpers ──────────────────────────────────────────────────────────────
const R  = '\x1b[0m';
const B  = '\x1b[1m';
const CY = '\x1b[36m';
const WH = '\x1b[97m';
const YL = '\x1b[33m';
const GR = '\x1b[32m';
const MG = '\x1b[35m';
const DM = '\x1b[90m';
const RD = '\x1b[31m';

const bd = (col, t) => `${B}${col}${t}${R}`;
const c  = (col, t) => `${col}${t}${R}`;
const p  = (l = '') => process.stdout.write(l + '\n');

// ── SHARED LAYER DEFINITIONS ─────────────────────────────────────────────────
const LAYERS = [
  ['00', 'vision',              'Vision & Context'],
  ['01', 'glossary',            'Domain Glossary'],
  ['02', 'stories',             'User Stories'],
  ['03', 'business-rules',      'Business Rules'],
  ['04', 'invariants',          'Invariants'],
  ['05', 'contracts',           'Operation Contracts'],
  ['06', 'policies',            'Decision Policies'],
  ['07', 'events',              'Domain Events'],
  ['08', 'agents',              'Agents'],
  ['09', 'skills',              'Skills'],
  ['10', 'workflows',           'Workflows'],
  ['11', 'acceptance-criteria', 'Acceptance Criteria'],
  ['12', 'trace',               'SPECTRA-TRACE'],
];

const ID_PATTERNS = {
  US:  /\bUS-\d{3}\b/g,
  BR:  /\bBR-\d{3}\b/g,
  INV: /\bINV-\d{3}\b/g,
  OP:  /\bOP-\d{3}\b/g,
  POL: /\bPOL-\d{3}\b/g,
  EVT: /\bEVT-\d{3}\b/g,
  AG:  /\bAG-\d{3}\b/g,
  SK:  /\bSK-\d{3}\b/g,
  WF:  /\bWF-\d{3}\b/g,
  AC:  /\bAC-\d{3}\b/g,
};

// ── SPECTRA-INIT ──────────────────────────────────────────────────────────────
function cmdInit() {
  p();
  p(bd(CY, '  Initializing Spectra...'));
  p();

  const spectraDir = path.join(process.cwd(), '.spectra');

  if (fs.existsSync(spectraDir)) {
    p(c(YL, '  ⚠  .spectra/ already exists in this directory.'));
    p(c(DM, '     Remove it first if you want to re-initialize.'));
    p();
    process.exit(1);
  }

  fs.mkdirSync(spectraDir, { recursive: true });


  LAYERS.forEach(([num, slug, name]) => {
    const file = path.join(spectraDir, `${num}-${slug}.md`);
    const content = num === '12' ? generateTrace() : generateLayer(num, name);
    fs.writeFileSync(file, content);
    p(`  ${c(DM, num + ' ·')} ${num === '12' ? bd(MG, name) : c(WH, name)}`);
  });

  // Copy SPECTRA-PROMPT.md if bundled with the package
  const promptSrc  = path.join(__dirname, '..', 'SPECTRA-PROMPT.md');
  const promptDest = path.join(process.cwd(), 'SPECTRA-PROMPT.md');
  if (fs.existsSync(promptSrc) && !fs.existsSync(promptDest)) {
    fs.copyFileSync(promptSrc, promptDest);
  }

  // Create .instructions.md so AI agents pick up Spectra automatically
  const instrDest = path.join(process.cwd(), '.instructions.md');
  if (!fs.existsSync(instrDest)) {
    fs.writeFileSync(instrDest,
      `# Project Instructions\n\n` +
      `## Spectra Framework\n\n` +
      `This project uses **Spectra** for domain specification.\n\n` +
      `### AI Agent Instructions\n\n` +
      `1. Read relevant layers from \`.spectra/\` before making any changes\n` +
      `2. Never violate invariants defined in \`04-invariants.md\`\n` +
      `3. Apply business rules from \`03-business-rules.md\`\n` +
      `4. Use only canonical terms from \`01-glossary.md\`\n` +
      `5. Update \`12-trace.md\` (SPECTRA-TRACE) at the end of every iteration\n\n` +
      `> Specs are the source of truth. Code is the derivative.\n`
    );
  }

  p();
  p(c(GR, '  ✔  .spectra/ created with 13 layers'));
  p(c(GR, '  ✔  SPECTRA-PROMPT.md ready'));
  p(c(GR, '  ✔  .instructions.md created for AI agents'));
  p();
  p(bd(YL, '  Next steps'));
  p();
  p(`  ${c(DM, '1.')} Open ${bd(WH, 'SPECTRA-PROMPT.md')} and fill in your domain`);
  p(`  ${c(DM, '2.')} Send it to ${bd(WH, 'Claude, GPT-4, or Gemini')} to generate the 13 layers`);
  p(`  ${c(DM, '3.')} Drop the specs into ${bd(WH, '.spectra/')} — your agent reads them automatically`);
  p(`  ${c(DM, '4.')} Build. The agent now knows your domain.`);
  p();
  p(c(DM, '  Docs: https://github.com/GuiMiran/spectra'));
  p();
}

// ── SPECTRA-VALIDATE ──────────────────────────────────────────────────────────
function cmdValidate() {
  const spectraDir = path.join(process.cwd(), '.spectra');

  p();
  p(bd(YL, '  SPECTRA VALIDATE'));
  p();

  if (!fs.existsSync(spectraDir)) {
    p(c(YL, '  ⚠  No .spectra/ directory found.'));
    p(c(DM, '     Run: spectra init'));
    p();
    process.exit(1);
  }

  const HOME_LAYER = {
    US:  '02-stories.md',
    BR:  '03-business-rules.md',
    INV: '04-invariants.md',
    OP:  '05-contracts.md',
    POL: '06-policies.md',
    EVT: '07-events.md',
    AG:  '08-agents.md',
    SK:  '09-skills.md',
    WF:  '10-workflows.md',
    AC:  '11-acceptance-criteria.md',
  };

  const STUB_MARKERS = ['To be completed', 'Add your domain', '_Add your', '**Status**: Pending', '<!-- Add your '];
  const isStub = c => STUB_MARKERS.some(m => c.includes(m));

  const errors   = [];
  const warnings = [];

  // 1 — layer presence
  LAYERS.forEach(([num, slug, name]) => {
    if (!fs.existsSync(path.join(spectraDir, `${num}-${slug}.md`)))
      errors.push(`Missing layer: ${num}-${slug}.md  (${name})`);
  });

  // 2 — collect IDs per file; check stubs + duplicates in home layers
  const idsByFile = {};   // filename → Set<id>
  const defined   = {};   // id → home filename

  LAYERS.slice(0, 12).forEach(([num, slug]) => {
    const filename = `${num}-${slug}.md`;
    const file     = path.join(spectraDir, filename);
    if (!fs.existsSync(file)) return;

    const raw   = fs.readFileSync(file, 'utf8');
    const clean = raw.replace(/<!--[\s\S]*?-->/g, '').replace(/```[\s\S]*?```/g, '').replace(/`[^`]+`/g, '');

    if (isStub(raw)) warnings.push(`${filename} — stub content, fill this layer`);

    idsByFile[filename] = new Set();
    const homeType = Object.entries(HOME_LAYER).find(([, v]) => v === filename)?.[0];
    const countInHome = {};

    Object.entries(ID_PATTERNS).forEach(([type, rx]) => {
      const matches = clean.match(new RegExp(rx.source, 'g')) || [];
      matches.forEach(id => {
        idsByFile[filename].add(id);
        if (HOME_LAYER[type] === filename) {
          if (!defined[id]) defined[id] = filename;
          if (homeType === type) countInHome[id] = (countInHome[id] || 0) + 1;
        }
      });
    });

    Object.entries(countInHome).forEach(([id, n]) => {
      if (n > 1) errors.push(`Duplicate: ${id} appears ${n} times in ${filename}`);
    });
  });

  // 3 — cross-reference integrity
  LAYERS.slice(0, 12).forEach(([num, slug]) => {
    const filename = `${num}-${slug}.md`;
    if (!idsByFile[filename]) return;
    idsByFile[filename].forEach(id => {
      const type     = id.match(/^([A-Z]+)-/)?.[1];
      const homeFile = HOME_LAYER[type];
      if (!homeFile || homeFile === filename) return;
      if (!defined[id])
        errors.push(`Cross-ref: ${id} used in ${filename} but not defined in ${homeFile}`);
    });
  });

  // ── print ──────────────────────────────────────────────────────────────────
  p(c(DM, '  ─────────────────────────────────────────────────────────────'));
  p(`  ${c(DM, 'Checks')} · layer presence · ID uniqueness · cross-reference integrity · stub content`);
  p(c(DM, '  ─────────────────────────────────────────────────────────────'));
  p();

  if (!errors.length && !warnings.length) {
    p(c(GR, '  ✔  All checks passed — specs are valid'));
    p();
    return;
  }

  if (errors.length) {
    p(bd(RD, `  ❌ Errors (${errors.length})`));
    p();
    errors.forEach((msg, i) => p(`  ${c(RD, String(i + 1).padStart(2) + '.')} ${msg}`));
    p();
  }

  if (warnings.length) {
    p(bd(YL, `  ⚠  Warnings (${warnings.length})`));
    p();
    warnings.forEach((msg, i) => p(`  ${c(YL, String(i + 1).padStart(2) + '.')} ${msg}`));
    p();
  }

  p(c(DM, '  ─────────────────────────────────────────────────────────────'));
  p(errors.length
    ? c(RD, '  Fix errors before running spectra trace or publishing.')
    : c(YL, '  Warnings found — specs work but may need more content.')
  );
  p();

  if (errors.length) process.exit(1);
}

// ── SPECTRA-STATUS ────────────────────────────────────────────────────────────
function cmdStatus() {
  const spectraDir = path.join(process.cwd(), '.spectra');

  p();
  p(bd(CY, '  SPECTRA STATUS'));
  p();

  if (!fs.existsSync(spectraDir)) {
    p(c(YL, '  ⚠  No .spectra/ directory found.'));
    p(c(DM, '     Run: spectra init'));
    p();
    process.exit(1);
  }

  const STUB_MARKERS = ['To be completed', 'Add your domain', '_Add your', '**Status**: Pending', '<!-- Add your '];
  const isStub = (content) => STUB_MARKERS.some(m => content.includes(m));

  const uniqueSpecIds = new Set();
  let filledSpecLayers = 0;
  let traceReady = false;

  p(c(DM, '  ─────────────────────────────────────────────────────────────'));
  p(`  ${'Layer'.padEnd(28)} ${'IDs'.padEnd(6)} Status`);
  p(c(DM, '  ─────────────────────────────────────────────────────────────'));

  LAYERS.forEach(([num, slug, name]) => {
    const file = path.join(spectraDir, `${num}-${slug}.md`);
    if (!fs.existsSync(file)) {
      p(`  ${c(DM, num + ' ·')} ${name.padEnd(25)} ${c(RD, '——    ❌ missing')}`);
      return;
    }
    const content = fs.readFileSync(file, 'utf8');
    const stub = isStub(content);

    // Count definitions, not examples included in authoring hints.
    const clean = content
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/```[\s\S]*?```/g, '')
      .replace(/`[^`]+`/g, '');
    const layerIds = new Set();
    Object.values(ID_PATTERNS).forEach(rx => {
      (clean.match(rx) || []).forEach(id => layerIds.add(id));
    });
    const ids = layerIds.size;
    if (num !== '12') layerIds.forEach(id => uniqueSpecIds.add(id));
    if (!stub) {
      if (num === '12') traceReady = true;
      else filledSpecLayers++;
    }

    const isTrace = num === '12';
    const nameCol = isTrace ? bd(MG, name) : c(WH, name);
    const idsCol  = c(ids > 0 ? GR : DM, String(ids).padEnd(6));
    const status  = stub ? c(YL, '⏳ pending') : c(GR, '✅ filled');

    p(`  ${c(DM, num + ' ·')} ${nameCol.padEnd(25 + (isTrace ? 20 : 0))} ${idsCol} ${status}`);
  });

  p(c(DM, '  ─────────────────────────────────────────────────────────────'));
  p();

  const specLayerCount = LAYERS.filter(([num]) => num !== '12').length;
  const pct = Math.round((filledSpecLayers / specLayerCount) * 100);
  const bar = '█'.repeat(Math.floor(pct / 5)) + '░'.repeat(20 - Math.floor(pct / 5));
  p(`  Spec layers      ${bd(WH, filledSpecLayers + '/' + specLayerCount)}  ${c(filledSpecLayers > 0 ? GR : DM, bar)}  ${bd(CY, pct + '%')}`);
  p(`  Trace layer      ${traceReady ? c(GR, 'ready') : c(YL, 'pending')}`);
  p(`  Total spec IDs   ${bd(WH, String(uniqueSpecIds.size))}`);
  p();

  if (filledSpecLayers === 0) {
    p(c(YL, '  Next: fill SPECTRA-PROMPT.md and send it to an LLM to generate your specs.'));
  } else if (pct < 80) {
    p(c(YL, '  Some layers still pending. Run: spectra trace  to build the traceability matrix.'));
  } else {
    p(c(GR, '  Specs look complete. Run: spectra trace  to generate the traceability matrix.'));
  }
  p();
}

// ── SPECTRA-TRACE ─────────────────────────────────────────────────────────────
function inferArtifactType(filePath) {
  if (/\/hooks\//.test(filePath) || /\buse[A-Z]/.test(path.basename(filePath))) return 'hook';
  if (/\/components\/|\.jsx$|\.tsx$/.test(filePath)) return 'component';
  if (/\/utils\/|\/helpers\//.test(filePath)) return 'util';
  if (/\/services\/|\/api\//.test(filePath)) return 'service';
  if (/\/config\//.test(filePath)) return 'config';
  if (/\.(test|spec)\.(js|ts|jsx|tsx)$/.test(filePath)) return 'test';
  return 'function';
}

function cmdTrace() {
  const spectraDir = path.join(process.cwd(), '.spectra');

  p();
  p(bd(MG, '  SPECTRA-TRACE  —  Building traceability matrix...'));
  p();

  if (!fs.existsSync(spectraDir)) {
    p(c(YL, '  ⚠  No .spectra/ directory found. Run: spectra init'));
    p();
    process.exit(1);
  }

  const today     = new Date().toISOString().split('T')[0];
  const traceFile = path.join(spectraDir, '12-trace.md');

  // ── Read previous trace for iteration history ─────────────────────────────
  let iterNum        = 1;
  let prevIterRows   = [];
  let prevFwdStatus  = {}; // id → status string from previous forward matrix
  let prevMetrics    = null;

  if (fs.existsSync(traceFile)) {
    const prev     = fs.readFileSync(traceFile, 'utf8');
    // Only match actual Iteration Log rows (have a date as second column)
    const iterRows = prev.match(/\| iter-\d+ \| \d{4}-\d{2}-\d{2}[^\n]*/g) || [];
    prevIterRows   = iterRows;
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
          impl:     m ? parseInt(m[1]) : null,
          coverage: parseFloat(cols[3]) || null,
          critical: parseInt(cols[4]) || null,
          major:    parseInt(cols[5]) || null,
          orphans:  parseInt(cols[6]) || null,
        };
      }
    }
  }

  const iterLabel = `iter-${iterNum}`;

  // ── Collect all spec IDs from layers 00-11 ───────────────────────────────
  const specMap = {}; // id → { type, desc, layer, priority }

  LAYERS.slice(0, 12).forEach(([num, slug]) => {
    const file = path.join(spectraDir, `${num}-${slug}.md`);
    if (!fs.existsSync(file)) return;
    const clean = fs.readFileSync(file, 'utf8')
      .replace(/<!--[\s\S]*?-->/g, '')    // strip HTML comments (removes example ID hints)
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
  const totalDefinitions = specIds.length;
  const total = traceableIds.length;

  // ── Build AC linkage map: spec_id → [AC-XXX] from layer 11 ──────────────
  const acMap = {};
  const acFile = path.join(spectraDir, '11-acceptance-criteria.md');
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

  p(`  ${c(DM, 'Found')} ${bd(WH, String(totalDefinitions))} ${c(DM, 'definitions across layers 00–11')} · ${bd(WH, String(total))} ${c(DM, 'traceable specs')}`);
  p();

  // ── Scan source files for @spectra comments ──────────────────────────────
  const { resolveSourceRoots, resolveTraceFile } = require('../lib/trace/source-roots');
  const realProject = fs.realpathSync(process.cwd());
  let sourceRoots;
  try {
    sourceRoots = resolveSourceRoots({ projectRoot: process.cwd(), spectraDir, cliRoots: cliOptionValues('--src') });
  } catch (error) {
    p(c(RD, `  ❌  ${error.message}`));
    p();
    process.exit(1);
  }
  if (sourceRoots.origin !== 'default') {
    p(`  ${c(DM, 'Source roots')} ${sourceRoots.roots.join(', ')} ${c(DM, `(${sourceRoots.origin === 'cli' ? '--src' : '.spectra/trace.config.json'})`)}`);
    if (sourceRoots.exclude.length) p(`  ${c(DM, 'Excluded dirs')} ${sourceRoots.exclude.join(', ')}`);
    sourceRoots.missing.forEach(root => p(c(YL, `  ⚠  Source root not found: ${root}`)));
    p();
  }
  const excludedDirs = new Set(sourceRoots.exclude);
  const scannedFiles = new Set();
  const traced  = {}; // spec_id → [files]
  const orphans = []; // { file, id, type }

  function scanDir(dir) {
    if (!fs.existsSync(dir)) return;
    if (fs.statSync(dir).isFile()) { scanFile(dir); return; }
    fs.readdirSync(dir, { withFileTypes: true }).forEach(item => {
      const full = path.join(dir, item.name);
      if (item.isDirectory()) { if (!excludedDirs.has(item.name)) scanDir(full); return; }
      scanFile(full);
    });
  }
  function scanFile(full) {
      if (!/\.(js|ts|jsx|tsx|py|rb|go|java|cs|php)$/.test(path.basename(full))) return;
      const real = resolveTraceFile(realProject, full);
      if (!real) return;
      if (scannedFiles.has(real)) return; // overlapping roots never double-count a file
      scannedFiles.add(real);
      const content = fs.readFileSync(real, 'utf8');
      (content.match(/@spectra\s+([\w:-]+)/g) || []).forEach(ref => {
        const id      = ref.replace('@spectra', '').trim().toUpperCase();
        const relPath = path.relative(process.cwd(), full);
        if (specMap[id]) {
          if (!traced[id]) traced[id] = [];
          traced[id].push(relPath);
        } else {
          orphans.push({ file: relPath, id, type: inferArtifactType(relPath) });
        }
      });
  }
  try {
    sourceRoots.roots.forEach(root => scanDir(path.join(process.cwd(), root)));
  } catch (error) {
    p(c(RD, `  ❌  ${error.message}`));
    process.exit(1);
  }

  const artifactLinked = traceableIds.filter(id => traced[id]);
  const acceptanceLinked = traceableIds.filter(id => acMap[id]?.length);
  const evidenceReady = traceableIds.filter(id => traced[id] && acMap[id]?.length);
  const declaredTraceCoverage = total > 0 ? Math.round((artifactLinked.length / total) * 100) : 0;
  const coverage = total > 0 ? Math.round((evidenceReady.length / total) * 100) : 0;
  const isEvidenceReady = id => specMap[id]?.type !== 'AC' && !!traced[id] && !!acMap[id]?.length;

  // ── Severity ─────────────────────────────────────────────────────────────
  function severity(id, spec) {
    if (spec.type === 'AC' || isEvidenceReady(id)) return '—';
    if (spec.type === 'INV')                             return 'CRITICAL';
    if (spec.type === 'SK')                              return 'CRITICAL';
    if (spec.type === 'BR' && spec.priority === 'MUST')  return 'MAJOR';
    if (spec.type === 'US' && spec.priority === 'MUST')  return 'MAJOR';
    if (spec.type === 'WF')                              return 'MAJOR';
    return 'MINOR';
  }

  const criticalIds = traceableIds.filter(id => severity(id, specMap[id]) === 'CRITICAL');
  const majorIds    = traceableIds.filter(id => severity(id, specMap[id]) === 'MAJOR');
  const minorIds    = traceableIds.filter(id => severity(id, specMap[id]) === 'MINOR');

  // ── Detect closed items and regressions ──────────────────────────────────
  const closedItems = [];
  const regressions = [];
  specIds.forEach(id => {
    const prev = prevFwdStatus[id] || '';
    if (!prev) return;
    if (specMap[id].type === 'AC') return;
    const nowImpl    = isEvidenceReady(id);
    const wasPending = prev.includes('PENDING') || prev.includes('PARTIAL');
    const wasImpl    = prev.includes('EVIDENCE') || (prev.includes('IMPL') && !prev.includes('PARTIAL'));
    if (wasPending && nowImpl)  closedItems.push(id);
    if (wasImpl    && !nowImpl) regressions.push(id);
  });

  // ── Trend helper ──────────────────────────────────────────────────────────
  function trend(curr, prev) {
    if (prev === null || prev === undefined || isNaN(prev)) return '—';
    const diff = curr - prev;
    if (diff > 0) return `↑ +${diff}`;
    if (diff < 0) return `↓ ${diff}`;
    return '→ 0';
  }
  const pm = prevMetrics || {};

  // ── Build markdown ────────────────────────────────────────────────────────
  let md = '';

  // [1] Coverage Dashboard
  md += `# LAYER 12 — SPECTRA-TRACE\n`;
  md += `## Bidirectional Agentic Traceability Matrix\n\n`;
  md += `> **Live layer** — auto-generated by \`spectra trace\` · ${iterLabel} · ${today}\n`;
  md += `> Forward: detects declared trace and acceptance-evidence gaps.\n`;
  md += `> Reverse: detects code tags that do not resolve to a spec.\n`;
  md += `> An \`@spectra\` tag is a trace claim, not proof that behaviour is correct.\n\n---\n\n`;
  md += `## [1] Coverage Dashboard\n`;
  md += `> Last updated: ${iterLabel} · ${today} · Agent: spectra-cli\n\n`;
  md += `| Metric                     | Value   | Trend     |\n`;
  md += `|----------------------------|---------|----------|\n`;
  md += `| Total definitions          | ${totalDefinitions}        | —         |\n`;
  md += `| Traceable specs            | ${total}        | —         |\n`;
  md += `| Artifact-linked specs      | ${artifactLinked.length}        | —         |\n`;
  md += `| Acceptance-linked specs    | ${acceptanceLinked.length}        | —         |\n`;
  md += `| Evidence-ready specs       | ${evidenceReady.length}        | ${trend(evidenceReady.length, pm.impl)}    |\n`;
  md += `| Declared trace coverage    | ${declaredTraceCoverage}%      | —         |\n`;
  md += `| Evidence-ready coverage    | ${coverage}%      | ${trend(coverage, pm.coverage)}  |\n`;
  md += `| Artifacts without spec     | ${orphans.length}        | ${trend(orphans.length, pm.orphans)}    |\n`;
  md += `| CRITICAL gaps              | ${criticalIds.length}        | ${trend(criticalIds.length, pm.critical)}    |\n`;
  md += `| MAJOR gaps                 | ${majorIds.length}        | ${trend(majorIds.length, pm.major)}    |\n`;
  md += `| MINOR gaps                 | ${minorIds.length}        | —         |\n`;
  md += `| Current iteration          | ${iterLabel}   | —         |\n`;
  md += `\n---\n\n`;

  // [2] Forward Matrix
  md += `## [2] Forward Matrix — Spec → Code\n\n`;
  md += `| spec_id | type | description | prio | status | artifacts | tests | severity | iter | notes |\n`;
  md += `|---------|------|-------------|------|--------|-----------|-------|----------|------|-------|\n`;
  specIds.forEach(id => {
    const spec   = specMap[id];
    const arts   = traced[id]   ? traced[id].join(', ')  : '—';
    const tests  = acMap[id]    ? acMap[id].join(', ')   : '—';
    const status = spec.type === 'AC'
      ? '🧪 CRITERION'
      : isEvidenceReady(id)
        ? '✅ EVIDENCE'
        : traced[id]
          ? '⏳ PARTIAL'
          : '❌ PENDING';
    const sev    = severity(id, spec);
    md += `| ${id} | ${spec.type} | ${spec.desc.slice(0, 40)} | ${spec.priority} | ${status} | ${arts} | ${tests} | ${sev} | ${iterLabel} | — |\n`;
  });
  if (total === 0) {
    md += `| — | — | *No spec IDs found in layers 00–11* | — | — | — | — | — | — | — |\n`;
  }
  md += `\n**Status**: \`✅ EVIDENCE\` · \`⏳ PARTIAL\` · \`❌ PENDING\` · \`🧪 CRITERION\` · \`🚫 EXCLUDED\`  \n`;
  md += `**Severity**: \`CRITICAL\` (INV/SK) · \`MAJOR\` (MUST BR/US/WF) · \`MINOR\` (SHOULD/COULD)\n\n---\n\n`;

  // [3] Reverse Matrix
  md += `## [3] Reverse Matrix — Code → Spec\n\n`;
  md += `| artifact | type | description | specs | status | action | iter_detected |\n`;
  md += `|----------|------|-------------|-------|--------|--------|---------------|\n`;
  Object.entries(traced).forEach(([id, files]) => {
    files.forEach(f => {
      md += `| ${f} | ${inferArtifactType(f)} | — | ${id} | ✅ TRACED | KEEP | ${iterLabel} |\n`;
    });
  });
  orphans.forEach(({ file, id, type }) => {
    md += `| ${file} | ${type} | — | ${id} | ⚠️ ORPHAN | SPECIFY | ${iterLabel} |\n`;
  });
  if (Object.keys(traced).length === 0 && orphans.length === 0) {
    md += `| — | — | — | — | *No @spectra comments found in source files* | — | — |\n`;
    md += `\n> **Tip**: Add \`// @spectra BR-001\` comments to source files to enable reverse tracing.\n`;
  }
  md += `\n**Status**: \`✅ TRACED\` · \`⚠️ ORPHAN\` · \`🔍 REVIEW\`  \n`;
  md += `**Action**: \`KEEP\` · \`SPECIFY\` · \`DELETE\` · \`REFACTOR\`\n\n---\n\n`;

  // [4] Gap Report
  md += `## [4] Gap Report — ${iterLabel} · ${today}\n\n`;
  if (criticalIds.length > 0) {
    md += `### 🔴 CRITICAL Gaps (block domain completeness)\n\n`;
    criticalIds.forEach((id, i) => {
      const spec = specMap[id];
      const n    = String(i + 1).padStart(3, '0');
      md += `GAP-C${n} · ${id} lacks complete evidence\n`;
      md += `  Spec: "${spec.desc}"\n`;
      md += `  Artifact link: ${traced[id] ? 'present' : 'missing'}\n`;
      md += `  Acceptance link: ${acMap[id]?.length ? acMap[id].join(', ') : 'missing'}\n`;
      md += `  Required action: add the missing link and verify behaviour independently\n`;
      md += `  Impact: ${spec.type === 'INV' ? 'invariant violation risk' : 'blocking skill missing'}\n\n`;
    });
  }
  if (majorIds.length > 0) {
    md += `### 🟠 MAJOR Gaps (incomplete business functionality)\n\n`;
    majorIds.forEach((id, i) => {
      const spec = specMap[id];
      const n    = String(i + 1).padStart(3, '0');
      md += `GAP-M${n} · ${id} lacks complete evidence\n`;
      md += `  Spec: "${spec.desc}"\n`;
      md += `  Artifact link: ${traced[id] ? 'present' : 'missing'}\n`;
      md += `  Acceptance link: ${acMap[id]?.length ? acMap[id].join(', ') : 'missing'}\n`;
      md += `  Required action: add the missing link and verify behaviour independently\n\n`;
    });
  }
  if (minorIds.length > 0) {
    md += `### 🟡 MINOR Gaps (improvements and edge cases)\n\n`;
    minorIds.forEach((id, i) => {
      const spec = specMap[id];
      const n    = String(i + 1).padStart(3, '0');
      md += `GAP-m${n} · ${id} lacks complete evidence\n`;
      md += `  Spec: "${spec.desc}"\n`;
      md += `  Priority: ${spec.priority}\n\n`;
    });
  }
  if (criticalIds.length === 0 && majorIds.length === 0 && minorIds.length === 0) {
    md += `> ✅ No declared evidence gaps detected. All traceable specs have artifact and acceptance links.\n\n`;
  }
  if (orphans.length > 0) {
    md += `### ⚠️ Orphan Artifacts (code without spec)\n\n`;
    orphans.forEach(({ file, id }, i) => {
      const n = String(i + 1).padStart(3, '0');
      md += `ORPHAN-${n} · ${file}\n`;
      md += `  Detected: ${iterLabel}. Referenced spec ID "${id}" not found in any layer.\n`;
      md += `  Decision required: create the missing spec, or remove the @spectra tag?\n\n`;
    });
  }
  if (closedItems.length > 0) {
    md += `### ✅ Closed in this iteration\n\n`;
    closedItems.forEach((id, i) => {
      const spec = specMap[id];
      const n    = String(i + 1).padStart(3, '0');
      const prev = prevFwdStatus[id] || 'PENDING';
      md += `CLOSED-${n} · ${id} — ${spec.desc} (was ${prev} in iter-${iterNum - 1})\n`;
    });
    md += '\n';
  }
  if (regressions.length > 0) {
    md += `### ⚠️ Regressions (previously evidence-ready, now incomplete)\n\n`;
    regressions.forEach(id => {
      md += `- **${id}**: was evidence-ready in iter-${iterNum - 1}, now incomplete — investigate\n`;
    });
    md += '\n';
  }
  md += `---\n\n`;

  // [5] Iteration Log
  const regNote = regressions.length > 0
    ? `Regression: ${regressions.slice(0, 2).join(', ')}`
    : `${iterLabel} scan`;
  const newRow  = `| ${iterLabel} | ${today} | ${evidenceReady.length}/${total} | ${coverage}% | ${criticalIds.length} | ${majorIds.length} | ${orphans.length} | ${regNote} |`;
  const logBody = prevIterRows.length > 0
    ? prevIterRows.join('\n') + '\n' + newRow
    : newRow;

  md += `## [5] Iteration Log\n\n`;
  md += `| iter   | date       | specs_ready | evidence_coverage | critical_gaps | major_gaps | orphans | note |\n`;
  md += `|--------|------------|------------|----------|---------------|------------|---------|------|\n`;
  md += logBody + '\n';
  if (regressions.length > 0) {
    md += `\n> ⚠️ **Regression**: evidence became incomplete for ${regressions.join(', ')}.\n`;
  }
  md += `\n---\n\n`;

  // [6] Agent Protocol
  md += `## [6] Agent Protocol — How to update SPECTRA-TRACE\n\n`;
  md += `\`\`\`\n`;
  md += `UPDATE PROTOCOL — SPECTRA-TRACE\n`;
  md += `Execute at the end of every iteration, before closing the session.\n\n`;
  md += `STEP 1 — SCAN SPECS\n`;
  md += `  For each spec in layers 03 to 11:\n`;
  md += `    - Search for its ID in the source code\n`;
  md += `    - Determine status: IMPL / PARTIAL / PENDING\n`;
  md += `    - Identify artifacts that implement it\n`;
  md += `    - Link acceptance criteria that validate it\n\n`;
  md += `STEP 2 — SCAN CODE\n`;
  md += `  For each significant artifact (functions, components, hooks, utils):\n`;
  md += `    - Find which spec_id justifies it\n`;
  md += `    - If no spec_id: mark as ORPHAN\n`;
  md += `    - Classify action: SPECIFY / DELETE / REFACTOR\n\n`;
  md += `STEP 3 — CALCULATE GAPS\n`;
  md += `  Forward gaps = specs with PENDING or PARTIAL status\n`;
  md += `  Reverse gaps = artifacts with ORPHAN status\n`;
  md += `  Classify severity according to severity table\n\n`;
  md += `STEP 4 — UPDATE FILE\n`;
  md += `  Update [1] Coverage Dashboard with new metrics and trends\n`;
  md += `  Update [2] Forward Matrix with status changes\n`;
  md += `  Update [3] Reverse Matrix with new artifacts\n`;
  md += `  Generate new [4] Gap Report for the iteration\n`;
  md += `  Append row to [5] Iteration Log\n\n`;
  md += `STEP 5 — REPORT TO HUMAN\n`;
  md += `  "Iteration {N} complete.\n`;
  md += `   Coverage: {X}% ({+/-Y}% vs previous iter)\n`;
  md += `   Critical gaps: {N} ({+/-M})\n`;
  md += `   Next recommended priority: {GAP-ID} — {description}"\n\n`;
  md += `PROTOCOL RULES:\n`;
  md += `  - Never mark IMPL without a linked artifact\n`;
  md += `  - Never mark IMPL without a linked acceptance criterion\n`;
  md += `  - Always document regressions (new gap that was previously IMPL)\n`;
  md += `  - Orphans are never deleted automatically — marked and reported\n`;
  md += `  - EXCLUDED specs are never touched — they are explicit scope decisions\n\n`;
  md += `SEVERITY TABLE:\n`;
  md += `  CRITICAL  <- INV (invariant) not implemented\n`;
  md += `             <- BR from legal regulation not implemented\n`;
  md += `             <- SK (skill) blocking not implemented\n`;
  md += `  MAJOR     <- MUST business BR not implemented\n`;
  md += `             <- MUST priority US not implemented\n`;
  md += `             <- Main WF (workflow) not implemented\n`;
  md += `  MINOR     <- SHOULD/COULD BR not implemented\n`;
  md += `             <- SHOULD/COULD priority US not implemented\n`;
  md += `             <- POL edge case not implemented\n`;
  md += `\`\`\`\n`;

  // ── Write file ────────────────────────────────────────────────────────────
  fs.writeFileSync(traceFile, md);

  // ── Print summary ─────────────────────────────────────────────────────────
  const bar = '█'.repeat(Math.floor(coverage / 5)) + '░'.repeat(20 - Math.floor(coverage / 5));
  p(c(DM, '  ─────────────────────────────────────────────────────────────'));
  p(`  Iteration         ${bd(CY, iterLabel)}`);
  p(`  Total specs       ${bd(WH, String(total))}`);
  p(`  Artifact linked   ${bd(WH, String(artifactLinked.length))}`);
  p(`  Evidence ready    ${bd(GR, String(evidenceReady.length))}`);
  p(`  Evidence coverage ${bd(CY, coverage + '%')}  ${c(coverage > 0 ? GR : DM, bar)}`);
  p(`  CRITICAL gaps     ${bd(criticalIds.length > 0 ? RD : GR, String(criticalIds.length))}`);
  p(`  MAJOR gaps        ${bd(majorIds.length    > 0 ? YL : GR, String(majorIds.length))}`);
  p(`  Orphan artifacts  ${bd(orphans.length     > 0 ? YL : GR, String(orphans.length))}`);
  if (closedItems.length > 0) p(`  Closed            ${bd(GR, String(closedItems.length))} spec${closedItems.length > 1 ? 's' : ''} resolved this iteration`);
  if (regressions.length > 0) p(`  Regressions       ${bd(RD, String(regressions.length))} — investigate!`);
  p(c(DM, '  ─────────────────────────────────────────────────────────────'));
  p();
  p(c(GR, `  ✔  .spectra/12-trace.md updated (${iterLabel})`));
  if (total === 0) {
    p();
    p(c(YL, '  ⚠  No spec IDs found yet. Fill your spec layers first.'));
    p(c(DM, '     Example: add "BR-001: ..." to .spectra/03-business-rules.md'));
    p(c(DM, '     Then run: spectra trace'));
  }
  p();
}

// ── LAYER CONTENT GENERATORS ─────────────────────────────────────────────────

function generateLayer(num, name) {
  return `# LAYER ${num} — ${name.toUpperCase()}

> **Status**: Pending — fill this layer with your domain knowledge.
> Send \`SPECTRA-PROMPT.md\` to an LLM to generate all 13 layers at once.

---

<!-- Add your ${name} here. Each element must have a unique ID. -->
<!-- Example IDs: US-001, BR-001, INV-001, POL-001, EVT-001, SK-001, WF-001 -->
`;
}

function generateTrace() {
  const today = new Date().toISOString().split('T')[0];
  return `# LAYER 12 — SPECTRA-TRACE
## Bidirectional Agentic Traceability Matrix

> **Live layer** — updated automatically by the agent at the end of every iteration.
> Forward: detects functional gaps (spec without code).
> Reverse: detects technical gaps (code without spec).

---

## Coverage Dashboard
> Last updated: iter-0 · ${today} · Agent: —

| Metric                  | Value | Trend |
|-------------------------|-------|-------|
| Total specs             | 0     | —     |
| Implemented specs       | 0     | —     |
| Functional coverage     | 0%    | —     |
| Artifacts without spec  | 0     | —     |
| CRITICAL gaps           | 0     | —     |
| MAJOR gaps              | 0     | —     |
| MINOR gaps              | 0     | —     |
| Current iteration       | iter-0| —     |

---

## Forward Matrix — Spec → Code
> Detects **functional gaps**: specs with no implementation.

| spec_id | type | description | prio | status | artifacts | tests | severity | iter | notes |
|---------|------|-------------|------|--------|-----------|-------|----------|------|-------|
| — | — | *No specs registered yet* | — | — | — | — | — | — | — |

**Status legend**: \`✅ IMPL\` · \`⏳ PARTIAL\` · \`❌ PENDING\` · \`🚫 EXCLUDED\`
**Severity**: \`CRITICAL\` (invariant/legal) · \`MAJOR\` (MUST BR/US) · \`MINOR\` (SHOULD/COULD)

---

## Reverse Matrix — Code → Spec
> Detects **technical gaps**: code artifacts with no spec justifying them.

| artifact | type | description | specs | status | action | iter_detected |
|----------|------|-------------|-------|--------|--------|---------------|
| — | — | *No artifacts registered yet* | — | — | — | — |

**Status legend**: \`✅ TRACED\` · \`⚠️ ORPHAN\` · \`🔍 REVIEW\`
**Action**: \`KEEP\` · \`SPECIFY\` · \`DELETE\` · \`REFACTOR\`

---

## Gap Report — iter-0
> No gaps detected yet. Start filling the spec layers and implementing features.

---

## Iteration Log

| iter | date | specs_impl | coverage | critical_gaps | major_gaps | orphans | note |
|------|------|------------|----------|---------------|-----------|---------|------|
| iter-0 | ${today} | 0/0 | 0% | 0 | 0 | 0 | Initial scaffold |

---

## Agent Protocol
> Instructions for the agent on how to update this file.

At the end of every iteration:
1. Count total specs across layers 02–11
2. For each spec, find its implementing artifacts and link them in the Forward Matrix
3. Scan all source files for \`// @spectra\` trace comments → populate Reverse Matrix
4. Recalculate coverage = implemented / total × 100
5. Classify unimplemented specs by severity (CRITICAL / MAJOR / MINOR)
6. Update Coverage Dashboard and append a row to Iteration Log
7. Write Gap Report with actionable next steps

\`\`\`
coverage = implemented_specs / total_specs × 100
CRITICAL ← INV not implemented | BR from legal regulation | SK blocking
MAJOR    ← MUST BR not implemented | MUST US not implemented
MINOR    ← SHOULD/COULD BR or US | POL edge case
\`\`\`
`;
}

// ── SPECTRA EVOLUTION ────────────────────────────────────────────────────────
function cliOption(name, fallback = null) {
  const args = process.argv.slice(3);
  const index = args.indexOf(name);
  if (index === -1) return fallback;
  if (index === args.length - 1 || args[index + 1].startsWith('--')) return true;
  return args[index + 1];
}

function cliOptionValues(name) {
  const args = process.argv.slice(3);
  const values = [];
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] !== name) continue;
    const value = args[index + 1];
    if (!value || value.startsWith('--')) {
      throw new Error(`${name} requires a value.`);
    }
    values.push(value);
    index += 1;
  }
  return values;
}

function cliIdList(name) {
  return cliOptionValues(name)
    .flatMap(value => value.split(','))
    .map(value => value.trim())
    .filter(Boolean);
}

function initEvolutionConfig() {
  const spectraDir = path.join(process.cwd(), '.spectra');
  const destination = path.join(spectraDir, 'evolution.config.json');
  const source = path.join(__dirname, '..', 'templates', 'evolution.config.json');
  fs.mkdirSync(spectraDir, { recursive: true });
  if (fs.existsSync(destination)) throw new Error('.spectra/evolution.config.json already exists.');
  fs.copyFileSync(source, destination);
  return destination;
}

function cmdEvolve() {
  const asJson = cliOption('--json', false) === true;
  try {
    if (cliOption('--init-config', false) === true) {
      const destination = initEvolutionConfig();
      if (asJson) p(JSON.stringify({ created: destination }, null, 2));
      else p(c(GR, `  ✔  Created ${path.relative(process.cwd(), destination)}`));
      return;
    }
    const objective = cliOption('--objective');
    if (!objective || objective === true) throw new Error('Use --objective "..." to define the evolution goal.');
    const rawIterations = cliOption('--iterations', '1');
    const iterations = Number.parseInt(rawIterations, 10);
    if (!Number.isInteger(iterations) || iterations < 1) throw new Error('--iterations must be a positive integer.');
    const configPath = cliOption('--config');
    const { MotherEvolutionLoop } = require('../lib/evolution');
    const loop = new MotherEvolutionLoop(process.cwd(), {
      configPath: configPath && configPath !== true ? configPath : undefined,
    });
    const result = loop.run({ objective, iterations });
    if (asJson) {
      p(JSON.stringify(result, null, 2));
      return;
    }
    const outcomes = result.iterations.flatMap(iteration => iteration.outcomes);
    const promoted = outcomes.filter(outcome => outcome.action === 'promote');
    const rejected = outcomes.filter(outcome => outcome.action === 'reject');
    p();
    p(bd(MG, '  SPECTRA EVOLUTION'));
    p();
    p(`  Run              ${bd(CY, result.runId)}`);
    p(`  Objective        ${c(WH, result.objective.statement)}`);
    p(`  Measured gaps    ${bd(WH, String(result.coverageMap.gaps.length))}`);
    if (result.coverageMap.repositoryAudit) {
      const audit = result.coverageMap.repositoryAudit;
      p(`  GUIDO evidence   ${bd(WH, `${audit.observed}/${audit.checks.length} file categories observed`)}`);
    }
    p(`  Specialists      ${bd(WH, String(result.architecture.blueprints.length))}`);
    p(`  Route plan       ${result.routePlan.routes.map(route => `${route.id}: ${route.status}`).join(' · ')}`);
    p(`  Promoted         ${bd(GR, String(promoted.length))}`);
    p(`  Rejected         ${bd(rejected.length ? YL : GR, String(rejected.length))}`);
    p(`  Audit chain      ${result.registry.audit.valid ? c(GR, 'valid') : c(RD, 'invalid')}`);
    p(`  Run artifact     ${c(DM, path.relative(process.cwd(), result.runArtifact))}`);
    p();
    outcomes.forEach(outcome => {
      const color = outcome.action === 'promote' ? GR : outcome.action === 'reject' ? YL : DM;
      p(`  ${c(color, outcome.action.toUpperCase().padEnd(7))} ${outcome.agentId}${outcome.version ? `@${outcome.version}` : ''} · ${outcome.baselineScore ?? '—'} → ${outcome.score ?? '—'}`);
    });
    p();
    p(c(DM, '  External MCP, PR, and re-execution stages remain disabled in the safe MVP.'));
    p();
  } catch (error) {
    if (asJson) p(JSON.stringify({ error: error.message }, null, 2));
    else p(c(RD, `  ✖  ${error.message}`));
    process.exitCode = 1;
  }
}

function cmdEvolutionStatus() {
  const asJson = cliOption('--json', false) === true;
  const registryFile = path.join(process.cwd(), '.spectra', 'evolution', 'registry.json');
  if (!fs.existsSync(registryFile)) {
    if (asJson) p(JSON.stringify({ initialized: false, active: [] }, null, 2));
    else p(c(YL, '  No evolution registry found. Run spectra evolve first.'));
    return;
  }
  const { AgentRegistry } = require('../lib/evolution');
  const summary = new AgentRegistry(process.cwd()).summary();
  if (asJson) {
    p(JSON.stringify({ initialized: true, ...summary }, null, 2));
    return;
  }
  p();
  p(bd(MG, '  SPECTRA EVOLUTION STATUS'));
  p();
  p(`  Active agents     ${bd(WH, String(summary.active.length))}`);
  p(`  Version records   ${bd(WH, String(summary.totalVersions))}`);
  p(`  Audit chain       ${summary.audit.valid ? c(GR, 'valid') : c(RD, 'invalid')} (${summary.audit.events} events)`);
  summary.active.forEach(agent => p(`  ${c(GR, 'ACTIVE')} ${agent.id}@${agent.version} · ${agent.capability} · score ${agent.score ?? '—'}`));
  p();
}

function cmdPromptStatus() {
  const asJson = cliOption('--json', false) === true;
  try {
    const { PromptVersionStore } = require('../lib/evolution');
    const store = new PromptVersionStore(process.cwd());
    const state = store.read();
    const audit = store.verify(state);
    const active = state.versions.find(item => item.version === state.activeVersion);
    const result = { initialized: true, activeVersion: active.version,
      activeHash: active.sha256, versions: state.versions, audit };
    if (asJson) p(JSON.stringify(result, null, 2));
    else p(`  Active prompt v${active.version} · ${active.sha256.slice(0, 12)} · audited ${audit.events} events`);
  } catch (error) {
    if (asJson) p(JSON.stringify({ initialized: false, error: error.message }, null, 2));
    else p(c(RD, `  ✖  ${error.message}`));
    process.exitCode = 1;
  }
}

// ── DEFAULT HELP ──────────────────────────────────────────────────────────────
function readJsonOption(name) {
  const option = cliOption(name);
  if (!option || option === true) throw new Error(`${name} requires a JSON file path.`);
  const file = path.resolve(process.cwd(), option);
  try {
    return { file, value: JSON.parse(fs.readFileSync(file, 'utf8')) };
  } catch (error) {
    throw new Error(`Cannot read ${name} from ${file}: ${error.message}`);
  }
}

function writeReadOnlyPlanArtifact(option, artifact) {
  if (!option) return null;
  if (option === true) throw new Error('--output requires a file path.');
  const writeRoot = path.resolve(process.cwd(), '.spectra', 'agent-runs');
  const file = path.resolve(process.cwd(), option);
  const relative = path.relative(writeRoot, file);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error('--output must be a file below .spectra/agent-runs/.');
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(artifact, null, 2)}\n`, 'utf8');
  return file;
}

function cmdAgent() {
  const action = process.argv[3];
  const asJson = cliOption('--json', false) === true;
  try {
    if (action !== 'plan') throw new Error('Use: spectra agent plan --task <task.json> --context <context.json> [--provider dry-run|null].');
    const providerName = cliOption('--provider', 'dry-run');
    if (providerName === true || !['dry-run', 'null'].includes(providerName)) {
      throw new Error('--provider must be dry-run or null. Model-backed providers are not enabled.');
    }
    const taskInput = readJsonOption('--task');
    const contextInput = readJsonOption('--context');
    const { DryRunPlannerProvider, NullPlannerProvider, ReadOnlyPlanningRuntime } = require('../lib/agent-runtime');
    const provider = providerName === 'dry-run' ? new DryRunPlannerProvider() : new NullPlannerProvider();
    const result = new ReadOnlyPlanningRuntime({ provider }).plan(taskInput.value, contextInput.value);
    const artifact = {
      schemaVersion: 1,
      kind: 'spectra-read-only-plan',
      taskFile: taskInput.file,
      contextFile: contextInput.file,
      task: result.task,
      context: result.context,
      plan: result.plan,
      run: result.run,
    };
    const artifactFile = writeReadOnlyPlanArtifact(cliOption('--output'), artifact);
    const report = {
      success: result.plan.state === 'proposed',
      mode: 'read-only-planning',
      provider: result.run.provenance.provider,
      effects: result.effects,
      taskId: result.task.id,
      planId: result.plan.id,
      state: result.plan.state,
      requiresHumanApproval: result.plan.requiresHumanApproval,
      artifactFile,
      result: artifact,
    };

    if (asJson) {
      p(JSON.stringify(report, null, 2));
    } else {
      p();
      p(bd(CY, '  SPECTRA AGENT PLAN'));
      p();
      p(`  Task             ${bd(WH, result.task.id)}`);
      p(`  Provider         ${bd(WH, result.run.provenance.provider.id)} (${result.run.provenance.provider.mode}; no model invoked)`);
      p(`  State            ${result.plan.state === 'proposed' ? c(GR, result.plan.state) : c(YL, result.plan.state)}`);
      p(`  Source writes    ${c(GR, '0')}`);
      p(`  Network calls    ${c(GR, '0')}`);
      p(`  Human approval   ${c(YL, 'required')}`);
      if (artifactFile) p(`  Run artifact     ${c(DM, path.relative(process.cwd(), artifactFile))}`);
      p();
      p(c(DM, '  This is a bounded planning artifact, not an AI model call or source-code change.'));
      p();
    }

    if (result.plan.state !== 'proposed') process.exitCode = 1;
  } catch (error) {
    if (asJson) p(JSON.stringify({ success: false, error: error.message }, null, 2));
    else p(c(RD, `  ${error.message}`));
    process.exitCode = 1;
  }
}

function cmdVerify() {
  const asJson = cliOption('--json', false) === true;
  try {
    const evidenceOption = cliOption('--evidence', '.spectra/evidence.json');
    if (evidenceOption === true) throw new Error('--evidence requires a path.');

    const { readAcceptanceCriteriaIds, verifyEvidenceFile } = require('../lib/verification');
    const explicitIds = cliIdList('--require');
    const defaultRequirements = explicitIds.length === 0
      ? readAcceptanceCriteriaIds(process.cwd())
      : null;
    const requiredIds = explicitIds.length > 0 ? explicitIds : defaultRequirements.ids;
    const result = verifyEvidenceFile(path.resolve(process.cwd(), evidenceOption), requiredIds);
    const success = result.state === 'valid'
      && result.valid
      && result.passed.length === requiredIds.length
      && result.failed.length === 0
      && result.skipped.length === 0
      && result.missing.length === 0;
    const report = {
      success,
      mode: 'recorded-evidence-only',
      requiredSource: explicitIds.length > 0 ? 'explicit' : defaultRequirements.file,
      evidenceFile: result.file,
      state: result.state,
      required: requiredIds,
      passed: result.passed,
      failed: result.failed,
      skipped: result.skipped,
      missing: result.missing,
      counts: result.counts,
      errors: result.errors,
    };

    if (asJson) {
      p(JSON.stringify(report, null, 2));
    } else {
      p();
      p(bd(CY, '  SPECTRA VERIFY'));
      p();
      p(`  Evidence file    ${c(DM, path.relative(process.cwd(), result.file))}`);
      p(`  Required IDs     ${bd(WH, String(requiredIds.length))} (${explicitIds.length ? 'explicit scope' : 'acceptance layer'})`);
      p(`  Passed           ${bd(result.passed.length === requiredIds.length ? GR : YL, String(result.passed.length))}`);
      p(`  Failed           ${bd(result.failed.length ? RD : GR, String(result.failed.length))}`);
      p(`  Skipped          ${bd(result.skipped.length ? YL : GR, String(result.skipped.length))}`);
      p(`  Missing          ${bd(result.missing.length ? RD : GR, String(result.missing.length))}`);
      p();
      if (success) {
        p(c(GR, '  Recorded evidence is complete for the requested IDs.'));
      } else {
        p(c(RD, '  Evidence is incomplete, failed, skipped, missing, or invalid.'));
        result.errors.forEach(error => p(`  ${c(RD, 'â€¢')} ${error.code}: ${error.message}`));
      }
      p(c(DM, '  Note: verify validates recorded evidence; it does not execute project commands.'));
      p();
    }

    if (!success) process.exitCode = 1;
  } catch (error) {
    if (asJson) p(JSON.stringify({ success: false, error: error.message }, null, 2));
    else p(c(RD, `  ${error.message}`));
    process.exitCode = 1;
  }
}

function cmdIngestAllure() {
  const asJson = cliOption('--json', false) === true;
  try {
    const input = cliOption('--input');
    const runId = cliOption('--run-id');
    const commit = cliOption('--commit');
    const ref = cliOption('--ref');
    const expectedFile = cliOption('--expected');
    const baselineFile = cliOption('--baseline');
    if (!input || input === true) throw new Error('--input requires an Allure results directory.');
    if ([runId, commit, ref, expectedFile, baselineFile].some(value => value === true)) {
      throw new Error('--run-id, --commit, --ref, --expected and --baseline require values when supplied.');
    }
    const { aggregateAllure, writeAllureEvidence } = require('../lib/evidence/allure-aggregator');
    const expected = expectedFile ? JSON.parse(fs.readFileSync(path.resolve(expectedFile), 'utf8')) : null;
    const baseline = baselineFile ? JSON.parse(fs.readFileSync(path.resolve(baselineFile), 'utf8')) : null;
    const aggregation = aggregateAllure(path.resolve(process.cwd(), input), { runId, commit, ref, expected, baseline });
    const files = writeAllureEvidence(process.cwd(), aggregation);
    const report = {
      success: true, runId: aggregation.snapshot.runId,
      counts: aggregation.snapshot.counts, gaps: aggregation.coverageMap.gaps.length,
      sourceDigest: aggregation.snapshot.sourceDigest,
      qualification: aggregation.snapshot.qualification,
      regressions: aggregation.snapshot.regressions,
      snapshotFile: files.snapshotFile, coverageMapFile: files.mapFile,
    };
    if (asJson) p(JSON.stringify(report, null, 2));
    else {
      p();
      p(bd(CY, '  SPECTRA INGEST ALLURE'));
      p(`  Run              ${bd(WH, report.runId)}`);
      p(`  Tests            ${bd(WH, String(report.counts.tests))} (${report.counts.attempts} attempts)`);
      p(`  Gaps             ${bd(report.gaps ? YL : GR, String(report.gaps))}`);
      p(`  Evidence         ${c(DM, path.relative(process.cwd(), report.snapshotFile))}`);
      p(`  Coverage map     ${c(DM, path.relative(process.cwd(), report.coverageMapFile))}`);
      p();
    }
    if ((expected && report.qualification.verdict !== 'PASS') || report.regressions.length) process.exitCode = 1;
  } catch (error) {
    if (asJson) p(JSON.stringify({ success: false, error: error.message }, null, 2));
    else p(c(RD, `  ${error.message}`));
    process.exitCode = 1;
  }
}

function cmdIngestTrx() {
  const asJson = cliOption('--json', false) === true;
  try {
    const input = cliOption('--input'), expectedFile = cliOption('--expected');
    const runId = cliOption('--run-id'), commit = cliOption('--commit'), ref = cliOption('--ref');
    if ([input, expectedFile, runId, commit].some(value => !value || value === true) || ref === true) {
      throw new Error('ingest-trx requires --input, --expected, --run-id and --commit values; --ref is optional.');
    }
    if (fs.statSync(expectedFile).size > 2 * 1024 * 1024) throw new Error('Expected inventory exceeds 2 MiB.');
    const expected = JSON.parse(fs.readFileSync(expectedFile, 'utf8'));
    const { aggregateTrx, writeTrxEvidence } = require('../lib/evidence/trx-aggregator');
    const aggregation = aggregateTrx(path.resolve(input), { runId, commit, ref, expected });
    const files = writeTrxEvidence(process.cwd(), aggregation);
    const report = { success: true, runId, counts: aggregation.snapshot.counts,
      qualification: aggregation.snapshot.qualification, sourceDigest: aggregation.snapshot.sourceDigest,
      gaps: aggregation.coverageMap.gaps.length, snapshotFile: files.snapshotFile, coverageMapFile: files.mapFile };
    if (asJson) p(JSON.stringify(report, null, 2));
    else p(`  TRX ${runId}: ${report.qualification.verdict}; ${report.counts.tests} tests; ${report.gaps} gaps.`);
    if (report.qualification.verdict !== 'PASS') process.exitCode = 1;
  } catch (error) {
    if (asJson) p(JSON.stringify({ success: false, error: error.message }, null, 2));
    else p(c(RD, `  ${error.message}`));
    process.exitCode = 1;
  }
}

function cmdHelp() {
  p();
  p(bd(CY, '  SPECTRA') + c(DM, '  ·  Spec-Driven Development for Agentic AI'));
  p();
  p(c(DM, '  ┌─ Commands ────────────────────────────────────────────────┐'));
  p(`  │  ${bd(GR, 'spectra init')}        ${c(DM, 'Scaffold .spectra/ with 13 layers')}           │`);
  p(`  │  ${bd(GR, 'spectra status')}      ${c(DM, 'Show which layers are filled vs pending')}     │`);
  p(`  │  ${bd(GR, 'spectra trace')}       ${c(DM, 'Scan specs + code → generate 12-trace.md')}   │`);
  p(`  │  ${bd(GR, 'trace --src <dir>')}   ${c(DM, 'Scan custom source roots (repeatable)')}      │`);
  p(`  │  ${bd(GR, 'spectra validate')}    ${c(DM, 'Validate spec quality and cross-refs')}        │`);
  p(`  │  ${bd(GR, 'spectra verify')}      ${c(DM, 'Check recorded acceptance evidence')}          │`);
  p(`  │  ${bd(GR, 'spectra ingest-allure')} ${c(DM, 'Import Allure results and gaps')}           │`);
  p(`  │  ${bd(GR, 'spectra ingest-trx')} ${c(DM, 'Import native TRX with expected inventory')} │`);
  p(`  │  ${bd(GR, 'spectra agent plan')}  ${c(DM, 'Create a bounded read-only plan')}             │`);
  p(`  │  ${bd(GR, 'spectra evolve')}      ${c(DM, 'Run controlled agent evolution against gaps')} │`);
  p(`  │  ${bd(GR, 'spectra evolution-status')} ${c(DM, 'Show active versions and audit health')}   │`);
  p(`  │  ${bd(GR, 'spectra prompt-status')} ${c(DM, 'Show audited active prompt version')}       │`);
  p(`  │  ${bd(GR, 'spectra --version')}   ${c(DM, 'Show installed version')}                     │`);
  p(c(DM, '  └───────────────────────────────────────────────────────────┘'));
  p();
  p(`  ${c(DM, 'Workflow')}:`);
  p(`  ${c(DM, '1.')} ${bd(WH, 'spectra init')}    ${c(DM, '→')} scaffold layers`);
  p(`  ${c(DM, '2.')} Fill ${bd(WH, 'SPECTRA-PROMPT.md')} ${c(DM, '→')} paste into Claude/GPT-4/Gemini`);
  p(`  ${c(DM, '3.')} Copy generated specs ${c(DM, '→')} paste into ${bd(WH, '.spectra/')}`);
  p(`  ${c(DM, '4.')} ${bd(WH, 'spectra status')}  ${c(DM, '→')} verify coverage`);
  p(`  ${c(DM, '5.')} ${bd(WH, 'spectra trace')}   ${c(DM, '→')} generate traceability matrix`);
  p();
  p(`  ${c(DM, 'Docs')}  ${c(CY, 'https://github.com/GuiMiran/spectra')}`);
  p();
}

// ── ROUTER ────────────────────────────────────────────────────────────────────
const command = process.argv[2];

switch (command) {
  case 'init':
    cmdInit();
    break;
  case 'status':
    cmdStatus();
    break;
  case 'trace':
    cmdTrace();
    break;
  case 'validate':
    cmdValidate();
    break;
  case 'verify':
    cmdVerify();
    break;
  case 'ingest-allure':
    cmdIngestAllure();
    break;
  case 'ingest-trx':
    cmdIngestTrx();
    break;
  case 'agent':
    cmdAgent();
    break;
  case 'evolve':
    cmdEvolve();
    break;
  case 'evolution-status':
    cmdEvolutionStatus();
    break;
  case 'prompt-status':
    cmdPromptStatus();
    break;
  case 'help':
  case '--help':
  case '-h':
    cmdHelp();
    break;
  case '--version':
  case '-v': {
    const pkg = require(path.join(__dirname, '..', 'package.json'));
    p(`  spectra v${pkg.version}`);
    p();
    break;
  }
  default:
    // No command = full welcome screen
    require(path.join(__dirname, '..', 'scripts', 'welcome.js'));
}
