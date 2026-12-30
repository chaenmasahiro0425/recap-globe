import test from 'node:test'; import assert from 'node:assert'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const run = (...a) => spawnSync(process.execPath, [fileURLToPath(new URL('../src/cli.js', import.meta.url)), ...a], { encoding: 'utf8' });
test('help and mistakes are answered clearly, before Chrome starts', () => {
  assert.match(run('make', '--help').stdout, /recap-globe make/);
  for (const [args, msg] of [[['--out', 'my-trips/trips.json'], /must end with \.mp4/], [['--fps', '25'], /30 or 60/], [['--colour', 'red'], /Unknown/], [['--year'], /incomplete/]]) { const r = run('make', ...args); assert.equal(r.status, 1); assert.match(r.stderr, msg); }
});
test('one broken photo does not stop the video', { skip: process.platform !== 'darwin' }, async () => {
  const { collect } = await import('../src/make.js'), fs = await import('node:fs'), os = await import('node:os'), path = await import('node:path'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'recap-test-'));
  try { fs.mkdirSync(path.join(dir, 'in')); fs.mkdirSync(path.join(dir, 'tmp')); fs.writeFileSync(path.join(dir, 'in/broken.heic'), 'not a photo'); fs.writeFileSync(path.join(dir, 'in/trips.csv'), 'date,city\n2026-03-01,Oslo'); const r = await collect(path.join(dir, 'in'), path.join(dir, 'tmp')); assert.deepEqual(r.files.map(f => f.name), ['trips.csv']); assert.match(r.notes[0], /broken\.heic: could not be opened/); }
  finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
