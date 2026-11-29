import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const SW_SOURCE = await readFile('public/sw.js', 'utf8');
const CURRENT_CACHE = /const CACHE = '([^']+)'/.exec(SW_SOURCE)[1];
const CURRENT_VERSION = Number(CURRENT_CACHE.replace('petals-v', ''));
const KEY_LIST = Array.from({ length: CURRENT_VERSION - 1 }, (_, index) => `petals-v${index + 1}`);
const OLDER_CACHES = [...KEY_LIST];

async function setup() {
  const listeners = {};
  const removed = [];
  const stored = new Map();
  let network = async () => { throw new Error('offline'); };
  const cache = {
    addAll: async (urls) => { for (const url of urls) stored.set(new URL(url, 'https://petals.example').href, 'offline shell'); },
    match: async (request) => stored.get(request.url),
    put: async (request, response) => stored.set(request.url, response),
  };
  const self = {
    location: { origin: 'https://petals.example' },
    addEventListener: (type, fn) => { listeners[type] = fn; },
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
  };
  const caches = {
    open: async () => cache,
    keys: async () => [...KEY_LIST, CURRENT_CACHE, 'another-app-cache'],
    delete: async (key) => { removed.push(key); },
  };
  vm.runInNewContext(await readFile('public/sw.js', 'utf8'), { self, caches, URL, fetch: (...args) => network(...args) });
  return { listeners, removed, stored, setNetwork: (fn) => { network = fn; } };
}

function request(url, method = 'GET', headers = new Headers()) { return { url, method, headers }; }

test('activation only removes older Petals caches', async () => {
  const { listeners, removed } = await setup();
  let result;
  listeners.activate({ waitUntil: (promise) => { result = promise; } });
  await result;
  assert.deepEqual(removed, OLDER_CACHES);
  assert.ok(!removed.includes(CURRENT_CACHE), 'current cache must survive activation');
  assert.ok(!removed.includes('another-app-cache'), 'unrelated caches must survive activation');
});

test('only same-origin static GET requests are intercepted', async () => {
  const { listeners } = await setup();
  for (const req of [request('https://elsewhere.example/'), request('https://petals.example/', 'POST'),
    request('https://petals.example/other'), request('https://petals.example/?token=secret'),
    request('https://petals.example/audio/gentle-stream.mp3', 'GET', new Headers({ Range: 'bytes=0-100' }))]) {
    let intercepted = false;
    listeners.fetch({ request: req, respondWith: () => { intercepted = true; } });
    assert.equal(intercepted, false);
  }
});

test('offline shell works and error responses are not cached', async () => {
  const { listeners, stored, setNetwork } = await setup();
  let install;
  listeners.install({ waitUntil: (promise) => { install = promise; } });
  await install;
  const req = request('https://petals.example/');
  let response;
  listeners.fetch({ request: req, respondWith: (promise) => { response = promise; } });
  assert.equal(await response, 'offline shell');
  setNetwork(async () => ({ ok: false, status: 500 }));
  listeners.fetch({ request: req, respondWith: (promise) => { response = promise; } });
  assert.equal((await response).status, 500);
  assert.equal(stored.get(req.url), 'offline shell');
});
