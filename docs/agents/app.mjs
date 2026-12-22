import {parsePublic,inventory,filterProfiles,compareTags,sourceUrl} from './registry-view.mjs';
const $=id=>document.getElementById(id);
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const option=(select,value)=>{const o=node('option',value);o.value=value;select.append(o);};
function tags(values){
  const n=node('div',undefined,'tags');
  if(!values.length)n.append(node('span','None declared'));
  for(const value of values)n.append(node('span',value,'tag'));
  return n;
}
function card(p){
  const el=node('article',undefined,'profile');
  const head=node('div',undefined,'profile-head');
  head.append(node('p',p.repository,'repo'),node('h3',p.id));
  const status=node('div',undefined,'status');
  status.append(node('span','Declared','declared'),node('span','· Not evaluated'),node('span','· Runtime unverified'));
  const a=node('a','Pinned source · '+p.revision.slice(0,8),'source');a.href=sourceUrl(p);
  a.target='_blank';a.rel='noopener noreferrer';
  el.append(head,status,tags(p.capabilities),a);
  return el;
}
async function start(){
  const response=await fetch('../ecosystem/apm-public-registry.v1.json',{credentials:'omit',redirect:'error'});
  if(!response.ok)throw new Error('Public snapshot unavailable');
  const profiles=parsePublic(await response.json());
  const counts=inventory(profiles);
  for(const [id,value] of Object.entries(counts))$(id).textContent=String(value);
  for(const v of [...new Set(profiles.map(p=>p.repository))].sort())option($('repository'),v);
  for(const v of [...new Set(profiles.flatMap(p=>p.capabilities))].sort())option($('capability'),v);
  for(const id of ['compare-a','compare-b']){
    for(const p of profiles)option($(id),p.id);
    $(id).disabled=false;
  }
  const render=()=>{
    const matches=filterProfiles(profiles,{query:$('query').value,repository:$('repository').value,capability:$('capability').value});
    $('results').textContent=matches.length+' of '+profiles.length+' public profiles';
    $('cards').replaceChildren(...(matches.length?matches.map(card):[node('p','No profiles match your filters.','empty')]));
  };
  const compare=()=>{
    const a=profiles.find(p=>p.id===$('compare-a').value),b=profiles.find(p=>p.id===$('compare-b').value);
    if(!a||!b||a.id===b.id){$('comparison').textContent='Choose two distinct profiles to compare declared tags.';return;}
    const r=compareTags(a,b),grid=node('div',undefined,'comparison-grid');
    for(const [label,values] of [['Only first',r.onlyA],['Shared',r.shared],['Only second',r.onlyB]]){
      const section=node('div');section.append(node('h3',label),tags(values));grid.append(section);
    }
    $('comparison').replaceChildren(grid);
  };
  $('query').addEventListener('input',render);
  for(const id of ['repository','capability'])$(id).addEventListener('change',render);
  $('reset').addEventListener('click',()=>{for(const id of ['query','repository','capability'])$(id).value='';render();});
  for(const id of ['compare-a','compare-b'])$(id).addEventListener('change',compare);
  $('controls').hidden=false;render();
}
start().catch(()=>{$('results').textContent='Public snapshot unavailable or invalid. No profiles displayed.';});
