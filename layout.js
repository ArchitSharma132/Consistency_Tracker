// Layout tab: select, drag, resize, stack and style widgets. Widgets may overlap; later in the list = on top.
(()=>{
const stage=$('#lv'),snap=v=>Math.round(v*2)/2;
let st=null,sel=null,qt;
const W=id=>cfg.widgets.find(w=>w.id===id);
const field=(w,k)=>(WTYPES[w.type].fields||[]).find(f=>f.k===k);
const label=w=>{const T=WTYPES[w.type],same=cfg.widgets.filter(x=>x.type===w.type);return T.name+(same.length>1?' '+(same.indexOf(w)+1):'')};
const seg=(k,opts,cur,attr='data-k')=>`<div class="seg" ${attr}="${k}">${opts.map(([v,t])=>`<button data-v="${v}" class="${String(cur)===String(v)?'on':''}">${t}</button>`).join('')}</div>`;
const place=(b,l)=>{b.style.left=l.x+'%';b.style.top=l.y+'%';b.style.width=l.w+'%';b.style.height=l.h+'%';b.querySelector('small').textContent=`${Math.round(l.w)}% \u00d7 ${Math.round(l.h)}%`};
const numOpt=(w,k)=>{const f=field(w,k);return f&&f.o&&typeof f.o[0][0]==='number'};

const pvMode=()=>cfg.ui.pv==='vis'?'vis':'dim';
function setMode(){stage.dataset.m=pvMode();$('#pvm').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.pv===pvMode()))}
function snapshot(){ // visual mode: a scaled copy of the real page, so you see exactly what the new tab will look like
  const lay=$('#lvv');lay.textContent='';if(pvMode()!=='vis'||!stage.clientWidth)return;
  const inner=document.createElement('div');inner.className='lvi';
  inner.style.cssText=`width:${innerWidth}px;height:${innerHeight}px;transform:scale(${stage.clientWidth/innerWidth})`;
  cfg.widgets.forEach(w=>{const T=WTYPES[w.type],el=T.el?$(T.el):document.getElementById('w-'+w.id);if(!el||el.hidden)return;
    const c=el.cloneNode(true),cv=el.querySelectorAll('canvas'),cc=c.querySelectorAll('canvas'),ta=el.querySelectorAll('textarea'),ct=c.querySelectorAll('textarea');
    cv.forEach((x,i)=>{if(cc[i]&&x.width&&x.height){cc[i].width=x.width;cc[i].height=x.height;cc[i].getContext('2d').drawImage(x,0,0)}});
    ta.forEach((x,i)=>{if(ct[i])ct[i].value=x.value});
    c.querySelectorAll('iframe').forEach(f=>{const d=document.createElement('div');d.className='pvph';d.textContent='\u25b6';f.replaceWith(d)});
    inner.appendChild(c)});
  lay.appendChild(inner);lay.inert=true}
let pvRaf=0;
window.refreshPreview=()=>{if(!$('#dlg').open||$('#pl').hidden||pvMode()!=='vis')return;cancelAnimationFrame(pvRaf);pvRaf=requestAnimationFrame(snapshot)};
setInterval(()=>window.refreshPreview(),1000); // keeps clocks and timers moving in the preview
$('#pvm').onclick=async e=>{const b=e.target.closest('[data-pv]');if(!b)return;cfg.ui.pv=b.dataset.pv;await save();setMode();snapshot()};

function draw(){
  const keep=$('#dbody').scrollTop;
  if(!W(sel))sel=cfg.widgets[0]?.id||null;
  stage.querySelectorAll('.lw').forEach(e=>e.remove());
  for(const w of cfg.widgets){
    const b=document.createElement('div');b.className='lw'+(w.on===false?' off':'')+(w.id===sel?' sel':'');b.dataset.id=w.id;
    b.innerHTML=`<span>${esc(label(w))}</span><small></small>`+['nw','ne','sw','se'].map(h=>`<i data-h="${h}"></i>`).join('');
    place(b,w);stage.appendChild(b)}
  $('#wl').innerHTML=cfg.widgets.map(w=>`<button class="chip2 ${w.id===sel?'on':''}" data-pick="${esc(w.id)}" style="${w.on===false?'opacity:.5':''}">${esc(label(w))}</button>`).join('');
  drawProps();drawAdds();setMode();snapshot();$('#dbody').scrollTop=keep}

const fieldHTML=(f,o,w)=>{
  if(f.show&&!f.show(o,w))return '';
  const L=f.label;
  if(f.t==='select')return `<div class="r"><span>${L}</span><select data-o="${f.k}">${f.o.map(([v,t])=>`<option value="${v}" ${String(o[f.k])===String(v)?'selected':''}>${esc(t)}</option>`).join('')}</select></div>`;
  if(f.t==='seg')return `<div class="r"><span>${L}</span>${seg(f.k,f.o,o[f.k],'data-os')}</div>`;
  if(f.t==='text')return `<div class="r"><span>${L}</span><input class="fld" data-o="${f.k}" value="${esc(o[f.k]??'')}" placeholder="${esc(f.ph||'')}" style="max-width:290px"></div>`;
  if(f.t==='range'){const v=o[f.k]??f.max;return `<div class="r"><span>${L}</span><div class="sl"><input type="range" data-or="${f.k}" min="${f.min}" max="${f.max}" step="${f.step||1}" value="${v}"><output>${v}${f.unit||''}</output></div></div>`}
  if(f.t==='color'){const c=o[f.k];return `<div class="r"><span>${L}</span><div class="ctl">${c?`<button class="tx" data-ocr="${f.k}">Use theme color</button>`:'<span style="color:var(--mut);font-size:13px">Theme color</span>'}<label class="cw m" style="background:${esc(c||'#ffffff')}"><input type="color" data-oc="${f.k}" value="${esc(c||'#ffffff')}" aria-label="${L}"></label></div></div>`}
  if(f.t==='swatch'){const c=o[f.k]||'#ffffff';return `<div class="r"><span>${L}</span><label class="cw m" style="background:${esc(c)}"><input type="color" data-oc="${f.k}" value="${esc(c)}" aria-label="${L}"></label></div>`}
  if(f.t==='grad'){const st=vizStops(o)||['#fff','#fff'];return `<div class="r"><span>${L}</span><div style="width:150px;height:14px;border-radius:7px;background:linear-gradient(90deg,${st.map(esc).join(',')})"></div></div>`}
  if(f.t==='vizsrc')return `<div style="padding:12px 0 4px;border-bottom:.5px solid var(--ln)"><div class="sh" style="margin:0 0 2px">Audio source</div>
    <div class="r"><span>Input device</span><div class="ctl"><select data-vdev><option value="">Default input</option></select><button class="tx" data-vallow>Allow audio devices</button></div></div>
    <div class="r"><span>Connect automatically</span>${seg('auto',[[1,'On'],[0,'Off']],o.auto?1:0,'data-ok')}</div>
    <div class="r"><span id="vstat" style="color:var(--mut);font-size:13px">${esc(vizStatusText())}</span><div class="ctl wrap"><button class="tx" data-vgo>Connect</button><button class="tx" data-vsys>System or tab audio</button><button class="tx" data-vstop>Stop</button></div></div>
    <div style="color:var(--mut);font-size:12px;line-height:1.5;padding-bottom:8px">To read your computer\u2019s own sound, choose a loopback input such as Stereo Mix, What U Hear, VB-Cable or BlackHole.</div></div>`;
  if(f.t==='num')return `<div class="r"><span>${L}</span><input class="fld" type="number" min="1" max="180" data-o="${f.k}" value="${esc(o[f.k]??'')}" style="width:90px"></div>`;
  if(f.t==='date')return `<div class="r"><span>${L}</span><input class="fld" type="date" data-o="${f.k}" value="${esc(o[f.k]??'')}" style="width:170px"></div>`;
  if(f.t==='area')return `<div style="padding:10px 0;border-bottom:.5px solid var(--ln)"><div style="color:var(--mut);font-size:13px;margin-bottom:6px">${L}</div><textarea class="fld" data-o="${f.k}" rows="3" style="height:auto;padding:8px 12px;resize:vertical">${esc(o[f.k]??'')}</textarea></div>`;
  if(f.t==='bool')return `<div class="r"><span>${L}</span>${seg(f.k,[[1,'On'],[0,'Off']],o[f.k]?1:0,'data-ok')}</div>`;
  if(f.t==='file')return `<div class="r"><span>${L}</span><div class="ctl"><button class="tx" data-pickfile>Choose file</button>${o.stored?'<button class="tx" data-delfile>Remove</button>':''}<input type="file" accept="image/*" data-file hidden></div></div>`;
  if(f.t==='plcolor'){const t=(cfg.trackers||[]).find(x=>x.source==='planner'),c=t?t.color:'#c58af9';return `<div class="r"><span>${L}</span><label class="cw m" style="background:${esc(c)}"><input type="color" data-plc value="${esc(c)}" aria-label="Planner heatmap color"></label></div>`}
  if(f.t==='list')return `<div style="padding:10px 0;border-bottom:.5px solid var(--ln)"><div style="color:var(--mut);font-size:13px;margin-bottom:4px">${L}</div>${(o[f.k]||[]).map((it,i)=>`<div class="pr" style="min-height:44px;gap:8px"><input class="fld sm" data-li="${f.k}" data-i="${i}" data-f="name" value="${esc(it.name)}" placeholder="Name"><input class="fld sm" data-li="${f.k}" data-i="${i}" data-f="url" value="${esc(it.url)}" placeholder="Link"><button class="ib" data-ldel="${f.k}" data-i="${i}" aria-label="Remove">\u2715</button></div>`).join('')}<button class="tx" data-ladd="${f.k}">+ Add</button></div>`;
  if(f.t==='quotes')return `<div style="padding:10px 0;border-bottom:.5px solid var(--ln)"><div style="color:var(--mut);font-size:13px;margin-bottom:4px">${L} <span style="opacity:.7">(add \u201c \u2014 Author\u201d at the end to credit one)</span></div>${quotes.map((q,i)=>`<div class="pr" style="min-height:44px;gap:8px"><input class="fld sm" data-gq="${i}" value="${esc(q)}" placeholder="Quote"><button class="ib" data-gqdel="${i}" aria-label="Remove quote">\u2715</button></div>`).join('')}<button class="tx" data-gqadd>+ Add quote</button></div>`;
  return ''};

async function fillDevices(w){ // list every audio input the browser can see (hardware, drivers, virtual cables)
  const sel=$('#wprops [data-vdev]');if(!sel||!navigator.mediaDevices?.enumerateDevices)return;
  let ds=[];try{ds=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput'&&d.deviceId&&d.deviceId!=='default'&&d.deviceId!=='communications')}catch{}
  if($('#wprops [data-vdev]')!==sel)return;
  const cur=w.opts.deviceId||'',known=ds.some(d=>d.deviceId===cur);
  sel.innerHTML='<option value="">Default input</option>'+ds.map((d,i)=>`<option value="${esc(d.deviceId)}">${esc(d.label||'Input '+(i+1))}</option>`).join('')+(cur&&!known?`<option value="${esc(cur)}">Saved device (not found)</option>`:'');
  sel.value=cur}
setInterval(()=>{const s=$('#vstat');if(s)s.textContent=vizStatusText()},700);
function drawProps(){
  const w=W(sel),box=$('#wprops');
  if(!w){box.innerHTML='<p class="empty" style="padding:14px 0">No widgets on the page. Add one below.</p>';return}
  const T=WTYPES[w.type],s=w.style,bg=s.bg||'glass',glass=bg==='glass';
  box.innerHTML=`
   <div class="r"><b style="font-weight:500">${esc(label(w))}</b><div class="ctl">${seg('on',[[1,'Show'],[0,'Hide']],w.on!==false?1:0)}<button class="tx" data-act="remove">Remove</button></div></div>
   <div class="r"><span>Variant</span>${seg('variant',T.variants,w.variant)}</div>
   ${(T.fields||[]).map(f=>fieldHTML(f,w.opts||{},w)).join('')}
   <div class="r"><span>Layer</span><div class="ctl wrap"><button class="tx" data-lay="front">To front</button><button class="tx" data-lay="up">Forward</button><button class="tx" data-lay="down">Backward</button><button class="tx" data-lay="back">To back</button></div></div>
   <div class="r"><span>Theme</span><div class="ctl"><label class="cw m" ${s.theme==='custom'?'':'hidden'} style="background:${s.custom}"><input type="color" data-k="custom" value="${s.custom}" aria-label="Widget theme color"></label>${seg('theme',[['','Follow'],['light','Light'],['dark','Dark'],['custom','Custom']],s.theme||'')}</div></div>
   ${T.accent?`<div class="r"><span>Accent</span><div class="ctl"><button class="tx" data-act="accent-reset">Reset</button><label class="cw m" style="background:${s.accent||'#c58af9'}"><input type="color" data-k="accent" value="${s.accent||'#c58af9'}" aria-label="Accent color"></label></div></div>`:''}
   <div class="r"><span>Background</span>${seg('bg',[['glass','Glass'],['solid','Solid'],['outline','Outline'],['none','None']],bg)}</div>
   ${glass?`<div class="r"><span>Opacity</span><div class="sl"><input type="range" data-k="a" min="0" max="1" step="0.05" value="${s.a??cfg.ui.a}"><output>${Math.round((s.a??cfg.ui.a)*100)}%</output></div></div>
   <div class="r"><span>Blur</span><div class="sl"><input type="range" data-k="blur" min="0" max="30" value="${s.blur??cfg.ui.blur}"><output>${s.blur??cfg.ui.blur} px</output></div></div>`:''}
   ${bg!=='none'?`<div class="r"><span>Corners</span><div class="sl"><input type="range" data-k="radius" min="0" max="40" value="${s.radius??20}"><output>${s.radius??20} px</output></div></div>`:''}
   <div class="r" style="justify-content:flex-end;gap:6px"><button class="tx" data-act="resetpos">Reset position</button><button class="tx" data-act="copy">Copy style to all</button><button class="tx" data-act="reset">Reset style</button></div>`;
  if(w.type==='visualizer')fillDevices(w)}

function drawAdds(){
  const types=Object.keys(WTYPES).filter(t=>!WTYPES[t].el||!cfg.widgets.some(w=>w.type===t));
  $('#wadd').hidden=!types.length;
  $('#wadds').innerHTML=types.map(t=>`<button class="tx" data-add="${t}">+ ${esc(WTYPES[t].name)}</button>`).join('')}

window.openLayout=()=>{stage.style.aspectRatio=`${innerWidth} / ${innerHeight}`;draw()};
window.openSettingsFor=id=>{sel=id;if(!$('#dlg').open){drawTList();$('#dlg').showModal()}document.querySelector('[data-tab="l"]').click()};

// ---- drag / resize (stays inside the screen, never below the widget's minimum size) ----
stage.addEventListener('pointerdown',e=>{
  const b=e.target.closest('.lw');if(!b)return;
  const id=b.dataset.id,w=W(id);
  if(sel!==id){sel=id;stage.querySelectorAll('.lw').forEach(x=>x.classList.toggle('sel',x===b));$('#wl').querySelectorAll('.chip2').forEach(c=>c.classList.toggle('on',c.dataset.pick===id));drawProps()}
  if(w.on===false)return;
  st={id,type:w.type,mode:e.target.dataset.h||'move',x0:e.clientX,y0:e.clientY,o:{x:w.x,y:w.y,w:w.w,h:w.h},r:stage.getBoundingClientRect(),b};
  b.setPointerCapture(e.pointerId);e.preventDefault()});
stage.addEventListener('pointermove',e=>{
  if(!st)return;
  const dx=(e.clientX-st.x0)/st.r.width*100,dy=(e.clientY-st.y0)/st.r.height*100,o=st.o,m=st.mode,{w:MINW,h:MINH}=WTYPES[st.type].min;
  let L=o.x,R=o.x+o.w,T=o.y,B=o.y+o.h;
  if(m==='move'){L=Math.max(0,Math.min(100-o.w,o.x+dx));T=Math.max(0,Math.min(100-o.h,o.y+dy));R=L+o.w;B=T+o.h}
  else{
    if(m.includes('w'))L=Math.max(0,Math.min(o.x+o.w-MINW,o.x+dx));
    if(m.includes('e'))R=Math.min(100,Math.max(o.x+MINW,o.x+o.w+dx));
    if(m.includes('n'))T=Math.max(0,Math.min(o.y+o.h-MINH,o.y+dy));
    if(m.includes('s'))B=Math.min(100,Math.max(o.y+MINH,o.y+o.h+dy))}
  L=snap(L);R=snap(R);T=snap(T);B=snap(B);
  const use={x:L,y:T,w:R-L,h:B-T};Object.assign(W(st.id),use);place(st.b,use);applyLayout()});
const end=async()=>{if(st){st=null;await save()}};
stage.addEventListener('pointerup',end);stage.addEventListener('pointercancel',end);

// ---- selected widget settings ----
const persistQ=()=>{clearTimeout(qt);qt=setTimeout(()=>saveQuotes(),400)};
async function setVal(k,v){
  const w=W(sel);if(!w)return;
  if(k==='on')w.on=v;else if(k==='variant')w.variant=v;else w.style[k]=v;
  await save();applyLayout();draw()}
async function layer(dir){
  const a=cfg.widgets,i=a.findIndex(x=>x.id===sel);if(i<0)return;const [w]=a.splice(i,1);
  a.splice(dir==='front'?a.length:dir==='back'?0:dir==='up'?Math.min(a.length,i+1):Math.max(0,i-1),0,w);
  await save();applyLayout();draw()}
$('#wl').addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(b){sel=b.dataset.pick;draw()}});
$('#wprops').addEventListener('click',async e=>{
  if(e.target.closest('[data-vallow]')){try{(await navigator.mediaDevices.getUserMedia({audio:true})).getTracks().forEach(t=>t.stop())}catch(err){VIZ.err=err.name==='NotAllowedError'?'Permission was denied.':'No audio input was found.'}return fillDevices(W(sel))}
  if(e.target.closest('[data-vgo]')){await vizStart('device',W(sel)?.opts.deviceId||'');return drawProps()}
  if(e.target.closest('[data-vsys]')){await vizStart('sys');return drawProps()}
  if(e.target.closest('[data-vstop]')){vizStop();VIZ.tried=true;return drawProps()}
  const ocr=e.target.closest('[data-ocr]');
  if(ocr&&W(sel)){W(sel).opts[ocr.dataset.ocr]='';await save();applyLayout();return drawProps()}
  const w=W(sel),ob=e.target.closest('[data-ok] button'),os=e.target.closest('[data-os] button'),la=e.target.closest('[data-ladd]'),ld=e.target.closest('[data-ldel]'),
    ga=e.target.closest('[data-gqadd]'),gd=e.target.closest('[data-gqdel]'),ly=e.target.closest('[data-lay]');
  if(ly)return layer(ly.dataset.lay);
  if(w&&ob){w.opts[ob.parentNode.dataset.ok]=ob.dataset.v==='1';if(ob.parentNode.dataset.ok==='auto')VIZ.tried=false;await save();applyLayout();return drawProps()}
  if(w&&os){const k=os.parentNode.dataset.os;w.opts[k]=numOpt(w,k)?Number(os.dataset.v):os.dataset.v;await save();applyLayout();return drawProps()}
  if(w&&la){(w.opts[la.dataset.ladd]=w.opts[la.dataset.ladd]||[]).push({name:'',url:''});await save();applyLayout();drawProps();const ins=$('#wprops').querySelectorAll('[data-li]');ins[ins.length-2]?.focus();return}
  if(w&&ld){w.opts[ld.dataset.ldel].splice(+ld.dataset.i,1);await save();applyLayout();return drawProps()}
  if(ga){quotes.push('');await saveQuotes();applyLayout();drawProps();$('#wprops').querySelectorAll('[data-gq]').forEach((x,i,a)=>{if(i===a.length-1)x.focus()});return}
  if(gd){quotes.splice(+gd.dataset.gqdel,1);await saveQuotes();applyLayout();return drawProps()}
  if(w&&e.target.closest('[data-pickfile]'))return e.target.closest('.ctl').querySelector('[data-file]').click();
  if(w&&e.target.closest('[data-delfile]')){await new Promise(r=>chrome.storage.local.remove('img:'+w.id,r));w.opts.stored=false;w.opts.v=Date.now();await save();applyLayout();return drawProps()}
  const b=e.target.closest('.seg[data-k] button'),a=e.target.closest('[data-act]');
  if(b){const k=b.parentNode.dataset.k,v=b.dataset.v;return setVal(k,k==='on'?v==='1':k==='theme'?(v||null):v)}
  if(!a||!w)return;
  if(a.dataset.act==='remove'){cfg.widgets=cfg.widgets.filter(x=>x.id!==sel);chrome.storage.local.remove('img:'+sel);sel=null}
  if(a.dataset.act==='accent-reset')w.style.accent=null;
  if(a.dataset.act==='resetpos'){Object.assign(w,WTYPES[w.type].def,{on:true});const os=cfg.widgets.filter(x=>x!==w&&x.on!==false);if(clash(w,os)){const f=findFree(w,os);if(f)Object.assign(w,f)}}
  if(a.dataset.act==='reset')w.style={...STYLE0,...WTYPES[w.type].style0};
  if(a.dataset.act==='copy')cfg.widgets.forEach(x=>x.style={...w.style});
  await save();applyLayout();draw()});
$('#wprops').addEventListener('input',e=>{
  const w=W(sel),t=e.target;if(!w)return;
  const o=t.closest('[data-o]'),l=t.closest('[data-li]'),g=t.closest('[data-gq]'),p=t.closest('[data-plc]'),i=t.closest('input[data-k]'),r=t.closest('[data-or]'),oc=t.closest('[data-oc]');
  if(r){const f=field(w,r.dataset.or);w.opts[r.dataset.or]=+r.value;r.nextElementSibling.textContent=r.value+(f?.unit||'');applyLayout()}
  if(oc){w.opts[oc.dataset.oc]=oc.value;oc.parentNode.style.background=oc.value;applyLayout()}
  if(o&&o.tagName!=='SELECT'){w.opts[o.dataset.o]=o.type==='number'?Number(o.value):o.value;applyLayout()}
  if(l){w.opts[l.dataset.li][+l.dataset.i][l.dataset.f]=l.value;applyLayout()}
  if(g){quotes[+g.dataset.gq]=g.value;persistQ();applyLayout()}
  if(p){const tr=cfg.trackers.find(x=>x.source==='planner');if(tr){tr.color=p.value;p.parentNode.style.background=p.value;render()}}
  if(i){const k=i.dataset.k,num=i.type==='range';w.style[k]=num?+i.value:i.value;
    if(num)i.nextElementSibling.textContent=k==='a'?Math.round(i.value*100)+'%':i.value+' px';else i.parentNode.style.background=i.value;applyLayout()}});
$('#wprops').addEventListener('change',async e=>{
  const w=W(sel),t=e.target,o=t.closest('[data-o]');
  if(w&&t.matches('[data-file]')){const f=t.files[0];if(!f)return;
    const url=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(f)});
    await store.set('img:'+w.id,url);w.opts.stored=true;w.opts.v=Date.now();await save();applyLayout();return drawProps()}
  if(w&&t.matches('[data-vdev]')){w.opts.deviceId=t.value;w.opts.deviceLabel=t.selectedOptions[0]?.textContent||'';VIZ.tried=false;await save();if(VIZ.local&&VIZ.local.kind==='device')await vizStart('device',t.value);return drawProps()}
  if(w&&o&&o.tagName==='SELECT'){const nf=field(w,o.dataset.o)?.num;w.opts[o.dataset.o]=nf?Number(o.value):o.value;await save();applyLayout();return drawProps()}
  if(t.closest('input[data-k],[data-o],[data-li],[data-plc],[data-or],[data-oc]'))await save();
  if(t.closest('[data-oc]'))drawProps()}); // shows the "Use theme color" button once a colour is chosen

$('#wadds').addEventListener('click',async e=>{
  const b=e.target.closest('[data-add]');if(!b)return;
  const w=mkWidget(b.dataset.add),f=findFree(w,cfg.widgets.filter(x=>x.on!==false)); // put it in an empty spot when there is one
  if(f)Object.assign(w,f);
  cfg.widgets.push(w);sel=w.id;await save();applyLayout();draw();
  const d=$('#dbody');d.scrollTop+=$('#wl').getBoundingClientRect().top-d.getBoundingClientRect().top-$('#lvbar').offsetHeight-6});
$('#lreset').onclick=async()=>{ // every widget back to its default size and spot, stacking order cleared; widgets, content and styles are kept
  if(!confirm('Put every widget back at its default size and position? Your widgets and their content stay.'))return;
  const keys=Object.keys(WTYPES);
  for(const t of keys)if(WTYPES[t].el&&!cfg.widgets.some(w=>w.type===t))cfg.widgets.push(mkWidget(t));
  cfg.widgets.sort((a,b)=>keys.indexOf(a.type)-keys.indexOf(b.type));
  const placed=[];
  for(const w of cfg.widgets){Object.assign(w,WTYPES[w.type].def,{on:true});if(clash(w,placed)){const f=findFree(w,placed);if(f)Object.assign(w,f)}placed.push(w)}
  await save();applyLayout();draw()};
})();
