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
const EXTRA = [['Karuizawa', '軽井沢', 'jp', 36.348, 138.597], ['Hakone', '箱根', 'jp', 35.233, 139.107], ['Atami', '熱海', 'jp', 35.096, 139.072], ['Nikko', '日光', 'jp', 36.75, 139.599], ['Takayama', '高山', 'jp', 36.146, 137.252], ['Nara', '奈良', 'jp', 34.685, 135.805], ['Kamakura', '鎌倉', 'jp', 35.319, 139.547], ['Beppu', '別府', 'jp', 33.284, 131.491], ['Miyakojima', '宮古島', 'jp', 24.806, 125.281], ['Ishigaki', '石垣', 'jp', 24.34, 124.156], ['Interlaken', 'インターラーケン', 'ch', 46.686, 7.863], ['Zermatt', 'ツェルマット', 'ch', 46.021, 7.749], ['Ubud', 'ウブド', 'id', -8.507, 115.263], ['Positano', 'ポジターノ', 'it', 40.628, 14.485], ['Santorini', 'サントリーニ', 'gr', 36.393, 25.461], ['Silicon Valley', 'シリコンバレー', 'us', 37.387, -122.057]];
// a country at the end of an address, as people write it. The names in English and Japanese come from Intl
const COUNTRY = { us: 'USA|United States of America|アメリカ|米国', gb: 'UK|Great Britain|England|Scotland|Wales|Northern Ireland|英国', kr: 'Korea|Republic of Korea', cn: "People's Republic of China", nl: 'The Netherlands|Nederland|Holland', cz: 'Czech Republic', tr: 'Turkey|Türkiye', ae: 'UAE', vn: 'Viet Nam', hk: 'Hong Kong|香港', mo: 'Macau|Macao|マカオ', it: 'Italia', es: 'España', de: 'Deutschland', ch: 'Schweiz|Suisse|Svizzera', at: 'Österreich', fr: 'France', be: 'Belgique|België', mx: 'México', br: 'Brasil' };
const CITY_STATE = /^(sg|hk|mo|mc|gi|va)$/;
// US states with their centre: "Portland, ME" is not the Portland in Oregon
const STATE = 'AL Alabama 32.8 -86.8|AK Alaska 64 -152|AZ Arizona 34.3 -111.7|AR Arkansas 34.9 -92.4|CA California 37.2 -119.3|CO Colorado 39 -105.5|CT Connecticut 41.6 -72.7|DE Delaware 39 -75.5|DC District_of_Columbia 38.9 -77|FL Florida 28.6 -82.4|GA Georgia 32.6 -83.4|HI Hawaii 20.8 -157|ID Idaho 44.4 -114.6|IL Illinois 40 -89.2|IN Indiana 39.9 -86.3|IA Iowa 42 -93.5|KS Kansas 38.5 -98.4|KY Kentucky 37.5 -85.3|LA Louisiana 31 -92|ME Maine 45.4 -69.2|MD Maryland 39 -76.8|MA Massachusetts 42.3 -71.8|MI Michigan 44.3 -85.4|MN Minnesota 46.3 -94.3|MS Mississippi 32.7 -89.7|MO Missouri 38.4 -92.5|MT Montana 47 -109.6|NE Nebraska 41.5 -99.8|NV Nevada 39.3 -116.6|NH New_Hampshire 43.7 -71.6|NJ New_Jersey 40.2 -74.7|NM New_Mexico 34.4 -106.1|NY New_York 42.9 -75.5|NC North_Carolina 35.6 -79.4|ND North_Dakota 47.4 -100.5|OH Ohio 40.3 -82.8|OK Oklahoma 35.6 -97.5|OR Oregon 43.9 -120.6|PA Pennsylvania 40.9 -77.8|RI Rhode_Island 41.7 -71.6|SC South_Carolina 33.9 -80.9|SD South_Dakota 44.4 -100.2|TN Tennessee 35.9 -86.4|TX Texas 31.5 -99.3|UT Utah 39.3 -111.7|VT Vermont 44.1 -72.7|VA Virginia 37.5 -78.9|WA Washington 47.4 -120.4|WV West_Virginia 38.6 -80.6|WI Wisconsin 44.6 -89.9|WY Wyoming 43 -107.6'
  .split('|').map(x => x.split(' ')).map(([id, name, lat, lng]) => ({ id, name: norm(name.replaceAll('_', ' ')), lat: +lat, lng: +lng }));
const PREF = /^(?:北海道|東京都|(?:京都|大阪)府|(?:神奈川|和歌山|鹿児島|..)県)/;

// ---------- time: calendars store UTC, but a trip belongs to the date on the clock where it starts ----------
const zones = new Map(), clocks = new Map();
function offset(tz, ms) { // minutes ahead of UTC
  if (!clocks.has(tz)) clocks.set(tz, new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }));
  const p = Object.fromEntries(clocks.get(tz).formatToParts(ms).map(x => [x.type, +x.value])); return (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(ms / 6e4) * 6e4) / 6e4;
}
let cityIn = () => null; // set by makeGazetteer: the cities that time zones are named after
function usZone({ lat, lng }) { // the lines on the map, good to within an hour close to a border
  return lng < -150 && lat < 30 ? 'Pacific/Honolulu' : lng < -130 ? 'America/Anchorage' : lng < -114.5 ? 'America/Los_Angeles' : lng < -109 && lat < 37 ? 'America/Phoenix' : lng < -103 ? 'America/Denver' : lng < (lat > 37.8 ? -87.4 : -85.1) ? 'America/Chicago' : 'America/New_York';
}
function zoneOf(c) {
  if (c.cc === 'us') return usZone(c); if (c.cc === 'cn') return 'Asia/Shanghai';
  let all = []; try { const l = new Intl.Locale('und-' + c.cc.toUpperCase()); all = l.getTimeZones?.() || l.timeZones || []; } catch { /* unknown country code */ }
  if (all.length < 2) return all[0]; const near = all.map(z => [z, cityIn(z.split('/').pop().replaceAll('_', ' '), c.cc)]).filter(x => x[1]).sort((a, b) => km(a[1], c) - km(b[1], c)); return near[0]?.[0];
}
function ahead(c, ms) { // without a zone the longitude is close enough
  const k = [c.cc, c.lat, c.lng].join(); if (!zones.has(k)) zones.set(k, zoneOf(c)); const z = zones.get(k); return z ? offset(z, ms) : Math.round(c.lng / 15) * 60;
}
// "2026-01-01T08:00" stays as it is. With Z or +09:00 it is a moment: { date: local time at c, t: the moment itself }
function when(d, c) {
  const s = String(d || ''); if (!/T.*(Z|[+-]\d\d:?\d\d)$/.test(s)) return { date: s.slice(0, 16) };
  const t = Date.parse(s); return isNaN(t) ? { date: s.slice(0, 16) } : { date: new Date(t + ahead(c, t) * 6e4).toISOString().slice(0, 16), t };
}
// a camera or a list gives the local time without a zone
export const taken = (date, to) => ({ date, t: Date.parse(date + 'Z') - ahead(to, Date.parse(date + 'Z')) * 6e4 });
function order(points) { // rows without a real time keep the order of your list, and the timed ones go in between
  const at = new Map(); let last = -Infinity;
  for (const p of points.filter(p => p.t === undefined).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0)) at.set(p, last = Math.max(last, taken(p.date, p.from || p.to).t));
  for (const p of points) if (p.t !== undefined) at.set(p, p.t); return at;
}
// was m (a photo or a visit) taken after arriving with leg l and before leaving with leg nx?
export const during = (l, nx, m) => (l.t && m.t ? m.t >= l.t : m.date.slice(0, 10) >= l.date.slice(0, 10)) && (!nx || nx.src.auto || (nx.t && m.t ? m.t <= nx.t : m.date <= nx.date));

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
  for (const [name, ja, cc, lat, lng] of EXTRA) { const c = { name, ja, cc, lat, lng, pop: 30000 }; list.push(c); for (const n of [name, ja]) if (!(byName.get(norm(n))?.pop > 30000)) byName.set(norm(n), c); }
  const byCountry = new Map(); for (const c of list) for (const n of new Set([norm(c.name), norm(c.ja)])) { const k = c.cc + ' ' + n; byCountry.set(k, [...(byCountry.get(k) || []), c]); }
  cityIn = (name, cc) => byCountry.get(cc + ' ' + norm(name))?.[0] || null;
  const countries = new Map(); for (const lang of ['en', 'ja']) { const names = new Intl.DisplayNames([lang], { type: 'region' }); for (const cc of new Set(list.map(c => c.cc))) try { countries.set(norm(names.of(cc.toUpperCase())), cc); } catch { /* -99 */ } }
  for (const [cc, names] of Object.entries(COUNTRY)) for (const n of names.split('|')) countries.set(norm(n), cc);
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
  function within(name, cc, state) { // a city of that name in that country
    const c = city(name), all = [...(byCountry.get(cc + ' ' + norm(name)) || [])]; if (c?.cc === cc && !all.includes(c)) all.push(c);
    return (state ? all.filter(x => km(x, state) < 1000).sort((a, b) => km(a, state) - km(b, state)) : all).find(x => x.pop > 20000) || null;
  }
  function japanese(s) { // 京都府京都市下京区… has no commas: cut after the prefecture and the 市 or 町
    const a = s.replace(/^\s*(日本|Japan)?[\s、,]*〒?\s*(\d{3}-?\d{4})?[\s、,]*/, ''), pref = a.match(PREF)?.[0]; if (!pref && !/^[^\s\d,、]{1,6}市/.test(a)) return undefined;
    if (pref === '東京都' && /^東京都[^\s\d]{1,4}区/.test(a)) return city('東京');
    const rest = a.slice(pref?.length || 0).trim().replace(/^[^\s\d]{1,5}郡/, ''); for (const m of [rest.match(/^([^\s\d]{1,6}?)市/), rest.match(/^([^\s\d]{1,6}?)[町村]/)]) { const c = m && within(m[1], 'jp'); if (c) return c; }
    return null;
  }
  function address(s) { // "Via Roma 1, 50123 Firenze FI, Italy" -> the last part that is a known city, in that country
    const text = String(s || ''), jp = japanese(text); if (jp !== undefined) return jp;
    const clean = x => x.replace(/〒?\d[\d-]*/g, ' ').trim(), parts = text.split(/[,、\n]/).map(x => x.trim()).filter(Boolean); let cc = null;
    const spellings = p => { const w = p.split(/\s+/), out = [clean(p)], code = x => /^[A-Z\d-]{1,4}$/.test(x) || /\d/.test(x); while (w.length > 1 && code(w[0])) w.shift(); out.push(clean(w.join(' '))); while (w.length > 1 && code(w[w.length - 1])) { w.pop(); out.push(clean(w.join(' '))); } return out.filter(Boolean); };
    const search = f => { for (const p of parts.slice().reverse()) for (const n of spellings(p)) { const c = f(n); if (c) return c; } return null; };
    const last = clean(parts[parts.length - 1] || ''), known = countries.get(norm(last)), state = x => STATE.find(z => z.id === x || z.name === norm(x));
    if (parts.length > 1 && known) { cc = known; if (!state(last)) parts.pop(); }
    const st = (!cc || cc === 'us' || state(last)) && parts.length > 1 && state(clean(parts[parts.length - 1])); // "MA 02142", "Georgia"
    if (st) { const p = parts.pop(), c = search(n => within(n, 'us', st)); if (c || cc === 'us') return c; if (!cc) { const iso = clean(p).toLowerCase(); return iso.length === 2 ? search(n => within(n, iso)) : null; } parts.push(p); } // "Berlin, DE" is not in Delaware
    if (cc) { const c = search(n => within(n, cc)); return c || (CITY_STATE.test(cc) ? city(last) : null); }
    return search(n => { const c = city(n); return c && c.pop > 20000 && !(countries.has(norm(n)) && !CITY_STATE.test(c.cc) && norm(c.name) !== norm(n)) ? c : null; });
  }
  return { city, nearest, airport, address };
}

// a date match that exists in the calendar: no 13th month, no 30 February
const real = d => { if (!d) return null; const x = new Date(Date.UTC(+d[1], d[2] - 1, +(d[3] || 15))); return x.getUTCMonth() === d[2] - 1 && x.getUTCDate() === +(d[3] || 15) ? d : null; };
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
const icsDate = s => { const m = real(String(s).match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d))?/)); return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4] || '12'}:${m[5] || '00'}${/Z$/.test(s) ? ':00Z' : ''}` : null; };
export const parseICS = (text, gz) => parseEvents(icsEvents(text).map(e => ({ date: icsDate(e.DTSTART), s: e.SUMMARY || '', loc: e.LOCATION || '', off: /CANCELLED/i.test(e.STATUS || '') })), gz);
// the same events as the Google Calendar API returns them: { items: [...] } or { events: [...] }
const parseAPI = (list, gz) => parseEvents(list.map(e => { const d = String(e?.start?.dateTime || e?.start?.date || ''); return { date: /^\d{4}-\d\d-\d\d/.test(d) ? d.length > 10 ? d : d + 'T12:00' : null, s: String(e?.summary || ''), loc: String(e?.location || ''), off: e?.status === 'cancelled' }; }), gz);
// "CRM - SFA sync" is a meeting, although both are airports. Two signs of work: not a flight. A flight number takes one away
const WORK = /^(SDK|PMO|COO|CRM|SFA|ROI|GPT|SQL|RFP|SLA|CPC|SDR|PJM|MVP|STG|CDP|EDI|TMS|POS|TAM|SOM|CAE|PLM|VPN|LAN|ACC)$/, MEETING = /定例|会議|商談|打ち?合わ?せ|連携|導入|研修|勉強会|レビュー|面談|デモ|資料|\b(MTG|meeting|sync|review|demo|kick-?off|call|weekly|1on1|training|integration)\b/i;
const isWork = (s, codes) => codes.slice(0, 2).filter(c => WORK.test(c)).length + MEETING.test(s) - /\b(?!FY|ID|NO|PJ)[A-Z]{2}(?!20\d\d\b)\d{1,4}\b/.test(s) > 1;
function parseEvents(events, gz) {
  const out = [], miss = []; out.miss = miss;
  for (const { date: d, s, loc, off } of events) {
    if (off || !d) continue; const put = p => out.push({ ...p, ...when(d, p.from || p.to) });
    const isFlight = /flight|フライト|✈|飛行機|搭乗/i.test(s), isTrain = /\btrain to\b|新幹線|🚄|のぞみ|\brail\b/i.test(s), isStay = /^stay at|hotel|ホテル|🏨|check.?in|宿泊/i.test(s);
    const codes = isTrain ? [] : (s.match(/\b[A-Z]{3}\b/g) || []).filter(c => gz.airport(c));
    if (codes.length >= 2 && (isFlight || /[-–→>~〜]/.test(s) && !isWork(s, codes))) { put({ kind: 'flight', from: gz.airport(codes[0]), to: gz.airport(codes[1]) }); continue; }
    const m = s.match(/(?:flight|train) to ([^(（\n]+)/i);
    if (m) {
      const to = gz.city(m[1]) || gz.address(m[1]), c = !isTrain && (loc.match(/\b[A-Z]{3}\b/g) || []).find(x => gz.airport(x));
      if (to) put({ kind: isTrain ? 'train' : 'flight', from: c ? gz.airport(c) : gz.city(loc) || gz.address(loc), to }); else miss.push(m[1].trim()); continue;
    }
    if (isFlight || isTrain) {
      const a = s.match(/([^\s:：)）(（]+)\s*(?:→|->|–|〜|~|-)\s*([^\s:：)）(（]+)/);
      const from = a && gz.city(a[1]), to = a && gz.city(a[2]); if (from && to) { put({ kind: isTrain ? 'train' : 'flight', from, to }); continue; }
    }
    if (isStay) { const to = gz.address(loc) || gz.address(s); if (to) put({ kind: 'stay', to }); else if (loc && !/^https?:/.test(loc)) miss.push(loc.split('\n')[0].slice(0, 60)); }
  }
  return out;
}

// how people write it, in a spreadsheet or in trips.json
const GROUND = /\btrain|rail|shinkansen|\bcar\b|\bbus\b|coach|taxi|drive|ferry|boat|\bship\b|ground|電車|列車|新幹線|特急|車|バス|船|フェリー/i, AIR = /flight|\bfly|\bplane\b|\bair(plane|lines?|craft|bus)?\b|飛行機|空路/i;
const kindOf = mode => { const m = String(mode || ''); return AIR.test(m) ? 'flight' : GROUND.test(m) ? 'train' : 'visit'; };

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
    const d = real(String(r[iD]).match(/(\d{4})\D(\d{1,2})(?:\D(\d{1,2}))?/)), to = find(r[iT]);
    if (!d || !to) { if (r[iT]) miss.push(d ? r[iT] : `${r[iT]} (${r[iD]}?)`); continue; }
    const from = iF >= 0 ? find(r[iF]) : null; if (iF >= 0 && r[iF] && !from) miss.push(r[iF]); const mode = iM >= 0 ? r[iM] : '';
    out.push({ date: `${d[1]}-${d[2].padStart(2, '0')}-${(d[3] || '15').padStart(2, '0')}T12:00`, kind: kindOf(mode), from, to });
  }
  out.miss = miss; return out;
}

// Excel does not always save UTF-8: Japanese Excel writes Shift_JIS, European Excel Windows-1252. Keep the reading that finds the most places
export function readCSV(buf, gz) {
  const b = new Uint8Array(buf), as = (enc, fatal) => new TextDecoder(enc, { fatal }).decode(b);
  if (b[0] === 0xff && b[1] === 0xfe || b[1] === 0) return parseCSV(as('utf-16le'), gz); if (b[0] === 0xfe && b[1] === 0xff || b[0] === 0) return parseCSV(as('utf-16be'), gz);
  try { return parseCSV(as('utf-8', true), gz); } catch (e) { if (!(e instanceof TypeError)) throw e; }
  let best = null, err; for (const enc of ['shift_jis', 'windows-1252']) try { const r = parseCSV(as(enc), gz); if (!best || r.length > best.length || r.length === best.length && r.miss.length < best.miss.length) best = r; } catch (e) { err ||= e; }
  if (!best) throw err; return best;
}

// ---------- Google Maps Timeline (Android, iPhone and the old Takeout format) ----------
const latlng = s => { const m = String(s || '').match(/(-?\d+(?:\.\d+)?)°?\s*,\s*(-?\d+(?:\.\d+)?)/); return m ? { lat: +m[1], lng: +m[2] } : null; };
export function parseTimeline(j, gz) {
  const v = [];
  if (Array.isArray(j)) for (const s of j) { const p = latlng(s.visit?.topCandidate?.placeLocation); if (p) v.push([s.startTime, p, s.endTime]); }
  else if (j.semanticSegments) for (const s of j.semanticSegments) { const p = latlng(s.visit?.topCandidate?.placeLocation?.latLng); if (p) v.push([s.startTime, p, s.endTime]); }
  else if (j.timelineObjects) for (const o of j.timelineObjects) { const l = o.placeVisit?.location; if (l?.latitudeE7) v.push([o.placeVisit.duration?.startTimestamp, { lat: l.latitudeE7 / 1e7, lng: l.longitudeE7 / 1e7 }, o.placeVisit.duration?.endTimestamp]); }
  return v.map(([d, p, end]) => { const to = gz.nearest(p.lat, p.lng); return { ...(to ? when(d, to) : {}), kind: 'visit', gps: true, stay: Date.parse(end) - Date.parse(d) || 0, to }; }).filter(x => x.to && /^\d{4}-\d\d-\d\dT/.test(x.date));
}
export const photoPoint = (date, lat, lng, gz) => { const to = gz.nearest(lat, lng); return to && { ...taken(date, to), kind: 'photo', gps: true, to }; };

export function parseJSON(text, gz) {
  const j = JSON.parse(text);
  if (Array.isArray(j?.trips)) { const miss = [], out = j.trips.map(t => {
    const p = x => !x ? null : typeof x === 'object' ? (x.name && x.cc && isFinite(x.lat) && isFinite(x.lng) ? { ja: x.name, pop: 0, ...x, lat: +x.lat, lng: +x.lng } : null) : /^[A-Z]{3}$/.test(x) && gz.airport(x) || gz.city(x) || gz.address(x);
    const d = real(String(t.date ?? '').match(/^(\d{4})-?(\d\d)(?:-?(\d\d))?(T\d\d:\d\d)?/));
    const x = { date: d && `${d[1]}-${d[2]}-${d[3] || '15'}${d[4] || 'T12:00'}`, kind: kindOf(t.mode), from: p(t.from), to: p(t.to || t.city) }, name = x => typeof x === 'object' ? x.name || JSON.stringify(x) : String(x);
    if (t.from && !x.from) miss.push(name(t.from)); if (!x.to) miss.push(name(t.to || t.city || '?')); else if (!x.date) miss.push(`${name(t.to || t.city)} (${t.date}?)`); return x;
  }).filter(x => x.date && x.to); out.miss = miss; return out; }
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
  const top = [...n.values()].sort((a, b) => b.w - a.w || b.stay - a.stay)[0]; // nobody came back anywhere: then it is where the first trip left from
  return (top?.w === 1 && points[0].from) || top?.c || null;
}
export function buildRoute(points, { year, home, comeHome = true } = {}) {
  const P = points.filter(p => p.to && p.date && (!year || p.date.startsWith(String(year)))), at0 = order(P), moment = p => at0.get(p);
  P.sort((a, b) => moment(a) - moment(b) || (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const seen = new Map(); // the same flight often sits in two calendars
  for (let i = 0; i < P.length; i++) {
    const p = P[i]; if (!p.from) continue; const k = p.from.name + '>' + p.to.name, t = moment(p);
    const o = seen.get(k), left = o && P.slice(o.i + 1, i).some(q => q.from && same(q.from, p.to)); // flew back in between: a real second trip
    if (o && !left && Math.abs(t - o.t) < 36 * 36e5) P.splice(i--, 1); else seen.set(k, { t, i });
  }
  home = home || guessHome(P); if (!home) return { home: null, legs: [] };
  // positions close together are one stop. Name it after the place you stayed longest, not after the airport you landed at
  const stop = new Map(); for (let i = 0, j; i < P.length; i = j) { j = i + 1; if (!P[i].gps) continue; while (P[j]?.gps && same(P[i].to, P[j].to)) j++; const w = new Map(); for (let k = i; k < j; k++) { const c = [...w.keys()].find(x => x.name === P[k].to.name) || P[k].to; w.set(c, (w.get(c) || 0) + (P[k + 1] ? moment(P[k + 1]) - moment(P[k]) : P[k].stay || 1)); } const top = [...w].sort((a, b) => b[1] - a[1])[0][0]; for (let k = i; k < j; k++) stop.set(P[k], top); }
  const legs = []; let at = home;
  const go = (to, p, mode) => {
    if (same(at, to)) return;
    const d = km(at, to); legs.push({ from: at, to, date: p.date, t: p.t, km: d, src: p, mode: mode || (p.kind === 'flight' ? 'flight' : p.kind === 'train' ? 'ground' : d > 500 ? 'flight' : 'ground') }); at = to;
  };
  for (const p of P) { if (p.from && !same(at, p.from)) go(p.from, p, km(at, p.from) > 500 ? 'flight' : 'ground'); go(stop.get(p) || p.to, p); }
  if (comeHome && legs.length && !same(at, home)) { const last = legs[legs.length - 1]; go(home, { date: last.date, t: last.t, kind: 'visit', auto: true }); }
  return { home, legs };
}
// what changes in the points when you take one stop out of the route. The next trip often says it leaves from there, and that would bring the stop back
export function removeStop(points, route, l) {
  const i = route.legs.indexOf(l), nx = route.legs[i + 1], pv = route.legs[i - 1], drop = new Set(), swap = new Map(), shown = new Set(route.legs.map(x => x.src));
  const time = p => p.t ?? taken(p.date, p.from || p.to).t, next = nx?.src.from && nx.src, again = p => next && p.from.name === next.from.name && p.to.name === next.to.name && Math.abs(time(p) - time(next)) < 36 * 36e5; // the same trip in a second calendar
  if (pv?.src === l.src) swap.set(l.src, { ...l.src, to: l.src.from, from: null, media: undefined }); // one row, two stops: keep the other one
  else if (nx?.src !== l.src) drop.add(l.src);
  for (const p of points) {
    if (drop.has(p) || swap.has(p) || p.date.slice(0, 4) !== l.date.slice(0, 4)) continue; if (!shown.has(p) && km(p.to, l.to) < 80 && during(l, nx, p)) drop.add(p);
    else if (p.from && same(p.from, l.to) && (p === l.src || p === next || again(p))) swap.set(p, { ...p, from: null });
  }
  return { drop, swap }; // swap: the same row with less in it, in the same place of your list
}
export function stats(route) {
  const f = route.legs.filter(l => l.mode === 'flight'), total = route.legs.reduce((s, l) => s + l.km, 0), key = c => c.name + c.cc;
  const away = route.legs.map(l => l.to).filter(c => !same(c, route.home));
  return { flights: f.length, km: Math.round(total), laps: total / 40075, cities: new Set(away.map(key)).size, countries: new Set(away.map(c => c.cc).filter(c => c !== route.home?.cc)).size };
}
