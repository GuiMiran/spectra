'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const rfcPath = path.join(root, 'docs', 'rfcs', '0001-sadp.md');

function rfc() {
  return fs.readFileSync(rfcPath, 'utf8');
}

// Body of the "## <number>. <title>" section, up to the next level-two heading.
function section(source, heading) {
  const start = source.search(new RegExp(`^## \\d+\\. ${heading}\\s*$`, 'm'));
  assert.notEqual(start, -1, `RFC 0001 must keep the section "${heading}"`);
  const rest = source.slice(start).replace(/^.*\n/, '');
  const end = rest.search(/^## /m);
  return end === -1 ? rest : rest.slice(0, end);
}

test('SADP RFC presents itself as a profile, credits prior work and states its limits', () => {
  const source = rfc();
  assert.match(source, /^# RFC 0001 .*\bgovernance profile\b/m, 'the title must present SADP as a governance profile');
  assert.match(section(source, 'What SADP proposes'), /SADP is \*\*a governance profile\*\*/);

  const priorWork = section(source, 'What is not new');
  ['FIPA ACL', 'CloudEvents', 'A2A'].forEach(name => {
    assert.match(priorWork, new RegExp(`^\\| \\[\\*{0,2}${name}\\b`, 'm'), `prior work must credit ${name}`);
  });

  assert.match(source, /\bnot a claim of novelty\b/, 'the RFC must say it does not claim novelty');
  assert.match(section(source, 'Threats and limits'), /^SADP does not detect, translate or certify neuralese\.$/m);
});

test('SADP RFC states it adds no command, schema, layer or permission', () => {
  assert.match(
    section(rfc(), 'Relation to SPECTRA'),
    /^This RFC adds no command, schema, layer or permission\./m,
  );
});
