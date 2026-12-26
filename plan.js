// Daily Planner panel (right side of the new tab). Uses helpers from newtab.js: $, dkey, esc, cfg, save, render.
(()=>{
const PLANNER_ID='lgencgejkccffdioaelcgdkfibjlbijo'; // the old standalone Daily Planner extension (one-time import)
let routine=[],log={},day=new Date(),editing=null,lastQ=-1;
// routine: [{id,text,desc}]  same tasks every day
// log: {date:{done:[ids], req:[{id,text,desc}]}}  what was required that day + what was ticked
const todayK=()=>dkey(new Date());
const persist=()=>{markOwn('routine',routine);markOwn('log',log);return chrome.storage.local.set({routine,log})};
const snap=()=>routine.map(t=>({id:t.id,text:t.text,desc:t.desc||''}));
const view=k=>{const r=log[k];return(k<todayK()&&r&&r.req.length)?r.req:routine}; // past days keep the list they had
const doneSet=k=>new Set(log[k]?.done||[]);
const complete=k=>{const req=view(k),d=doneSet(k);return req.length>0&&req.every(t=>d.has(t.id))}; // counts only when ALL tasks are done
const touch=k=>{const r=log[k]=log[k]||{done:[],req:[]};if(k>=todayK()||!r.req.length)r.req=snap();return r};

async function commit(dates=[]){ // save planner data and update the "Daily Planner" heatmap
  await persist();
  if(dates.length){
    let t=cfg.trackers.find(x=>x.source==='planner');
    if(!t){t={id:'planner',type:'manual',user:'',label:'Daily Planner',color:'#c58af9',data:{},source:'planner'};cfg.trackers.push(t)}
    t.data=t.data||{};
    dates.forEach(k=>{if(complete(k))t.data[k]=1;else delete t.data[k]});
    await save();render()}
  renderPlan()}

function renderPlan(){
  const k=dkey(day),l=view(k),d=doneSet(k),editable=l===routine;
  $('#ptitle').textContent=k===todayK()?'Today':day.toLocaleDateString('en',{weekday:'short',month:'short',day:'numeric'});
  $('#plist').innerHTML=l.map(t=>{
    if(editable&&editing===t.id)return `<div class="ti editing" data-id="${t.id}"><div class="tk">
      <input class="fld sm" data-et value="${esc(t.text)}" aria-label="Task"><input class="fld sm" data-ed value="${esc(t.desc||'')}" placeholder="Description (optional)" aria-label="Description"></div>
      <button class="ib" data-save="${t.id}" aria-label="Save">✓</button></div>`;
    return `<div class="ti ${d.has(t.id)?'done':''}"><input type="checkbox" data-c="${t.id}" ${d.has(t.id)?'checked':''} aria-label="Done">
      <div class="tk"><span class="tt">${esc(t.text)}</span>${t.desc?`<span class="dd">${esc(t.desc)}</span>`:''}</div>
      ${editable?`<button class="ib" data-e="${t.id}" aria-label="Edit task">✎</button><button class="ib" data-x="${t.id}" aria-label="Remove task">✕</button>`:''}</div>`}).join('')
    ||'<p class="empty">No tasks yet. Add what you want to do every day.</p>';
  const n=l.filter(t=>d.has(t.id)).length;
  $('#pfill').style.width=(l.length?n/l.length*100:0)+'%';
  $('#pcount').textContent=l.length?`${n}/${l.length}${complete(k)?' · Complete ✓':''}`:'';
  $('#plist [data-et]')?.focus()}

function addTask(){const v=$('#pnew').value.trim();if(!v)return;
  routine.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),text:v,desc:$('#pdesc').value.trim()});
  $('#pnew').value=$('#pdesc').value='';touch(todayK());commit([todayK()])}
function saveEdit(id){const it=$(`#plist [data-id="${id}"]`),t=routine.find(x=>x.id===id);if(!it||!t)return;
  const v=it.querySelector('[data-et]').value.trim();if(v)t.text=v;t.desc=it.querySelector('[data-ed]').value.trim();
  editing=null;touch(todayK());commit([])}

$('#pnew').onkeydown=$('#pdesc').onkeydown=e=>{if(e.key==='Enter')addTask()};
$('#plist').addEventListener('change',e=>{const c=e.target.closest('[data-c]');if(!c)return;
  const k=dkey(day),r=touch(k),i=r.done.indexOf(c.dataset.c);i<0?r.done.push(c.dataset.c):r.done.splice(i,1);commit([k])});
$('#plist').addEventListener('click',e=>{const x=e.target.closest('[data-x]'),ed=e.target.closest('[data-e]'),sv=e.target.closest('[data-save]');
  if(x){routine=routine.filter(t=>t.id!==x.dataset.x);touch(todayK());commit([todayK()])}
  if(ed){editing=ed.dataset.e;renderPlan()}
  if(sv)saveEdit(sv.dataset.save)});
$('#plist').addEventListener('keydown',e=>{const it=e.target.closest('.editing');if(!it)return;
  if(e.key==='Enter')saveEdit(it.dataset.id);if(e.key==='Escape'){editing=null;renderPlan()}});
$('#pprev').onclick=()=>{day.setDate(day.getDate()-1);editing=null;renderPlan()};
$('#pnext').onclick=()=>{day.setDate(day.getDate()+1);editing=null;renderPlan()};

// a random quote appears when you hover the day title; the list is edited in the Quotes widget's settings
const qs=()=>quotes.filter(q=>q&&q.trim());
function pick(){const L=qs();if(L.length===1)return L[0];let i;do{i=Math.floor(Math.random()*L.length)}while(i===lastQ);lastQ=i;return L[i]}
const showTip=()=>{$('#ptip').textContent=qs().length?pick():'No quotes yet. Add some in a Quotes widget.';$('#ptip').hidden=false};
const hideTip=()=>$('#ptip').hidden=true;
$('#ptitle').onmouseenter=$('#ptitle').onfocus=showTip;$('#ptitle').onmouseleave=$('#ptitle').onblur=hideTip;

(async()=>{
  const v=await new Promise(r=>chrome.storage.local.get(['routine','log','plannerImported'],r));
  routine=v.routine||[];log=v.log||{};
  if(!routine.length&&!v.plannerImported){ // one-time import from the old standalone planner (if it is installed and updated)
    try{const r=await chrome.runtime.sendMessage(PLANNER_ID,{type:'planner-export'});
      if(r?.ok&&(r.routine?.length||r.quotes?.length)){routine=r.routine||[];log=r.log||{};if(r.quotes?.length&&!quotes.length){quotes=r.quotes;await saveQuotes();applyLayout()}await persist();await chrome.storage.local.set({plannerImported:1})}}catch{}}
  renderPlan();
  chrome.storage.onChanged.addListener(c=>{
    if((c.routine&&!isOwn('routine',c.routine.newValue||[]))||(c.log&&!isOwn('log',c.log.newValue||{}))){if(c.routine)routine=c.routine.newValue||[];if(c.log)log=c.log.newValue||{};renderPlan()}})
})();
})();
