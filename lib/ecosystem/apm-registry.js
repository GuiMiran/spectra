'use strict';

const LIMIT = 1024;
const TOKEN = /^[a-z0-9][a-z0-9-]{0,127}$/;
const REPOSITORY = /^[A-Za-z0-9][A-Za-z0-9-]{0,79}\/[A-Za-z0-9_.-]{1,100}$/;
const SHA = /^[a-f0-9]{40}$/;
const PATH_SEGMENT = /^[A-Za-z0-9_.-]{1,128}$/;
const PROFILE_FIELDS = ['id','repository','revision','path','blob','capabilities','state','evaluation','runtime'];

function invalid() { throw new Error('Invalid APM registry or query'); }
function exactObject(value, fields) {
  if (!value || typeof value !== 'object' || Array.isArray(value)
      || (Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null)
      || Object.keys(value).length !== fields.length
      || fields.some(k => !Object.prototype.hasOwnProperty.call(value,k))) invalid();
}
function token(value) { return typeof value === 'string' && TOKEN.test(value); }
function sha(value) { return typeof value === 'string' && SHA.test(value); }
function safeRepository(value) {
  return typeof value === 'string' && REPOSITORY.test(value)
    && !['.','..'].includes(value.split('/')[1]);
}
function safePath(value) {
  return typeof value === 'string' && value.length <= 512
    && value.split('/').every(part => PATH_SEGMENT.test(part) && part !== '.' && part !== '..');
}
function sourceKey(profile) { return profile.repository.toLowerCase() + ':' + profile.path; }
function uniqueProfiles(profiles) {
  const ids = new Set(), sources = new Set();
  for (const p of profiles) {
    if (ids.has(p.id) || sources.has(sourceKey(p))) invalid();
    ids.add(p.id); sources.add(sourceKey(p));
  }
}
function compare(a,b) { return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; }

function validateRegistry(value) {
  exactObject(value,['schemaVersion','visibility','profiles']);
  if (value.schemaVersion !== 1 || !['PUBLIC','PRIVATE'].includes(value.visibility)
      || !Array.isArray(value.profiles) || value.profiles.length > LIMIT) invalid();
  const profiles = [];
  for (const p of value.profiles) {
    exactObject(p,PROFILE_FIELDS);
    if (!token(p.id) || !safeRepository(p.repository)
        || !sha(p.revision) || !sha(p.blob) || !safePath(p.path)
        || !Array.isArray(p.capabilities) || p.capabilities.length === 0 || p.capabilities.length > 32
        || p.state !== 'DECLARED' || p.evaluation !== 'NOT_EVALUATED' || p.runtime !== 'NOT_VERIFIED') invalid();
    const capabilities = Array.from(p.capabilities);
    if (!capabilities.every(token) || new Set(capabilities).size !== capabilities.length) invalid();
    profiles.push({ id:p.id, repository:p.repository, revision:p.revision, path:p.path,
      blob:p.blob, capabilities:capabilities.sort(), state:p.state,
      evaluation:p.evaluation, runtime:p.runtime });
  }
  uniqueProfiles(profiles);
  return { schemaVersion: 1, visibility:value.visibility, profiles:profiles.sort(compare) };
}
function combineRegistries(publicRegistry, privateOverlay) {
  const pub = validateRegistry(publicRegistry);
  if (pub.visibility !== 'PUBLIC') invalid();
  const priv = privateOverlay === undefined ? { profiles:[] } : validateRegistry(privateOverlay);
  if (privateOverlay !== undefined && priv.visibility !== 'PRIVATE') invalid();
  const profiles = [...pub.profiles.map(p => ({...p,visibility:'PUBLIC'})),
    ...priv.profiles.map(p => ({...p,visibility:'PRIVATE'}))].sort(compare);
  if (profiles.length > LIMIT) invalid();
  uniqueProfiles(profiles);
  return { schemaVersion:1, authority:'NONE', counts:{
    public:pub.profiles.length, private:priv.profiles.length, total:profiles.length }, profiles };
}
function discover(publicRegistry, capability, privateOverlay) {
  if (!token(capability)) invalid();
  const inventory = combineRegistries(publicRegistry, privateOverlay);
  const candidates = inventory.profiles.filter(p => p.capabilities.includes(capability));
  return { schemaVersion:1, authority:'NONE', counts:inventory.counts, capability,
    status:candidates.length === 0 ? 'GAP' : candidates.length === 1 ? 'CANDIDATE' : 'OVERLAP',
    candidates };
}
module.exports = { validateRegistry, combineRegistries, discover };
