import test from 'node:test';
import assert from 'node:assert/strict';
import { playGentleClick, stopGentleClicks } from '../src/utils/clickSound.ts';

test('playback starts immediately on the user gesture with the chosen volume', async () => {
  const OriginalAudio = globalThis.Audio;
  const players = [];
  globalThis.Audio = class {
    constructor(url) { this.url = url; this.volume = 1; players.push(this); }
    pause() {}
    play() { this.started = true; return Promise.resolve(); }
  };
  try {
    const result = playGentleClick('click', 70);
    assert.equal(players[0].started, true);
    assert.ok(Math.abs(players[0].volume - 0.56) < 1e-9);
    assert.equal(await result, true);
    stopGentleClicks();
  } finally { globalThis.Audio = OriginalAudio; }
});

test('blocked playback is reported instead of breaking the app', async () => {
  const OriginalAudio = globalThis.Audio;
  globalThis.Audio = class {
    pause() {}
    play() { return Promise.reject(new Error('Blocked')); }
  };
  try { assert.equal(await playGentleClick('complete'), false); }
  finally { stopGentleClicks(); globalThis.Audio = OriginalAudio; }
});
