// 직접 누른 때만 나는 짧은 소리. 파일 없이 만들고, 모두 30ms 안에서 끝난다
let ctx = null, off = false; try { off = localStorage.getItem("quiet") === "1"; } catch {}
const KIND = { key: [2100, .9, .16, .018], switch: [1250, 1.4, .3, .024], plug: [620, 1, .4, .028], ping: [1480, 0, .09, .028], card: [3200, .5, .1, .016] };
export const muted = () => off;
export function mute(v) { off = v; try { localStorage.setItem("quiet", v ? "1" : "0"); } catch {} }
export function tap(kind) {
  if (off) return; const [f, q, vol, len] = KIND[kind] ?? KIND.key; ctx ??= new AudioContext(); if (ctx.state === "suspended") ctx.resume();
  const t = ctx.currentTime, g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + len); g.connect(ctx.destination);
  if (!q) { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + len); return; }
  const n = Math.ceil(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(), p = ctx.createBiquadFilter(); s.buffer = b; p.type = "bandpass"; p.frequency.value = f; p.Q.value = q; s.connect(p).connect(g); s.start(t);
}
