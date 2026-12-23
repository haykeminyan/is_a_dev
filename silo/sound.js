// Machine hum of the shaft with distant clanks, all synthesised. Off until asked for.
let ctx, master, timer;

function clank() {
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(), d = ctx.createDelay(1), fb = ctx.createGain(), pan = ctx.createStereoPanner();
  o.type = 'square'; o.frequency.setValueAtTime(140 + Math.random() * 260, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.5);
  f.type = 'bandpass'; f.frequency.value = 500 + Math.random() * 900; f.Q.value = 9;
  g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
  d.delayTime.value = 0.33; fb.gain.value = 0.5; pan.pan.value = Math.random() * 1.6 - 0.8;
  o.connect(f).connect(g).connect(pan).connect(master); g.connect(d); d.connect(fb).connect(d); d.connect(master);
  o.start(t); o.stop(t + 0.7);
  setTimeout(() => { d.disconnect(); fb.disconnect(); pan.disconnect(); }, 5000);
}
const schedule = () => { timer = setTimeout(() => { clank(); schedule(); }, 2500 + Math.random() * 6000); };

function init() {
  ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
  const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = buf.getChannelData(0); let v = 0;
  for (let i = 0; i < d.length; i++) { v = (v + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = v * 3; }
  const n = ctx.createBufferSource(), lp = ctx.createBiquadFilter(); n.buffer = buf; n.loop = true; lp.type = 'lowpass'; lp.frequency.value = 260; n.connect(lp).connect(master); n.start();
  [[48, 0.13], [96.4, 0.05], [143.7, 0.02]].forEach(([f, a]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.value = a; o.connect(g).connect(master); o.start(); });
}

export async function setSound(on) {
  if (on && !ctx) init();
  if (!ctx) return;
  clearTimeout(timer);
  if (on) { await ctx.resume(); schedule(); }
  master.gain.setTargetAtTime(on ? 0.5 : 0, ctx.currentTime, 0.6);
}
