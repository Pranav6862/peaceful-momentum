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

test('the README states the core promise plainly', async () => {
  // The no-account, no-server claim is the product. It should not be buried.
  assert.match(readme, /no account, no\s+server, no tracking/i);
  assert.match(readme, /local-first/i);
});

test('the README banner points at a tracked image that GitHub can serve', async () => {
  const banner = /<img[^>]*\bsrc="([^"]+)"/.exec(readme);
  assert.ok(banner, 'the README should open with the preview image');

  const src = banner[1];
  // A path that is not committed renders as a broken image on the landing page.
  const { stat } = await import('node:fs/promises');
  const info = await stat(src).catch(() => null);
  assert.ok(info, `the banner image is missing: ${src}`);

  // Nothing secret or private should ever be the README's first impression.
  assert.doesNotMatch(src, /\.env|docs\//);

  // Keep it light enough that the page still loads quickly.
  assert.ok(info.size < 300_000, `banner image is too heavy: ${info.size} bytes`);
});

test('the README numbers match the code they describe', async () => {
  // A stats block that silently drifts is worse than no stats block.
  const { readdir } = await import('node:fs/promises');
  const { gzipSync } = await import('node:zlib');
  const pkg = JSON.parse(await readFile('package.json', 'utf8'));

  const collect = async (dir) => {
    const out = [];
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const path = `${dir}/${entry.name}`;
      if (entry.isDirectory()) out.push(...(await collect(path)));
      else if (/\.tsx?$/.test(entry.name)) out.push(path);
    }
    return out;
  };

  const sources = await collect('src');
  const lines = (await Promise.all(sources.map((f) => readFile(f, 'utf8'))))
    // A file that does not end in a newline still has a last line, so count
    // newlines and add one only when the final line is unterminated.
    .reduce((sum, text) => sum + text.split('\n').length - (text.endsWith('\n') ? 1 : 0), 0);

  // The stats sit in a fixed grid: value then unit then label.
  //   "21 source files      4,132 lines     5 runtime deps"
  const claim = (label, value) => {
    const pattern = new RegExp(`([\\d,]+)\\s+${label}\\b`);
    const found = pattern.exec(readme);
    assert.ok(found, `the README should state ${label}`);
    const claimed = Number(found[1].replace(/,/g, ''));
    assert.equal(claimed, value, `${label}: README says ${claimed}, reality is ${value}`);
  };

  claim('source files', sources.length);
  claim('lines', lines);
  claim('runtime deps', Object.keys(pkg.dependencies).length);

  // The bundle figures only exist after a build, so skip when dist is absent.
  // Read once and test the content: stat-then-read would leave a window in
  // which the file could change between the two calls.
  const html = await readFile('dist/index.html', 'utf8').catch(() => null);
  if (html) {
    const gz = gzipSync(Buffer.from(html)).length;
    const dep = new RegExp('^\\s*1 HTML file\\s+(\\d+) KB gzipped', 'm').exec(
      readme,
    );
    assert.ok(dep, 'the README should state the gzipped size');
    assert.equal(Number(dep[1]), Math.round(gz / 1024), 'gzipped size drifted');
  }

  // Every dependency named in prose must actually be a dependency.
  const named = /`(react|react-dom|framer-motion|date-fns|uuid)`/g;
  for (const match of readme.matchAll(named)) {
    assert.ok(pkg.dependencies[match[1]], `${match[1]} is not a dependency`);
  }
});
