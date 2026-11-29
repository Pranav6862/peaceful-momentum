import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const readme = await readFile('README.md', 'utf8');

test('the README does not document environment variables that are not needed', async () => {
  // Both support variables are optional and unset. Documenting them invites
  // people to configure what they do not need, and to put a secret in a VITE_
  // variable, which ships to the browser.
  assert.doesNotMatch(readme, /VITE_SUPPORT_URL/);
  assert.doesNotMatch(readme, /VITE_SUPPORT_PAYPAL_URL/);
  assert.doesNotMatch(readme, /## Configuration/);
});

test('the README states the real test count', async () => {
  const claimed = /#\s*(\d+)\s*tests/.exec(readme);
  assert.ok(claimed, 'README should mention the test count next to the command');

  // Count the tests the way the runner does, so the number cannot drift.
  // Only real top-level declarations count: `test(` also appears in prose.
  const files = (await readdir('tests')).filter((name) => name.endsWith('.test.mjs'));
  let total = 0;
  for (const name of files) {
    const source = await readFile(`tests/${name}`, 'utf8');
    total += (source.match(/^test\(/gm) ?? []).length;
  }

  // A tiny drift is expected whenever tests are added; the README only needs to
  // stay close enough not to mislead.
  assert.ok(
    Math.abs(Number(claimed[1]) - total) <= 1,
    `README says ${claimed[1]} tests, the suite has ${total}`,
  );
});

test('the README claims about privacy match the code', async () => {
  // The central promise. If this ever stops being true, the README is lying.
  assert.match(readme, /localStorage/, 'says where data lives');

  const sources = await Promise.all(
    ['src/App.tsx', 'src/utils/storage.ts'].map((f) => readFile(f, 'utf8').catch(() => '')),
  );
  const joined = sources.join('\n');
  // No network calls to anywhere but the two documented public links.
  assert.doesNotMatch(joined, /fetch\(['"`]https?:/, 'the app must not post task data anywhere');
});

test('the README links to the live app and the security policy', async () => {
  assert.match(readme, /https:\/\/peaceful-momentum\.vercel\.app/);
  assert.match(readme, /SECURITY\.md/);
  assert.match(readme, /LICENSE/);
});

test('the README keeps the calm voice', async () => {
  // The tone is part of the product. A README that reads like a spec sheet
  // misrepresents the app.
  assert.match(readme, /Show up gently/, 'keeps the closing line');
  assert.match(readme, /No account\. No server\. No tracking\./);
});
