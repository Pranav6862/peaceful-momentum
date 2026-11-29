import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('the tree stops animating when motion is reduced or the screen is small', async () => {
  const tree = await readFile('src/components/CherryBlossomTree.tsx', 'utf8');

  assert.match(tree, /prefers-reduced-motion: reduce/, 'must respect reduced motion');
  assert.match(tree, /max-width: 640px/, 'must treat phones as calm mode');
  // Ambient petals are the most expensive part; they must be skipped.
  assert.match(tree, /stage >= 2 && !calmMotion/);
  // Branch paths must not tween from zero length in calm mode.
  assert.match(tree, /pathLength: calmMotion \? 1 : 0/);
  // The endless sway must be switched off.
  assert.equal((tree.match(/animate=\{calmMotion \? \{\} : \{ rotate/g) ?? []).length, 3);
});

test('the large ambience file is not downloaded during install', async () => {
  const sw = await readFile('public/sw.js', 'utf8');
  const precache = /const PRECACHE = \[([\s\S]*?)\];/.exec(sw)[1];
  const optional = /const OPTIONAL_ASSETS = \[([\s\S]*?)\];/.exec(sw)[1];

  // 1.8 MB of audio must not be in the eager list.
  assert.doesNotMatch(precache, /gentle-stream/);
  assert.match(optional, /gentle-stream/);
  // Install still caches the shell only.
  assert.match(sw, /cache\.addAll\(PRECACHE\)/);
});

test('the switch thumb does not stack backdrop filters', async () => {
  const css = await readFile('src/index.css', 'utf8');
  const thumb = /\.petal-switch-thumb \{[^}]*\}/.exec(css)[0];
  // Strip comments first: the note explaining the removal mentions the property.
  const declarations = thumb.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(declarations, /backdrop-filter/);
});
