'use strict';

const { auditAgentInstructions } = require('./agent-instructions-audit');
const { auditReadme } = require('./readme-audit');

function runAudits(options = {}) {
  const agent = auditAgentInstructions(options.root);
  const readme = auditReadme(options.root, { strict: Boolean(options.strict) });
  return {
    ok: agent.ok && readme.ok,
    agent,
    readme,
  };
}

if (require.main === module) {
  const report = runAudits({ strict: process.argv.includes('--strict') });
  process.stdout.write('Agent instructions audit: ' + (report.agent.ok ? 'passed' : 'failed') + '\n');
  for (const failure of report.agent.failures) process.stdout.write(`- ${failure}\n`);
  process.stdout.write('README audit: ' + (report.readme.ok ? 'passed' : 'failed')
    + (report.readme.migrated ? ' (migrated contract)' : ' (advisory drift until README migration)') + '\n');
  for (const failure of report.readme.failures) process.stdout.write(`- ${failure}\n`);
  for (const advisory of report.readme.advisories) process.stdout.write(`- advisory: ${advisory}\n`);
  if (!report.ok) process.exitCode = 1;
}

module.exports = { runAudits };
