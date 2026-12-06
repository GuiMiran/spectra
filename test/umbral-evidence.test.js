'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');

test('Umbral advisory decisions ignore the claimed verdict and bind observations to context', async t => {
  const { evaluate } = await import('../evals/umbral-evidence.mjs');
  const ctx = { revision: 'abc', run: '42', variant: 'reference', review: false };
  const row = { ...ctx, smoke: 'PASS', gate: 'PASS', checks: { status: true, code: true, state: true } };
  const bad = { ...row, checks: { ...row.checks, state: false } };
  for (const [name, rows, context, decision] of [
    ['healthy', [row], ctx, 'PASS'],
    ['false green', [bad], ctx, 'FAIL'],
    ['missing', [], ctx, 'NO_EVIDENCE'],
    ['partial', [{ ...row, checks: {} }], ctx, 'NO_EVIDENCE'],
    ['duplicate', [row, row], ctx, 'INVALID_EVIDENCE'],
    ['wrong type', [{ ...row, checks: { ...row.checks, state: 'true' } }], ctx, 'INVALID_EVIDENCE'],
    ['old revision', [row], { ...ctx, revision: 'def' }, 'INVALID_EVIDENCE'],
    ['old run', [row], { ...ctx, run: '41' }, 'INVALID_EVIDENCE'],
    ['unknown review policy', [row], { ...ctx, review: undefined }, 'INVALID_EVIDENCE'],
    ['changed criteria', [row], { ...ctx, review: true }, 'HUMAN_REVIEW'],
    ['review cannot hide failure', [bad], { ...ctx, review: true }, 'FAIL'],
  ]) await t.test(name, () => {
    const actual = evaluate(rows, context);
    assert.equal(actual.decision, decision);
    assert.equal(actual.eligible, decision === 'PASS');
    assert.equal(actual.reviewRequired, context.review !== false);
  });
});
