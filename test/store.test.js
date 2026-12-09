'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

process.env.DATA_FILE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'tidy-nook-s-')), 'data.json');
const { migrate, writeDataAtomic, SCHEMA_VERSION } = require('../server.js');

test('migrate adds schemaVersion and missing lists to an old file', () => {
  const out = migrate({ version: 1, links: [{ id: 'x' }] });
  assert.strictEqual(out.schemaVersion, SCHEMA_VERSION);
  assert.deepStrictEqual(out.links, [{ id: 'x' }]);
  for (const k of ['ideas', 'videos', 'songs']) assert.deepStrictEqual(out[k], []);
  assert.deepStrictEqual(out.settings, {});
});

test('migrate leaves a current file unchanged and does not mutate its input', () => {
  const cur = { schemaVersion: 1, links: [], custom: 5 };
  assert.deepStrictEqual(migrate(cur), cur);
  const old = { links: [] };
  migrate(old);
  assert.strictEqual(old.schemaVersion, undefined);
});

test('migrate rejects non-objects', () => {
  for (const bad of [null, [], 'x', 5]) assert.throws(() => migrate(bad));
});

test('atomic write: a crash before rename leaves data.json intact', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tidy-nook-c-'));
  const file = path.join(dir, 'data.json');
  writeDataAtomic(file, '{"v":"old"}');
  const crashing = { ...fs, renameSync() { throw new Error('power cut'); } };
  assert.throws(() => writeDataAtomic(file, '{"v":"new"}', crashing), /power cut/);
  assert.strictEqual(fs.readFileSync(file, 'utf8'), '{"v":"old"}');
  JSON.parse(fs.readFileSync(file, 'utf8')); // still valid JSON
  fs.rmSync(dir, { recursive: true, force: true });
});

test('atomic write: a crash mid-write only damages the temp file', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tidy-nook-c-'));
  const file = path.join(dir, 'data.json');
  writeDataAtomic(file, '{"v":"old"}');
  const crashing = { ...fs, writeSync(fd, text) { fs.writeSync(fd, text.slice(0, 3)); throw new Error('killed'); } };
  assert.throws(() => writeDataAtomic(file, '{"v":"new-and-long"}', crashing), /killed/);
  assert.strictEqual(fs.readFileSync(file, 'utf8'), '{"v":"old"}');
  assert.strictEqual(fs.readFileSync(file + '.tmp', 'utf8'), '{"v"'.slice(0, 3));
  fs.rmSync(dir, { recursive: true, force: true });
});

test('atomic write: creates the file and the .bak on the second write', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tidy-nook-c-'));
  const file = path.join(dir, 'data.json');
  writeDataAtomic(file, '{"n":1}');
  assert.ok(!fs.existsSync(file + '.bak'));
  writeDataAtomic(file, '{"n":2}');
  assert.strictEqual(fs.readFileSync(file + '.bak', 'utf8'), '{"n":1}');
  assert.strictEqual(fs.readFileSync(file, 'utf8'), '{"n":2}');
  assert.ok(!fs.existsSync(file + '.tmp'));
  fs.rmSync(dir, { recursive: true, force: true });
});
