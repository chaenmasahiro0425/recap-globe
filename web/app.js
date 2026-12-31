import * as P from './parse.js'; import { createFilm, tiles } from './engine.js'; import { makeBeat, loadMusic } from './beat.js'; import { exportMP4 } from './export.js';
const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search);
const T = {
  en: { h1: 'Your year, as a globe video.', lead: 'Drop what you already have. It finds the cities, flies the plane and saves a vertical MP4.', drop: 'Drop your files here', dropSub: 'Calendar .ics · photos · Google Maps Timeline · CSV · trips.json', sample: 'Try with a sample', safe: '🔒 Your files never leave this browser', how: 'How do I get these files?', check: 'Check your trips', year: 'Year', home: 'Home city', title: 'Title', sub: 'Subtitle', add: 'Add', empty: 'Your video appears here', save: 'Save video (MP4)', music: 'Use my own music', foot: 'MIT License · Imagery: NASA Blue Marble · Borders: Natural Earth · Airports: OurAirports', none: 'No trips found in these files.', one: 'Only one city so far. Set your home city or add another trip below.', found: (n, c) => `${n} trips, ${c} cities found. Remove anything you do not want to share.`, miss: 'Could not find on the map: ', broken: 'Could not open, left out: ', heic: n => `${n} HEIC photos gave their location, but browsers cannot show HEIC. Export them as JPEG to see them in the video.`, work: 'Reading…', left: s => `About ${s} left. Keep this tab in front.`, done: 'Saved to your downloads folder.', mute: ' This browser could not add sound.', photo: '+ photo', noplace: n => `${n} photos or videos have no location, so they were left out. Add them to a city with "+ photo".`, auto: 'way home, added for you', cap: 'Tip: post after you are back. A travel video tells people where you are.', stop: 'Stop', map: 'Loading satellite images from NASA…',
    ways: ['<b>Google Calendar</b>: Settings → Import &amp; export → Export. Unzip, then drop the .ics. Flights from Gmail are read automatically.', '<b>iPhone / Mac photos</b>: drop JPEG files that keep their location.', '<b>Google Maps Timeline</b>: phone Settings → Location → Timeline → Export (Android), or Maps → Settings → Export Timeline data (iPhone).', '<b>CSV</b>: two columns are enough, <code>date</code> and <code>city</code>. Add a row for the day you came home, too.', '<b>Anything else</b>: ask Claude Code or ChatGPT to write a <code>trips.json</code>. The prompt is in the README.'] },
  ja: { h1: '1年の移動を地球儀の動画に。', lead: '手元のファイルを落とすだけ。行った街を見つけて飛行機を飛ばし、縦動画（MP4）にします。', drop: 'ここにファイルを落とす', dropSub: 'カレンダー .ics・写真・Googleマップのタイムライン・CSV・trips.json', sample: '見本で試す', safe: '🔒 ファイルはこのブラウザの外に出ません', how: 'ファイルの用意のしかた', check: '旅の一覧を確かめる', year: '年', home: '拠点の街', title: 'タイトル', sub: 'サブタイトル', add: '追加', empty: 'ここに動画が出ます', save: '動画を保存（MP4）', music: '自分の曲を使う', foot: 'MIT License・衛星画像 NASA Blue Marble・国境 Natural Earth・空港 OurAirports', none: 'このファイルから旅が見つかりませんでした。', one: 'まだ1都市だけです。下の「拠点の街」を直すか、旅を足してください。', found: (n, c) => `移動${n}回・${c}都市が見つかりました。公開したくない行は消してください。`, miss: '地図で見つからなかった場所: ', broken: '開けなかったので外した写真・動画: ', heic: n => `HEIC写真${n}枚は場所だけ読みました。動画に映すにはJPEGで書き出してください。`, work: '読み込み中…', left: s => `残り約${s}。このタブを前に出したままにしてください。`, done: 'ダウンロードフォルダに保存しました。', mute: 'このブラウザでは音を付けられませんでした。', photo: '＋写真', noplace: n => `写真・動画${n}件は位置情報がないので入れていません。「＋写真」で街に足せます。`, auto: '帰り道（自動で追加）', cap: '投稿は帰ってからがおすすめです。旅の動画は、いまいる場所を伝えてしまいます。', stop: '中止', map: 'NASAの衛星画像を読み込み中…',
    ways: ['<b>Googleカレンダー</b>：設定 → インポート / エクスポート → エクスポート。zipを開いて .ics を落とします。Gmailから入った便は自動で読みます。', '<b>写真</b>：位置情報が残っているJPEGを落とします。', '<b>Googleマップのタイムライン</b>：Androidは 設定 → 位置情報 → タイムライン → エクスポート。iPhoneは マップの設定 → タイムラインのデータをエクスポート。', '<b>CSV</b>：<code>date</code> と <code>city</code> の2列だけで動きます。帰ってきた日も1行入れます。', '<b>それ以外</b>：Claude Code や ChatGPT に <code>trips.json</code> を書いてもらいます。頼み方はREADMEにあります。'] }
};
let lang = ['en', 'ja'].includes(Q.get('lang')) ? Q.get('lang') : (navigator.language.startsWith('ja') ? 'ja' : 'en'), t = T[lang], gz, points = [], media = [], drop = new Set(), swap = new Map(), film = null, audio = null, music = null, at = 0, playing = null, exporting = null, build = 0, homeSet = null, comeHome = true;
function paint() { t = T[lang]; document.documentElement.lang = lang; for (const e of document.querySelectorAll('[data-t]')) if (e.id !== 'musicName' || !music) e.textContent = t[e.dataset.t]; $('lang').textContent = lang === 'ja' ? 'English' : '日本語'; $('howto').innerHTML = t.ways.map(w => `<li>${w}</li>`).join(''); }
const $empty = $('empty'), say = (s, bad) => { $('msg').textContent = s; $('msg').className = bad ? 'bad' : ''; };
const ready = (async () => { const [c, a] = await Promise.all(['cities', 'airports'].map(async n => (await fetch(`data/${n}.json`)).json())); gz = P.makeGazetteer(c, a); $('cities').append(...c.slice(0, 1500).map(x => Object.assign(document.createElement('option'), { value: x[1] }))); })();
const local = d => { const p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };

async function asMedia(f) {
  if (f.type.startsWith('video/')) { const v = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto', src: URL.createObjectURL(f) }); await new Promise((r, x) => { v.onloadeddata = r; v.onerror = () => x(Error(f.name)); }); return { video: v, start: Math.min(1, v.duration / 4) }; }
  const b = await createImageBitmap(f), k = Math.min(1, 2400 / Math.max(b.width, b.height)); let image = b; if (k < 1) { image = await createImageBitmap(b, { resizeWidth: Math.round(b.width * k), resizeHeight: Math.round(b.height * k), resizeQuality: 'high' }); b.close(); } return { image, src: URL.createObjectURL(f) };
}
let jobNotes = [], ownTitle = false, listOnly = false, listed = null;
async function take(files, quiet) {
  if (exporting) return; await ready; say(t.work); const notes = []; let heic = 0, noplace = 0; const n0 = points.length;
  for (const f of files) try {
    const n = f.name.toLowerCase();
    const read = /\.(ics|ical)$/.test(n) ? P.parseICS : /\.(csv|tsv)$/.test(n) ? P.readCSV : /\.json$/.test(n) ? P.parseJSON : null;
    if (read) { const r = read(read === P.readCSV ? await f.arrayBuffer() : await f.text(), gz), miss = [...new Set(r.miss || [])]; for (const p of r) points.push(p); if (miss.length) notes.push(t.miss + miss.slice(0, 8).join(', ') + (miss.length > 8 ? ` +${miss.length - 8}` : '')); }
    else if (/\.zip$/.test(n)) notes.push(`${f.name}: unzip first / 先にzipを開いてください`);
    else if (/\.(jpe?g|png|webp|heic|heif)$/.test(n) || /^(image|video)\//.test(f.type)) {
      const folder = f.folder && gz.city(f.folder); let x = null; if (!f.type.startsWith('video/')) x = await exifr.parse(f, { pick: ['DateTimeOriginal', 'GPSLatitude', 'GPSLongitude', 'GPSLatitudeRef', 'GPSLongitudeRef'] }).catch(() => null);
      const known = x?.DateTimeOriginal instanceof Date, date = local(known ? x.DateTimeOriginal : new Date(f.lastModified)); let to = null;
      if (x?.latitude) { const p = P.photoPoint(date, x.latitude, x.longitude, gz); if (p) { if (!known) p.t = f.lastModified; points.push(p); to = p.to; } }
      if (folder) to = folder; // photos/Seoul/a.jpg belongs to Seoul, whatever the file itself says
      if (!to) noplace++; else if (/\.(heic|heif)$/.test(n)) heic++; else media.push({ ...P.taken(date, to), ...(known ? {} : { t: f.lastModified }), to, any: !!folder, known, file: f });
    } else notes.push(`${f.name}: ?`);
  } catch (e) { notes.push(`${f.name}: ${e.message}`); }
  if (heic) notes.push(t.heic(heic)); if (noplace) notes.push(t.noplace(noplace)); if (quiet) return void jobNotes.push(...notes); await refresh(notes, points.length === n0);
}
function place(route) { // put each photo on the stop where it was taken
  for (const l of route.legs) l.media = (l.src.media || []).slice();
  const y = $('year').value;
  for (const m of media) { let best = null; route.legs.forEach((l, i) => { const nx = route.legs[i + 1]; if (P.km(m.to, l.to) < 80 && P.during(l, nx, m)) best = l; });
    if (!best && m.any && (!m.known || m.date.startsWith(y))) best = route.legs.find(l => P.km(m.to, l.to) < 80); // sorted into a city folder by hand, and not from another year
    if (best && !m.any && !m.date.startsWith(y)) best = null; if (best && best.media.length < 3) best.media.push(m); }
}
// open only the photos that are in the film: a whole camera roll does not fit in memory. A broken one makes room for the next
async function develop(route) {
  const bad = [];
  for (;;) {
    const todo = [...new Set(route.legs.flatMap(l => l.media))].filter(m => !m.image && !m.video), broken = new Set();
    for (const m of todo) await asMedia(m.file).then(r => Object.assign(m, r), () => { broken.add(m); bad.push(m.file.name); });
    if (!broken.size) return bad; media = media.filter(m => !broken.has(m)); place(route);
  }
}
async function refresh(notes = [], nothing) {
  const years = [...new Set(points.map(p => p.date.slice(0, 4)))].sort().reverse(); if (!years.length) return say([t.none, ...notes].join('\n'), true);
  const y = years.includes($('year').value) ? $('year').value : years.map(v => [v, points.filter(p => p.date.startsWith(v)).length]).sort((a, b) => b[1] - a[1])[0][0], ny = $('year').value !== y;
  $('year').replaceChildren(...years.map(v => new Option(v, v, v === y, v === y))); if (ny && !ownTitle || !$('title').value) $('title').value = `${y} RECAP`; if (!$('sub').value) $('sub').value = 'EVERYWHERE I WENT';
  const home = homeSet || (drop.size || swap.size ? P.buildRoute(points, { year: y }).home : null); // your home does not move because you removed a trip
  const route = P.buildRoute(live(), { year: y, home, comeHome }); $('edit').hidden = false; if (route.home) $('home').value = route.home.name;
  if (!route.legs.length) { build++; stop(); film = null; $('legs').replaceChildren(); $('stage').replaceChildren($empty); $('bar').hidden = $('out').hidden = true; return say([t.one, ...notes].join('\n'), true); }
  const my = ++build; stop(); $('save').disabled = $('bar').inert = true; place(route); const bad = await develop(route); if (my !== build) return; if (bad.length) { notes.push(t.broken + bad.slice(0, 8).join(', ') + (bad.length > 8 ? ` +${bad.length - 8}` : '')); }
  const s = P.stats(route); say([t.found(route.legs.length, s.cities), t.cap, ...notes].join('\n'), nothing); list(route);
  if (listOnly) return void (listed = route);
  const f = await createFilm({ mapEl: 'map', route, title: $('title').value, subtitle: $('sub').value, lang }).catch(e => { say(e.message, true); }); if (!f || my !== build) return;
  film = f; audio = null; $('stage').replaceChildren(film.canvas); $('bar').hidden = $('out').hidden = false; $('save').disabled = $('bar').inert = false; at = 1.4; show(); await film.draw(at, true).catch(e => say(e.message, true)); window.recap.film = film; prepare(f);
}
async function prepare(f) { const s = $('stat'), id = setInterval(() => { if (f === film && !exporting) s.textContent = `${t.map} ${Math.round(f.loaded * 100)}%`; }, 200); await f.prefetch(); clearInterval(id); if (f === film && !exporting) s.textContent = ''; }
const live = () => points.filter(p => !drop.has(p)).map(p => swap.get(p) || p); // without what you removed
// removing a stop also removes every other record and photo of that stop, so it cannot come back
function remove(route, l) {
  if (l.src.auto) comeHome = false; else {
    const nx = route.legs[route.legs.indexOf(l) + 1], out = P.removeStop(live(), route, l);
    for (const p of points) { const now = swap.get(p) || p; if (out.drop.has(now)) drop.add(p); else if (out.swap.has(now)) swap.set(p, out.swap.get(now)); }
    media = media.filter(m => !(l.media.includes(m) || P.km(m.to, l.to) < 80 && m.date.slice(0, 4) === l.date.slice(0, 4) && P.during(l, nx, m)));
    if (!nx && P.km(l.to, route.home) < P.NEAR) comeHome = false; // the real way home, so do not add one instead
  }
  refresh();
}
function list(route) {
  $('legs').replaceChildren(...route.legs.map(l => {
    const el = (k, o = {}, ...c) => { const e = Object.assign(document.createElement(k), o); e.append(...c); return e; };
    const inp = el('input', { type: 'file', multiple: true, accept: 'image/*,video/*' }); inp.onchange = async () => { try { l.src.media = [...(l.src.media || []), ...await Promise.all([...inp.files].map(asMedia))].slice(0, 3); refresh(); } catch (e) { say(e.message, true); } };
    const x = el('button', { type: 'button', className: 'x', textContent: '×' }); x.setAttribute('aria-label', 'remove ' + l.to.name); x.onclick = () => remove(route, l);
    return el('div', { className: 'leg' }, el('time', { textContent: l.date.slice(0, 10) }), el('span', { textContent: l.mode === 'flight' ? '✈️' : '🚆' }), el('div', {}, el('img', { className: 'f', src: `vendor/flags/${l.to.cc}.svg`, alt: '' }), lang === 'ja' ? l.to.ja || l.to.name : l.to.name, l.src.auto ? el('small', { textContent: ' ' + t.auto }) : ''), el('div', { className: 'm' }, ...l.media.map(m => m.src ? el('img', { src: m.src, alt: '' }) : m.video ? '🎬' : '🖼'), el('label', {}, t.photo, inp)), x);
  }));
}
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, show = () => { $('seek').value = at / film.total * 1000; $('time').textContent = `${mmss(at)} / ${mmss(film.total)}`; };
const sound = async () => { if (audio) return audio; const f = film, m = music, b = m ? await loadMusic(m, f.total) : await makeBeat(f.total, f); if (f === film && m === music) audio = b; return b; };
function stop() { if (playing) { playing.src?.stop(); playing.ctx?.close(); playing = null; } $('play').textContent = '▶'; }
async function play() { if (playing) return stop(); const f = film, me = playing = {}; $('play').textContent = '❚❚'; const buf = await sound().catch(e => { if (playing === me) { stop(); say(e.message, true); } }); if (!buf || playing !== me) return; // stopped while the tune was made
  const ctx = new AudioContext(), src = ctx.createBufferSource(); src.buffer = buf; src.connect(ctx.destination); if (at > f.total - .1) at = 0; const s0 = ctx.currentTime + .05, a0 = at; src.start(s0, a0); Object.assign(me, { src, ctx }); while (playing === me) { at = a0 + Math.max(0, ctx.currentTime - s0); if (at >= f.total) { at = f.total; show(); stop(); break; } await f.draw(at); show(); await new Promise(requestAnimationFrame); } }
const lock = v => { document.querySelector('.left').inert = $('bar').inert = $('lang').disabled = $('music').disabled = v; }; // what you see is what gets saved
async function save() {
  if (exporting) return exporting.abort(); stop(); const b = $('save'), p = $('prog'), ja = lang === 'ja'; exporting = new AbortController(); b.textContent = t.stop; p.hidden = false; const f = film, name = `recap-${$('year').value}.mp4`; lock(true);
  try { const id = setInterval(() => { p.value = film.loaded; $('stat').textContent = `${t.map} ${Math.round(film.loaded * 100)}%`; }, 200); const stopped = new Promise((_, x) => exporting.signal.addEventListener('abort', () => x(new DOMException('Cancelled', 'AbortError')))); await Promise.race([film.prefetch(), stopped]).finally(() => clearInterval(id)); const r = await exportMP4(f, await sound(), { fps: $('smooth').checked ? 60 : 30, signal: exporting.signal, onProgress: (v, s) => { p.value = v; if (s) $('stat').textContent = t.left(s > 90 ? Math.ceil(s / 60) + (ja ? '分' : ' min') : Math.ceil(s) + (ja ? '秒' : ' s')); } }); window.recap.blob = r.blob; window.recap.frames = r.frames; if (!Q.has('nodl')) Object.assign(document.createElement('a'), { href: URL.createObjectURL(r.blob), download: name }).click(); $('stat').textContent = t.done + (r.sound ? '' : t.mute); return r; }
  catch (e) { $('stat').textContent = e.name === 'AbortError' ? '' : e.message; if (e.name !== 'AbortError') throw e; } finally { exporting = null; lock(false); b.textContent = t.save; p.hidden = true; }
}
// little painted postcards, so the sample shows what photos look like
function postcard(i) { const c = new OffscreenCanvas(1080, 1920), g = c.getContext('2d'), h = [18, 205, 268, 158, 340, 38][i % 6], s = g.createLinearGradient(0, 0, 0, 1300); s.addColorStop(0, `hsl(${h + 20} 70% 34%)`); s.addColorStop(1, `hsl(${h} 90% 78%)`); g.fillStyle = s; g.fillRect(0, 0, 1080, 1920); g.fillStyle = `hsl(${h + 25} 100% 92%)`; g.beginPath(); g.arc(760 - i * 70, 700, 120, 0, 7); g.fill(); for (let k = 0; k < 4; k++) { g.fillStyle = `hsl(${h + 215 - k * 6} 42% ${46 - k * 11}%)`; g.beginPath(); g.moveTo(0, 1920); for (let x = 0; x <= 1080; x += 12) g.lineTo(x, 900 + k * 190 - Math.abs(Math.sin(x / (210 - k * 24) + i * 1.7 + k * 2)) * (230 - k * 45) - Math.sin(x / 37 + k) * 10); g.lineTo(1080, 1920); g.fill(); } return c.transferToImageBitmap(); }
async function sample() { await ready; points = P.parseCSV(await (await fetch('sample.csv')).text(), gz); media = []; drop.clear(); swap.clear(); homeSet = null; comeHome = true; let i = 0; for (const p of points) if (['Honolulu', 'Kyoto', 'Paris', 'Reykjavik', 'Cairo', 'Queenstown'].includes(p.to.name)) p.media = [{ image: postcard(i++) }]; $('title').value = ''; await refresh(); }
window.recap = { take, sample, save }; paint();
$('lang').onclick = () => { lang = lang === 'ja' ? 'en' : 'ja'; paint(); if (points.length) refresh(); }; $('sample').onclick = sample; $('drop').onclick = () => $('file').click(); $('drop').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('file').click(); } }; $('file').onclick = e => e.stopPropagation(); $('file').onchange = e => { take([...e.target.files]); e.target.value = ''; };
addEventListener('dragover', e => { e.preventDefault(); $('drop').classList.add('on'); }); addEventListener('dragleave', e => { if (!e.relatedTarget) $('drop').classList.remove('on'); }); addEventListener('drop', e => { e.preventDefault(); $('drop').classList.remove('on'); if (e.dataTransfer.files.length) take([...e.dataTransfer.files]); });
$('year').onchange = () => { $('title').value = ''; refresh(); }; $('home').onchange = () => { homeSet = gz.city($('home').value) || homeSet; refresh(); }; $('title').onchange = $('sub').onchange = () => refresh(); $('add').onsubmit = e => { e.preventDefault(); const to = gz.city($('addCity').value); if (!to) return say(t.miss + $('addCity').value, true); points.push({ date: $('addDate').value + 'T12:00', kind: 'visit', to }); $('addCity').value = ''; refresh(); };
$('play').onclick = play; $('seek').oninput = () => { stop(); at = $('seek').value / 1000 * film.total; show(); film.draw(at, true); }; $('save').onclick = () => save().catch(() => {}); $('music').onchange = e => { stop(); music = e.target.files[0] || null; audio = null; $('musicName').textContent = music ? '♪ ' + music.name : t.music; };
if (Q.has('sample')) sample();

// ---------- run by the command line (src/make.js): same film, no clicking ----------
async function job(token) {
  const at = p => `job/${p}?t=${token}`, tell = (kind, body) => fetch(at(kind), { method: 'POST', body: typeof body === 'string' || body instanceof Blob ? body : JSON.stringify(body) });
  tiles.url = k => at('tile/' + k); tiles.warm = L => tell('tiles', L);
  try {
    const o = await (await fetch(at('spec'))).json(), files = await Promise.all(o.files.map(async (f, i) => Object.assign(new File([await (await fetch(at('file/' + i))).blob()], f.name, { type: f.type, lastModified: f.time }), { folder: f.folder })));
    await ready; lang = o.lang || 'en'; paint(); const plan = files.filter(f => f.name === 'trips.json'), rest = files.filter(f => f.name !== 'trips.json'), notes = [];
    if (o.home) { homeSet = gz.city(o.home); if (!homeSet) throw Error(`Home city not found: ${o.home}`); }
    if (o.comeHome === false) comeHome = false;
    for (const group of [plan, rest]) if (group.length) { const n = points.length; await take(group, true); if (group === rest && plan.length) points.length = n; } // a checked trips.json is the final word on where you went
    if (o.year) { if (!points.some(p => p.date.startsWith(o.year))) throw Error(`No trips in ${o.year}`); $('year').replaceChildren(new Option(o.year, o.year, true, true)); $('title').value = `${o.year} RECAP`; } if (o.title) { $('title').value = o.title; ownTitle = true; }
    if (o.subtitle) $('sub').value = o.subtitle; listOnly = true; await refresh(jobNotes); if (!listed) throw Error($('msg').textContent);
    const c = ({ name, ja, cc, lat, lng }) => ({ name, ja, cc, lat, lng }), trips = listed.legs.map(l => ({ date: l.date.slice(0, 10), from: c(l.from), to: c(l.to), mode: l.mode === 'flight' ? 'flight' : 'train', km: Math.round(l.km), photos: l.media.length, ...(l.src.auto ? { auto: true } : {}) }));
    await tell('trips', { year: $('year').value, home: $('home').value, stats: P.stats(listed), notes: jobNotes, trips }); if (o.list) return;
    listOnly = false; await refresh(jobNotes); if (!film) throw Error($('msg').textContent);
    if (o.music) music = await (await fetch(at('music'))).blob();
    const r = await exportWith(o.fps, p => tell('progress', p)); await tell('video', r.blob);
  } catch (e) { await tell('error', String(e?.message || e)); }
}
async function exportWith(fps, tellp) { let last = 0; const p = v => { if (Date.now() - last > 2000) { last = Date.now(); tellp(v); } }, id = setInterval(() => p({ step: 'map', v: film.loaded }), 1000); await film.prefetch(); clearInterval(id); return exportMP4(film, await sound(), { fps, onProgress: v => p({ step: 'video', v }) }); }
if (Q.has('job')) job(Q.get('job'));
