import test from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs';
import * as P from '../web/parse.js';
const rd = f => JSON.parse(fs.readFileSync(new URL('../web/data/' + f, import.meta.url)));
const gz = P.makeGazetteer(rd('cities.json'), rd('airports.json'));
const ev = (d, s, l = '', x = '') => `BEGIN:VEVENT\r\nDTSTART:${d}\r\nSUMMARY:${s}\r\nLOCATION:${l}\r\n${x}END:VEVENT\r\n`;
test('Gmail flight events, English and Japanese', () => {
  const r = P.parseICS(ev('20260122T002500Z', 'Flight to 高松 (NH 533)', '東京 HND') + ev('20260123T072000Z', 'Flight to Paris (AF 275)', 'Tokyo NRT') + ev('20260601T000000Z', 'HND → LAX JL016'), gz);
  assert.deepEqual(r.map(x => [x.from.name, x.to.name, x.kind]), [['Tokyo', 'Takamatsu', 'flight'], ['Tokyo', 'Paris', 'flight'], ['Tokyo', 'Los Angeles', 'flight']]);
});
test('ordinary meetings and cancelled flights are ignored', () => {
  assert.equal(P.parseICS(ev('20260122T002500Z', 'Weekly sync', 'Paris') + ev('20260122T002500Z', 'Lunch with CEO and CTO') + ev('20260122T002500Z', 'Flight to Paris', '', 'STATUS:CANCELLED\r\n'), gz).length, 0);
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
  const r = P.parseICS(ev('20260220T002500Z', 'Train to 新大阪', '品川') + ev('20260529T000000Z', 'Train to 軽井沢', '東京') + ev('20261231T100000Z', 'Train to Roma', 'Firenze SMN') + ev('20260904T000000Z', '【移動】のぞみ13号 品川→新大阪（10号車）'), gz);
  assert.deepEqual(r.map(x => [x.from.name, x.to.name, x.kind]), [['Tokyo', 'Osaka', 'train'], ['Tokyo', 'Karuizawa', 'train'], ['Florence', 'Rome', 'train'], ['Tokyo', 'Osaka', 'train']]);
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
