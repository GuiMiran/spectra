'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const canonical = require('../lib/ecosystem/apm-registry');
const snapshot = require('../docs/ecosystem/apm-public-registry.v1.json');
const root = path.join(__dirname, '../docs/agents');
const load = () => import('../docs/agents/registry-view.mjs');
const clone = x => JSON.parse(JSON.stringify(x));
const LOADING = 'Loading public snapshot…';
const REJECTED = 'Public snapshot unavailable or invalid. No profiles displayed.';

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
test('public view matches merged registry repository and capability rules', async () => {
  const {parsePublic, sourceUrl} = await load();
  for (const repository of ['Example/.github','Example/_private','Example/-tools']) {
    const data = clone(snapshot);
    data.profiles[0].repository = repository;
    const profiles = parsePublic(data);
    assert.equal(profiles.find(p=>p.id===data.profiles[0].id).repository, repository);
    assert.equal(canonical.validateRegistry(data).profiles.find(p=>p.id===data.profiles[0].id).repository, repository);
    assert.match(sourceUrl(profiles.find(p=>p.id===data.profiles[0].id)), new RegExp('https://github.com/'+repository.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'/blob/'));
  }
  for (const repository of ['Example/.','Example/..','Example/../x','Example/','Example/a b']) {
    const data = clone(snapshot);
    data.profiles[0].repository = repository;
    assert.throws(()=>parsePublic(data), /Invalid public registry/);
  }
  for (const capabilities of [new Array(1), ['development', , 'testing']]) {
    const data = clone(snapshot);
    data.profiles[0].capabilities = capabilities;
    assert.throws(()=>parsePublic(data), /Invalid public registry/);
  }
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

class FakeNode {
  constructor(tag, id) {
    this.tagName = String(tag || 'div').toUpperCase();
    this.id = id || '';
    this.children = [];
    this.listeners = Object.create(null);
    this.className = '';
    this._text = '';
    this.value = '';
    this.hidden = false;
    this.disabled = false;
    this.href = '';
    this.target = '';
    this.rel = '';
  }
  get textContent() {
    return this.children.length ? this.children.map(child => child.textContent).join('') : this._text;
  }
  set textContent(value) {
    this.children = [];
    this._text = value == null ? '' : String(value);
  }
  append(...nodes) {
    for (const node of nodes) this.children.push(node);
  }
  replaceChildren(...nodes) {
    this.children = [];
    this._text = '';
    this.append(...nodes);
  }
  addEventListener(type, handler) {
    (this.listeners[type] ||= []).push(handler);
  }
  dispatch(type) {
    for (const handler of this.listeners[type] || []) handler({ type, target: this });
  }
}

function installCatalogDom() {
  const byId = Object.create(null);
  const add = (tag, id, text) => {
    const node = new FakeNode(tag, id);
    if (id) byId[id] = node;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  for (const id of ['profiles', 'repositories', 'capabilities', 'evaluated', 'runtimeVerified']) add('strong', id, '—');
  add('p', 'results', LOADING);
  add('div', 'controls').hidden = true;
  add('input', 'query');
  const repository = add('select', 'repository');
  repository.append(Object.assign(add('option'), { value: '' }));
  const capability = add('select', 'capability');
  capability.append(Object.assign(add('option'), { value: '' }));
  add('button', 'reset');
  add('div', 'cards');
  for (const id of ['compare-a', 'compare-b']) {
    const select = add('select', id);
    select.disabled = true;
    select.append(Object.assign(add('option'), { value: '' }));
  }
  add('div', 'comparison', 'Choose two distinct profiles to compare declared tags.');
  const document = {
    getElementById: id => byId[id] || null,
    createElement: tag => new FakeNode(tag),
  };
  return { document, $: id => byId[id] };
}

function jsonResponse(body, ok = true) {
  return { ok, json: async () => body };
}

async function waitUntil(predicate, label) {
  const started = Date.now();
  while (Date.now() - started < 2000) {
    if (predicate()) return;
    await new Promise(resolve => setImmediate(resolve));
  }
  throw new Error('timed out waiting for ' + label);
}

async function loadCatalog(t, fetchImpl) {
  const previous = { document: globalThis.document, fetch: globalThis.fetch };
  const dom = installCatalogDom();
  const calls = [];
  globalThis.document = dom.document;
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return fetchImpl(url, options);
  };
  t.after(() => {
    globalThis.document = previous.document;
    globalThis.fetch = previous.fetch;
  });
  const href = pathToFileURL(path.join(root, 'app.mjs')).href + '?case=' + Date.now() + '-' + Math.random();
  await import(href);
  await waitUntil(() => dom.$('results').textContent !== LOADING, 'catalog load');
  return { ...dom, calls };
}

function cardIds(cards) {
  return cards.children.map(card => {
    const heading = card.children[0] && card.children[0].children.find(child => child.tagName === 'H3');
    return heading ? heading.textContent : card.textContent;
  });
}

test('catalog app renders public snapshot counts, cards and pinned sources', async t => {
  const { parsePublic, inventory, sourceUrl } = await load();
  const profiles = parsePublic(snapshot);
  const counts = inventory(profiles);
  const { $, calls } = await loadCatalog(t, async () => jsonResponse(clone(snapshot)));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, '../ecosystem/apm-public-registry.v1.json');
  assert.equal(calls[0].options.credentials, 'omit');
  assert.equal(calls[0].options.redirect, 'error');
  for (const [id, value] of Object.entries(counts)) assert.equal($(id).textContent, String(value));
  assert.equal($('controls').hidden, false);
  assert.equal($('compare-a').disabled, false);
  assert.equal($('compare-b').disabled, false);
  assert.equal($('results').textContent, profiles.length + ' of ' + profiles.length + ' public profiles');
  assert.deepEqual(cardIds($('cards')), profiles.map(p => p.id));
  const first = $('cards').children[0];
  const source = first.children.find(child => child.tagName === 'A');
  assert.equal(source.href, sourceUrl(profiles[0]));
  assert.equal(source.target, '_blank');
  assert.equal(source.rel, 'noopener noreferrer');
  assert.match(first.textContent, /Not evaluated/);
  assert.match(first.textContent, /Runtime unverified/);
  assert.ok($('repository').children.some(option => option.value === profiles[0].repository));
  assert.ok($('capability').children.some(option => option.value === profiles[0].capabilities[0]));
});

test('catalog app filters cards, shows empty results and restores them on reset', async t => {
  const { parsePublic, filterProfiles } = await load();
  const profiles = parsePublic(snapshot);
  const sample = profiles[0];
  const { $ } = await loadCatalog(t, async () => jsonResponse(clone(snapshot)));
  $('query').value = sample.id.toUpperCase();
  $('query').dispatch('input');
  const queried = filterProfiles(profiles, { query: sample.id });
  assert.equal($('results').textContent, queried.length + ' of ' + profiles.length + ' public profiles');
  assert.deepEqual(cardIds($('cards')), queried.map(p => p.id));
  $('repository').value = sample.repository;
  $('repository').dispatch('change');
  $('capability').value = sample.capabilities[0];
  $('capability').dispatch('change');
  const filtered = filterProfiles(profiles, { query: sample.id, repository: sample.repository, capability: sample.capabilities[0] });
  assert.ok(filtered.length >= 1);
  assert.deepEqual(cardIds($('cards')), filtered.map(p => p.id));
  $('query').value = 'not-a-declared-profile-123';
  $('query').dispatch('input');
  assert.equal($('results').textContent, '0 of ' + profiles.length + ' public profiles');
  assert.equal($('cards').children.length, 1);
  assert.equal($('cards').children[0].textContent, 'No profiles match your filters.');
  assert.equal($('cards').children[0].className, 'empty');
  $('reset').dispatch('click');
  assert.equal($('query').value, '');
  assert.equal($('repository').value, '');
  assert.equal($('capability').value, '');
  assert.equal($('results').textContent, profiles.length + ' of ' + profiles.length + ' public profiles');
  assert.deepEqual(cardIds($('cards')), profiles.map(p => p.id));
});

test('catalog app compares two distinct profiles and rejects a repeated selection', async t => {
  const { parsePublic, compareTags } = await load();
  const profiles = parsePublic(snapshot);
  const first = profiles[0];
  const second = profiles.find(profile => profile.id !== first.id && first.capabilities.some(tag => !profile.capabilities.includes(tag))) || profiles[1];
  const expected = compareTags(first, second);
  const { $ } = await loadCatalog(t, async () => jsonResponse(clone(snapshot)));
  $('compare-a').value = first.id;
  $('compare-b').value = first.id;
  $('compare-b').dispatch('change');
  assert.equal($('comparison').textContent, 'Choose two distinct profiles to compare declared tags.');
  $('compare-b').value = second.id;
  $('compare-b').dispatch('change');
  const text = $('comparison').textContent;
  assert.match(text, /Only first/);
  assert.match(text, /Shared/);
  assert.match(text, /Only second/);
  for (const tag of expected.onlyA) assert.match(text, new RegExp(tag));
  for (const tag of expected.shared) assert.match(text, new RegExp(tag));
  for (const tag of expected.onlyB) assert.match(text, new RegExp(tag));
  if (!expected.shared.length) assert.match(text, /None declared/);
});

test('catalog app rejects private, malformed and unavailable snapshots without rendering them', async t => {
  const secret = 'synthetic-private-profile';
  const cases = [
    async () => jsonResponse({ ...clone(snapshot), visibility: 'PRIVATE', profiles: [{ ...clone(snapshot).profiles[0], id: secret }] }),
    async () => jsonResponse({ schemaVersion: 1, visibility: 'PUBLIC', profiles: 'nope' }),
    async () => jsonResponse(clone(snapshot), false),
    async () => { throw new Error('network down'); },
  ];
  for (const fetchImpl of cases) {
    const { $ } = await loadCatalog(t, fetchImpl);
    assert.equal($('results').textContent, REJECTED);
    assert.equal($('cards').children.length, 0);
    assert.equal($('controls').hidden, true);
    assert.equal($('profiles').textContent, '—');
    assert.doesNotMatch($('results').textContent + $('cards').textContent + $('comparison').textContent, new RegExp(secret));
    assert.doesNotMatch($('results').textContent, /network down|PRIVATE|nope/);
  }
});
