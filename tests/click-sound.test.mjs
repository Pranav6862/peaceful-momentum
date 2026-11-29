import test from 'node:test';
import assert from 'node:assert/strict';
import { preloadGentleClicks, playGentleClick, stopGentleClicks } from '../src/utils/clickSound.ts';

test('uses one Web Audio context and starts sound at six percent volume', async () => {
  const oldContext = globalThis.AudioContext, oldFetch = globalThis.fetch;
  const contexts = [], sources = [], gains = [];
  globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) });
  globalThis.AudioContext = class {
    constructor() { this.state = 'suspended'; this.destination = {}; contexts.push(this); }
    resume() { this.state = 'running'; this.resumed = true; return Promise.resolve(); }
    decodeAudioData() { return Promise.resolve({}); }
    createBufferSource() { const source = { connect() {}, start() { this.started = true; }, stop() {}, disconnect() {} }; sources.push(source); return source; }
    createGain() { const gain = { gain: { value: 1 }, connect() {}, disconnect() {} }; gains.push(gain); return gain; }
    close() { this.state = 'closed'; return Promise.resolve(); }
  };
  try {
    preloadGentleClicks();
    const first = playGentleClick('click');
    assert.equal(contexts[0].resumed, true);
    assert.equal(await first, true);
    assert.equal(sources[0].started, true);
    assert.equal(gains[0].gain.value, 0.06);
    assert.equal(await playGentleClick('click'), true);
    assert.equal(contexts.length, 1);
  } finally { stopGentleClicks(); globalThis.AudioContext = oldContext; globalThis.fetch = oldFetch; }
});

test('unavailable audio is reported without breaking the app', async () => {
  const oldContext = globalThis.AudioContext;
  globalThis.AudioContext = class { constructor() { throw new Error('Unavailable'); } };
  try { assert.equal(await playGentleClick('complete'), false); }
  finally { stopGentleClicks(); globalThis.AudioContext = oldContext; }
});

test('every audio file the app loads actually exists', async () => {
  const { readFile, stat } = await import('node:fs/promises');
  const source = await readFile('src/utils/clickSound.ts', 'utf8');
  const sw = await readFile('public/sw.js', 'utf8');

  // Collect the paths declared in clickSound.ts, not any string in the file.
  const urls = [...source.matchAll(/'(\/audio\/[^']+)'/g)].map((m) => m[1]);
  assert.ok(urls.length >= 2, 'expected at least a click and a completion cue');

  for (const url of urls) {
    const path = `public${url}`;
    const info = await stat(path).catch(() => null);
    assert.ok(info, `the app loads a missing audio file: ${url}`);
    assert.ok(info.size > 1000, `${url} is too small to be real audio`);
    // A silent or truncated cue is worse than none: it just never plays.
    assert.ok(info.size < 400_000, `${url} is too large to precache offline`);
  }

  // Everything precached for offline use must also be real. The shell is
  // built into dist/, the rest are copied from public/.
  const precache = /const PRECACHE = \[([\s\S]*?)\]/.exec(sw)[1];
  for (const match of precache.matchAll(/'(\/[^']+)'/g)) {
    const url = match[1];
    const path = url === '/' || url === '/index.html' ? 'index.html' : `public${url}`;
    assert.ok(await stat(path).catch(() => null), `precached file is missing: ${url}`);
  }
});

test('the completion cue is our own synthesised sound', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile('src/utils/clickSound.ts', 'utf8');
  const credits = await readFile('CREDITS.md', 'utf8');

  // The cue was replaced with generated audio; no third-party file should be
  // referenced by the app or left credited.
  assert.doesNotMatch(source, /dreamy-complete/);
  assert.doesNotMatch(credits, /dreamy-complete/);
  assert.match(credits, /soft-bloom/);
  assert.match(credits, /Synthesised/);
});

test('the completion cue swells in rather than being struck', async () => {
  const { readFile } = await import('node:fs/promises');
  const script = await readFile('scripts/make-complete-sound.py', 'utf8');

  // A bell is defined by an instant onset plus a strong 3rd harmonic. The cue
  // was reworked to remove both, so assert the shape stays that way.
  assert.match(script, /swell/, 'the cue should swell in');
  // No 3rd harmonic at all: that partial is what gives a bell its ring.
  // Match the tuple itself rather than its level, which is indented and can
  // be written 0.06 or 0.6 alike.
  assert.doesNotMatch(
    script,
    /\(\s*3\.0\s*,/,
    'a 3rd harmonic is what makes a struck bell ring',
  );

  // The swell must be slow enough to hear as a rise, not a click.
  const swell = /swell=([0-9.]+)/.exec(script);
  assert.ok(swell, 'expected a swell time');
  assert.ok(
    Number(swell[1]) >= 0.1,
    `swell of ${swell[1]}s is too fast to sound soft`,
  );
});
