import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const variants = ['reference', 'allows-skip', 'rejects-but-writes', 'rejects-with-wrong-code'];
const keys = ['status', 'code', 'state'];
const nonempty = value => typeof value === 'string' && value.trim().length > 0;

export function evaluate(records, expected) {
  const review = expected?.review;
  const result = (decision, reason) => ({ decision, reason, reviewRequired: review !== false,
    eligible: decision === 'PASS' && review === false });
  if (!nonempty(expected?.revision) || !nonempty(expected.run) ||
      !variants.includes(expected.variant) || typeof review !== 'boolean' || !Array.isArray(records))
    return result('INVALID_EVIDENCE', 'Invalid context or envelope');
  if (!records.length) return result('NO_EVIDENCE', 'Required observation absent');
  const row = records[0];
  if (records.length !== 1 || row?.revision !== expected.revision ||
      row.run !== expected.run || row.variant !== expected.variant)
    return result('INVALID_EVIDENCE', 'Duplicate or identity mismatch');
  if (row.smoke == null || row.checks == null || keys.some(k => row.checks[k] == null))
    return result('NO_EVIDENCE', 'Incomplete observation');
  if (!['PASS', 'FAIL'].includes(row.smoke) || keys.some(k => typeof row.checks[k] !== 'boolean'))
    return result('INVALID_EVIDENCE', 'Invalid observation type');
  const failed = keys.filter(k => !row.checks[k]);
  if (row.smoke === 'FAIL') failed.unshift('smoke');
  if (failed.length) return result('FAIL', failed.join(', '));
  return review ? result('HUMAN_REVIEW', 'Acceptance rules require review')
    : result('PASS', 'All required observations passed');
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const revision = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  const run = process.env.BUILD_BUILDID || process.env.GITHUB_RUN_ID || String(Date.now());
  const script = fileURLToPath(new URL('./umbral.mjs', import.meta.url));
  const rows = execFileSync(process.execPath, [script], { encoding: 'utf8', timeout: 20000 })
    .trim().split('\n').filter(Boolean).map(line => ({ ...JSON.parse(line), revision, run }));
  for (const variant of variants) {
    const records = rows.filter(row => row.variant === variant);
    const context = { revision, run, variant, review: process.argv.includes('--review') };
    console.log(JSON.stringify({ ...context, records, ...evaluate(records, context) }));
  }
}
