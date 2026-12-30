// Turns whatever you drop into one list of places. Pure functions: no network, no DOM.
const RAD = Math.PI / 180;
export function km(a, b) {
  const s = Math.sin((b.lat - a.lat) * RAD / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin((b.lng - a.lng) * RAD / 2) ** 2;
  return 2 * 6371.0088 * Math.asin(Math.min(1, Math.sqrt(s)));
}
const norm = s => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’'.]/g, '').replace(/\s+/g, ' ').trim();

const ALIAS = {
  Tokyo: '品川|上野|羽田|成田|東京駅|新宿|渋谷|Shinagawa|Haneda|Narita|Ueno', Osaka: '新大阪|関西|伊丹|梅田|Shin-Osaka', Fukuoka: '博多|Hakata', Yokohama: '新横浜|Shin-Yokohama', Kobe: '新神戸|Shin-Kobe', Sapporo: '新千歳|千歳|Chitose', Nagoya: '中部|セントレア', Naha: '沖縄|Okinawa',
  Rome: 'Roma', Florence: 'Firenze', Milan: 'Milano', Venice: 'Venezia', Naples: 'Napoli', Turin: 'Torino', Munich: 'München|Muenchen', Cologne: 'Köln|Koeln', Vienna: 'Wien', Prague: 'Praha', Geneva: 'Genève|Geneve|Genf', Zurich: 'Zürich', Brussels: 'Bruxelles|Brussel', Lisbon: 'Lisboa', Seville: 'Sevilla', Copenhagen: 'København', Warsaw: 'Warszawa', Athens: 'Athina', Moscow: 'Moskva', Beijing: '北京首都', Seoul: 'ソウル|仁川|金浦|Incheon|Gimpo', Taipei: '台北|桃園|松山', Bangkok: 'バンコク|Krung Thep', Honolulu: 'ホノルル|ハワイ|Hawaii', 'New York': 'NYC|New York City'
};
const METRO = { EWR: 'New York', JFK: 'New York', LGA: 'New York', LHR: 'London', LGW: 'London', STN: 'London', LTN: 'London', LCY: 'London', CDG: 'Paris', ORY: 'Paris', BVA: 'Paris', MXP: 'Milan', LIN: 'Milan', BGY: 'Milan', NRT: 'Tokyo', HND: 'Tokyo', KIX: 'Osaka', ITM: 'Osaka', ICN: 'Seoul', GMP: 'Seoul', IAD: 'Washington, D.C.', DCA: 'Washington, D.C.' };
const EXTRA = [['Karuizawa', '軽井沢', 'jp', 36.348, 138.597], ['Hakone', '箱根', 'jp', 35.233, 139.107], ['Atami', '熱海', 'jp', 35.096, 139.072], ['Nikko', '日光', 'jp', 36.75, 139.599], ['Takayama', '高山', 'jp', 36.146, 137.252], ['Ishigaki', '石垣', 'jp', 24.34, 124.156], ['Interlaken', 'インターラーケン', 'ch', 46.686, 7.863], ['Zermatt', 'ツェルマット', 'ch', 46.021, 7.749], ['Ubud', 'ウブド', 'id', -8.507, 115.263], ['Positano', 'ポジターノ', 'it', 40.628, 14.485], ['Santorini', 'サントリーニ', 'gr', 36.393, 25.461], ['Silicon Valley', 'シリコンバレー', 'us', 37.387, -122.057]];
export function makeGazetteer(cities, airports) {
  const byName = new Map();
  const list = cities.map(([name, ascii, cc, lat, lng, pop, ja]) => ({ name: ascii || name, ja: (ja || name).replace(/(.)(?:特別市|広域市|[市都])$/, '$1'), cc, lat, lng, pop }));
  list.forEach((c, i) => { // the list is sorted by population, so the first hit is the biggest city
    for (const k of [c.name, cities[i][1], cities[i][0], cities[i][6], c.ja, c.name.replace(/ City$/, '')]) {
      const n = norm(k); if (n && !byName.has(n)) byName.set(n, c);
    }
  });
  // station names, local spellings and small places that the city list does not know
  for (const [to, names] of Object.entries(ALIAS)) { const c = byName.get(norm(to)); if (c) for (const n of names.split('|')) byName.set(norm(n), c); }
  for (const [name, ja, cc, lat, lng] of EXTRA) { const c = { name, ja, cc, lat, lng, pop: 30000 }; list.push(c); for (const n of [name, ja]) if (!byName.has(norm(n))) byName.set(norm(n), c); }
  const city = s => { const n = norm(s); return byName.get(n) || byName.get(n.replace(/[- ]?(station|airport|駅|空港|smn|centrale|termini)$/, '').trim()) || byName.get(n.replace(/^(shin-?|新)/, '')) || null; };
  function nearest(lat, lng, max = 80) { // a big city slightly further away beats a village next door
    let best = null, score = Infinity;
    for (const c of list) {
      if (Math.abs(c.lat - lat) > 1.5) continue;
      const d = km(c, { lat, lng }); if (d > max) continue;
      const v = d / Math.pow(Math.max(c.pop, 1000), .25); if (v < score) { score = v; best = c; }
    }
    return best;
  }
  function airport(code) {
    const a = airports[code]; if (!a) return null; if (METRO[code]) return { ...city(METRO[code]), code };
    const muni = a[0].split(/[(/,]/)[0].trim(), c = city(muni);
    if (c && km(c, { lat: a[2], lng: a[3] }) < 150) return { ...c, code };
    return nearest(a[2], a[3], 100) || { name: muni, ja: muni, cc: a[1], lat: a[2], lng: a[3], pop: 0, code };
  }
  function address(s) { // "Via Roma 1, 50123 Firenze FI, Italy" -> the first part that is a known city
    const parts = String(s || '').split(/[,、\n]/).map(x => x.replace(/〒?\d[\d-]*/g, ' ').trim()).filter(Boolean);
    for (const p of parts.slice().reverse()) { const c = city(p); if (c && c.pop > 20000) return c; }
    return null;
  }
  return { city, nearest, airport, address };
}

// ---------- calendar (.ics) ----------
function icsEvents(text) {
  const out = []; let e = null;
  for (const l of text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/)) {
    if (l === 'BEGIN:VEVENT') e = {};
    else if (l === 'END:VEVENT') { if (e) out.push(e); e = null; }
    else if (e) { const m = l.match(/^([A-Z-]+)(?:;[^:]*)?:(.*)$/); if (m && !(m[1] in e)) e[m[1]] = m[2].replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1'); }
  }
  return out;
}
const icsDate = s => { const m = String(s).match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d))?/); return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4] || '12'}:${m[5] || '00'}` : null; };
export const parseICS = (text, gz) => parseEvents(icsEvents(text).map(e => ({ date: icsDate(e.DTSTART), s: e.SUMMARY || '', loc: e.LOCATION || '', off: /CANCELLED/i.test(e.STATUS || '') })), gz);
// the same events as the Google Calendar API returns them: { items: [...] } or { events: [...] }
const parseAPI = (list, gz) => parseEvents(list.map(e => { const d = String(e?.start?.dateTime || e?.start?.date || ''); return { date: /^\d{4}-\d\d-\d\d/.test(d) ? d.length > 10 ? d.slice(0, 16) : d + 'T12:00' : null, s: String(e?.summary || ''), loc: String(e?.location || ''), off: e?.status === 'cancelled' }; }), gz);
function parseEvents(events, gz) {
  const out = [];
  for (const { date, s, loc, off } of events) {
    if (off || !date) continue;
    const isFlight = /flight|フライト|✈|飛行機|搭乗/i.test(s), isTrain = /\btrain to\b|新幹線|🚄|のぞみ|\brail\b/i.test(s), isStay = /^stay at|hotel|ホテル|🏨|check.?in|宿泊/i.test(s);
    const codes = isTrain ? [] : (s.match(/\b[A-Z]{3}\b/g) || []).filter(c => gz.airport(c));
    if (codes.length >= 2 && (isFlight || /[-–→>~〜]/.test(s))) { out.push({ date, kind: 'flight', from: gz.airport(codes[0]), to: gz.airport(codes[1]) }); continue; }
    const m = s.match(/(?:flight|train) to ([^(（\n]+)/i);
    if (m) {
      const to = gz.city(m[1]) || gz.address(m[1]), c = !isTrain && (loc.match(/\b[A-Z]{3}\b/g) || []).find(x => gz.airport(x));
      if (to) out.push({ date, kind: isTrain ? 'train' : 'flight', from: c ? gz.airport(c) : gz.city(loc) || gz.address(loc), to }); continue;
    }
    if (isFlight || isTrain) {
      const a = s.match(/([^\s:：)）(（]+)\s*(?:→|->|–|〜|~|-)\s*([^\s:：)）(（]+)/);
      const from = a && gz.city(a[1]), to = a && gz.city(a[2]); if (from && to) { out.push({ date, kind: isTrain ? 'train' : 'flight', from, to }); continue; }
    }
    if (isStay) { const to = gz.address(loc) || gz.address(s); if (to) out.push({ date, kind: 'stay', to }); }
  }
  return out;
}

// ---------- spreadsheet (.csv): date, city or airport code, optional from / mode ----------
export function parseCSV(text, gz) {
  const rows = text.replace(/^\ufeff/, '').split(/\r?\n/).filter(l => l.trim()).map(l => (l.match(/("([^"]|"")*"|[^,\t]*)(,|\t|$)/g) || []).map(c => c.replace(/[,\t]$/, '').replace(/^"|"$/g, '').replace(/""/g, '"').trim()));
  if (!rows.length) return [];
  const h = rows[0].map(norm), col = re => h.findIndex(x => re.test(x));
  const iD = col(/date|日付|日/), iT = col(/^to$|city|place|destination|行き先|到着|都市|街/), iF = col(/from|origin|出発/), iM = col(/mode|type|手段/);
  if (iD < 0 || iT < 0) throw new Error('CSV needs a "date" column and a "city" column');
  const find = s => !s ? null : /^[A-Z]{3}$/.test(s) && gz.airport(s) || gz.city(s) || gz.address(s);
  const out = [], miss = [];
  for (const r of rows.slice(1)) {
    const d = String(r[iD]).match(/(\d{4})\D(\d{1,2})(?:\D(\d{1,2}))?/), to = find(r[iT]);
    if (!d || !to) { miss.push(r[iT]); continue; }
    const from = iF >= 0 ? find(r[iF]) : null, mode = iM >= 0 ? r[iM] : '';
    out.push({ date: `${d[1]}-${d[2].padStart(2, '0')}-${(d[3] || '15').padStart(2, '0')}T12:00`, kind: /train|car|bus|ground|電車|新幹線|車/i.test(mode) ? 'train' : /flight|plane|air|飛行機/i.test(mode) ? 'flight' : 'visit', from, to });
  }
  out.miss = miss; return out;
}

// ---------- Google Maps Timeline (Android, iPhone and the old Takeout format) ----------
const latlng = s => { const m = String(s || '').match(/(-?\d+(?:\.\d+)?)°?\s*,\s*(-?\d+(?:\.\d+)?)/); return m ? { lat: +m[1], lng: +m[2] } : null; };
export function parseTimeline(j, gz) {
  const v = [];
  if (Array.isArray(j)) for (const s of j) { const p = latlng(s.visit?.topCandidate?.placeLocation); if (p) v.push([s.startTime, p]); }
  else if (j.semanticSegments) for (const s of j.semanticSegments) { const p = latlng(s.visit?.topCandidate?.placeLocation?.latLng); if (p) v.push([s.startTime, p]); }
  else if (j.timelineObjects) for (const o of j.timelineObjects) { const l = o.placeVisit?.location; if (l?.latitudeE7) v.push([o.placeVisit.duration?.startTimestamp, { lat: l.latitudeE7 / 1e7, lng: l.longitudeE7 / 1e7 }]); }
  return v.map(([d, p]) => ({ date: String(d).slice(0, 16), kind: 'visit', to: gz.nearest(p.lat, p.lng) })).filter(x => x.to && /^\d{4}-\d\d-\d\dT/.test(x.date));
}
export const photoPoint = (date, lat, lng, gz) => { const to = gz.nearest(lat, lng); return to && { date, kind: 'photo', to }; };

export function parseJSON(text, gz) {
  const j = JSON.parse(text);
  if (Array.isArray(j?.trips)) return j.trips.map(t => {
    const p = x => !x ? null : typeof x === 'object' ? (x.name && x.cc && isFinite(x.lat) && isFinite(x.lng) ? { ja: x.name, pop: 0, ...x, lat: +x.lat, lng: +x.lng } : null) : /^[A-Z]{3}$/.test(x) && gz.airport(x) || gz.city(x) || gz.address(x);
    const d = String(t.date ?? '').match(/^(\d{4})-?(\d\d)(?:-?(\d\d))?(T\d\d:\d\d)?/);
    return { date: d && `${d[1]}-${d[2]}-${d[3] || '15'}${d[4] || 'T12:00'}`, kind: /train|car|ground/.test(t.mode) ? 'train' : t.mode === 'flight' ? 'flight' : 'visit', from: p(t.from), to: p(t.to || t.city) };
  }).filter(x => x.date && x.to);
  const ev = j?.items || j?.events || (Array.isArray(j) && j.some(e => e?.start?.date || e?.start?.dateTime) ? j : null); if (Array.isArray(ev)) return parseAPI(ev, gz);
  return parseTimeline(j, gz);
}

// ---------- everything -> one route ----------
export const NEAR = 45; // km. Places closer than this count as the same stop
const same = (a, b) => a && b && (a.name === b.name && a.cc === b.cc || km(a, b) < NEAR);
// home is the place you keep coming back to. Counting photos or days would pick the holiday instead
export function guessHome(points) {
  const seq = []; const push = (c, d) => { const z = seq[seq.length - 1]; if (c && !(z && same(z.c, c))) seq.push({ c, d }); };
  for (const p of points) { push(p.from, p.date); push(p.to, p.date); }
  const n = new Map(); seq.forEach(({ c, d }, i) => { const k = [...n.keys()].find(x => same(x, c)) || c, o = n.get(k) || { c: k, w: 0, stay: 0 }; o.w++; if (seq[i + 1]) o.stay += Date.parse(seq[i + 1].d) - Date.parse(d); n.set(k, o); });
  return [...n.values()].sort((a, b) => b.w - a.w || b.stay - a.stay)[0]?.c || null;
}
export function buildRoute(points, { year, home, comeHome = true } = {}) {
  const P = points.filter(p => p.to && p.date && (!year || p.date.startsWith(String(year)))).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  const seen = new Map(); // the same flight often sits in two calendars
  for (let i = 0; i < P.length; i++) {
    const p = P[i]; if (!p.from) continue; const k = p.from.name + '>' + p.to.name, t = Date.parse(p.date);
    const o = seen.get(k), left = o && P.slice(o.i + 1, i).some(q => q.from && same(q.from, p.to)); // flew back in between: a real second trip
    if (o && !left && Math.abs(t - o.t) < 36 * 36e5) P.splice(i--, 1); else seen.set(k, { t, i });
  }
  home = home || guessHome(P); if (!home) return { home: null, legs: [] };
  const legs = []; let at = home;
  const go = (to, p, mode) => {
    if (same(at, to)) return;
    const d = km(at, to); legs.push({ from: at, to, date: p.date, km: d, src: p, mode: mode || (p.kind === 'flight' ? 'flight' : p.kind === 'train' ? 'ground' : d > 500 ? 'flight' : 'ground') }); at = to;
  };
  for (const p of P) { if (p.from && !same(at, p.from)) go(p.from, p, km(at, p.from) > 500 ? 'flight' : 'ground'); go(p.to, p); }
  if (comeHome && legs.length && !same(at, home)) { const last = legs[legs.length - 1]; go(home, { date: last.date, kind: 'visit', auto: true }); }
  return { home, legs };
}
export function stats(route) {
  const f = route.legs.filter(l => l.mode === 'flight'), total = route.legs.reduce((s, l) => s + l.km, 0), key = c => c.name + c.cc;
  const away = route.legs.map(l => l.to).filter(c => !same(c, route.home));
  return { flights: f.length, km: Math.round(total), laps: total / 40075, cities: new Set(away.map(key)).size, countries: new Set(away.map(c => c.cc).filter(c => c !== route.home?.cc)).size };
}
