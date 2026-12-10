// node:test reporter that records what actually ran, for INV-SDD-001 (docs/guides/sdd-enforcement.md).
import path from 'node:path';

export default async function* sddReporter(source) {
  const results = [];
  for await (const { type, data } of source) {
    if (type !== 'test:pass' && type !== 'test:fail') continue;
    let status = type === 'test:pass' ? 'pass' : 'fail';
    if (data.skip !== undefined && data.skip !== false) status = 'skip';
    else if (data.todo !== undefined && data.todo !== false) status = 'todo';
    const file = data.file ? path.relative(process.cwd(), data.file).split(path.sep).join('/') : null;
    results.push({ file, name: data.name, status });
  }
  // GITHUB_SHA on pull_request is the tested merge commit; the gate checks its parents.
  const { HEAD_SHA: headSha, GITHUB_SHA: mergeSha, GITHUB_RUN_ID: runId, GITHUB_RUN_ATTEMPT: runAttempt } = process.env;
  yield `${JSON.stringify({ schemaVersion: 1, headSha, mergeSha, runId, runAttempt, node: process.version, results }, null, 2)}\n`;
}
