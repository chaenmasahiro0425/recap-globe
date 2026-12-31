import test from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs';
import * as P from '../web/parse.js';
const rd = f => JSON.parse(fs.readFileSync(new URL('../web/data/' + f, import.meta.url)));
const gz = P.makeGazetteer(rd('cities.json'), rd('airports.json'));
const ev = (d, s, l = '', x = '') => `BEGIN:VEVENT\r\nDTSTART:${d}\r\nSUMMARY:${s}\r\nLOCATION:${l}\r\n${x}END:VEVENT\r\n`;
test('Gmail flight events, English and Japanese', () => {
  const r = P.parseICS(ev('20260310T030000Z', 'Flight to 札幌 (XX 101)', '東京 HND') + ev('20260412T030000Z', 'Flight to Madrid (XX 202)', 'Tokyo NRT') + ev('20260601T030000Z', 'HND → SYD XX303'), gz);
  assert.deepEqual(r.map(x => [x.from.name, x.to.name, x.kind]), [['Tokyo', 'Sapporo', 'flight'], ['Tokyo', 'Madrid', 'flight'], ['Tokyo', 'Sydney', 'flight']]);
});
test('ordinary meetings and cancelled flights are ignored', () => {
  assert.equal(P.parseICS(ev('20260310T030000Z', 'Weekly sync', 'Paris') + ev('20260310T030000Z', 'Lunch with CEO and CTO') + ev('20260310T030000Z', 'Flight to Paris', '', 'STATUS:CANCELLED\r\n'), gz).length, 0);
});
test('hotel stay uses the address', () => assert.equal(P.parseICS(ev('20260301', 'Stay at Hotel Roma', 'Via Nazionale 7\\, 00184 Rome\\, Italy'), gz)[0].to.name, 'Rome'));
test('folded lines', () => assert.equal(P.parseICS('BEGIN:VEVENT\nDTSTART:20260301T000000Z\nSUMMARY:Flight to Lon\n don (BA 5)\nEND:VEVENT', gz)[0].to.name, 'London'));
test('csv', () => { const r = P.parseCSV('date,from,to,mode\n2026-03-01,HND,SIN,flight\n2026/3/9,,Kyoto,train\n2026-04-01,,Nowhereville,', gz); assert.deepEqual(r.map(x => x.to.name), ['Singapore', 'Kyoto']); assert.deepEqual(r.miss, ['Nowhereville']); });
test('three timeline formats', () => {
  const a = P.parseTimeline([{ startTime: '2026-02-01T10:00', visit: { topCandidate: { placeLocation: 'geo:48.8566,2.3522' } } }], gz);
  const b = P.parseTimeline({ semanticSegments: [{ startTime: '2026-02-01T10:00', visit: { topCandidate: { placeLocation: { latLng: '48.8566°, 2.3522°' } } } }] }, gz);
  const c = P.parseTimeline({ timelineObjects: [{ placeVisit: { location: { latitudeE7: 488566000, longitudeE7: 23522000 }, duration: { startTimestamp: '2026-02-01T10:00:00Z' } } }] }, gz);
  for (const x of [a, b, c]) assert.equal(x[0].to.name, 'Paris');
});
test('route joins gaps, drops duplicates and returns home', () => {
  const r = P.buildRoute(P.parseCSV('date,from,to\n2026-03-01,HND,SIN\n2026-03-01,HND,SIN\n2026-03-05,SIN,HND\n2026-05-01,HND,CDG\n2026-05-03,,London\n2025-01-01,HND,SYD', gz), { year: 2026 });
  assert.equal(r.home.name, 'Tokyo'); assert.deepEqual(r.legs.map(l => l.to.name), ['Singapore', 'Tokyo', 'Paris', 'London', 'Tokyo']); assert.equal(r.legs[3].mode, 'ground');
  const s = P.stats(r); assert.equal(s.countries, 3); assert.equal(s.cities, 3);
});
test('Japanese stations and local spellings', () => {
  const r = P.parseICS(ev('20260315T030000Z', 'Train to 新神戸', '新横浜') + ev('20260316T030000Z', 'Train to 箱根', '東京') + ev('20260317T100000Z', 'Train to Napoli', 'Venezia') + ev('20260318T030000Z', '【移動】のぞみ999号 博多→新神戸（1号車）'), gz);
  assert.deepEqual(r.map(x => [x.from.name, x.to.name, x.kind]), [['Yokohama', 'Kobe', 'train'], ['Tokyo', 'Hakone', 'train'], ['Venice', 'Naples', 'train'], ['Fukuoka', 'Kobe', 'train']]);
});
test('Doha and Dubai stay apart', () => { for (const [c, n] of [['DOH', 'Doha'], ['DXB', 'Dubai'], ['HND', 'Tokyo'], ['NRT', 'Tokyo'], ['KIX', 'Osaka'], ['CDG', 'Paris'], ['LHR', 'London'], ['FCO', 'Rome'], ['SFO', 'San Francisco'], ['ICN', 'Seoul'], ['PVG', 'Shanghai'], ['EWR', 'New York']]) assert.equal(gz.airport(c)?.name, n, c); });

test('example files are readable', async () => {
  const fs = await import('node:fs'), rd = f => fs.readFileSync(new URL('../examples/' + f, import.meta.url), 'utf8');
  assert.equal(P.buildRoute(P.parseJSON(rd('trips.json'), gz), { year: 2026 }).legs.length, 6);
  assert.equal(P.buildRoute(P.parseCSV(rd('trips.csv'), gz), { year: 2026 }).legs.length, 6);
  assert.equal(gz.city('Seoul').ja, 'ソウル');
});

const csv = (rows, o) => P.buildRoute(P.parseCSV('date,from,to,mode\n' + rows, gz), o);
test('a second trip the next day is kept, a double entry is not', () => {
  assert.equal(csv('2026-02-03,HND,ICN,flight\n2026-02-03,ICN,HND,flight\n2026-02-04,HND,ICN,flight\n2026-02-08,ICN,HND,flight').legs.length, 4);
  assert.equal(csv('2026-02-03,HND,ICN,flight\n2026-02-04,HND,ICN,flight\n2026-02-08,ICN,HND,flight').legs.length, 2);
});
test('the way home is optional', () => {
  assert.equal(csv('2026-02-03,HND,ICN,flight').legs.length, 2);
  assert.equal(csv('2026-02-03,HND,ICN,flight', { comeHome: false }).legs.length, 1);
});
test('odd dates in trips.json do not break anything', () => {
  const r = P.parseJSON(JSON.stringify({ trips: [{ date: 20260203, to: 'Paris' }, { date: '2026-05', to: 'Rome' }, { date: null, to: 'Paris' }, { to: 'Paris' }, { date: 'soon', to: 'Paris' }] }), gz);
  assert.deepEqual(r.map(x => x.date), ['2026-02-03T12:00', '2026-05-15T12:00']);
});
test('many holiday photos do not move your home', () => {
  const v = P.parseCSV('date,city\n2026-02-03,Seoul\n2026-02-07,Tokyo\n2026-06-10,Berlin\n2026-06-15,Tokyo', gz);
  for (let d = 3; d < 7; d++) v.push(P.photoPoint(`2026-02-0${d}T18:00`, 37.56, 126.98, gz));
  assert.equal(P.buildRoute(v, { year: 2026 }).home.name, 'Tokyo');
});
test('Google Calendar API answers are read as they are', () => {
  const a = { summary: 'Flight to Seoul (KE 720)', location: 'Tokyo NRT', start: { dateTime: '2026-02-03T09:25:00+09:00' } }, off = { ...a, status: 'cancelled' }, gone = { status: 'cancelled' };
  for (const j of [{ items: [a, off] }, { events: [gone, a] }, [gone, a]]) assert.deepEqual(P.parseJSON(JSON.stringify(j), gz).map(x => [x.date, x.from.name, x.to.name]), [['2026-02-03T09:25', 'Tokyo', 'Seoul']]);
});

// ---------- every trip below is made up ----------
const flight = (d, to, from) => ev(d, `Flight to ${to} (XX 1)`, from);
test('a calendar stores UTC, the trip gets the date on the clock where it leaves', () => {
  const dates = t => P.parseICS(t, gz).map(x => x.date);
  assert.deepEqual(dates(flight('20251231T230000Z', 'Oslo', 'Tokyo HND')), ['2026-01-01T08:00']); // the morning of New Year in Japan
  assert.deepEqual(dates(flight('20260702T033000Z', 'Oslo', 'Los Angeles LAX')), ['2026-07-01T20:30']); // summer time
  assert.deepEqual(dates(flight('20260115T230000Z', 'Oslo', 'London LHR')), ['2026-01-15T23:00']);
  assert.deepEqual(dates(ev('20260310', 'Flight to Oslo') + 'BEGIN:VEVENT\nDTSTART;TZID=Asia/Tokyo:20260311T080000\nSUMMARY:Flight to Oslo\nEND:VEVENT'), ['2026-03-10T12:00', '2026-03-11T08:00']);
  const api = P.parseJSON(JSON.stringify({ items: [{ summary: 'Flight to Oslo', location: 'Tokyo HND', start: { dateTime: '2026-01-01T00:00:00+01:00' } }] }), gz); assert.equal(api[0].date, '2026-01-01T08:00'); // calendar set to another country
});
test('a trip across the date line keeps its order', () => {
  const p = P.parseICS(flight('20260110T080000Z', 'Los Angeles', 'Tokyo HND') + flight('20260113T200000Z', 'Tokyo', 'Los Angeles LAX'), gz);
  p.push(P.photoPoint('2026-01-10T11:00', 34.05, -118.24, gz)); const r = P.buildRoute(p, { year: 2026 });
  assert.deepEqual([r.home.name, ...r.legs.map(l => l.to.name)], ['Tokyo', 'Los Angeles', 'Tokyo']);
  const early = P.parseICS(flight('20260110T153000Z', 'Los Angeles', 'Tokyo HND'), gz); assert.equal(early[0].date, '2026-01-11T00:30'); // lands on the 10th
  const l = P.buildRoute(early, { year: 2026, comeHome: false }).legs[0]; assert.ok(P.during(l, null, P.taken('2026-01-10T18:00', l.to))); assert.ok(!P.during(l, null, P.taken('2026-01-10T01:00', l.to)));
});
test('hotel addresses', () => {
  const a = s => { const c = gz.address(s); return c && `${c.name} ${c.cc}`; };
  for (const [s, want] of [
    ['日本、〒600-0000 京都府京都市下京区一丁目1', 'Kyoto jp'], ['〒060-0000 北海道札幌市中央区北1条', 'Sapporo jp'], ['東京都千代田区丸の内1-1-1', 'Tokyo jp'], ['神奈川県足柄下郡箱根町湯本1', 'Hakone jp'], ['奈良県奈良市1', 'Nara jp'], ['広島市中区1-1', 'Hiroshima jp'], ['長野県どこか村1', null],
    ['Blvd. 1, 77500 Cancún, Q.R., Mexico', 'Cancun mx'], ['Calle 1, Boquete, Panama', null], ['Reforma 1, Mexico City, Mexico', 'Mexico City mx'],
    ['1 Main St, Cambridge, MA 02142, USA', null], ['1 Main St, Portland, ME 04101, USA', 'Portland us'], ['1 Main St, Birmingham, AL', 'Birmingham us'], ['1 High St, Birmingham B1 1AA, UK', 'Birmingham gb'], ['1 Peachtree St, Atlanta, Georgia', 'Atlanta us'], ['Rustaveli 1, Tbilisi, Georgia', 'Tbilisi ge'], ['Paris, TX', null], ['Boston, CA', null], ['Boston, MA', 'Boston us'],
    ['Via Roma 1, 50123 Firenze FI, Italy', 'Florence it'], ['1 High St, London SW1A 1AA, United Kingdom', 'London gb'], ['Unter 1, 10117 Berlin, DE', 'Berlin de'], ['1 Bay St, Singapore 018956', 'Singapore sg'], ['1 Nathan Rd, Tsim Sha Tsui, Hong Kong', 'Hong Kong hk'], ['1 Rue X, 75001 Paris, France', 'Paris fr'], ['1 Collins St, Melbourne VIC 3000, Australia', 'Melbourne au'], ['Paris', 'Paris fr'], ['', null]
  ]) assert.equal(a(s), want, s);
  assert.ok(gz.address('1 Main St, Portland, ME 04101, USA').lng > -72); assert.ok(gz.address('1 Main St, Portland, OR 97201, USA').lng < -120);
});
test('places and dates that cannot be used are reported', () => {
  assert.deepEqual(P.parseJSON('{"trips":[{"date":"2026-07-01","to":"Capri"},{"date":"2026-07-05","to":"Paris"},{"date":"2026-13-01","to":"Oslo"},{"date":"2026-07-09","from":"Nowhereville","to":"Rome"}]}', gz).miss, ['Capri', 'Oslo (2026-13-01?)', 'Nowhereville']);
  assert.deepEqual(P.parseCSV('date,city\n2/3/2026,Seoul\n2026-13-45,Oslo', gz).miss, ['Seoul (2/3/2026?)', 'Oslo (2026-13-45?)']);
  assert.deepEqual(P.parseCSV('date,from,city\n2026-02-30,HND,Paris\n2026-03-01,Nowhereville,Oslo', gz).miss, ['Paris (2026-02-30?)', 'Nowhereville']);
  assert.equal(P.parseICS(ev('20261301T000000Z', 'HND → LHR'), gz).length, 0);
  assert.deepEqual(P.parseICS(ev('20260301', 'Stay at Hotel X', 'Nowhereville 1') + ev('20260301', 'Flight to Nowhereville (XX 1)'), gz).miss, ['Nowhereville 1', 'Nowhereville']);
});
test('a stop is named after the city you stayed in, not the airport', () => {
  const v = (d, lat, lng) => ({ startTime: d, visit: { topCandidate: { placeLocation: `geo:${lat},${lng}` } } }), home = [35.68, 139.76], icn = [37.46, 126.44], seoul = [37.56, 126.98];
  const r = P.buildRoute(P.parseTimeline([v('2026-03-01T10:00:00.000+09:00', ...home), v('2026-03-03T14:00:00.000+09:00', ...icn), v('2026-03-03T18:00:00.000+09:00', ...seoul), v('2026-03-07T09:00:00.000+09:00', ...icn), v('2026-03-07T21:00:00.000+09:00', ...home), v('2026-04-01T10:00:00.000+09:00', ...home)], gz), { year: 2026 });
  assert.deepEqual(r.legs.map(l => l.to.name), ['Seoul', 'Tokyo']);
});
test('the last stop counts for as long as it lasted', () => {
  const v = (a, b, lat, lng) => ({ startTime: a, endTime: b, visit: { topCandidate: { placeLocation: `geo:${lat},${lng}` } } });
  assert.deepEqual(P.buildRoute(P.parseTimeline([v('2026-03-01T00:00:00Z', '2026-03-01T01:00:00Z', 34.694, 135.502), v('2026-03-01T01:00:00Z', '2026-03-05T00:00:00Z', 35.012, 135.768)], gz), { year: 2026, home: gz.city('Tokyo'), comeHome: false }).legs.map(l => l.to.name), ['Kyoto']);
});
test('a list of dates and a calendar can be mixed', () => {
  const names = p => P.buildRoute(p, { year: 2026, home: gz.city('Tokyo'), comeHome: false }).legs.map(l => l.to.name);
  assert.deepEqual(names([...P.parseCSV('date,city\n2026-01-01,Auckland', gz), ...P.parseICS(ev('20260101T113000Z', 'AKL → SYD'), gz)]), ['Auckland', 'Sydney']);
  assert.deepEqual(names(P.parseCSV('date,from,to\n2026-03-01,HND,LHR\n2026-03-05,LHR,DXB\n2026-03-05,DXB,SIN\n2026-03-05,SIN,SYD', gz)), ['London', 'Dubai', 'Singapore', 'Sydney']); // east, all on one day
});
test('local time where the trip starts', () => {
  const summer = Date.UTC(2026, 6, 1), winter = Date.UTC(2026, 0, 5), h = (c, t) => { const x = gz.airport(c), d = new Date(t).toISOString().slice(0, 16); return (t - P.taken(d, x).t) / 36e5; };
  for (const [c, w, s] of [['ATL', -5, -4], ['JFK', -5, -4], ['DTW', -5, -4], ['MIA', -5, -4], ['ORD', -6, -5], ['DFW', -6, -5], ['DEN', -7, -6], ['PHX', -7, -7], ['LAS', -8, -7], ['SEA', -8, -7], ['ANC', -9, -8], ['HNL', -10, -10], ['YYC', -7, -6], ['YVR', -8, -7], ['YYZ', -5, -4], ['MEX', -6, -6], ['CUN', -5, -5], ['GRU', -3, -3], ['MAD', 1, 2], ['LIS', 0, 1], ['LHR', 0, 1], ['CDG', 1, 2], ['LED', 3, 3], ['CTU', 8, 8], ['HKG', 8, 8], ['DEL', 5.5, 5.5], ['DPS', 8, 8], ['CGK', 7, 7], ['PER', 8, 8], ['BNE', 10, 10], ['SYD', 11, 10], ['AKL', 13, 12], ['HND', 9, 9]]) assert.deepEqual([h(c, winter), h(c, summer)], [w, s], c);
});

const cut = (rows, ...names) => { // press × on these stops, one after the other
  let points = P.parseCSV('date,from,to,mode\n' + rows, gz), home;
  for (const n of names) { const r = P.buildRoute(points, { year: 2026, home }), l = r.legs.find(x => x.to.name === n && !x.src.auto); assert.ok(l, n); home = r.home; const o = P.removeStop(points, r, l); points = points.filter(p => !o.drop.has(p)).map(p => o.swap.get(p) || p); }
  return P.buildRoute(points, { year: 2026, home }).legs.map(l => l.to.name);
};
test('a stop you remove stays away, although the next flight leaves from there', () => {
  const rows = '2026-03-01,HND,CDG,flight\n2026-03-05,CDG,FCO,flight\n2026-03-09,FCO,HND,flight\n2026-05-01,HND,ICN,flight\n2026-05-04,ICN,HND,flight';
  assert.deepEqual(cut(rows, 'Seoul'), ['Paris', 'Rome', 'Tokyo']);
  assert.deepEqual(cut(rows, 'Rome'), ['Paris', 'Tokyo', 'Seoul', 'Tokyo']);
  assert.deepEqual(cut(rows, 'Paris'), ['Rome', 'Tokyo', 'Seoul', 'Tokyo']);
  assert.deepEqual(cut(rows, 'Paris', 'Rome'), ['Seoul', 'Tokyo']);
  assert.deepEqual(cut(rows, 'Rome', 'Paris', 'Seoul'), []);
  assert.deepEqual(cut(rows + '\n2026-05-04,ICN,HND,flight', 'Seoul'), ['Paris', 'Rome', 'Tokyo']); // the way back is in two calendars
  assert.deepEqual(cut('2026-02-03,HND,ICN,flight\n2026-02-07,ICN,HND,flight', 'Seoul'), []); // not "way home: Seoul"
});
test('removing a stop leaves other trips alone', () => {
  const pts = P.parseCSV('date,from,to\n2026-03-01,HND,CDG\n2027-04-02,HND,CDG', gz), r = P.buildRoute(pts, { year: 2026 }), o = P.removeStop(pts, r, r.legs[0]);
  assert.deepEqual([...o.drop].map(p => p.date.slice(0, 4)), ['2026']); assert.equal(o.swap.size, 0);
  assert.deepEqual(cut('2026-01-01,HND,ICN,flight\n2026-01-02,ICN,HND,flight\n2026-01-03,ICN,CDG,flight\n2026-01-05,CDG,HND,flight', 'Seoul'), ['Seoul', 'Paris', 'Tokyo']);
});
test('removing one trip leaves a second trip to the same city alone', () => {
  assert.deepEqual(cut('2026-02-03,HND,ICN,flight\n2026-02-07,ICN,HND,flight\n2026-08-03,HND,ICN,flight\n2026-08-07,ICN,HND,flight', 'Seoul'), ['Seoul', 'Tokyo']);
});
test('a row that adds two stops loses only the one you remove', () => {
  const rows = '2026-02-03,HND,SIN,flight\n2026-02-07,BKK,FCO,flight\n2026-02-12,FCO,HND,flight';
  assert.deepEqual(cut(rows, 'Bangkok'), ['Singapore', 'Rome', 'Tokyo']); assert.deepEqual(cut(rows, 'Rome'), ['Singapore', 'Bangkok', 'Tokyo']);
});
test('rows of the same day keep their order when a stop is removed', () => {
  assert.deepEqual(cut('2026-02-03,HND,ICN,flight\n2026-02-07,ICN,HND,flight\n2026-02-07,HND,CDG,flight\n2026-02-12,CDG,HND,flight', 'Seoul'), ['Paris', 'Tokyo']);
});
test('home is where the first trip leaves from when nobody comes back', () => {
  assert.equal(csv('2026-01-05,HND,CDG,flight\n2026-03-10,,Kyoto,\n2026-07-10,,Cancún,').home.name, 'Tokyo');
});
test('business words are not airports, real flights still are', () => {
  const n = s => P.parseICS(ev('20260310T030000Z', s), gz).length;
  for (const s of ['CRM - SFA 定例', 'CRM → SFA データ移行', 'SFA-CRM連携', 'ABC - CRM 定例', 'CRM - SFA 2026', 'RFP - SLA review FY2026', 'CRM - SFA 定例 FY26', 'CRM - SFA 定例 ID123', 'CRM - SFA FY26']) assert.equal(n(s), 0, s);
  for (const s of ['HND → SYD XX303', 'HND-ITM', 'HND→SYD 出張', 'HND-ITM 商談', 'COO-CDG', 'BOM - DEL', 'Flight SFA-CRM', 'SFA-CRM XX123', 'COO-CDG 商談 XX123']) assert.equal(n(s), 1, s);
});
test('how you travelled, in your own words', () => {
  const modes = { 新幹線: 'ground', bus: 'ground', Train: 'ground', 車: 'ground', フェリー: 'ground', Flight: 'flight', 飛行機: 'flight', plane: 'flight', 'business flight': 'flight', Airbus: 'flight', 'airport bus': 'ground' };
  for (const [mode, want] of Object.entries(modes)) {
    const a = P.parseJSON(JSON.stringify({ trips: [{ date: '2026-02-03', from: 'Tokyo', to: 'Fukuoka', mode }] }), gz), b = P.parseCSV(`date,from,to,mode\n2026-02-03,Tokyo,Fukuoka,${mode}`, gz);
    for (const x of [a, b]) assert.equal(P.buildRoute(x, { year: 2026 }).legs[0].mode, want, mode);
  }
  assert.equal(P.buildRoute(P.parseJSON('{"trips":[{"date":"2026-02-03","from":"Tokyo","to":"Fukuoka"}]}', gz), { year: 2026 }).legs[0].mode, 'flight'); // not given: by distance
});
test('a CSV saved by Excel in any of its encodings', () => {
  const sjis = Buffer.from('k/qVdCyTc45zCjIwMjYtMDItMDMsi56Tcwo=', 'base64'), u16 = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('date,city\n2026-02-03,京都\n', 'utf16le')]), cp1252 = Buffer.from('date,city\n2026-02-03,Zürich\n2026-02-05,São Paulo\n2026-02-09,Málaga\n', 'latin1');
  const names = b => P.readCSV(b, gz).map(x => x.to.name);
  assert.deepEqual(names(sjis), ['Kyoto']); assert.deepEqual(names(u16), ['Kyoto']); assert.deepEqual(names(cp1252), ['Zurich', 'Sao Paulo', 'Malaga']);
  assert.equal(P.readCSV(Buffer.from('date,from,to\n2026-01-01,Zürich,Paris', 'latin1'), gz)[0].from.name, 'Zurich'); assert.deepEqual(names(Buffer.from('date,city\n2026-02-03,京都', 'utf16le')), ['Kyoto']);
  assert.deepEqual(names(Buffer.from('\ufeffdate,city\n2026-02-03,京都\n')), ['Kyoto']); assert.throws(() => names(Buffer.from('a,b\n1,2')), /date/);
});
