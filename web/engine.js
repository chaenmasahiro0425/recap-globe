// Draws the whole film as a function of time: draw(t) -> canvas. Preview and export use the same code.
import { stats } from './parse.js';
export const W = 1080, H = 1920, BPM = 110, BEAT = 60 / BPM;
const RAD = Math.PI / 180, R = 6371.0088, INTRO = 4, OUTRO = 8;
const TILE = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/';
const COL = ['#4d9dff', '#ff9a3c', '#b07bff', '#ff5f7a', '#37e07a', '#ffd84a', '#35d6e8', '#ff7bd0'];
const PILL = ['40,90,190', '190,95,30', '110,60,190', '190,45,75', '25,140,75', '160,125,20', '20,130,150', '180,60,140'];
const clamp = (x, a = 0, c = 1) => Math.max(a, Math.min(c, x)), lerp = (a, b, t) => a + (b - a) * t;
const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); }, s5 = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const vec = (lat, lng) => [Math.sin(lng * RAD) * Math.cos(lat * RAD), Math.sin(lat * RAD), Math.cos(lng * RAD) * Math.cos(lat * RAD)];
const ll = v => [Math.asin(clamp(v[1] / Math.hypot(...v), -1, 1)) / RAD, Math.atan2(v[0], v[2]) / RAD];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mul = (a, s) => a.map(x => x * s), add = (a, b) => a.map((x, i) => x + b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => mul(a, 1 / Math.hypot(...a));
function slerp(a, b, t) { const w = Math.acos(clamp(dot(a, b), -1, 1)); if (w < 1e-6) return a; return add(mul(a, Math.sin((1 - t) * w) / Math.sin(w)), mul(b, Math.sin(t * w) / Math.sin(w))); }
const wStop = d => clamp(d * 2.6, 420, 5200), wMid = d => clamp(d * 1.75, 420, 11500);
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

// NASA tiles: kept in memory for this visit and in the browser cache for the next one
const mem = new Map(); let store;
export const tiles = { url: k => TILE + k + '.jpeg', warm: null }; // the command line serves them from its own disk cache
function tile(k) {
  if (!mem.has(k)) mem.set(k, (async () => {
    store ||= 'caches' in self && !tiles.warm ? caches.open('blue-marble').catch(() => null) : Promise.resolve(null);
    const u = tiles.url(k), c = await store, hit = c && await c.match(u); if (hit) return hit.blob();
    for (let n = 0; ; n++) try { const q = await fetch(u); if (!q.ok) throw Error('Map image ' + q.status); if (c) c.put(u, q.clone()).catch(() => {}); return await q.blob(); } catch (e) { if (n > 3) { mem.delete(k); throw e; } await new Promise(r => setTimeout(r, 400 * (n + 1))); }
  })());
  return mem.get(k);
}
let mapReady = null, map, M = null, ids = {};
async function setupMap(el) {
  const countries = await (await fetch('data/countries.json')).json(); for (const f of countries.features) ids[f.properties.cc] = f.id;
  // NASA's Blue Marble is dark on phones: lift the mid tones and add a little blue
  const lut = [.74, .70, .64].map(g => Uint8ClampedArray.from({ length: 256 }, (_, i) => 255 * (i / 255) ** g));
  maplibregl.addProtocol('bm', async ({ url }) => {
    const r = await tile(url.slice(5));
    const b = await createImageBitmap(r), c = new OffscreenCanvas(b.width, b.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0);
    const d = x.getImageData(0, 0, b.width, b.height), a = d.data;
    for (let i = 0; i < a.length; i += 4) { const p = lut[0][a[i]], q = lut[1][a[i + 1]], s = lut[2][a[i + 2]], m = (p + q + s) / 3; a[i] = m + (p - m) * 1.12; a[i + 1] = m + (q - m) * 1.12; a[i + 2] = m + (s - m) * 1.12; }
    x.putImageData(d, 0, 0); return { data: await createImageBitmap(c) };
  });
  map = new maplibregl.Map({
    container: el, interactive: false, attributionControl: false, fadeDuration: 0, pixelRatio: 1, maxPitch: 70, canvasContextAttributes: { antialias: true, preserveDrawingBuffer: true },
    style: {
      version: 8, projection: { type: 'globe' }, sources: { bm: { type: 'raster', tiles: ['bm://{z}/{y}/{x}'], tileSize: 256, maxzoom: 8 }, cc: { type: 'geojson', data: countries, tolerance: .15 } },
      layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#124a8c' } }, { id: 'bm', type: 'raster', source: 'bm', paint: { 'raster-fade-duration': 0, 'raster-contrast': .04, 'raster-saturation': .1 } },
        { id: 'fill', type: 'fill', source: 'cc', paint: { 'fill-color': '#a9ccff', 'fill-opacity': ['*', .25, ['coalesce', ['feature-state', 'o'], 0]], 'fill-antialias': false } },
        { id: 'line', type: 'line', source: 'cc', paint: { 'line-color': '#d8ebff', 'line-width': 3, 'line-opacity': ['coalesce', ['feature-state', 'o'], 0] } }], sky: { 'atmosphere-blend': 0 }
    }
  });
  map.on('load', () => map.addLayer({ id: 'cap', type: 'custom', renderingMode: '3d', render(gl, a) { M = Array.from(a.defaultProjectionData.mainMatrix); } }));
  await new Promise(r => { const c = () => M && map.loaded() ? r() : setTimeout(c, 40); c(); });
}

export async function createFilm({ mapEl, route, title = '2026 RECAP', subtitle = 'EVERYWHERE I WENT', lang = 'en', today = new Date().toISOString().slice(0, 10) }) {
  await (mapReady ||= setupMap(mapEl)); await document.fonts.load('80px "Bebas Neue"');
  const EN = '"Bebas Neue"', JP = '"Hiragino Sans","Noto Sans JP","Yu Gothic","Meiryo",sans-serif', ja = lang === 'ja', FONT = ja ? `${JP}` : EN, wt = ja ? 700 : 400, fz = ja ? .74 : 1;
  const cname = cc => { try { const n = new Intl.DisplayNames([lang], { type: 'region' }).of(cc.toUpperCase()); return ja ? n : n.toUpperCase().replace(' SAR CHINA', ''); } catch { return cc.toUpperCase(); } };
  const label1 = c => ja ? c.ja || c.name : c.name.toUpperCase();
  const ym = d => { const [y, m] = d.split('-'); return ja ? `${y}年${+m}月` : `${MON[m - 1]} ${y}`; };
  const legs = route.legs.map((l, i) => ({ ...l, i, a: vec(l.from.lat, l.from.lng), b: vec(l.to.lat, l.to.lng), col: COL[i % 8], air: l.mode === 'flight' }));
  if (!legs.length) throw Error('No trips yet');
  const many = legs.length > 45 ? .5 : 1;                       // a very busy year gets faster cuts
  for (const l of legs) {
    l.d = Math.max(1, l.km); l.beats = (l.d > 4000 && many === 1 ? 2 : 1) * many; l.h = l.air ? Math.min(.16, l.d / R * .13 + .004) : 0;
    l.n = Math.max(24, Math.round(l.d / 60)); l.pts = Array.from({ length: l.n + 1 }, (_, k) => { const u = k / l.n; return mul(slerp(l.a, l.b, u), 1 + l.h * 4 * u * (1 - u)); });
  }
  let b = 1; for (const l of legs) { l.t0 = b * BEAT; b += l.beats; l.t1 = b * BEAT; }
  while (b % 1) b += .5; const T_LEGS = b * BEAT, GLOBE = (b + OUTRO) * BEAT;
  // film timeline: globe time stops while photos are on screen
  const segs = []; let out = INTRO * BEAT, tg = 0;
  for (const l of legs) if (l.media?.length) { segs.push({ g: 1, o0: out, o1: out + l.t1 - tg, tg }); out += l.t1 - tg; tg = l.t1; const d = l.media.length * 2 * BEAT; segs.push({ leg: l, o0: out, o1: out + d, tg: tg - .002 }); out += d; }
  segs.push({ g: 1, o0: out, o1: out + GLOBE - tg, tg }); const TOTAL = out + GLOBE - tg, END = TOTAL - OUTRO * BEAT;

  const flags = {}; await Promise.all([...new Set(legs.flatMap(l => [l.from.cc, l.to.cc]))].map(cc => new Promise(r => { const i = new Image(); i.onload = () => { flags[cc] = i; r(); }; i.onerror = r; i.src = `vendor/flags/${cc}.svg`; })));
  const st = stats(route), stops = [legs[0].from, ...legs.map(l => l.to)];
  const wS = stops.map((_, i) => wStop(Math.min(i ? legs[i - 1].d : 1e9, i < legs.length ? legs[i].d : 1e9))); wS[0] = 3600;
  const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = cv.getContext('2d');
  const stars = Array.from({ length: 260 }, (_, i) => { const r = k => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }; return [r(1) * W, r(2) * H, .6 + r(3) * 1.8, .25 + r(4) * .6]; });

  function cam(t) {
    if (t < legs[0].t0) return { v: legs[0].a, w: lerp(9000, wS[0], s5(t / legs[0].t0)) };
    const i = legs.findIndex(l => t < l.t1), end = stops[stops.length - 1];
    if (i < 0) { const u = (t - T_LEGS) / (GLOBE - T_LEGS), z = s5(clamp(u * 1.9)); return { v: vec(lerp(end.lat, 24, z), end.lng - z * 8 - Math.max(0, u) * 118), w: Math.exp(lerp(Math.log(wS[stops.length - 1]), Math.log(14600), z)), out: z }; }
    const l = legs[i], u = (t - l.t0) / (l.t1 - l.t0), e = lerp(clamp(u * 1.12), s5(clamp(u * 1.12)), .72), lw = lerp(Math.log(wS[i]), Math.log(wS[i + 1]), ss(u));
    return { v: slerp(l.a, l.b, e), w: Math.exp(lw + Math.max(0, Math.log(wMid(l.d)) - lw) * Math.pow(Math.sin(Math.PI * clamp(u)), 1.3)) };
  }
  const pj = p => { const m = M, [x, y, z] = p, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5) * W, (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5) * H]; };
  let E = null;
  function eye() { const m = M, A = [[m[0], m[4], m[8], -m[12]], [m[1], m[5], m[9], -m[13]], [m[3], m[7], m[11], -m[15]]]; for (let c = 0; c < 3; c++) { let p = c; for (let r = c; r < 3; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; for (let r = 0; r < 3; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k < 4; k++) A[r][k] -= f * A[c][k]; } } return [0, 1, 2].map(i => A[i][3] / A[i][i]); }
  function vis(p) { const d = add(E, mul(p, -1)), n = mul(d, 1 / Math.hypot(...d)), B = dot(p, n), D = B * B - dot(p, p) + .9985; return D <= 0 || -B + Math.sqrt(D) <= 1e-4; }

  function text(s, x, y, size, { al = 1, align = 'center', col = '#fff', sp = 0, font = FONT, w = wt } = {}) { g.save(); g.globalAlpha *= al; g.font = `${w} ${size}px ${font}`; g.letterSpacing = sp + 'px'; if (align === 'center') x += sp / 2; g.textAlign = align; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 16; g.fillStyle = col; g.fillText(s, x, y); g.restore(); }
  const width = (s, size, sp = 0, font = FONT, w = wt) => { g.save(); g.font = `${w} ${size}px ${font}`; g.letterSpacing = sp + 'px'; const r = g.measureText(s).width; g.restore(); return r; };
  function flag(cc, x, y, h) { const w = h * 4 / 3; if (!flags[cc]) return; g.save(); g.beginPath(); g.roundRect(x, y, w, h, h * .14); g.clip(); g.drawImage(flags[cc], x, y, w, h); g.restore(); }
  function place(cc, name, date, al, reveal = 1, next = false) {
    text(date + (next ? (ja ? '（予定）' : '  ·  UP NEXT') : ''), W / 2, 1408, 60 * fz, { al: al * .95, sp: ja ? 0 : 4, col: next ? '#ffe27a' : '#fff' }); if (!name) return;
    let z = 124 * fz, tw = width(name, z, 2); if (tw > 730) { z *= 730 / tw; tw = 730; } const x = W / 2 - (tw + 114) / 2;
    g.save(); g.globalAlpha *= al; g.beginPath(); g.rect(x - 30, 1420, (tw + 174) * reveal, 140); g.clip(); flag(cc, x, 1449, 66); text(name, x + 114, 1482 + z * (ja ? .38 : .35), z, { align: 'left', sp: 2 }); g.restore();
  }
  function shade(y0, al) { const s = g.createLinearGradient(0, y0, 0, H); s.addColorStop(0, 'rgba(6,9,20,0)'); s.addColorStop(.4, `rgba(6,9,20,${.5 * al})`); s.addColorStop(1, `rgba(6,9,20,${.58 * al})`); g.fillStyle = s; g.fillRect(0, y0, W, H - y0); }
  function path(l, u1, col, wd, al, dash) {
    g.save(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = col; g.lineWidth = wd; g.globalAlpha = al; if (dash) g.setLineDash(dash); g.beginPath(); let on = false;
    const at = u => { const x = u * l.n, i = Math.min(l.n - 1, Math.floor(x)), f = x - i; return add(mul(l.pts[i], 1 - f), mul(l.pts[i + 1], f)); }, us = [0]; for (let i = 1; i < u1 * l.n; i++) us.push(i / l.n); us.push(u1);
    for (const u of us) { const p = at(u); if (vis(p)) { const q = pj(p); on ? g.lineTo(...q) : g.moveTo(...q); on = true; } else on = false; } g.stroke(); g.restore();
  }
  function plane(s) {
    g.scale(s / 100, s / 100); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 10; g.shadowOffsetY = 6; const k = g.createLinearGradient(-50, 0, 50, 0); k.addColorStop(0, '#c9ced6'); k.addColorStop(.48, '#fff'); k.addColorStop(1, '#b9bfc9'); g.fillStyle = k;
    const poly = a => { g.beginPath(); a.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.fill(); };
    poly([[5, -14], [50, 18], [50, 25], [5, 13], [-5, 13], [-50, 25], [-50, 18], [-5, -14]]); poly([[3, 33], [19, 45], [19, 50], [0, 45], [-19, 50], [-19, 45], [-3, 33]]);
    g.beginPath(); g.moveTo(0, -52); g.bezierCurveTo(6, -46, 6.5, -38, 6.5, -28); g.lineTo(6, 22); g.quadraticCurveTo(4, 40, 0, 52); g.quadraticCurveTo(-4, 40, -6, 22); g.lineTo(-6.5, -28); g.bezierCurveTo(-6.5, -38, -6, -46, 0, -52); g.fill();
    g.shadowColor = 'transparent'; g.fillStyle = '#3a4557'; g.beginPath(); g.moveTo(-3.4, -43); g.quadraticCurveTo(0, -48, 3.4, -43); g.lineTo(2.8, -40); g.quadraticCurveTo(0, -43, -2.8, -40); g.fill();
  }
  function pill(c, al, ci, below) {
    const p = vec(c.lat, c.lng); if (al <= .01 || !vis(p)) return; const q = pj(p), nm = label1(c), z = 62 * fz, tw = width(nm, z, 1.5), fh = 34, fw = fh * 4 / 3, pw = tw + fw + 52, ph = 72; let x = q[0] - pw / 2; const y = below ? q[1] + 22 : q[1] - ph - 20; if (q[0] > -40 && q[0] < W + 40) x = clamp(x, 36, W - 36 - pw);
    g.save(); g.globalAlpha = al; g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 6; g.beginPath(); g.arc(q[0], q[1], 7, 0, 7); g.fill(); g.shadowBlur = 26; g.shadowColor = `rgba(${PILL[ci % 8]},.9)`; g.fillStyle = `rgba(${PILL[ci % 8]},.62)`; g.beginPath(); g.roundRect(x, y, pw, ph, 20); g.fill(); g.shadowBlur = 0; flag(c.cc, x + 19, y + (ph - fh) / 2, fh); text(nm, x + fw + 33, y + ph / 2 + z * (ja ? .37 : .35), z, { align: 'left', sp: 1.5 }); g.restore();
  }
  function ring(c, u, wkm) { if (u <= 0 || u >= 1) return; const p = vec(c.lat, c.lng); if (!vis(p)) return; const e = unit(cross([0, 1, 0], p)), n = cross(p, e), r = wkm / R * (.012 + .034 * (1 - (1 - u) ** 3)); g.save(); g.strokeStyle = '#fff'; g.globalAlpha = (1 - u) ** .8; g.lineWidth = 6 * (1 - u) + 2; g.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, q = pj(unit(add(p, add(mul(e, r * Math.cos(a)), mul(n, r * Math.sin(a)))))); i ? g.lineTo(...q) : g.moveTo(...q); } g.stroke(); g.restore(); }

  // country names stay on screen while you are inside the country
  const names = [{ cc: legs[0].from.cc, s: 0, e: legs[0].t0 + BEAT * .5 }];
  for (const l of legs) { const s = l.t0 + (l.t1 - l.t0) * .3, nx = legs[l.i + 1], e = nx ? nx.t0 + (nx.t1 - nx.t0) * .25 : T_LEGS + BEAT * .8, k = names[names.length - 1]; if (k.cc === l.to.cc) k.e = e; else { k.e = Math.min(k.e, s - .02); names.push({ cc: l.to.cc, s, e }); } }
  const lit = {};
  function aim(t) {
    const c = cam(t), [lat, lng] = ll(c.v), px = 2 * Math.PI * R * Math.cos(lat * RAD) * W / (512 * c.w);
    map.jumpTo({ center: [lng, lat], zoom: Math.log2(px), pitch: c.out !== undefined ? lerp(24, 0, c.out) : lerp(34, 24, clamp((c.w - 1500) / 7000)), bearing: 0, padding: { top: 0, left: 0, right: 0, bottom: c.out !== undefined ? lerp(120, 700, c.out) : 120 } }); return c;
  }
  async function globe(t, wait) {
    const c = aim(t);
    for (const cc in flags) { let v = 0; for (const s of names) if (s.cc === cc && t >= s.s - .05 && t <= s.e + .35) v = Math.max(v, Math.min(ss((t - s.s + .05) / .25), 1 - ss((t - s.e) / .35))); if (c.out !== undefined) v *= 1 - c.out; v = Math.round(v * 100) / 100; if (lit[cc] !== v && ids[cc]) { lit[cc] = v; map.setFeatureState({ source: 'cc', id: ids[cc] }, { o: v }); } }
    map.redraw(); if (wait) for (let n = 0, s = performance.now(); !map.areTilesLoaded() || !n; n++) { if (performance.now() - s > 30000) throw Error('Map images did not load. Check your connection.'); await new Promise(r => setTimeout(r, 5)); map.redraw(); }
    g.globalAlpha = 1; g.fillStyle = '#0d0e12'; g.fillRect(0, 0, W, H); g.drawImage(map.getCanvas(), 0, 0, W, H); E = eye();
    const li = legs.findIndex(l => t < l.t1), cur = li < 0 ? null : legs[li], on = cur && t >= cur.t0, wide = clamp((c.w - 1500) / 6000), dash = [3, 14];
    for (const l of legs) { if (t < l.t1 || l === cur) continue; const age = t - l.t1, al = c.out !== undefined ? .95 : lerp(.92, .6, clamp(age / 4)), wd = lerp(7, 4.5, clamp(age / 2)) * lerp(1, .8, wide); if (!l.air) path(l, 1, '#fff', wd * .8, al, dash); else { path(l, 1, 'rgba(10,14,30,.8)', wd + 4, al * .55); path(l, 1, l.col, wd, al); } }
    let u = 0, e = 0; if (on) { u = (t - cur.t0) / (cur.t1 - cur.t0); e = Math.max(.001, lerp(u, ss(u), .75)); if (!cur.air) path(cur, e, '#fff', 7, 1, dash); else { path(cur, e, 'rgba(10,14,30,.8)', 13, .6); path(cur, e, cur.col, 8, 1); } }
    const done = li < 0 ? legs.length : li; for (let j = Math.max(0, done - 2); j < done; j++) ring(legs[j].to, (t - legs[j].t1) / (BEAT * 1.15), c.w); if (t < legs[0].t0) ring(legs[0].from, t / (BEAT * 1.1), c.w);
    if (on && cur.air) { const p = mul(slerp(cur.a, cur.b, e), 1 + cur.h * 4 * e * (1 - e)); if (vis(p)) { const q = pj(p), dir = unit(add(slerp(cur.a, cur.b, Math.min(1, e + .004)), mul(slerp(cur.a, cur.b, Math.max(0, e - .004)), -1))), rt = unit(cross(dir, unit(p))), k = c.w / R * .04, a = pj(add(p, mul(dir, k))), r = pj(add(p, mul(rt, k))); let f = [a[0] - q[0], a[1] - q[1]], s = [r[0] - q[0], r[1] - q[1]]; const m = Math.max(Math.hypot(...f), Math.hypot(...s)) || 1; f = mul(f, 1 / m); s = mul(s, 1 / m); const size = (cur.d > 4000 ? 168 : 132) * ss(u / .16) * ss((1 - u) / .13); if (size > 2) { g.save(); g.transform(s[0], s[1], -f[0], -f[1], ...q); plane(size); g.restore(); } } }
    else if (on) { const q = pj(slerp(cur.a, cur.b, e)); g.save(); g.shadowColor = g.fillStyle = '#fff'; g.shadowBlur = 24; g.beginPath(); g.arc(...q, 13, 0, 7); g.fill(); g.restore(); }
    if (cur) { const nb = cur.d / c.w * W < 330, fb = nb && cur.from.lat < cur.to.lat; pill(cur.from, on ? 1 - clamp((u - (nb ? .8 : .35)) / .18) : 1, cur.i + 7, on && fb); if (on) pill(cur.to, ss(u / .25), cur.i, nb && !fb && u < .8); }
    else pill(stops[stops.length - 1], 1 - clamp((t - T_LEGS - BEAT * 1.2) / (BEAT * .8)), 3);
    const fo = c.out !== undefined ? 1 - clamp((t - T_LEGS - BEAT * .6) / (BEAT * .6)) : 1; if (fo > 0) shade(1150, fo);
    const now = cur || legs[legs.length - 1], next = now.date.slice(0, 10) > today; place(null, null, ym(now.date), fo, 1, next);
    for (const s of names) { if (t < s.s || t > s.e + .12) continue; const nm = cname(s.cc); g.save(); g.globalAlpha = fo * (1 - ss((t - s.e + .1) / .2)); let z = 124 * fz, tw = width(nm, z, 2); if (tw > 730) { z *= 730 / tw; tw = 730; } const x = W / 2 - (tw + 114) / 2; g.beginPath(); g.rect(x - 30, 1420, (tw + 174) * s5((t - s.s) / .26), 140); g.clip(); flag(s.cc, x, 1449, 66); text(nm, x + 114, 1482 + z * (ja ? .38 : .35), z, { align: 'left', sp: 2 }); g.restore(); }
    const kl = on && u > .35 ? cur : legs[done - 1]; if (kl) { const me = kl === cur, q = me ? clamp((u - .35) / .4) : 1, al = (me ? ss(q * 2) : 1 - (on ? clamp(u / .25) : 0)) * fo, s = '+' + Math.round(kl.km * (me ? ss(q) : 1)).toLocaleString('en-US'), a = width(s, 60, 0, EN, 400), x = W / 2 - (a + 46) / 2; text(s, x, 1296, 60, { al, align: 'left', font: EN, w: 400 }); text('KM', x + a + 8, 1296, 38, { al, align: 'left', font: EN, w: 400 }); }
    if (c.out !== undefined) {
      const q = (t - T_LEGS) / BEAT, row = (k, f) => { const a = s5((q - k) / .7); if (a > 0) { g.save(); g.globalAlpha = a; g.translate(0, (1 - a) * 34); f(); g.restore(); } }, L = ja ? 46 : 66;
      g.save(); g.globalAlpha = s5(q - .8); shade(960, 1.5); g.restore(); const f0 = { font: EN, w: 400, col: '#ffe27a' };
      row(1.2, () => text(ja ? '今年の移動距離' : 'DISTANCE TRAVELLED', W / 2, 1160, L, { sp: ja ? 0 : 4 }));
      row(1.6, () => { const full = width(st.km.toLocaleString('en-US'), 230, 0, EN, 400), x = W / 2 - (full + 100) / 2; text(Math.round(st.km * s5((q - 1.5) / 2)).toLocaleString('en-US'), x + full, 1374, 230, { ...f0, align: 'right' }); text('KM', x + full + 14, 1374, 96, { ...f0, align: 'left' }); });
      row(2.4, () => text(ja ? `地球 約${st.laps.toFixed(1)}周ぶん` : `${st.laps.toFixed(1)}× AROUND THE EARTH`, W / 2, 1468, L, { sp: ja ? 0 : 2 }));
      row(3, () => text(ja ? `フライト${st.flights}回・${st.cities}都市・海外${st.countries}の国と地域` : `${st.flights} FLIGHTS  ·  ${st.cities} CITIES  ·  ${st.countries} COUNTRIES`, W / 2, 1566, ja ? 42 : 58, { sp: ja ? 0 : 2 }));
    }
  }

  // ---- opening: the camera flies through the first zero of the title ----
  const [w1, ...rest] = title.toUpperCase().trim().split(/\s+/), w2 = rest.join(' '); // a title without a space is one line
  const fit = (s, w) => { const z = 400 * w / width(s, 400, 0, EN, 400); return Math.min(z, 620); }, z1 = fit(w1, 820), z2 = w2 ? fit(w2, 820) : 0, cap = .7, hole = w1.search(/[0ODQ689]/);
  const y1 = (w2 ? 760 : 1034 - z1 * cap / 2) + z1 * cap, y2 = w2 ? y1 + 44 + z2 * cap : y1, y3 = y2 + 92, zx = hole < 0 ? 540 : 540 - width(w1, z1, 0, EN, 400) / 2 + width(w1.slice(0, hole), z1, 0, EN, 400) + width(w1[hole], z1, 0, EN, 400) / 2, zy = y1 - z1 * cap / 2;
  async function intro(t, wait) {
    const B = t / BEAT, p = clamp((B - 2.6) / 1.4), into = p > .78; if (into) await globe(0, wait); else { g.globalAlpha = 1; const k = g.createLinearGradient(0, 0, 0, H); k.addColorStop(0, '#050818'); k.addColorStop(1, '#0d1a3c'); g.fillStyle = k; g.fillRect(0, 0, W, H); for (const [x, y, r, a] of stars) { const z = 1 + .06 * B + p * p * 1.5; g.globalAlpha = a; g.fillStyle = '#fff'; g.beginPath(); g.arc(540 + (x - 540) * z, 960 + (y - 960) * z, r, 0, 7); g.fill(); } g.globalAlpha = 1; }
    if (!into) { const cy = lerp(2050, 900, p ** 2), r = lerp(1050, 520, p ** 2); const k = g.createRadialGradient(540, cy, r * .9, 540, cy, r * 1.2); k.addColorStop(0, 'rgba(80,150,255,.85)'); k.addColorStop(1, 'rgba(80,150,255,0)'); g.fillStyle = k; g.fillRect(0, 0, W, H); g.save(); g.beginPath(); g.arc(540, cy, r, 0, 7); g.clip(); const k2 = g.createRadialGradient(540 - r * .3, cy - r * .5, 10, 540, cy, r); k2.addColorStop(0, '#2f7fd6'); k2.addColorStop(1, '#0b2a63'); g.fillStyle = k2; g.fill(); g.restore(); }
    const s = (1.14 - .14 * (1 - (1 - clamp(B / .5)) ** 4) + .03 * B) * Math.exp(Math.log(30) * p ** 1.8), k = 1 - (1 - clamp(p / .7)) ** 2, ox = lerp(540, zx, k), oy = lerp(1080, zy, k), dy = lerp(0, 900 - oy, k) + 0;
    g.save(); g.translate(540, oy + dy); g.scale(s, s); g.translate(-ox, -oy); if (hole < 0) g.globalAlpha = 1 - clamp((p - .5) / .3);
    const T = (str, y, z, col, sp = 0) => { g.font = `400 ${z}px ${EN}`; g.letterSpacing = sp + 'px'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = col; g.fillText(str, 540 + sp / 2, y); };
    T(w1, y1, z1, '#fff'); const chars = [...w2]; let x = 540 - width(w2, z2, 0, EN, 400) / 2;
    chars.forEach((ch, i) => { const v = clamp((B - .35 - i * .09) / .45), c1 = 1.5, q = v - 1, ez = 1 + q * q * ((c1 + 1) * q + c1), cw = width(ch, z2, 0, EN, 400); if (v > 0) { g.save(); g.beginPath(); g.rect(x - 20, y2 - z2 * cap - 14, cw + 40, z2 * cap + 18); g.clip(); g.textAlign = 'left'; g.font = `400 ${z2}px ${EN}`; g.letterSpacing = '0px'; g.fillStyle = '#ffe27a'; g.fillText(ch, x, y2 + (1 - ez) * z2 * .8); g.restore(); } x += cw; });
    if (subtitle && B > 1.1) { const f = Math.min(66, 66 * 780 / width(subtitle.toUpperCase(), 66, 4, EN, 400)); g.save(); g.beginPath(); g.rect(100, y3 - 80, 880 * s5((B - 1.1) / .6), 110); g.clip(); /[^\x00-\u024f]/.test(subtitle) ? text(subtitle, 540, y3, 44, { font: JP, w: 700 }) : T(subtitle.toUpperCase(), y3, f, '#fff', 4); g.restore(); }
    g.restore();
  }

  // ---- photos and videos ----
  function cover(src, sw, sh, z) { const k = Math.max(W / sw, H / sh) * z, w = sw * k, h = sh * k; g.drawImage(src, (W - w) / 2, (H - h) / 2, w, h); }
  async function card(sg, u, wait) {
    const l = sg.leg, d = sg.o1 - sg.o0; await globe(sg.tg, wait); const pin = pj(l.b), n = Math.min(l.media.length - 1, Math.floor(u / (2 * BEAT))), m = l.media[n], v = u - n * 2 * BEAT;
    if (m.video) { const at = Math.min((m.start || 0) + v, Math.max(0, m.video.duration - .05)); if (Math.abs(m.video.currentTime - at) > .001) { m.video.currentTime = at; if (wait) await new Promise(r => { m.video.addEventListener('seeked', r, { once: true }); setTimeout(r, 3000); }); } }
    const a = 1 - (1 - clamp(u / .3)) ** 4, o = clamp((u - d + .22) / .22), s = Math.max(.012, a * (1 - o ** 2.6)), w = W * s, h = H * s, cx = lerp(pin[0], 540, s), cy = lerp(pin[1], 960, s), bd = 12 * (1 - s ** 6), r = 70 * (1 - s ** 4) + 2;
    g.save(); g.fillStyle = `rgba(0,0,0,${.35 * s})`; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(cx - w / 2 - bd, cy - h / 2 - bd, w + 2 * bd, h + 2 * bd, r + bd); g.fill(); g.beginPath(); g.roundRect(cx - w / 2, cy - h / 2, w, h, r); g.clip(); g.translate(cx - w / 2, cy - h / 2); g.scale(s, s);
    const src = m.video || m.image; cover(src, src.videoWidth || src.width, src.videoHeight || src.height, 1 + .06 * v / (2 * BEAT) + (n ? .05 * (1 - clamp(v / .13)) ** 2 : 0)); g.restore();
    const al = clamp((s - .7) / .12); if (al > 0) { g.save(); g.globalAlpha = al; shade(1180, 1); g.restore(); place(l.to.cc, label1(l.to), ym(l.date), al); }
  }
  let busy = Promise.resolve();
  // fetch every map image along the flight path before we need it: fly the route once without drawing and ask the map what it wants
  let fetching = null;
  const prefetch = () => fetching ||= (async () => {
    const need = new Set(); for (let z = 0; z < 3; z++) for (let y = 0; y < 2 ** z; y++) for (let x = 0; x < 2 ** z; x++) need.add(`${z}/${y}/${x}`);
    await (busy = busy.catch(() => {}).then(() => { for (let t = 0; t < GLOBE; t += 1 / 30) { aim(t); for (const { canonical: k } of map.coveringTiles({ tileSize: 256, minzoom: 0, maxzoom: 8, roundZoom: true })) need.add(`${k.z}/${k.y}/${k.x}`); } }));
    const L = [...need]; let i = 0, done = 0; if (tiles.warm) await tiles.warm(L); await Promise.all(Array.from({ length: 24 }, async () => { while (i < L.length) { await tile(L[i++]).catch(() => {}); film.loaded = ++done / L.length; } })); return L.length;
  })();
  const draw = (t, wait = false) => (busy = busy.catch(() => {}).then(async () => { t = clamp(t, 0, TOTAL - 1e-4); if (t < INTRO * BEAT) await intro(t, wait); else { const s = segs.find(s => t < s.o1) || segs[segs.length - 1]; s.g ? await globe(Math.min(s.tg + t - s.o0, GLOBE - 1e-4), wait) : await card(s, t - s.o0, wait); } return cv; }));
  const film = { canvas: cv, draw, prefetch, loaded: 0, total: TOTAL, end: END, intro: INTRO * BEAT, stats: st, legs };
  return film;
}
