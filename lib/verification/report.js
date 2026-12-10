'use strict';

const path = require('path');
const { verifyEvidenceFile } = require('./evidence');
const { readAcceptanceCriteriaIds } = require('./specs');

/**
 * Recorded-evidence report shared by `spectra verify` and the read-only MCP
 * adapter (change 704). It validates recorded evidence only and never executes
 * project commands. `success` keeps the canonical predicate: valid document,
 * every required ID passed, nothing failed, skipped or missing.
 *
 * @param {{ projectRoot: string, evidencePath: string, explicitIds?: string[] }} options
 */
function buildVerifyReport({ projectRoot, evidencePath, explicitIds = [] }) {
  const defaultRequirements = explicitIds.length === 0
    ? readAcceptanceCriteriaIds(projectRoot)
    : null;
  const requiredIds = explicitIds.length > 0 ? explicitIds : defaultRequirements.ids;
  const result = verifyEvidenceFile(path.resolve(projectRoot, evidencePath), requiredIds);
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
  return { report, result, requiredIds };
}

module.exports = { buildVerifyReport };
