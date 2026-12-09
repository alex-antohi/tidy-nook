'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const sample = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'public', 'demo-data.json'), 'utf8'));

test('demo sample data has every list and a schemaVersion', () => {
  assert.strictEqual(sample.schemaVersion, 1);
  for (const k of ['links', 'ideas', 'videos', 'songs']) assert.ok(Array.isArray(sample[k]) && sample[k].length > 0, k);
  assert.strictEqual(typeof sample.settings, 'object');
});

test('demo sample data has unique ids and https links', () => {
  const ids = [...sample.links, ...sample.ideas, ...sample.videos, ...sample.songs].map((x) => x.id);
  assert.strictEqual(new Set(ids).size, ids.length);
  for (const l of sample.links) assert.match(l.url, /^https:\/\//);
});

test('demo mode never calls the server API', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'public', 'app.js'), 'utf8');
  assert.match(app, /serverOK = !DEMO/);
});
