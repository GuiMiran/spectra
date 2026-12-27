// Public presentation boundary, deliberately narrower than APM's local overlay API.
const token = /^[a-z0-9][a-z0-9-]{0,127}$/;
const repository = /^[A-Za-z0-9][A-Za-z0-9-]{0,79}\/[A-Za-z0-9_.-]{1,100}$/;
const sha = /^[a-f0-9]{40}$/;
const fields = ['id','repository','revision','path','blob','capabilities','state','evaluation','runtime'];
const valid = (re,v) => typeof v === 'string' && re.test(v);
const keys = (v,expected) => v && typeof v === 'object' && !Array.isArray(v)
  && Object.keys(v).length === expected.length && expected.every(k=>Object.hasOwn(v,k));
function fail(){throw new Error('Invalid public registry');}
function safeRepository(v){return valid(repository,v)&&!['.','..'].includes(v.split('/')[1]);}
function safePath(v){return typeof v==='string' && v.length<=512 && v.split('/').every(s=>/^[A-Za-z0-9_.-]{1,128}$/.test(s)&&s!=='.'&&s!=='..');}
function checkProfile(p){
  if(!keys(p,fields)||!valid(token,p.id)||!safeRepository(p.repository)||!valid(sha,p.revision)
    ||!valid(sha,p.blob)||!safePath(p.path)||!Array.isArray(p.capabilities)
    ||!p.capabilities.length||p.capabilities.length>32||p.state!=='DECLARED'
    ||p.evaluation!=='NOT_EVALUATED'||p.runtime!=='NOT_VERIFIED')fail();
  const capabilities=Array.from(p.capabilities);
  if(!capabilities.every(c=>valid(token,c))||new Set(capabilities).size!==capabilities.length)fail();
}
export function parsePublic(v){
  if(!keys(v,['schemaVersion','visibility','profiles'])||v.schemaVersion!==1||v.visibility!=='PUBLIC'
    ||!Array.isArray(v.profiles)||v.profiles.length>1024)fail();
  const ids=new Set(), sources=new Set();
  return v.profiles.map(p=>{
    checkProfile(p);
    const key=p.repository.toLowerCase()+':'+p.path;
    if(ids.has(p.id)||sources.has(key))fail();
    ids.add(p.id);sources.add(key);
    return {...p,capabilities:Array.from(p.capabilities).sort()};
  }).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
}
export function inventory(profiles){
  return {profiles:profiles.length,repositories:new Set(profiles.map(p=>p.repository)).size,
    capabilities:new Set(profiles.flatMap(p=>p.capabilities)).size,
    evaluated:profiles.filter(p=>p.evaluation!=='NOT_EVALUATED').length,
    runtimeVerified:profiles.filter(p=>p.runtime!=='NOT_VERIFIED').length};
}
export function filterProfiles(profiles,{query='',repository='',capability=''}={}){
  const q=query.trim().toLowerCase();
  return profiles.filter(p=>(!repository||p.repository===repository)&&(!capability||p.capabilities.includes(capability))
    &&(!q||[p.id,p.repository,...p.capabilities].some(v=>v.toLowerCase().includes(q))));
}
export function compareTags(a,b){
  if(!a||!b||a.id===b.id)throw new Error('Choose two distinct profiles');
  return {shared:a.capabilities.filter(c=>b.capabilities.includes(c)).sort(),
    onlyA:a.capabilities.filter(c=>!b.capabilities.includes(c)).sort(),
    onlyB:b.capabilities.filter(c=>!a.capabilities.includes(c)).sort()};
}
export function sourceUrl(p){checkProfile(p);return 'https://github.com/'+p.repository+'/blob/'+p.revision+'/'+p.path;}
