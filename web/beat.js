// A small original tune, synthesised in the browser so the video is free to post anywhere.
const BEAT = 60 / 110, NOTE = n => 440 * 2 ** ((n - 69) / 12);
export async function makeBeat(total, { intro, end }) {
  const SR = 48000, c = new OfflineAudioContext(2, Math.ceil(total * SR), SR), out = c.createDynamicsCompressor(), master = c.createGain(); out.connect(master).connect(c.destination);
  master.gain.setValueAtTime(.8, 0); master.gain.setValueAtTime(.8, Math.max(0, total - 1.6)); master.gain.linearRampToValueAtTime(0, total);
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(420, 0); lp.frequency.setValueAtTime(420, intro - .3); lp.frequency.exponentialRampToValueAtTime(15000, intro); lp.connect(out);
  const nb = c.createBuffer(1, SR * .3, SR), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const osc = (t, f, d, v, type, dest = lp, cut) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0006, t + d); if (cut) { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(cut, t); q.frequency.exponentialRampToValueAtTime(cut / 4, t + d); o.connect(q).connect(g); } else o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + .02); return o; };
  const noise = (t, d, v, hp) => { const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); s.buffer = nb; f.type = 'highpass'; f.frequency.value = hp; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0006, t + d); s.connect(f).connect(g).connect(lp); s.start(t); s.stop(t + d); };
  const CH = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67]], ARP = [0, 2, 1, 3, 2, 1, 3, 2];
  for (let b = 0; b * BEAT < total; b++) {
    const t = b * BEAT, ch = CH[Math.floor(b / 4) % 4], calm = t >= end - .01;
    if (b % 4 === 0) for (const n of ch) osc(t, NOTE(n), BEAT * 4.1, .05, 'sawtooth', lp, 1100);
    if (!calm) { const k = osc(t, 130, .26, .75, 'sine'); k.frequency.setValueAtTime(130, t); k.frequency.exponentialRampToValueAtTime(44, t + .1); if (b % 2) noise(t, .16, .26, 1500); noise(t + BEAT / 2, .05, .14, 8000); osc(t + BEAT / 2, NOTE(ch[0] - 24), BEAT * .45, .3, 'sawtooth', lp, 420); }
    for (let k = 0; k < 2; k++) if (t >= intro - .01) osc(t + k * BEAT / 2, NOTE(ch[ARP[(b * 2 + k) % 8]] + 12), .3, calm ? .05 : .085, 'triangle');
  }
  osc(intro, 60, 1.6, .5, 'sine'); osc(end, 55, 2, .5, 'sine'); const r = await c.startRendering();
  for (let k = 0; k < 2; k++) { const d = r.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * 2.1) * .89; } return r; // as loud as other social videos, without clipping
}
export async function loadMusic(file, total) {
  const src = await new AudioContext().decodeAudioData(await file.arrayBuffer()), c = new OfflineAudioContext(2, Math.ceil(total * 48000), 48000), s = c.createBufferSource(), g = c.createGain(); s.buffer = src; s.loop = src.duration < total; s.connect(g).connect(c.destination); g.gain.setValueAtTime(1, 0); g.gain.setValueAtTime(1, Math.max(0, total - 1.6)); g.gain.linearRampToValueAtTime(0, total); s.start(); return c.startRendering();
}
