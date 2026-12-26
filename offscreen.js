// Reads the captured tab audio, keeps it playing, and sends frequency bands to the new tab page.
let ctx = null, timer = null;
function stop() {
  clearInterval(timer);
  if (ctx) { ctx.close(); ctx = null; }
  chrome.runtime.sendMessage({ type: 'viz', stop: true }).catch(() => {});
}
chrome.runtime.onMessage.addListener(async m => {
  if (m?.type === 'viz-stop') { stop(); return; }
  if (m?.type !== 'viz-stream') return;
  stop();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { mandatory: { chromeMediaSource: 'tab', chromeMediaSourceId: m.streamId } } });
    ctx = new AudioContext();
    const src = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser();
    an.fftSize = 1024; an.smoothingTimeConstant = 0.75;
    src.connect(an);
    src.connect(ctx.destination); // capturing mutes the tab, so play it back
    const buf = new Uint8Array(an.frequencyBinCount), N = 48, use = Math.floor(buf.length * 0.75);
    timer = setInterval(() => {
      an.getByteFrequencyData(buf);
      const bands = [];
      for (let i = 0; i < N; i++) {
        const a = Math.floor(Math.pow(i / N, 1.6) * use), b = Math.max(a + 1, Math.floor(Math.pow((i + 1) / N, 1.6) * use));
        let s = 0; for (let k = a; k < b; k++) s += buf[k];
        bands.push(Math.round(s / (b - a)));
      }
      chrome.runtime.sendMessage({ type: 'viz', bands }).catch(() => {});
    }, 33);
    stream.getAudioTracks()[0].onended = stop;
  } catch (e) { console.warn('Visualizer could not start', e); }
});
