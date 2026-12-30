// Encodes the film to MP4 with WebCodecs. Nothing is uploaded.
import { Muxer, ArrayBufferTarget } from './vendor/mp4-muxer.mjs';
export async function exportMP4(film, audio, { fps = 60, bitrate = 16e6, onProgress = () => {}, signal } = {}) {
  if (!('VideoEncoder' in self)) throw Error('This browser cannot write video. Please use a recent Chrome or Edge.');
  const base = { width: 1080, height: 1920, bitrate, framerate: fps }; let cfg = null;
  for (const codec of ['avc1.64002a', 'avc1.640033', 'avc1.4d002a', 'avc1.42002a']) for (const hardwareAcceleration of ['prefer-hardware', 'no-preference']) { if (cfg) break; const c = { ...base, codec, hardwareAcceleration, avc: { format: 'avc' } }; if ((await VideoEncoder.isConfigSupported(c)).supported) cfg = c; }
  if (!cfg) throw Error('This browser cannot encode H.264 video. Please use Chrome or Edge on a computer.');
  const ac = { codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 }, hasA = audio && 'AudioEncoder' in self && (await AudioEncoder.isConfigSupported(ac)).supported;
  const mux = new Muxer({ target: new ArrayBufferTarget(), fastStart: 'in-memory', video: { codec: 'avc', width: 1080, height: 1920, frameRate: fps }, ...(hasA ? { audio: { codec: 'aac', sampleRate: 48000, numberOfChannels: 2 } } : {}) });
  let err = null; const fail = e => { err ||= e; };
  if (hasA) { const a = new AudioEncoder({ output: (c, m) => mux.addAudioChunk(c, m), error: fail }); a.configure(ac); const L = audio.getChannelData(0), R = audio.getChannelData(audio.numberOfChannels - 1); for (let i = 0; i < L.length; i += 4800) { const n = Math.min(4800, L.length - i), d = new Float32Array(n * 2); d.set(L.subarray(i, i + n)); d.set(R.subarray(i, i + n), n); const x = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(i / 48000 * 1e6), data: d }); a.encode(x); x.close(); } await a.flush(); a.close(); }
  const v = new VideoEncoder({ output: (c, m) => mux.addVideoChunk(c, m), error: fail }); v.configure(cfg); const N = Math.round(film.total * fps), s = performance.now();
  try {
    for (let i = 0; i < N; i++) {
      if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError'); if (err) throw err;
      const f = new VideoFrame(await film.draw(i / fps, true), { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); v.encode(f, { keyFrame: i % (fps * 2) === 0 }); f.close();
      while (v.encodeQueueSize > 6) await new Promise(r => setTimeout(r, 2));
      if (i % 10 === 0) { const e = (performance.now() - s) / 1000; onProgress((i + 1) / N, i > 60 ? e / i * (N - i) : null); }
    }
    await v.flush(); if (err) throw err;
  } finally { if (v.state !== 'closed') v.close(); }
  mux.finalize(); onProgress(1, 0); return { blob: new Blob([mux.target.buffer], { type: 'video/mp4' }), frames: N, sound: !!hasA };
}
