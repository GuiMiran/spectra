'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const canonical = require('../lib/ecosystem/apm-registry');
const snapshot = require('../docs/ecosystem/apm-public-registry.v1.json');
const root = path.join(__dirname, '../docs/agents');
const load = () => import('../docs/agents/registry-view.mjs');
const clone = x => JSON.parse(JSON.stringify(x));
test('public view preserves canonical profile identity and counts', async () => {
  const {parsePublic, inventory} = await load();
  const profiles = parsePublic(snapshot);
  assert.deepEqual(profiles, canonical.validateRegistry(snapshot).profiles);
  assert.equal(inventory(profiles).profiles, 21);
  assert.equal(inventory(profiles).repositories, 4);
  assert.equal(inventory(profiles).evaluated, 0);
  assert.equal(inventory(profiles).runtimeVerified, 0);
  assert.equal(inventory(profiles).capabilities, new Set(profiles.flatMap(p=>p.capabilities)).size);
});
test('filters are conjunctive and empty matches are explicit', async () => {
  const {parsePublic, filterProfiles} = await load();
  const profiles = parsePublic(snapshot), p = profiles[0];
  assert.ok(filterProfiles(profiles, {query:p.id.toUpperCase(),repository:p.repository,capability:p.capabilities[0]}).some(x=>x.id===p.id));
  assert.equal(filterProfiles(profiles, {query:'not-a-declared-profile-123'}).length, 0);
  assert.equal(filterProfiles(profiles, {}).length, profiles.length);
  assert.ok(filterProfiles(profiles,{capability:p.capabilities[0]}).every(x=>x.capabilities.includes(p.capabilities[0])));
});
test('comparison reports shared and exclusive exact labels only', async () => {
  const {compareTags} = await load();
  assert.deepEqual(compareTags({id:'a',capabilities:['quality','testing']},{id:'b',capabilities:['quality','memory']}), {shared:['quality'],onlyA:['testing'],onlyB:['memory']});
  assert.throws(()=>compareTags({id:'a',capabilities:[]},{id:'a',capabilities:[]}));
});
test('public view fails closed on private or malformed metadata', async () => {
  const {parsePublic, sourceUrl} = await load();
  const mutations = [
    x=>x.visibility='PRIVATE',x=>x.profiles[0].visibility='PRIVATE',
    x=>x.profiles[0].state='ACTIVE',x=>x.profiles[0].evaluation='PASS',
    x=>x.profiles[0].runtime='ACTIVE',x=>x.profiles[0].repository='evil.example/x',
    x=>x.profiles[0].path='../secret', x=>x.profiles[0].id='<script>',
    x=>x.profiles[0].revision='main', x=>x.profiles.push(x.profiles[0]),
    x=>x.profiles[0].capabilities.push('bad tag'),x=>x.profiles[0].tools=['exec'],
  ];
  for (const mutate of mutations) {
    const bad=clone(snapshot);mutate(bad);
    assert.throws(()=>parsePublic(bad), /Invalid public registry/);
  }
  const p=parsePublic(snapshot)[0];
  assert.equal(sourceUrl(p), 'https://github.com/'+p.repository+'/blob/'+p.revision+'/'+p.path);
  assert.throws(()=>sourceUrl({...p,path:'../secret'}));
});
test('catalog provides only fixed public fetch and declarative controls', async () => {
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const app=fs.readFileSync(path.join(root,'app.mjs'),'utf8');
  assert.match(html,/id="query"/); assert.match(html,/id="repository"/); assert.match(html,/id="capability"/);
  assert.match(html,/id="compare-a"/); assert.match(html,/aria-live="polite"/);
  assert.match(html,/not independently evaluated/i);
  assert.match(app,/fetch\('\.\.\/ecosystem\/apm-public-registry\.v1\.json'/);
  assert.doesNotMatch(app,/innerHTML|localStorage|sessionStorage|WebSocket|eval\(/);
  assert.doesNotMatch(html,/<input[^>]+type="file"|<form/);
  assert.match(fs.readFileSync(path.join(root,'../index.html'),'utf8'), /href="agents\/"/);
});
