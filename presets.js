// Presets: ready-made page layouts, a first-run picker, and "save your own".
const STARTERS=[{name:'Gmail',url:'https://mail.google.com'},{name:'YouTube',url:'https://www.youtube.com'},{name:'GitHub',url:'https://github.com'},{name:'LeetCode',url:'https://leetcode.com'},{name:'ChatGPT',url:'https://chatgpt.com'}];
const BUILTIN={
  chrome:{name:'Chrome-style',build:()=>[mkWidget('tracker'),mkWidget('planner',{y:11,h:46}),
    mkWidget('links',{opts:{items:[{name:'Gmail',url:'https://mail.google.com'},{name:'Images',url:'https://www.google.com/imghp'}]}}),
    mkWidget('clock'),mkWidget('search',{opts:{engine:'browser'}}),mkWidget('shortcuts',{opts:{items:clone(STARTERS)}})]},
  edge:{name:'Edge-style',build:()=>[mkWidget('tracker'),mkWidget('planner'),
    mkWidget('search',{x:27,y:8,w:46,h:8,opts:{engine:'browser'}}),mkWidget('shortcuts',{x:25,y:20,w:50,h:14,opts:{items:clone(STARTERS)}}),mkWidget('quotes',{x:25,y:38,w:40,h:12})]},
  brave:{name:'Brave-style',build:()=>[mkWidget('tracker'),mkWidget('planner'),
    mkWidget('shortcuts',{x:29,y:8,w:42,h:15,opts:{items:clone(STARTERS)}}),mkWidget('search',{x:29,y:26,w:42,h:8,opts:{engine:'browser'}})]},
  minimal:{name:'Minimal',build:()=>[mkWidget('tracker'),mkWidget('planner')]},
  blank:{name:'Blank',build:()=>[]}};
const PKEYS=Object.keys(BUILTIN);

async function applyWidgets(list){ // swap the page layout; tracker and planner data are kept
  cfg.widgets=clone(list).map(w=>({...w,id:WTYPES[w.type].el?w.type:w.type+'-'+Math.random().toString(36).slice(2,7)}));
  normalizeWidgets();await save();applyLayout();if(!$('#pl').hidden)openLayout()}
const miniPreview=ws=>`<div class="mp">${ws.filter(w=>w.on!==false).map(w=>`<b data-t="${w.type}" style="left:${w.x}%;top:${w.y}%;width:${w.w}%;height:${w.h}%"></b>`).join('')}</div>`;
async function detectBrowser(){
  try{if(navigator.brave&&await navigator.brave.isBrave())return 'brave'}catch{}
  return /Edg\//.test(navigator.userAgent)?'edge':'chrome'}

// ---- first run ----
async function showFirstRun(){
  const rec=await detectBrowser();let pick=rec;
  const draw=()=>$('#fcards').innerHTML=PKEYS.map(k=>`<button class="fc ${k===pick?'on':''}" data-p="${k}">${miniPreview(BUILTIN[k].build())}<span>${BUILTIN[k].name}${k===rec?'<em>Suggested</em>':''}</span></button>`).join('');
  draw();
  $('#fcards').onclick=e=>{const b=e.target.closest('[data-p]');if(b){pick=b.dataset.p;draw()}};
  $('#fbg').onclick=()=>$('#bgfile').click();
  $('#fgo').onclick=async()=>{await applyWidgets(BUILTIN[pick].build());cfg.setup=true;await save();$('#first').close()};
  $('#first').addEventListener('cancel',e=>e.preventDefault()); // pick a layout to continue
  $('#first').showModal()}

// ---- presets in Settings > Layout ----
const userPresets=async()=>(await store.get('presets'))||[];
const selected=async()=>{const v=$('#pset').value;return v.startsWith('u:')?(await userPresets()).find(p=>p.id===v.slice(2)):BUILTIN[v]&&{name:BUILTIN[v].name,widgets:BUILTIN[v].build()}};
async function refreshPresets(keep){
  const u=await userPresets();
  $('#pset').innerHTML='<optgroup label="Built-in">'+PKEYS.map(k=>`<option value="${k}">${BUILTIN[k].name}</option>`).join('')+'</optgroup>'
    +(u.length?'<optgroup label="Mine">'+u.map(p=>`<option value="u:${p.id}">${esc(p.name)}</option>`).join('')+'</optgroup>':'');
  if(keep)$('#pset').value=keep;
  $('#pdel').hidden=!$('#pset').value.startsWith('u:')}
$('#pset').onchange=()=>$('#pdel').hidden=!$('#pset').value.startsWith('u:');
$('#papply').onclick=async()=>{const p=await selected();if(p&&confirm(`Replace the current layout with \u201c${p.name}\u201d?`))applyWidgets(p.widgets)};
$('#psave').onclick=async()=>{const n=$('#pname').value.trim();if(!n)return $('#pname').focus();
  const u=await userPresets(),p={id:Date.now().toString(36),name:n,widgets:clone(cfg.widgets)};u.push(p);await store.set('presets',u);
  $('#pname').value='';await refreshPresets('u:'+p.id)};
$('#pdel').onclick=async()=>{const id=$('#pset').value.slice(2);await store.set('presets',(await userPresets()).filter(p=>p.id!==id));await refreshPresets()};

ready.then(()=>{refreshPresets();if(!cfg.setup)showFirstRun()});
