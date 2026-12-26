const $=s=>document.querySelector(s),pad=n=>String(n).padStart(2,'0');
const store={get:k=>new Promise(r=>chrome.storage.local.get(k,v=>r(v[k]))),set:(k,v)=>new Promise(r=>chrome.storage.local.set({[k]:v},r))};
const dkey=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const NAMES={github:'GitHub',leetcode:'LeetCode',codeforces:'Codeforces',hackerrank:'HackerRank',codechef:'CodeChef',atcoder:'AtCoder',tryhackme:'TryHackMe',manual:'Manual',custom:'Custom site'};
const COLORS={github:'#4cc38a',leetcode:'#ffa116',codeforces:'#5ab0ff',hackerrank:'#2ec866',codechef:'#c9a27a',atcoder:'#9aa5b1',tryhackme:'#c12d2d',manual:'#c58af9',custom:'#8b7cf6'};
const FONTS={browser:'"Google Sans",Roboto,Arial,sans-serif',rounded:'ui-rounded,"SF Pro Rounded","Hiragino Maru Gothic ProN","Varela Round",system-ui,sans-serif',humanist:'Optima,Candara,"Segoe UI",sans-serif',system:'system-ui,sans-serif',serif:'Georgia,serif',elegant:'Palatino,"Palatino Linotype","Book Antiqua",serif',typewriter:'"Courier New",Courier,monospace',mono:'ui-monospace,Consolas,monospace'};
const FONT_NAMES={browser:'Google Sans',rounded:'Rounded',humanist:'Humanist',system:'System',serif:'Serif',elegant:'Elegant serif',typewriter:'Typewriter',mono:'Monospace'};
let customFonts=[]; // fonts you added yourself: [{name,data}]
const fontFamily=k=>k&&k.startsWith('f:')&&customFonts.some(f=>f.name===k.slice(2))?`"${k.slice(2)}",system-ui,sans-serif`:(FONTS[k]||FONTS.browser);
async function registerFont(f){try{const ff=new FontFace(f.name,`url(${f.data})`);await ff.load();document.fonts.add(ff)}catch{}}
function drawFontOptions(){const sel=$('#font'),sig=customFonts.map(f=>f.name).join('|');
  if(sel._sig!==sig){sel._sig=sig;sel.innerHTML=Object.entries(FONT_NAMES).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')+(customFonts.length?'<optgroup label="Your fonts">'+customFonts.map(f=>`<option value="f:${esc(f.name)}">${esc(f.name)}</option>`).join('')+'</optgroup>':'')}}
const DEF={theme:'dark',custom:'#3b5bdb',a:.6,blur:14,days:90,font:'browser'};
let quotes=[]; // your quotes: shown by Quotes widgets and on hover in the planner
let readyRes;const ready=new Promise(r=>readyRes=r); // resolves once the saved settings are loaded
function normalizeWidgets(){
  if(!Array.isArray(cfg.widgets))cfg.widgets=['tracker','planner'].map(t=>mkWidget(t,cfg.layout?.[t]||{})); // migrate the old two-box layout
  delete cfg.layout;
  cfg.widgets=cfg.widgets.map(w=>w.type==='greeting'?{...mkWidget('quotes'),x:w.x,y:w.y,w:w.w,h:w.h,on:w.on}:w.type==='countdown'?{...mkWidget('timer'),x:w.x,y:w.y,w:w.w,h:w.h,on:w.on}:w) // Greeting became Quotes, Countdown became Timer
    .filter(w=>WTYPES[w.type]).map(w=>{const T=WTYPES[w.type],o={...clone(T.opts||{}),...w.opts};
      if(w.type==='tracker'&&!(w.opts&&w.opts.days)&&cfg.ui?.days)o.days=cfg.ui.days; // range used to be a global setting
      const v=T.variants.some(x=>x[0]===w.variant)?w.variant:T.variants[0][0];
      if(w.type==='visualizer'){if(w.opts&&w.opts.color&&w.opts.theme===undefined){o.theme='custom';o.c1=o.c2=o.c3=w.opts.color}delete o.color} // one colour became a theme
      return {...mkWidget(w.type),...w,variant:v,style:{...STYLE0,...T.style0,...w.style},opts:o}})}
const flags={tracker:true,planner:true}; // popup on/off switches
const STALE=30*60*1000;
let cfg={trackers:[],ui:{...DEF}},cache={};

const nd=s=>s.split('-').map((x,i)=>i?x.padStart(2,'0'):x).join('-');
// Universal tracker: best-effort page discovery plus optional user-defined API/DOM mapping.
const validDate=v=>{if(v===null||v===undefined)return '';let d;
  if(typeof v==='number'||/^\d{10,13}$/.test(String(v))){let n=Number(v);if(String(Math.trunc(n)).length===13)n/=1000;d=new Date(n*1000)}
  else d=new Date(String(v));if(!Number.isFinite(d.getTime()))return '';
  return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const getPath=(obj,path)=>{if(!path)return obj;return path.split('.').filter(Boolean).reduce((v,k)=>v==null?undefined:(/^\d+$/.test(k)?v[+k]:v[k]),obj)};
function addActivity(out,date,count){const k=validDate(date),n=Math.max(0,Number(count)||0);if(k&&n)out[k]=(out[k]||0)+n}
function discoverJson(node,out,depth=0){if(!node||depth>8)return;
  if(Array.isArray(node)){node.forEach(x=>discoverJson(x,out,depth+1));return}
  if(typeof node!=='object')return;
  const keys=Object.keys(node),dk=keys.find(k=>/^(date|day|createdAt|created_at|timestamp|time|completedAt|completed_at)$/i.test(k));
  const ck=keys.find(k=>/^(count|value|total|activity|contributions|submissions|completed|points)$/i.test(k));
  if(dk&&ck)addActivity(out,node[dk],node[ck]);
  for(const v of Object.values(node))if(v&&typeof v==='object')discoverJson(v,out,depth+1);
}
function discoverHtml(html,config={}){const doc=new DOMParser().parseFromString(html,'text/html'),out={};
  if(config.selector){try{doc.querySelectorAll(config.selector).forEach(el=>{
    const dateAttr=config.dateAttr||'data-date',countAttr=config.countAttr||'aria-label';
    const date=dateAttr==='text'?el.textContent:el.getAttribute(dateAttr);
    let count=countAttr==='text'?el.textContent:el.getAttribute(countAttr);
    if(count==null)count=el.getAttribute('title')||el.textContent;
    const m=String(count??'').match(/[\d,]+/);addActivity(out,date,m?m[0].replace(/,/g,''):count);
  })}catch{}}
  // Common contribution-calendar conventions used by many learning and coding sites.
  doc.querySelectorAll('[data-date],[datetime],[data-day],[data-timestamp]').forEach(el=>{
    const date=el.getAttribute('data-date')||el.getAttribute('datetime')||el.getAttribute('data-day')||el.getAttribute('data-timestamp');
    const label=el.getAttribute('aria-label')||el.getAttribute('title')||el.textContent||'';
    const m=String(label).match(/[\d,]+/);addActivity(out,date,m?m[0].replace(/,/g,''):(el.getAttribute('data-count')||el.getAttribute('data-level')));
  });
  doc.querySelectorAll('script[type="application/json"],script#__NEXT_DATA__').forEach(el=>{try{discoverJson(JSON.parse(el.textContent),out)}catch{}});
  return out}
async function requestCustomAccess(t){const origins=[new URL(t.url).origin+'/*'];if(t.custom?.api){const a=new URL(t.custom.api.replace(/\{username\}/g,encodeURIComponent(t.user||'')),t.url);origins.push(a.origin+'/*')}const unique=[...new Set(origins)];return chrome.permissions.request({origins:unique})}
async function customSite(t){const cfg=t.custom||{},profile=new URL(t.url),out={};let html='';
  if(cfg.api){let endpoint=cfg.api.replace(/\{username\}/g,encodeURIComponent(t.user||''));const u=new URL(endpoint,profile.href);
    // Let the browser attach cookies already stored for this API origin. Cookies are never read or stored by the extension.
    const r=await fetch(u.href,{credentials:'include',cache:'no-store'});if(!r.ok)throw new Error(`Custom API returned HTTP ${r.status}`);
    const body=await r.json(),selected=getPath(body,cfg.jsonPath||'');
    if(Array.isArray(selected)){selected.forEach(row=>addActivity(out,getPath(row,cfg.dateField||'date'),getPath(row,cfg.countField||'count')))}
    else if(selected&&typeof selected==='object'){
      const keys=Object.keys(selected);if(keys.some(k=>/^\d{4}-\d{2}-\d{2}$/.test(k)))keys.forEach(k=>addActivity(out,k,selected[k]));else discoverJson(selected,out)
    }else discoverJson(selected,out);
  }
  if(!cfg.api||cfg.selector||!Object.keys(out).length){// Browser-managed cookies are sent only for this site's origin when its cookie policy permits it.
    const r=await fetch(t.url,{credentials:'include',cache:'no-store'});if(!r.ok)throw new Error(`Profile page returned HTTP ${r.status}`);html=await r.text();
    Object.assign(out,discoverHtml(html,cfg));
    if(!Object.keys(out).length){const scripts=[...html.matchAll(/(?:__NEXT_DATA__|__INITIAL_STATE__|initialState|activityData)\s*[=:]\s*(\{[\s\S]*?\})\s*;?/g)];for(const m of scripts){try{discoverJson(JSON.parse(m[1]),out)}catch{}}}
  }
  if(!Object.keys(out).length)throw new Error('No daily activity found. If this site requires sign-in, make sure you are logged in and that its cookie/CORS policy permits credentialed requests. Then configure an API endpoint or CSS selector below the profile link.');
  return {data:out,note:'Auto/custom activity'}
}

const F={
 async github(u){
  try{const t=await (await fetch(`https://github.com/users/${encodeURIComponent(u)}/contributions`)).text(),ids={},o={};
   for(const m of t.matchAll(/data-date="([\d-]+)"[^>]*?id="([^"]+)"/g))ids[m[2]]=m[1];
   for(const m of t.matchAll(/for="([^"]+)"[^>]*>\s*(\d+|No) contribution/g)){const d=ids[m[1]];if(d&&m[2]!=='No')o[d]=+m[2]}
   if(Object.keys(ids).length)return {data:o}}catch{}
  const j=await (await fetch(`https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(u)}?y=last`)).json();
  if(!j.contributions)throw new Error('User not found');const o={};j.contributions.forEach(c=>{if(c.count)o[c.date]=c.count});return {data:o}},
 async leetcode(u){const y=new Date().getFullYear(),o={};let solved;
  for(const yr of [y,y-1]){
   const r=await fetch('https://leetcode.com/graphql',{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({query:'query($u:String!,$y:Int){matchedUser(username:$u){submitStats{acSubmissionNum{difficulty count}} userCalendar(year:$y){submissionCalendar}}}',variables:{u,y:yr}})});
   const m=(await r.json()).data?.matchedUser;if(!m)throw new Error('User not found');
   const c=JSON.parse(m.userCalendar.submissionCalendar);for(const t in c)o[new Date(t*1000).toISOString().slice(0,10)]=c[t];
   solved=m.submitStats.acSubmissionNum.find(x=>x.difficulty==='All')?.count}
  return {data:o,note:`${solved} solved`}},
 async codeforces(u){const j=await (await fetch(`https://codeforces.com/api/user.status?handle=${encodeURIComponent(u)}&from=1&count=10000`)).json();
  if(j.status!=='OK')throw new Error(j.comment||'User not found');const o={};
  j.result.forEach(s=>{if(s.verdict==='OK'){const k=dkey(new Date(s.creationTimeSeconds*1000));o[k]=(o[k]||0)+1}});return {data:o}},
 async hackerrank(u){const j=await (await fetch(`https://www.hackerrank.com/rest/hackers/${encodeURIComponent(u)}/submission_histories`)).json();
  const src=j.models||j,o={};if(typeof src!=='object')throw new Error('User not found');for(const k in src)o[nd(k)]=+src[k];return {data:o}},
 async codechef(u){const t=await (await fetch(`https://www.codechef.com/users/${encodeURIComponent(u)}`)).text();
  const m=t.match(/userDailySubmissionsStats\s*=\s*(\[.*?\]);/s);if(!m)throw new Error('Profile not readable');
  const o={};JSON.parse(m[1]).forEach(x=>o[nd(x.date)]=+x.value);return {data:o}},
 async atcoder(u){const from=Math.floor(Date.now()/1000)-400*86400;
  const a=await (await fetch(`https://kenkoooo.com/atcoder/atcoder-api/v3/user/submissions?user=${encodeURIComponent(u)}&from_second=${from}`)).json();
  const o={};a.forEach(s=>{if(s.result==='AC'){const k=dkey(new Date(s.epoch_second*1000));o[k]=(o[k]||0)+1}});return {data:o}},
 async custom(t){return customSite(t)},
 async tryhackme(u){const years=[new Date().getFullYear(),new Date().getFullYear()-1],o={};
  for(const year of years){const r=await fetch(`https://tryhackme.com/api/v2/public-profile/yearly-activity?username=${encodeURIComponent(u)}&year=${year}`);
   if(!r.ok)throw new Error(r.status===429?'TryHackMe rate-limited the request':'TryHackMe activity API unavailable');
   const j=await r.json(),d=j.data||j,items=d.yearlyActivity||[];
   if(!Array.isArray(items))throw new Error('Unexpected TryHackMe activity response');
   items.forEach(x=>{if(x.date&&Number(x.count)>0)o[String(x.date).slice(0,10)]=Number(x.count)});
  }
  if(!Object.keys(o).length){const r=await fetch(`https://tryhackme.com/api/v2/public-profile?username=${encodeURIComponent(u)}`);
   if(!r.ok)throw new Error('Could not read public TryHackMe profile');const j=await r.json(),d=j.data||j;
   if(!d.username)throw new Error('Username not found or profile is private');
   return {data:o,note:`${d.totalPoints??'—'} points · ${d.completedRoomsNumber??'—'} rooms`};}
  return {data:o}}};

// our own writes come back as storage change events: remember them so they never overwrite newer in-memory edits
const ownW={};const markOwn=(k,v)=>{(ownW[k]=ownW[k]||[]).push(JSON.stringify(v));if(ownW[k].length>40)ownW[k].shift()};
const isOwn=(k,v)=>(ownW[k]||[]).includes(JSON.stringify(v));
const save=()=>{markOwn('cfg',cfg);return Promise.all([store.set('cfg',cfg),store.set('cache',cache)])};
const saveQuotes=()=>{markOwn('quotes',quotes);return store.set('quotes',quotes)};
async function load(){
  // Read all startup settings in one storage round-trip instead of several sequential ones.
  const v=await new Promise(r=>chrome.storage.local.get(['cfg','cache','quotes','fonts','bg'],r));
  const c=v.cfg,had=!!c&&(c.widgets||c.layout||(c.trackers&&c.trackers.length));
  if(c)cfg=c;if(cfg.setup===undefined)cfg.setup=!!had;cfg.ui={...DEF,...cfg.ui};normalizeWidgets();
  if(!['light','dark','custom'].includes(cfg.ui.theme))cfg.ui.theme='dark';
  (cfg.trackers||[]).forEach(t=>{const x=' · '+t.user;if(t.user&&t.label&&t.label.endsWith(x))t.label=t.label.slice(0,-x.length)});
  cache=v.cache||{};if(cache.__v!==2)cache={__v:2};quotes=v.quotes||[];customFonts=v.fonts||[];
   (cfg.trackers||[]).forEach(t=>{if(t.type==='manual'&&t.url){const p=parseLink(t.url);if(p){t.type=p.type;t.user=p.user;t.color=COLORS[p.type]||t.color;if(t.label==='tryhackme.com')t.label=NAMES.tryhackme;}else{t.type='custom';t.custom=t.custom||{api:'',jsonPath:'',dateField:'date',countField:'count',selector:'',dateAttr:'data-date',countAttr:'aria-label'};t.color=t.color||COLORS.custom;}}});
  // Load only the selected custom font; loading every saved font delays first paint.
  if(cfg.ui.font&&cfg.ui.font.startsWith('f:')){const f=customFonts.find(x=>x.name===cfg.ui.font.slice(2));if(f)await registerFont(f)}
  setBg(v.bg);
}
const setBg=u=>{const v=u?`url(${u})`:'';$('#bg').style.backgroundImage=v;$('#thumb').style.backgroundImage=v;$('#lv').style.backgroundImage=v};

const mixWhite=(hex,t)=>{const n=parseInt(hex.slice(1),16);return 'rgb('+[n>>16&255,n>>8&255,n&255].map(v=>Math.round(v+(255-v)*t)).join(',')+')'};
const tintOf=hex=>{const n=parseInt(hex.slice(1),16);return [n>>16&255,n>>8&255,n&255].map(v=>Math.round(v*.3)).join(',')};
function applyUI(){
  const u=cfg.ui,s=document.documentElement.style;
  document.documentElement.dataset.theme=u.theme;
  s.setProperty('--a',u.a);s.setProperty('--blur',u.blur+'px');s.setProperty('--font',fontFamily(u.font));
  if(u.theme==='custom'){s.setProperty('--tint',tintOf(u.custom));s.setProperty('--btn',mixWhite(u.custom,.82));s.setProperty('--btnt','rgb('+tintOf(u.custom)+')')}
  else{s.removeProperty('--tint');s.removeProperty('--btn');s.removeProperty('--btnt')}
  $('#ccw').hidden=u.theme!=='custom';$('#ccw').style.background=u.custom;$('#cc').value=u.custom;
  document.querySelectorAll('#theme [data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===u.theme));
  $('#a').value=u.a;$('#ao').textContent=Math.round(u.a*100)+'%';$('#blur').value=u.blur;$('#bo').textContent=u.blur+' px';drawFontOptions();$('#font').value=u.font.startsWith('f:')?(customFonts.some(f=>'f:'+f.name===u.font)?u.font:'browser'):(FONTS[u.font]?u.font:'browser');$('#frem').hidden=!u.font.startsWith('f:')}
const sigOf=(w,T)=>{const o={...w.opts};(T.volatile||[]).forEach(k=>delete o[k]);return JSON.stringify([w.variant,o,T.dep?T.dep():0])};
function applyLayout(){ // create, place, stack and style every widget from its saved box (later in the list = on top)
  const live=new Set();
  (cfg.widgets||[]).forEach((w,i)=>{
    const T=WTYPES[w.type];let el;
    if(T.el)el=$(T.el);
    else{el=document.getElementById('w-'+w.id);
      if(!el){el=document.createElement('section');el.id='w-'+w.id;el.className='widget wd';el.dataset.type=w.type;el.innerHTML='<div class="wb"></div>';$('#widgets').appendChild(el)}}
    live.add(el.id);
    const s=w.style||STYLE0,st=el.style,set=(p,v,u='')=>v==null?st.removeProperty(p):st.setProperty(p,v+u);
    Object.assign(st,{left:w.x+'vw',top:w.y+'vh',width:w.w+'vw',height:w.h+'vh',right:'auto',bottom:'auto',zIndex:i+1});
    el.hidden=w.on===false||flags[w.type]===false;
    el.dataset.v=w.variant;el.dataset.bg=s.bg||'glass';
    if(s.theme)el.dataset.theme=s.theme;else delete el.dataset.theme;
    set('--tint',s.theme==='custom'?tintOf(s.custom):null);
    set('--a',s.a);set('--blur',s.blur,'px');set('--r',s.radius,'px');set('--acc',s.accent);
    const sig=sigOf(w,T);
    if(el._sig!==sig){el._sig=sig;if(T.el)T.refresh&&T.refresh(w);else T.render(el.querySelector('.wb'),w)}});
  for(const T of Object.values(WTYPES))if(T.el&&!(cfg.widgets||[]).some(w=>WTYPES[w.type]===T))$(T.el).hidden=true;
  document.querySelectorAll('#widgets .wd').forEach(e=>{if(!live.has(e.id)){clearInterval(e._t);cancelAnimationFrame(e._raf);clearTimeout(e._s);e.remove()}});
  if(window.refreshPreview)refreshPreview()}
function tab(k){$('#pa').hidden=k!=='a';$('#pl').hidden=k!=='l';$('#dlg').classList.toggle('wide',k==='l');$('#dbody').scrollTop=0;
  document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('on',b.dataset.tab===k));if(k==='l')openLayout()}

function groups(n=90){ // the last n days (ending today), split into one list of days per month
  const e=new Date();e.setHours(0,0,0,0);const out=[];
  for(let i=n-1;i>=0;i--){const d=new Date(e);d.setDate(e.getDate()-i);const l=out[out.length-1];
    l&&l[0].getMonth()===d.getMonth()?l.push(d):out.push([d])}
  return out}
function normUrl(raw){try{const u=new URL(/^https?:/.test(raw)?raw:'https://'+raw);return /^https?:$/.test(u.protocol)?u.href:''}catch{return ''}}
function linkOf(t){if(t.url)return t.url;const u=encodeURIComponent(t.user||'');if(!u)return '';
  return {github:`https://github.com/${u}`,leetcode:`https://leetcode.com/u/${u}`,codeforces:`https://codeforces.com/profile/${u}`,
    hackerrank:`https://www.hackerrank.com/profile/${u}`,codechef:`https://www.codechef.com/users/${u}`,atcoder:`https://atcoder.jp/users/${u}`,tryhackme:`https://tryhackme.com/p/${u}`}[t.type]||''}
function streak(data){const d=new Date();d.setHours(0,0,0,0);if(!data[dkey(d)])d.setDate(d.getDate()-1);
  let n=0;while(data[dkey(d)]){n++;d.setDate(d.getDate()-1)}return n}

function render(){
  const tw=(cfg.widgets||[]).find(w=>w.type==='tracker'),dense=tw?.variant==='dense',showPl=tw?.opts?.planner!==false;
  const ms=groups(+tw?.opts?.days||90),pd='<em></em>',S=dense?8:11,G=dense?2:3; // square size and gap
  const lay=ms.map(ds=>{const lead=ds[0].getDay(),c7=Math.ceil((lead+ds.length)/7);return {lead,c7,trail:c7*7-lead-ds.length}});
  const tpl=lay.map((l,i)=>`repeat(${l.c7},${S}px)`+(i<lay.length-1?` ${S}px`:'')).join(' ');
  $('#list').innerHTML=(cfg.trackers||[]).filter(t=>t.source!=='planner'||showPl).map(t=>{
    const c=cache[t.id]||{},data=t.type==='manual'?(t.data||{}):(c.data||{});
    const nz=Object.values(data).sort((a,b)=>a-b),p=Math.max(1,nz[Math.floor(nz.length*.9)]||1);
    let cells='';
    ms.forEach((ds,i)=>{
      cells+=pd.repeat(lay[i].lead)+ds.map(d=>{const k=dkey(d),v=data[k]||0,l=v?Math.min(4,Math.ceil(4*v/p)):0;
        return `<span data-d="${k}" title="${v} on ${d.toDateString()}" ${l?`style="background:color-mix(in srgb,${t.color} ${[0,30,50,75,100][l]}%,transparent)"`:''}></span>`}).join('')+pd.repeat(lay[i].trail);
      if(i<ms.length-1)cells+=pd.repeat(7)});
    const name=esc(t.label||NAMES[t.type]),link=linkOf(t);
    return `<section class="p"><div class="t"><b><i class="dot" style="background:${t.color}"></i>${link?`<a class="tl" href="${esc(link)}" target="_blank" rel="noopener" title="Open ${name}">${name}</a>`:name}</b>${c.note?`<small style="opacity:.65;margin-left:8px">${esc(c.note)}</small>`:''}
      <span title="${c.error||'Current streak'}">${c.error?'⚠ ':''}🔥 ${streak(data)}</span></div>
      <div class="hw"><div class="h ${t.type==='manual'?'m':''}" data-m="${t.id}" style="gap:${G}px;grid-template-columns:${tpl};grid-template-rows:repeat(7,${S}px)">${cells}</div></div></section>`}).join('')
    ||'<p class="empty">No platforms yet. Open settings (⚙) to add GitHub, LeetCode or any other site.</p>';
  document.querySelectorAll('.hw').forEach(e=>e.scrollLeft=e.scrollWidth)} // show the latest months first

function drawTList(){$('#tlist').innerHTML=cfg.trackers.filter(t=>t.source!=='planner').map(t=>{const sub=t.type==='manual'?'manual':(t.type==='custom'?new URL(t.url).hostname:t.user);
  return `<div class="pr"><label class="cw s" style="background:${esc(t.color)}"><input type="color" value="${esc(t.color)}" data-col="${t.id}" aria-label="Platform color"></label>
  <span class="n"><span class="nm" contenteditable="true" spellcheck="false" role="textbox" aria-label="Platform label" data-lab="${t.id}">${esc(t.label||NAMES[t.type])}</span>${sub?`<span class="u">· ${esc(sub)}</span>`:''}</span>
  ${t.type==='custom'?`<details class="ucfg" style="flex-basis:100%;padding:0 0 10px 44px"><summary style="cursor:pointer;color:var(--mut);font-size:12px">Configure activity source</summary>
    <input class="fld" data-custom="api" data-id="${t.id}" value="${esc(t.custom?.api||'')}" placeholder="API URL (optional; use {username})" style="margin:6px 0">
    <input class="fld" data-custom="jsonPath" data-id="${t.id}" value="${esc(t.custom?.jsonPath||'')}" placeholder="JSON path to activity array (e.g. data.days)" style="margin:6px 0">
    <div style="display:flex;gap:6px"><input class="fld" data-custom="dateField" data-id="${t.id}" value="${esc(t.custom?.dateField||'date')}" placeholder="Date field" ><input class="fld" data-custom="countField" data-id="${t.id}" value="${esc(t.custom?.countField||'count')}" placeholder="Count field"></div>
    <input class="fld" data-custom="selector" data-id="${t.id}" value="${esc(t.custom?.selector||'')}" placeholder="CSS selector for daily activity cells (optional)" style="margin:6px 0">
    <div style="display:flex;gap:6px"><input class="fld" data-custom="dateAttr" data-id="${t.id}" value="${esc(t.custom?.dateAttr||'data-date')}" placeholder="Date attribute"><input class="fld" data-custom="countAttr" data-id="${t.id}" value="${esc(t.custom?.countAttr||'aria-label')}" placeholder="Count attribute"></div>
    <button class="tx" data-test="${t.id}" style="margin-top:7px">Save &amp; sync</button></details>`:''}
  <button class="ib" data-del="${t.id}" aria-label="Remove platform">✕</button></div>`}).join('')}
$('#tlist').addEventListener('change',async e=>{const k=e.target.dataset.custom,id=e.target.dataset.id;if(!k||!id)return;const t=cfg.trackers.find(x=>x.id===id);if(!t)return;t.custom=t.custom||{};t.custom[k]=e.target.value.trim();await save()});
$('#tlist').addEventListener('click',e=>{const b=e.target.closest('[data-test]');if(b){const t=cfg.trackers.find(x=>x.id===b.dataset.test);if(t){requestCustomAccess(t).then(ok=>{if(!ok){alert('Website access was not granted.');return}delete cache[t.id];save().then(()=>sync(true))}).catch(err=>alert(err.message||'Could not request website access.'))}}});
$('#tlist').oninput=e=>{const i=e.target.dataset.col;if(!i)return;const t=cfg.trackers.find(x=>x.id===i);t.color=e.target.value;e.target.parentNode.style.background=t.color;render()};
$('#tlist').onchange=e=>{if(e.target.dataset.col)save()};
$('#tlist').addEventListener('focusout',e=>{const i=e.target.dataset.lab;if(!i)return;const t=cfg.trackers.find(x=>x.id===i);if(!t)return;
  t.label=e.target.textContent.trim()||NAMES[t.type];e.target.textContent=t.label;save();render()});
$('#tlist').onkeydown=e=>{if(e.target.dataset.lab&&e.key==='Enter'){e.preventDefault();e.target.blur()}};
async function sync(force){
  // Fetch independent services concurrently, then persist and repaint only once.
  const jobs=cfg.trackers.filter(t=>!['manual'].includes(t.type)).filter(t=>{
    const c=cache[t.id];return force||!(c?.data&&!c.error&&Date.now()-c.at<STALE);
  });
  if(!jobs.length)return;
  await Promise.all(jobs.map(async t=>{
    const c=cache[t.id];
    try{const r=t.type==='custom'?await F.custom(t):await F[t.type](t.user);cache[t.id]={data:r.data,note:r.note,at:Date.now()}}
    catch(e){cache[t.id]={...c,error:`${e.message||'Could not load'}. Showing last saved data.`}}
  }));
  await save();render();
}

$('#bgchg').onclick=()=>$('#bgfile').click();
$('#bgfile').onchange=e=>{const f=e.target.files[0];if(!f)return;const img=new Image();
  img.onload=async()=>{const k=Math.min(1,2560/img.width),c=document.createElement('canvas');c.width=img.width*k;c.height=img.height*k;
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);const url=c.toDataURL('image/jpeg',.88);await store.set('bg',url);setBg(url)};
  img.src=URL.createObjectURL(f)};
$('#bgreset').onclick=async()=>{await store.set('bg','');setBg('')};

document.addEventListener('click',async e=>{
  const s=e.target.closest('.h.m span');
  if(s&&cfg.trackers.find(x=>x.id===s.parentElement.dataset.m)?.source!=='planner'){const t=cfg.trackers.find(x=>x.id===s.parentElement.dataset.m),k=s.dataset.d;t.data=t.data||{};
    t.data[k]=Math.max(0,(t.data[k]||0)+(e.shiftKey?-1:1));if(!t.data[k])delete t.data[k];await save();render()}
  const d=e.target.closest('[data-del]');
  if(d){cfg.trackers=cfg.trackers.filter(x=>x.id!==d.dataset.del);delete cache[d.dataset.del];await save();drawTList();render()}
  const th=e.target.closest('#theme [data-v]');if(th){cfg.ui.theme=th.dataset.v;await save();applyUI()}
  const tb=e.target.closest('[data-tab]');if(tb)tab(tb.dataset.tab)});
const setUI=(id,key,num)=>$('#'+id).oninput=async e=>{cfg.ui[key]=num?+e.target.value:e.target.value;await save();applyUI();render()};
$('#cc').oninput=async e=>{cfg.ui.custom=e.target.value;await save();applyUI()};
setUI('a','a',1);setUI('blur','blur',1);setUI('font','font');
function openSettings(){drawTList();$('#dlg').showModal()}
$('#fpick').onclick=()=>$('#ffile').click();
$('#ffile').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;const err=$('#ferr');err.textContent='';
  const name=($('#fname').value.trim()||f.name.replace(/\.[^.]+$/,'')).replace(/["'\\<>]/g,'').slice(0,40)||'My font';
  if(f.size>8*1024*1024){err.textContent='That file is over 8 MB.';return}
  const data=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(f)});
  try{const ff=new FontFace(name,`url(${data})`);await ff.load();document.fonts.add(ff)}catch{err.textContent='That file isn\u2019t a usable font.';return}
  customFonts=customFonts.filter(x=>x.name!==name);customFonts.push({name,data});await store.set('fonts',customFonts);
  cfg.ui.font='f:'+name;$('#fname').value='';await save();applyUI();render()};
$('#frem').onclick=async()=>{const n=cfg.ui.font.slice(2);customFonts=customFonts.filter(x=>x.name!==n);await store.set('fonts',customFonts);cfg.ui.font='browser';await save();applyUI();render()};
$('#close').onclick=()=>$('#dlg').close();
$('#refresh').onclick=()=>sync(true);
function parseLink(s){
  let u;try{u=new URL(/^https?:/.test(s)?s:'https://'+s)}catch{return null}
  const h=u.hostname.replace(/^www\./,''),p=u.pathname.split('/').filter(Boolean);
  if(h==='github.com'&&p[0])return {type:'github',user:p[0]};
  if(h==='leetcode.com'&&p.length)return {type:'leetcode',user:p[0]==='u'?p[1]:p[0]};
  if(h==='codeforces.com'&&p[0]==='profile'&&p[1])return {type:'codeforces',user:p[1]};
  if(h==='hackerrank.com'){const x=p[0]==='profile'?p[1]:p[0];if(x)return {type:'hackerrank',user:x}}
  if(h==='codechef.com'&&p[0]==='users'&&p[1])return {type:'codechef',user:p[1]};
  if(h==='atcoder.jp'&&p[0]==='users'&&p[1])return {type:'atcoder',user:p[1]};
  if(h==='tryhackme.com'&&p[0]==='p'&&p[1])return {type:'tryhackme',user:p[1]};
  return null}
$('#link').oninput=()=>{$('#er').textContent='';const p=parseLink($('#link').value);if(p){$('#color').value=COLORS[p.type];$('#cow').style.background=COLORS[p.type]}else if(normUrl($('#link').value)){$('#color').value=COLORS.custom;$('#cow').style.background=COLORS.custom}};
$('#color').oninput=e=>$('#cow').style.background=e.target.value;
$('#add').onclick=async()=>{
  const raw=$('#link').value.trim(),label=$('#label').value.trim(),er=$('#er');
  if(!raw&&!label){er.textContent='Paste a link or enter a label.';return}
  if(raw&&!normUrl(raw)){er.textContent='That doesn’t look like a link.';return}
  let p=raw&&parseLink(raw),host='';
  if(!p){if(raw){host=new URL(normUrl(raw)).hostname.replace(/^www\./,'');p={type:'custom',user:''}}else p={type:'manual',user:''}}
  if(p.type==='custom'){const candidate={url:normUrl(raw),custom:{api:$('#uapi')?.value.trim()||''}};try{const ok=await requestCustomAccess(candidate);if(!ok){er.textContent='Website access is required to read this site. You can still add it and grant access later.';return}}catch(e){er.textContent=e.message||'Could not request website access.';return}}
  const custom=p.type==='custom'?{api:$('#uapi')?.value.trim()||'',jsonPath:$('#ujpath')?.value.trim()||'',dateField:$('#udate')?.value.trim()||'date',countField:$('#ucount')?.value.trim()||'count',selector:$('#uselector')?.value.trim()||'',dateAttr:$('#udateattr')?.value.trim()||'data-date',countAttr:$('#ucountattr')?.value.trim()||'aria-label'}:undefined;
  cfg.trackers.push({id:Date.now().toString(36),type:p.type,user:p.user,label:label||(p.type==='custom'||p.type==='manual'?host:NAMES[p.type]),color:$('#color').value,url:raw?normUrl(raw):'',data:{},...(custom?{custom}:{})});
  $('#link').value=$('#label').value='';['uapi','ujpath','udate','ucount','uselector','udateattr','ucountattr'].forEach(id=>{const e=$('#'+id);if(e)e.value=''});er.textContent='';
  await save();drawTList();render();sync()};

const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
(async()=>{await load();applyUI();applyLayout();render();readyRes();sync();
  $('#pen').onclick=openSettings;
  const old=await new Promise(r=>chrome.storage.local.get(['show','showPlan'],r)); // legacy visibility settings
  let moved=false;for(const [k,t] of [['show','tracker'],['showPlan','planner']])if(old[k]===false){const w=cfg.widgets.find(x=>x.type===t);if(w){w.on=false;moved=true}}
  if(old.show!==undefined||old.showPlan!==undefined){chrome.storage.local.remove(['show','showPlan']);if(moved){await save();applyLayout();render()}}
  chrome.storage.onChanged.addListener(c=>{if(c.quotes&&!isOwn('quotes',c.quotes.newValue||[])){quotes=c.quotes.newValue||[];applyLayout()}if(c.cfg&&c.cfg.newValue&&!isOwn('cfg',c.cfg.newValue)){cfg=c.cfg.newValue;cfg.ui={...DEF,...cfg.ui};applyLayout();render()}});
  if(location.hash==='#settings'){drawTList();$('#dlg').showModal()}
})();
