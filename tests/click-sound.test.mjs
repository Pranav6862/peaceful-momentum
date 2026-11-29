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
