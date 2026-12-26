// Widget types. Tracker and Planner live in newtab.html (static); every other widget is built from its options.
const safeUrl=u=>{const s=String(u||'').trim();if(!s)return '';if(/^(chrome|edge|brave|vivaldi|opera|about):/i.test(s))return s;
  try{const x=new URL(/^https?:/i.test(s)?s:'https://'+s);return /^https?:$/.test(x.protocol)?x.href:''}catch{return ''}};
const ENGINES={browser:['Browser default',''],google:['Google','https://www.google.com/search?q=%s'],bing:['Bing','https://www.bing.com/search?q=%s'],duckduckgo:['DuckDuckGo','https://duckduckgo.com/?q=%s'],brave:['Brave Search','https://search.brave.com/search?q=%s'],custom:['Custom','']};
const searchUrl=(o,q)=>{let t=o.engine==='custom'?o.custom:ENGINES[o.engine]?.[1];if(!/^https?:\/\//i.test(t||''))t=ENGINES.google[1];
  const e=encodeURIComponent(q);return t.includes('%s')?t.replace('%s',e):t+e};
const letter=n=>(String(n).trim()[0]||'+').toUpperCase();
const hue=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))%360;return h};
const A=u=>{const s=safeUrl(u);return !s?'':/^(chrome|edge|brave|vivaldi|opera|about):/i.test(s)?`href="#" data-int="${esc(s)}"`:`href="${esc(s)}"`};
const items=o=>(o.items||[]).filter(i=>i&&(i.name||i.url));
const liveW=id=>(cfg.widgets||[]).find(x=>x.id===id);
const hint=(w,t)=>`<a class="hintw" href="#" data-add="${esc(w.id)}">${t}</a>`;

function embedUrl(u){const s=safeUrl(u);if(!s||!/^https?:/.test(s))return '';let x;try{x=new URL(s)}catch{return ''}
  const h=x.hostname.replace(/^www\./,'');
  if(h==='youtu.be')return `https://www.youtube-nocookie.com/embed/${x.pathname.slice(1)}`;
  if(/(^|\.)youtube\.com$/.test(h)){if(x.searchParams.get('list')&&!x.searchParams.get('v'))return `https://www.youtube-nocookie.com/embed/videoseries?list=${x.searchParams.get('list')}`;
    const v=x.searchParams.get('v')||(x.pathname.match(/^\/(?:embed|shorts)\/([\w-]+)/)||[])[1];if(v)return `https://www.youtube-nocookie.com/embed/${v}`}
  if(h==='open.spotify.com'){const m=x.pathname.match(/\/(track|album|playlist|artist|episode|show)\/(\w+)/);if(m)return `https://open.spotify.com/embed/${m[1]}/${m[2]}`}
  if(h==='soundcloud.com')return `https://w.soundcloud.com/player/?url=${encodeURIComponent(s)}`;
  return s}
const ytInfo=u=>{const s=safeUrl(u);if(!/^https?:/.test(s))return null;let x;try{x=new URL(s)}catch{return null}const h=x.hostname.replace(/^www\./,'');
  if(h!=='youtu.be'&&!/(^|\.)youtube(-nocookie)?\.com$/.test(h))return null;
  const id=h==='youtu.be'?x.pathname.slice(1):(x.searchParams.get('v')||(x.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)/)||[])[1]||'');
  return {id:/^[\w-]{6,20}$/.test(id)?id:'',url:s}};
const splitQ=s=>{const i=String(s).lastIndexOf(' \u2014 ');return i>0?[s.slice(0,i),s.slice(i+3)]:[s,'']};
const pad2=n=>String(n).padStart(2,'0');

// music visualizer: audio comes from a captured tab (extension icon), the whole system / a tab (share picker) or the microphone
const VIZ={bands:null,t:0,err:'',errT:0,local:null};
try{chrome.runtime.onMessage?.addListener(m=>{if(m&&m.type==='viz'){VIZ.bands=m.stop?null:m.bands;VIZ.t=performance.now()}})}catch{}
const bandsOf=(an,buf)=>{an.getByteFrequencyData(buf);const N=48,use=Math.floor(buf.length*.75),out=[];
  for(let i=0;i<N;i++){const a=Math.floor(Math.pow(i/N,1.6)*use),b=Math.max(a+1,Math.floor(Math.pow((i+1)/N,1.6)*use));let s=0;for(let k=a;k<b;k++)s+=buf[k];out.push(Math.round(s/(b-a)))}return out};
function vizStop(){if(VIZ.local){clearInterval(VIZ.local.timer);VIZ.local.stream.getTracks().forEach(t=>t.stop());VIZ.local.ctx.close();VIZ.local=null}VIZ.bands=null}
async function vizStart(kind,deviceId=''){vizStop();VIZ.tried=true;VIZ.err='';
  try{let stream,label;
    if(kind==='device'){const a={echoCancellation:false,noiseSuppression:false,autoGainControl:false};if(deviceId)a.deviceId={exact:deviceId};
      stream=await navigator.mediaDevices.getUserMedia({audio:a});label=stream.getAudioTracks()[0]?.label||'Input device'}
    else{stream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:true});
      if(!stream.getAudioTracks().length){stream.getTracks().forEach(t=>t.stop());throw new Error('No audio was shared. Tick \u201cShare audio\u201d in the picker.')}
      stream.getVideoTracks().forEach(t=>t.stop());label='System or tab audio'}
    const ctx=new AudioContext(),src=ctx.createMediaStreamSource(new MediaStream(stream.getAudioTracks())),an=ctx.createAnalyser();
    an.fftSize=1024;an.smoothingTimeConstant=.75;src.connect(an);const buf=new Uint8Array(an.frequencyBinCount);
    if(ctx.state!=='running'){ctx.resume().catch(()=>{});document.addEventListener('pointerdown',()=>ctx.resume(),{once:true})} // browsers may hold audio until the first click
    const timer=setInterval(()=>{VIZ.bands=bandsOf(an,buf);VIZ.t=performance.now()},33);
    stream.getAudioTracks()[0].onended=vizStop;VIZ.local={timer,stream,ctx,kind,label}}
  catch(e){VIZ.err=e.name==='NotAllowedError'?'Permission was denied.':e.name==='OverconstrainedError'||e.name==='NotFoundError'?'That input device isn\u2019t available.':(e.message||'Could not start.')}}
function vizStatusText(){const L=VIZ.local;
  if(L)return L.ctx.state!=='running'?'Click anywhere on the page to start':'Connected: '+L.label;
  if(VIZ.err)return VIZ.err;
  return VIZ.bands&&performance.now()-VIZ.t<1500?'Receiving audio from a captured tab':'Not connected'}
const VIZ_THEMES={sunset:['#ff5e62','#ff9966','#ffd36e'],ocean:['#2193b0','#6dd5ed','#b2fefa'],neon:['#ff00c8','#7a5cff','#00e5ff'],fire:['#ff3d00','#ff9100','#ffea00'],forest:['#1b9e5a','#7bd88f','#d8f3a0'],candy:['#ff7eb3','#ffb199','#a1c4fd']};
const VIZ_THEME_NAMES=[['text','Match text color'],['sunset','Sunset'],['ocean','Ocean'],['neon','Neon'],['fire','Fire'],['forest','Forest'],['candy','Candy'],['custom','Your own colors']];
const vizStops=o=>o.theme==='custom'?[o.c1,o.c2,o.c3]:(VIZ_THEMES[o.theme]||null);
const hexRgb=h=>{const n=parseInt(String(h).replace('#',''),16)||0;return [n>>16&255,n>>8&255,n&255]};
const mixStops=(stops,t)=>{const s=stops.map(hexRgb),x=Math.max(0,Math.min(1,t))*(s.length-1),i=Math.min(s.length-2,Math.floor(x)),f=x-i,a=s[i],b=s[i+1];return 'rgb('+a.map((v,k)=>Math.round(v+(b[k]-v)*f)).join(',')+')'};
function drawViz(c,v,color,o){
  const dpr=devicePixelRatio||1,W=c.clientWidth,H=c.clientHeight;if(!W||!H)return;
  if(c.width!==W*dpr||c.height!==H*dpr){c.width=W*dpr;c.height=H*dpr}
  const g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
  const live=!!VIZ.bands&&performance.now()-VIZ.t<1500;if(!live&&o.hideIdle)return;
  const A=(o.alpha??90)/100,N=48,mid=W/2,bottom=o.align==='bottom',val=i=>live?(VIZ.bands[Math.max(0,Math.min(VIZ.bands.length-1,i))]||0)/255:.04;
  const pal=vizStops(o),col=t=>pal?mixStops(pal,t):color; // theme colours run from low sounds (middle) to high sounds (edges)
  g.fillStyle=g.strokeStyle=color;
  if(v==='bars'){const half=24,bw=W/(half*2);
    for(let k=0;k<half;k++){const h=Math.max(2,val(k)*H*(bottom?1:.92));g.globalAlpha=A*(live?.9:.3);g.fillStyle=col(k/(half-1));
      for(const x of [mid+k*bw,mid-(k+1)*bw])g.fillRect(x+1,bottom?H-h:(H-h)/2,Math.max(1,bw-2),h)}} // bass in the middle, highs toward the edges
  else if(v==='wave'){const steps=64,pts=[];
    for(let s=0;s<=steps;s++){const x=s/steps*W,i=Math.abs(x-mid)/mid*(N-1),f=Math.floor(i),a=live?val(f)+(val(f+1)-val(f))*(i-f):.04;pts.push([x,a*H*.46])}
    if(pal){const gr=g.createLinearGradient(0,0,W,0);gr.addColorStop(0,col(1));gr.addColorStop(.5,col(0));gr.addColorStop(1,col(1));g.fillStyle=g.strokeStyle=gr}
    g.beginPath();pts.forEach(([x,a],i)=>i?g.lineTo(x,H/2-a):g.moveTo(x,H/2-a));for(let i=pts.length-1;i>=0;i--)g.lineTo(pts[i][0],H/2+pts[i][1]);g.closePath();
    g.globalAlpha=A*(live?.4:.15);g.fill();g.globalAlpha=A*(live?.95:.3);g.lineWidth=2;g.stroke()}
  else if(v==='circle'){const cx=W/2,cy=H/2,r0=Math.min(W,H)*.28,r1=Math.min(W,H)*.48;g.lineWidth=Math.max(2,Math.min(W,H)/60);g.lineCap='round';g.globalAlpha=A*(live?.9:.25);
    for(let i=0;i<N*2;i++){const a=(i+.5)/(N*2)*Math.PI*2-Math.PI/2,m=val(i<N?i:N*2-1-i),r=r0+(r1-r0)*(live?m:.04);g.strokeStyle=col((i<N?i:N*2-1-i)/(N-1));g.beginPath();g.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0);g.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);g.stroke()}}
  else{const half=12,s=W/(half*2);
    for(let k=0;k<half;k++){const m=val(Math.floor(k/half*N*.9)),r=Math.max(1.5,Math.min(s*.45,m*H*.5));g.globalAlpha=A*(live?.35+m*.65:.25);g.fillStyle=col(k/(half-1));
      for(const x of [mid+(k+.5)*s,mid-(k+.5)*s]){g.beginPath();g.arc(x,bottom?H-r:H/2,r,0,7);g.fill()}}}}

const WTYPES={
  tracker:{name:'Tracker',el:'#panel',min:{w:10,h:12},def:{x:1.7,y:3.5,w:20.6,h:92.5},variants:[['heatmap','Heatmap'],['dense','Dense'],['streaks','Streaks']],
    opts:{days:90,planner:true},refresh:()=>render(),
    fields:[{k:'days',t:'seg',label:'Range',o:[[90,'3 months'],[180,'6 months'],[365,'1 year']]},
            {k:'planner',t:'bool',label:'Daily Planner'},
            {t:'plcolor',label:'Planner color',show:o=>o.planner}]},
  planner:{name:'Daily Planner',el:'#plan',min:{w:10,h:12},def:{x:77.7,y:7.3,w:20.6,h:50},variants:[['list','List'],['compact','Compact'],['progress','Progress']],accent:true,
    fields:[{t:'quotes',label:'Hover quotes (shown when you hover the day)'}]},
  search:{name:'Search',min:{w:15,h:5},def:{x:27,y:33,w:46,h:8},style0:{bg:'none'},variants:[['pill','Pill'],['flat','Flat'],['glass','Glass'],['underline','Underline']],
    opts:{engine:'browser',custom:'',ph:'Search the web'},
    fields:[{k:'engine',t:'select',label:'Search engine',o:Object.entries(ENGINES).map(([k,v])=>[k,v[0]])},
            {k:'custom',t:'text',label:'Custom address',ph:'https://example.com/?q=%s',show:o=>o.engine==='custom'},
            {k:'ph',t:'text',label:'Placeholder'}],
    render(b,w){const o=w.opts;
      b.innerHTML=`<form class="sx"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg><input name="q" placeholder="${esc(o.ph||'')}" autocomplete="off" aria-label="Search"></form>`;
      b.firstChild.onsubmit=e=>{e.preventDefault();const q=e.target.q.value.trim();if(!q)return;
        if(o.engine==='browser'&&chrome.search?.query){chrome.search.query({text:q,disposition:'CURRENT_TAB'});return} // the browser's own default engine
        location.href=searchUrl(o,q)}}},
  shortcuts:{name:'Shortcuts',min:{w:12,h:10},def:{x:28,y:46,w:44,h:20},style0:{bg:'none'},variants:[['round','Round'],['square','Square'],['icons','Icons only'],['list','List']],accent:true,
    opts:{items:[],iconTheme:'glass',iconBg:'#3b5bdb',iconFg:'#ffffff'},
    fields:[{k:'iconTheme',t:'select',label:'Icon theme',o:[['glass','Match theme'],['colorful','Colorful'],['accent','Accent color'],['outline','Outline'],['custom','Your own colors']]},
            {k:'iconBg',t:'swatch',label:'Icon color',show:o=>o.iconTheme==='custom'},
            {k:'iconFg',t:'swatch',label:'Letter color',show:o=>o.iconTheme==='custom'},
            {k:'items',t:'list',label:'Shortcuts'}],
    render(b,w){const o=w.opts,th=o.iconTheme||'glass',sty=n=>th==='colorful'?`background:hsl(${hue(n)} 42% 34%);color:#fff`:th==='custom'?`background:${esc(o.iconBg||'#3b5bdb')};color:${esc(o.iconFg||'#ffffff')}`:'';
      b.innerHTML=`<div class="sc" data-it="${esc(th)}">${items(o).map(i=>`<a class="st" ${A(i.url)} title="${esc(i.name)}"><i style="${sty(i.name)}">${esc(letter(i.name))}</i><span>${esc(i.name||i.url)}</span></a>`).join('')}<a class="st add" href="#" data-add="${esc(w.id)}"><i>+</i><span>Add shortcut</span></a></div>`}},
  links:{name:'Quick links',min:{w:8,h:4},def:{x:78,y:2,w:20.6,h:6},style0:{bg:'none'},variants:[['row','Row'],['pills','Pills'],['list','List']],
    opts:{items:[]},fields:[{k:'items',t:'list',label:'Links'}],
    render(b,w){b.innerHTML=`<nav class="lk">${items(w.opts).map(i=>`<a ${A(i.url)}>${esc(i.name||i.url)}</a>`).join('')}</nav>`}},
  cards:{name:'Link card',min:{w:8,h:6},def:{x:30,y:70,w:18,h:11},variants:[['card','Card'],['minimal','Minimal'],['banner','Banner']],
    opts:{title:'Link title',sub:'A short description',url:''},
    fields:[{k:'title',t:'text',label:'Title'},{k:'sub',t:'text',label:'Subtitle'},{k:'url',t:'text',label:'Link',ph:'https://'}],
    render(b,w){const o=w.opts,u=A(o.url),t=u?'a':'div';b.innerHTML=`<${t} class="cd" ${u}><b>${esc(o.title||'')}</b><span>${esc(o.sub||'')}</span></${t}>`}},
  clock:{name:'Clock',min:{w:8,h:6},def:{x:35,y:12,w:30,h:16},style0:{bg:'none'},variants:[['digital','Digital'],['thin','Thin'],['analog','Analog'],['ticks','Analog minimal']],
    opts:{h12:true,sec:false,date:true},
    fields:[{k:'h12',t:'bool',label:'12-hour time',show:(o,w)=>!/analog|ticks/.test(w.variant)},{k:'sec',t:'bool',label:'Show seconds'},{k:'date',t:'bool',label:'Show date'}],
    render(b,w){const o=w.opts,el=b.parentNode,an=w.variant==='analog'||w.variant==='ticks';clearInterval(el._t);
      const dateTxt=()=>new Date().toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'});
      if(an){let s='';for(let i=0;i<12;i++){const a=i*30;s+=w.variant==='analog'?`<line x1="50" y1="${i%3?6:5}" x2="50" y2="${i%3?9.5:11}" class="tk" transform="rotate(${a} 50 50)"/>`:`<circle cx="50" cy="6.5" r="${i%3?1.1:1.9}" class="dt" transform="rotate(${a} 50 50)"/>`}
        if(w.variant==='analog')for(const [n,x,y] of [[12,50,22],[3,78,53],[6,50,84],[9,22,53]])s+=`<text x="${x}" y="${y}" class="nm">${n}</text>`;
        b.innerHTML=`<div class="ck an"><svg viewBox="0 0 100 100" role="img" aria-label="Analog clock"><circle cx="50" cy="50" r="48" class="cf"/>${s}<line class="hh" x1="50" y1="50" x2="50" y2="29"/><line class="mh" x1="50" y1="50" x2="50" y2="17"/>${o.sec?'<line class="sh" x1="50" y1="56" x2="50" y2="13"/>':''}<circle cx="50" cy="50" r="2.6" class="cc"/></svg>${o.date?'<div class="cdate"></div>':''}</div>`;
        const hh=b.querySelector('.hh'),mh=b.querySelector('.mh'),sh=b.querySelector('.sh'),d=b.querySelector('.cdate'),r=(e,a)=>e&&e.setAttribute('transform',`rotate(${a} 50 50)`);
        const tick=()=>{const n=new Date(),s=n.getSeconds()+n.getMilliseconds()/1000,m=n.getMinutes()+s/60,h=n.getHours()%12+m/60;r(hh,h*30);r(mh,m*6);r(sh,s*6);if(d)d.textContent=dateTxt()};
        tick();el._t=setInterval(tick,o.sec?200:1000);return}
      b.innerHTML=`<div class="ck ${o.date?'':'nd'}"><div class="ct"></div>${o.date?'<div class="cdate"></div>':''}</div>`;
      const t=b.querySelector('.ct'),d=b.querySelector('.cdate'),tick=()=>{t.textContent=new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit',second:o.sec?'2-digit':undefined,hour12:!!o.h12});if(d)d.textContent=dateTxt()};
      tick();el._t=setInterval(tick,1000)}},
  quotes:{name:'Quotes',min:{w:10,h:6},def:{x:24,y:38,w:40,h:12},style0:{bg:'none'},variants:[['card','Italic'],['large','Large'],['minimal','Minimal']],
    opts:{every:0},dep:()=>quotes,
    fields:[{k:'every',t:'select',label:'Change quote',num:true,o:[[0,'Each new tab'],[30,'Every 30 seconds'],[60,'Every minute'],[300,'Every 5 minutes']]},{t:'quotes',label:'Your quotes'}],
    render(b,w){const el=b.parentNode,every=Number(w.opts.every)||0;clearInterval(el._t);
      const qs=()=>quotes.filter(q=>q&&q.trim());
      const next=()=>{const L=qs();if(!L.length)return null;let q;for(let i=0;i<6;i++){q=L[Math.floor(Math.random()*L.length)];if(L.length<2||q!==el._q)break}return q};
      const draw=()=>{if(!qs().length||!el._q){b.innerHTML=hint(w,'Add quotes in this widget\u2019s settings');return}
        const [t,a]=splitQ(el._q);b.innerHTML=`<figure class="qt"><blockquote>${esc(t)}</blockquote>${a?`<figcaption>${esc(a)}</figcaption>`:''}</figure>`};
      if(!qs().includes(el._q))el._q=next();draw();
      b.onclick=e=>{if(e.target.closest('[data-add]')||!qs().length)return;el._q=next();draw()};
      if(every)el._t=setInterval(()=>{el._q=next();draw()},every*1000)}},
  notes:{name:'Notes',min:{w:10,h:8},def:{x:30,y:40,w:20,h:24},variants:[['plain','Plain'],['sticky','Sticky'],['lined','Lined']],
    opts:{text:''},volatile:['text'],
    render(b,w){const el=b.parentNode;b.innerHTML=`<textarea class="nt" placeholder="Write something\u2026" aria-label="Notes" spellcheck="false"></textarea>`;
      const ta=b.firstChild;ta.value=w.opts.text||'';
      ta.oninput=()=>{const lw=liveW(w.id);if(!lw)return;lw.opts.text=ta.value;clearTimeout(el._s);el._s=setTimeout(save,500)}}},
  timer:{name:'Timer',min:{w:8,h:8},def:{x:40,y:60,w:18,h:22},variants:[['ring','Ring'],['digital','Digital']],
    opts:{focus:25,rest:5},
    fields:[{k:'focus',t:'num',label:'Focus minutes'},{k:'rest',t:'num',label:'Break minutes'}],
    render(b,w){const el=b.parentNode,F=Math.max(1,+w.opts.focus||25)*60,R=Math.max(1,+w.opts.rest||5)*60;clearInterval(el._t);
      const S=el._tm=el._tm||{mode:'focus',left:F,run:false},tot=()=>S.mode==='focus'?F:R;if(!S.run)S.left=tot();if(S.left>tot())S.left=tot();
      const txt=()=>`${pad2(Math.floor(S.left/60))}:${pad2(S.left%60)}`,C=2*Math.PI*44,ring=w.variant==='ring';
      const draw=()=>{b.innerHTML=`<div class="tm">${ring?`<div class="tr"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" class="r0"/><circle cx="50" cy="50" r="44" class="r1" stroke-dasharray="${C}" stroke-dashoffset="${C*(S.left/tot())}" transform="rotate(-90 50 50)"/></svg><b>${txt()}</b></div>`:`<b class="td">${txt()}</b>`}<div class="tb"><button data-a="go">${S.run?'Pause':'Start'}</button><button data-a="reset">Reset</button><button data-a="mode">${S.mode==='focus'?'Focus':'Break'}</button></div></div>`};
      const upd=()=>{const n=b.querySelector('b');if(n)n.textContent=txt();const c=b.querySelector('.r1');if(c)c.setAttribute('stroke-dashoffset',C*(S.left/tot()))};
      const beep=()=>{try{const x=new AudioContext(),o=x.createOscillator(),g=x.createGain();o.connect(g);g.connect(x.destination);g.gain.value=.12;o.frequency.value=880;o.start();o.stop(x.currentTime+.35)}catch{}};
      b.onclick=e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;
        if(a==='go')S.run=!S.run;if(a==='reset'){S.run=false;S.left=tot()}if(a==='mode'){S.mode=S.mode==='focus'?'rest':'focus';S.run=false;S.left=tot()}draw()};
      draw();el._t=setInterval(()=>{if(!S.run)return;S.left--;if(S.left<=0){beep();S.mode=S.mode==='focus'?'rest':'focus';S.left=tot();S.run=false;draw();return}upd()},1000)}},
  text:{name:'Text',min:{w:6,h:4},def:{x:30,y:30,w:30,h:12},style0:{bg:'none'},variants:[['plain','Plain'],['heading','Heading'],['mono','Monospace']],
    opts:{text:'Your text here',align:'center',size:'m'},
    fields:[{k:'text',t:'area',label:'Text'},{k:'align',t:'select',label:'Alignment',o:[['left','Left'],['center','Center'],['right','Right']]},{k:'size',t:'select',label:'Size',o:[['s','Small'],['m','Medium'],['l','Large'],['xl','Huge']]}],
    render(b,w){const o=w.opts;b.innerHTML=`<div class="tx2" data-s="${esc(o.size||'m')}" style="text-align:${esc(o.align||'center')}">${esc(o.text||'').replace(/\n/g,'<br>')}</div>`}},
  image:{name:'Image',min:{w:5,h:6},def:{x:30,y:30,w:18,h:24},style0:{bg:'none'},variants:[['plain','Plain'],['framed','Framed'],['circle','Circle']],
    opts:{url:'',fit:'cover',stored:false,v:0},
    fields:[{t:'file',label:'Upload image or GIF'},{k:'url',t:'text',label:'Or image link',ph:'https://\u2026',show:o=>!o.stored},{k:'fit',t:'select',label:'Fit',o:[['cover','Fill'],['contain','Whole image']]}],
    render(b,w){const o=w.opts,src=o.stored?'':safeUrl(o.url);
      if(!o.stored&&!/^https?:/.test(src)){b.innerHTML=hint(w,'Add an image in this widget\u2019s settings');return}
      b.innerHTML=`<img class="im" alt="" style="object-fit:${o.fit==='contain'?'contain':'cover'}" ${o.stored?'':`src="${esc(src)}"`}>`;
      if(o.stored)store.get('img:'+w.id).then(u=>{const i=b.querySelector('img');if(i&&u)i.src=u})}},
  embed:{name:'Embed',min:{w:10,h:10},def:{x:30,y:30,w:30,h:30},variants:[['standard','Standard'],['borderless','Borderless']],
    opts:{url:'',thumb:true},
    fields:[{k:'url',t:'text',label:'Link',ph:'YouTube, Spotify or SoundCloud link'},{k:'thumb',t:'bool',label:'Show YouTube thumbnail',show:o=>!!ytInfo(o.url)}],
    render(b,w){const yt=ytInfo(w.opts.url);
      if(yt){ // YouTube won't play inside an extension page (Error 153: no Referer is sent), so this opens the video on YouTube instead
        b.innerHTML=`<a class="yt" href="${esc(yt.url)}" target="_blank" rel="noopener">${yt.id&&w.opts.thumb!==false?`<img alt="" src="https://i.ytimg.com/vi/${esc(yt.id)}/hqdefault.jpg">`:''}<span class="ytp">\u25b6</span><span class="ytl">Watch on YouTube</span></a>`;
        const im=b.querySelector('img');if(im)im.addEventListener('error',()=>im.remove());return}
      const u=embedUrl(w.opts.url);if(!u){b.innerHTML=hint(w,'Paste a YouTube, Spotify or SoundCloud link in this widget\u2019s settings');return}
      b.innerHTML=`<div class="emw"><iframe class="em" src="${esc(u)}" allow="autoplay; encrypted-media; clipboard-write; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" loading="lazy" title="Embedded player"></iframe><a class="emo" href="${esc(safeUrl(w.opts.url))}" target="_blank" rel="noopener" title="Open in a new tab" aria-label="Open in a new tab">\u2197</a></div>`}},
  visualizer:{name:'Music visualizer',min:{w:8,h:5},def:{x:30,y:70,w:30,h:14},style0:{bg:'none'},variants:[['bars','Bars'],['wave','Wave'],['circle','Circle'],['dots','Dots']],
    opts:{alpha:90,theme:'text',c1:'#7c5cff',c2:'#00d4ff',c3:'#00ff9d',hideIdle:false,align:'center',auto:false,deviceId:'',deviceLabel:''},
    fields:[{t:'vizsrc'},
            {k:'alpha',t:'range',label:'Visibility',min:0,max:100,step:5,unit:'%'},
            {k:'theme',t:'select',label:'Color theme',o:VIZ_THEME_NAMES},
            {t:'grad',label:'Preview',show:o=>o.theme!=='text'},
            {k:'c1',t:'swatch',label:'Color 1 (low sounds)',show:o=>o.theme==='custom'},
            {k:'c2',t:'swatch',label:'Color 2',show:o=>o.theme==='custom'},
            {k:'c3',t:'swatch',label:'Color 3 (high sounds)',show:o=>o.theme==='custom'},
            {k:'hideIdle',t:'bool',label:'Hide when silent'},
            {k:'align',t:'select',label:'Bars and dots sit',o:[['center','In the middle'],['bottom','On the bottom']],show:(o,w)=>w.variant==='bars'||w.variant==='dots'}],
    render(b,w){const el=b.parentNode;cancelAnimationFrame(el._raf);
      b.innerHTML='<canvas class="vz"></canvas>';const c=b.firstChild;
      if(w.opts.auto&&!VIZ.local&&!VIZ.tried)vizStart('device',w.opts.deviceId||''); // reconnect to the chosen input on every new tab
      const loop=()=>{const o=(liveW(w.id)||w).opts;drawViz(c,w.variant,getComputedStyle(el).color,o);el._raf=requestAnimationFrame(loop)};loop()}}
};
const STYLE0={theme:null,custom:'#3b5bdb',accent:null,bg:'glass',a:null,blur:null,radius:null}; // null = follow the global setting
const clone=x=>JSON.parse(JSON.stringify(x));
const mkWidget=(type,over={})=>{const T=WTYPES[type];
  const w={id:T.el?type:type+'-'+Math.random().toString(36).slice(2,7),type,on:true,variant:T.variants[0][0],...T.def,...over};
  w.style={...STYLE0,...T.style0,...(over.style||{})};w.opts={...clone(T.opts||{}),...clone(over.opts||{})};return w};
const hit=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;
const clash=(r,others)=>others.some(o=>hit(r,o));
function findFree(w,others){ // nearest empty spot for a new widget (null when the page is full)
  const T=WTYPES[w.type];
  for(const s of [1,.9,.8,.7,.6,.5]){const ww=Math.max(T.min.w,w.w*s),hh=Math.max(T.min.h,w.h*s);let best=null;
    for(let y=0;y<=100-hh;y++)for(let x=0;x<=100-ww;x++){const r={x,y,w:ww,h:hh};if(clash(r,others))continue;
      const d=(x-w.x)**2+(y-w.y)**2;if(!best||d<best.d)best={x,y,w:ww,h:hh,d}}
    if(best){delete best.d;return best}}
  return null}

// links to browser pages (chrome://, edge://, brave://) can't be plain links: open them through the extension
document.addEventListener('click',e=>{
  const i=e.target.closest('[data-int]');if(i){e.preventDefault();chrome.tabs.create({url:i.dataset.int});return}
  const a=e.target.closest('[data-add]');if(a){e.preventDefault();openSettingsFor(a.dataset.add)}});
