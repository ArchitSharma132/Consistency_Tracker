const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const NAMES = { tracker: 'Tracker', planner: 'Daily Planner', search: 'Search', shortcuts: 'Shortcuts', links: 'Quick links', cards: 'Link card', clock: 'Clock', quotes: 'Quotes', notes: 'Notes', timer: 'Timer', text: 'Text', image: 'Image', embed: 'Embed', visualizer: 'Music visualizer' };
const FONTS = { browser: '"Google Sans",Roboto,Arial,sans-serif', rounded: 'ui-rounded,"SF Pro Rounded","Hiragino Maru Gothic ProN","Varela Round",system-ui,sans-serif', humanist: 'Optima,Candara,"Segoe UI",sans-serif', system: 'system-ui,sans-serif', serif: 'Georgia,serif', elegant: 'Palatino,"Palatino Linotype","Book Antiqua",serif', typewriter: '"Courier New",Courier,monospace', mono: 'ui-monospace,Consolas,monospace' };
const get = k => new Promise(r => chrome.storage.local.get(k, r));
const set = o => new Promise(r => chrome.storage.local.set(o, r));
const rgb = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const tintOf = hex => rgb(hex).map(v => Math.round(v * 0.3)).join(',');
const mixWhite = (hex, t) => 'rgb(' + rgb(hex).map(v => Math.round(v + (255 - v) * t)).join(',') + ')';

// The popup follows the theme selected on the new-tab page.
function applyTheme(ui, fonts) {
  const root = document.documentElement, s = root.style;
  root.dataset.theme = ui.theme || 'dark';
  const accent = ui.theme === 'custom' ? (ui.custom || '#3b5bdb') : (ui.theme === 'light' ? '#b58d5d' : '#e2e5eb');
  const channels = rgb(accent);
  const ink = ui.theme === 'light' ? '#fffdf9' : (ui.theme === 'custom' ? (channels.reduce((a,b)=>a+b,0) > 430 ? '#17191f' : '#ffffff') : '#17191f');
  s.setProperty('--accent', accent);
  s.setProperty('--accent-rgb', channels.join(','));
  s.setProperty('--accent-ink', ink);
  if (ui.theme === 'custom') {
    s.setProperty('--tint', tintOf(ui.custom));
    s.setProperty('--btn', accent);
    s.setProperty('--btnt', ink);
  } else {
    s.removeProperty('--btn'); s.removeProperty('--btnt');
  }
  const names = { light: 'Light · Cream', dark: 'Dark · Graphite', custom: 'Custom theme' };
  $('#themeName').textContent = names[ui.theme] || 'Dark · Graphite';
  let fam = FONTS[ui.font] || FONTS.browser;
  if (String(ui.font).startsWith('f:')) {
    const f = fonts.find(x => 'f:' + x.name === ui.font);
    if (f) { fam = `"${f.name}",system-ui,sans-serif`; new FontFace(f.name, `url(${f.data})`).load().then(ff => document.fonts.add(ff)).catch(() => {}); }
  }
  s.setProperty('--font', fam);
}
const labels = ws => ws.map(w => { const same = ws.filter(x => x.type === w.type); return NAMES[w.type] + (same.length > 1 ? ' ' + (same.indexOf(w) + 1) : ''); });

async function patchWidget(id, fn) { // always re-read so nothing the page saved in the meantime is lost
  const { cfg } = await get('cfg'); const w = cfg?.widgets?.find(x => x.id === id); if (!w) return;
  fn(w); await set({ cfg });
}

let live = false;
function drawDisplay(ws) {
  const n = labels(ws);
  $('#dmp').innerHTML = ws.length ? ws.map((w, i) => `<label class="it"><span class="n"><span>${esc(n[i])}</span></span><input class="sw" type="checkbox" role="switch" data-w="${esc(w.id)}" ${w.on !== false ? 'checked' : ''} aria-label="Show ${esc(n[i])}"></label>`).join('')
    : '<div class="empty">Open a new tab once to set up your widgets.</div>';
}
function drawViz(ws) {
  const vs = ws.filter(w => w.type === 'visualizer'), n = labels(ws);
  $('#vzp').innerHTML = `<div class="it"><span class="n"><span>This tab\u2019s audio</span><small id="vst">${live ? 'Capturing a tab' : 'Not capturing'}</small></span><span class="btns"><button class="mini" id="cap">Capture</button><button class="mini" id="stp">Stop</button></span></div>`
    + (vs.length ? vs.map(w => `<label class="it"><span class="n"><span>${esc(n[ws.indexOf(w)])}</span><small>Auto-connect: ${esc(w.opts?.deviceLabel || 'Default input')}</small></span><input class="sw" type="checkbox" role="switch" data-auto="${esc(w.id)}" ${w.opts?.auto ? 'checked' : ''} aria-label="Auto-connect"></label>`).join('')
      : '<div class="empty">No visualizer on the page yet. Add one in Settings \u203a Layout.</div>')
    + '<div class="st" id="vs"></div>';
}
async function capture() {
  const s = $('#vs');
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const id = await new Promise((res, rej) => chrome.tabCapture.getMediaStreamId({ targetTabId: tab.id }, x => chrome.runtime.lastError ? rej(new Error(chrome.runtime.lastError.message)) : res(x)));
    const r = await chrome.runtime.sendMessage({ type: 'viz-start', streamId: id });
    s.textContent = r?.ok ? 'Capturing this tab. Add a Music visualizer widget to see it.' : 'Could not start: ' + (r?.error || 'unknown error');
  } catch (e) { s.textContent = 'Could not start: ' + e.message; }
}

(async () => {
  const v = await get(['cfg', 'fonts']), cfg = v.cfg || {}, ws = cfg.widgets || [];
  applyTheme({ theme: 'dark', custom: '#3b5bdb', font: 'browser', ...cfg.ui }, v.fonts || []);
  drawDisplay(ws); drawViz(ws);
  $('#widgetCount').textContent = ws.length; $('#widgetSummary').textContent = ws.length + (ws.length === 1 ? ' widget' : ' widgets');
  try { chrome.runtime.onMessage.addListener(m => { if (m?.type === 'viz' && !m.stop) { live = true; const t = $('#vst'); if (t) t.textContent = 'Capturing a tab'; } }); } catch {}
  for (const [btn, pan] of [['#dm', '#dmp'], ['#vz', '#vzp']]) $(btn).onclick = () => {
    const open = $(btn).getAttribute('aria-expanded') !== 'true';
    ['#dm', '#vz'].forEach(b => { $(b).setAttribute('aria-expanded', 'false'); });
    ['#dmp', '#vzp'].forEach(p => { $(p).hidden = true; });
    $(btn).setAttribute('aria-expanded', String(open)); $(pan).hidden = !open;
  };
  $('#dmp').onchange = e => { const i = e.target.closest('[data-w]'); if (i) patchWidget(i.dataset.w, w => { w.on = i.checked; }); };
  $('#vzp').onchange = e => { const i = e.target.closest('[data-auto]'); if (i) patchWidget(i.dataset.auto, w => { w.opts = w.opts || {}; w.opts.auto = i.checked; }); };
  $('#vzp').onclick = e => {
    if (e.target.closest('#cap')) capture();
    if (e.target.closest('#stp')) { chrome.runtime.sendMessage({ type: 'viz-stop' }).catch(() => {}); live = false; $('#vst').textContent = 'Not capturing'; $('#vs').textContent = 'Stopped.'; }
  };
  $('#s').onclick = () => { chrome.tabs.create({ url: chrome.runtime.getURL('newtab.html#settings') }); window.close(); };
})();
