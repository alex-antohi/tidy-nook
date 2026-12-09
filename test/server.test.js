'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

// Point the server at a temp folder BEFORE loading it.
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tidy-nook-'));
process.env.DATA_FILE = path.join(tmpDir, 'data.json');
process.env.MUSIC_DIR = path.join(tmpDir, 'music');
process.env.PORT = '0';
const { server } = require('../server.js');

let base;
before(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  await new Promise((ok) => server.close(ok));
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

const put = (body) => fetch(base + '/api/data', { method: 'PUT', body: typeof body === 'string' ? body : JSON.stringify(body) });

test('GET /api/data returns null before anything is saved', async () => {
  const r = await fetch(base + '/api/data');
  assert.strictEqual(r.status, 200);
  assert.strictEqual(await r.json(), null);
});

test('PUT then GET round-trips data and adds schemaVersion', async () => {
  const r = await put({ links: [{ id: 'a', url: 'https://example.com', name: 'Example' }], ideas: [], videos: [], songs: [], settings: {} });
  assert.strictEqual(r.status, 200);
  const got = await (await fetch(base + '/api/data')).json();
  assert.strictEqual(got.links[0].name, 'Example');
  assert.strictEqual(got.schemaVersion, 1);
});

test('second PUT keeps the previous version as data.json.bak', async () => {
  await put({ links: [{ id: 'first' }], schemaVersion: 1 });
  await put({ links: [{ id: 'second' }], schemaVersion: 1 });
  const file = process.env.DATA_FILE;
  assert.strictEqual(JSON.parse(fs.readFileSync(file, 'utf8')).links[0].id, 'second');
  assert.strictEqual(JSON.parse(fs.readFileSync(file + '.bak', 'utf8')).links[0].id, 'first');
  assert.ok(!fs.existsSync(file + '.tmp'), 'no temp file left behind');
});

test('PUT rejects invalid JSON and non-objects, and keeps the old data', async () => {
  await put({ links: [{ id: 'keep' }], schemaVersion: 1 });
  assert.strictEqual((await put('{not json')).status, 400);
  assert.strictEqual((await put('[1,2]')).status, 400);
  const got = await (await fetch(base + '/api/data')).json();
  assert.strictEqual(got.links[0].id, 'keep');
});

test('GET /api/music lists audio files only', async () => {
  fs.mkdirSync(path.join(process.env.MUSIC_DIR, 'sub'), { recursive: true });
  fs.writeFileSync(path.join(process.env.MUSIC_DIR, 'a.mp3'), 'x');
  fs.writeFileSync(path.join(process.env.MUSIC_DIR, 'notes.txt'), 'x');
  fs.writeFileSync(path.join(process.env.MUSIC_DIR, 'sub', 'b.ogg'), 'x');
  const list = await (await fetch(base + '/api/music')).json();
  assert.deepStrictEqual(list, ['a.mp3', 'sub/b.ogg']);
});

test('/music supports range requests', async () => {
  fs.writeFileSync(path.join(process.env.MUSIC_DIR, 'r.mp3'), '0123456789');
  const r = await fetch(base + '/music/r.mp3', { headers: { Range: 'bytes=2-5' } });
  assert.strictEqual(r.status, 206);
  assert.strictEqual(await r.text(), '2345');
});

test('/api/oembed refuses non-YouTube addresses', async () => {
  const r = await fetch(base + '/api/oembed?url=' + encodeURIComponent('https://evil.example/x'));
  assert.strictEqual(r.status, 400);
});

test('static files are served and path traversal is refused', async () => {
  const home = await fetch(base + '/');
  assert.strictEqual(home.status, 200);
  assert.match(await home.text(), /Tidy Nook/);
  // Raw request so the client cannot tidy the path first.
  const status = await new Promise((ok, bad) => {
    http.get({ host: '127.0.0.1', port: server.address().port, path: '/..%2fserver.js' }, (r) => { r.resume(); ok(r.statusCode); }).on('error', bad);
  });
  assert.strictEqual(status, 403);
});
