// recap-globe make: a folder of files in, an MP4 out. Drives the same web page in a hidden Chrome or Edge. No dependencies.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import crypto from 'node:crypto'; import { spawn, execFileSync } from 'node:child_process'; import { serve, root } from './server.js';
const TYPE = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.ics': 'text/calendar', '.csv': 'text/csv', '.tsv': 'text/plain', '.json': 'application/json' };
export const HELP = `recap-globe make [folder]     make the video from the files in a folder (default: my-trips)

  --list              only show the trips that were found, no video
  --save              write the trips to <folder>/trips.json, so you can correct them
  --year 2026         --home Tokyo        --no-return   do not add a trip home at the end
  --title "2026 RECAP"    --subtitle "EVERYWHERE I WENT"    --lang en|ja
  --music song.mp3    --fps 60|30         --out recap-2026.mp4   (an existing file is never replaced)
  --chrome <path>     use this Chrome or Edge

In the folder: calendar .ics, Google Calendar API .json, Google Maps Timeline .json, .csv, trips.json,
photos, photos/<city>/ for photos without a location, calendar-url.txt with secret iCal addresses.
If trips.json is there, it decides the route and the other files only add photos.`;
const NASA = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/', shelf = path.join(root, '../.cache/tiles'), KEY = /^\d\/\d{1,3}\/\d{1,3}$/;
async function tile(k) { // NASA satellite image, kept on disk for the next video
  const f = path.join(shelf, k.replaceAll('/', '_') + '.jpg'); if (fs.existsSync(f)) return f;
  for (let n = 0; ; n++) try { const r = await fetch(NASA + k + '.jpeg', { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw Error('status ' + r.status); const t = `${f}.${process.pid}.${Math.random()}`; fs.writeFileSync(t, Buffer.from(await r.arrayBuffer())); fs.renameSync(t, f); return f; }
  catch (e) { if (n > 3) throw Error(`Satellite images did not load (${e.cause?.code || e.message}). Check the internet connection.`); await new Promise(r => setTimeout(r, 400 * (n + 1))); }
}
function findChrome(given) {
  if (given) { if (!fs.existsSync(given)) throw Error(`Not found: ${given}`); return given; }
  const H = os.homedir(), P = process.platform, list = P === 'darwin' ? ['/Applications', H + '/Applications'].flatMap(d => [`${d}/Google Chrome.app/Contents/MacOS/Google Chrome`, `${d}/Microsoft Edge.app/Contents/MacOS/Microsoft Edge`])
    : P === 'win32' ? ['C:/Program Files', 'C:/Program Files (x86)', H + '/AppData/Local'].flatMap(d => [`${d}/Google/Chrome/Application/chrome.exe`, `${d}/Microsoft/Edge/Application/msedge.exe`])
    : ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/opt/google/chrome/chrome', '/usr/bin/microsoft-edge', '/usr/bin/microsoft-edge-stable'];
  const hit = list.find(f => fs.existsSync(f)); if (!hit) throw Error('Google Chrome or Microsoft Edge is needed. Install one, or pass --chrome <path>.'); return hit;
}
function options(args) {
  const o = { folder: 'my-trips', fps: 60, lang: /^ja/.test(Intl.DateTimeFormat().resolvedOptions().locale) ? 'ja' : 'en' }, flag = { '--list': 'list', '--save': 'save', '--help': 'help', '-h': 'help' }, val = ['year', 'home', 'title', 'subtitle', 'lang', 'music', 'fps', 'out', 'chrome']; let n = 0;
  for (let i = 0; i < args.length; i++) { const a = args[i]; if (flag[a]) o[flag[a]] = true; else if (a === '--no-return') o.comeHome = false; else if (a.startsWith('--')) { const k = a.slice(2); if (!val.includes(k) || args[i + 1] === undefined) throw Error(`Unknown or incomplete option: ${a}`); o[k] = args[++i]; } else if (n++) throw Error(`One folder only: ${a}`); else o.folder = a; }
  o.fps = Number(o.fps); if (![30, 60].includes(o.fps)) throw Error('--fps is 30 or 60'); if (!['en', 'ja'].includes(o.lang)) throw Error('--lang is en or ja'); if (o.year && !/^\d{4}$/.test(o.year)) throw Error('--year looks like 2026'); return o;
}
export async function collect(dir, tmp) {
  if (!fs.existsSync(dir)) throw Error(`Folder not found: ${dir}`);
  const files = [], notes = [], add = (file, folder, name = path.basename(file)) => files.push({ file, name, folder, type: TYPE[path.extname(name).toLowerCase()] || '', time: fs.statSync(file).mtimeMs });
  const walk = (d, folder) => { for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const f = path.join(d, e.name), x = path.extname(e.name).toLowerCase(); if (e.name.startsWith('.')) continue;
    if (e.isDirectory()) { walk(f, e.name); continue; } if (!e.isFile()) continue;
    if (/^\.hei[cf]$/.test(x)) { if (process.platform !== 'darwin') { notes.push(`${e.name}: HEIC cannot be shown, export it as JPEG`); continue; } const j = path.join(tmp, files.length + '.jpg'); try { execFileSync('sips', ['-s', 'format', 'jpeg', '-Z', '2400', f, '--out', j], { stdio: 'ignore' }); if (!fs.existsSync(j)) throw Error('no output'); } catch { notes.push(`${e.name}: could not be opened, left out`); continue; } const at = fs.statSync(f); fs.utimesSync(j, at.atime, at.mtime); add(j, folder, path.basename(e.name, path.extname(e.name)) + '.jpg'); }
    else if (e.name === 'trips.json' && folder) notes.push(`${folder}/trips.json was ignored. Only the one directly in the folder counts`);
    else if (TYPE[x]) add(f, folder);
  } };
  walk(dir, null);
  const u = path.join(dir, 'calendar-url.txt'), plan = fs.existsSync(path.join(dir, 'trips.json')); if (!plan && fs.existsSync(u)) for (const [i, l] of fs.readFileSync(u, 'utf8').split(/\s+/).filter(l => /^(https|webcal):\/\//.test(l)).entries()) { // the address is a secret: never print it
    const r = await fetch(l.replace(/^webcal:/, 'https:')).catch(() => null), t = r?.ok ? await r.text() : ''; if (!t.includes('BEGIN:VCALENDAR')) throw Error(`calendar-url.txt, address ${i + 1}: could not read a calendar${r ? ` (${r.status})` : ''}`); const f = path.join(tmp, `calendar-${i}.ics`); fs.writeFileSync(f, t, { mode: 0o600 }); add(f, null); }
  if (!files.length) throw Error(`Nothing to read in ${dir}. Put a calendar file, photos or trips.json there.`); return { files, notes };
}
// Chrome gets its own profile for each video, so two can run at once. It may still be writing when it is told to stop
const clean = d => { try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); } catch { /* left in the temp folder */ } };
const table = r => r.trips.map(t => [t.date, t.mode === 'flight' ? 'flight' : 'ground', `${t.from.name} -> ${t.to.name}`, `${t.km.toLocaleString('en-US')} km`, t.photos ? `${t.photos} photo${t.photos > 1 ? 's' : ''}` : '', t.auto ? '(way home, added)' : ''].filter(Boolean).join('  ')).join('\n');

export async function make(args) {
  const o = options(args); if (o.help) return console.log(HELP); if (o.out && !/\.mp4$/i.test(o.out)) throw Error('--out must end with .mp4'); const dir = path.resolve(o.folder), exe = findChrome(o.chrome), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'recap-globe-')), token = crypto.randomBytes(16).toString('hex'); let chrome, server;
  fs.mkdirSync(shelf, { recursive: true }); const stop = () => { chrome?.kill('SIGKILL'); clean(tmp); process.exit(130); }; process.once('SIGINT', stop).once('SIGTERM', stop);
  try {
    const { files, notes } = await collect(dir, tmp), plan = files.find(f => f.name === 'trips.json' && !f.folder); if (o.music && !fs.existsSync(o.music)) throw Error(`Not found: ${o.music}`);
    if (plan) { let j; try { j = JSON.parse(fs.readFileSync(plan.file, 'utf8')); } catch (e) { throw Error(`trips.json is not valid JSON: ${e.message}`); } for (const k of ['year', 'home', 'title', 'subtitle']) if (j[k] && !o[k]) o[k] = String(j[k]); if (j.comeHome === false) o.comeHome = false; }
    const spec = { ...o, folder: undefined, chrome: undefined, files: files.map(({ name, folder, type, time }) => ({ name, folder, type, time })) }; let result, video;
    await new Promise((done, fail) => {
      let quiet = setTimeout(() => {}, 0); const alive = () => { clearTimeout(quiet); quiet = setTimeout(() => fail(Error('Chrome stopped answering')), 120000); }; alive();
      const end = (f, x) => { clearTimeout(quiet); f(x); };
      server = serve((q, s, url) => {
        if (!url.pathname.startsWith('/job/')) return false; if (url.searchParams.get('t') !== token) { s.writeHead(403).end(); return true; } alive(); const p = url.pathname.slice(5), send = (f, type) => { s.writeHead(200, { 'content-type': type || 'application/octet-stream' }); fs.createReadStream(f).on('error', e => s.destroy(e)).pipe(s); };
        if (q.method === 'GET') { if (p === 'spec') s.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(spec)); else if (p.startsWith('tile/') && KEY.test(p.slice(5))) tile(p.slice(5)).then(f => send(f, 'image/jpeg'), e => end(fail, e)); else if (p === 'music' && o.music) send(o.music); else if (/^file\/\d+$/.test(p) && files[+p.slice(5)]) { const f = files[+p.slice(5)]; send(f.file, f.type); } else s.writeHead(404).end(); return true; }
        if (p === 'video') { const f = path.join(tmp, 'out.mp4'), w = fs.createWriteStream(f); q.pipe(w); w.on('finish', () => { video = f; s.end('ok'); end(done); }).on('error', e => end(fail, e)); return true; }
        let b = ''; q.on('data', d => { b += d; }).on('end', () => { try {
          if (p === 'tiles') { const L = JSON.parse(b).filter(k => KEY.test(k)); let i = 0, n = 0; console.error(`satellite images: ${L.length}`); Promise.all(Array.from({ length: 48 }, async () => { while (i < L.length) { await tile(L[i++]); if (++n % 100 === 0) alive(); } })).then(() => s.end('ok'), e => end(fail, e)); return; }
          s.end('ok'); if (p === 'error') end(fail, Error(b)); else if (p === 'progress') { const { step, v } = JSON.parse(b); if (step === 'video') console.error(`video ${Math.round(v * 100)}%`); }
          else if (p === 'trips') { result = JSON.parse(b); const st = result.stats; console.log(`${table(result)}\n\n${st.flights} flights, ${st.cities} cities, ${st.countries} countries, ${st.km.toLocaleString('en-US')} km (${st.laps.toFixed(1)}x around the earth). Home: ${result.home}`); for (const n of [...notes, ...result.notes]) console.log('note: ' + n);
            if (o.save) { const f = path.join(dir, 'trips.json'); if (fs.existsSync(f)) console.log(`note: ${path.relative('.', f)} already exists, left as it is`); else { fs.writeFileSync(f, JSON.stringify({ year: result.year, home: result.home, comeHome: false, trips: result.trips.map(({ date, from, to, mode }) => ({ date, from, to, mode })) }, null, 1) + '\n'); console.log(`saved: ${path.relative('.', f)}`); } } if (o.list) end(done); }
        } catch (e) { end(fail, e); } }); return true;
      }, 0, port => {
        chrome = spawn(exe, ['--headless=new', `--user-data-dir=${path.join(tmp, 'chrome')}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), '--window-size=1280,1000', '--remote-debugging-port=0', `http://localhost:${port}/?job=${token}`], { stdio: 'ignore' });
        chrome.on('error', e => end(fail, e)).on('exit', c => end(fail, Error(`Chrome could not start (${c ?? 'stopped by the system'}). If this ran inside a sandbox (Codex), run the same command again outside the sandbox, with the user's approval. Nothing else needs to change.`)));
      }, e => end(fail, e));
    });
    if (video) { const want = path.resolve(o.out || `recap-${result.year}.mp4`); let out = want; for (let n = 2; ; n++) try { fs.copyFileSync(video, out, fs.constants.COPYFILE_EXCL); break; } catch (e) { if (e.code !== 'EEXIST') throw e; out = want.replace(/\.mp4$/i, `-${n}.mp4`); } console.log(`\nsaved: ${out} (${(fs.statSync(out).size / 1e6).toFixed(0)} MB)`); }
  } finally { if (chrome && chrome.exitCode === null) { const gone = new Promise(r => chrome.removeAllListeners('exit').once('exit', r)); chrome.kill(); await Promise.race([gone, new Promise(r => setTimeout(r, 4000))]); } server?.closeAllConnections?.(); server?.close(); clean(tmp); }
}
