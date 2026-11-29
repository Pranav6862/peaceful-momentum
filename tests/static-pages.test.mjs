import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const stripComments = (html) => html.replace(/<!--[\s\S]*?-->/g, '');

test('About and Privacy pages are served from the cache first', async () => {
  const sw = await readFile('public/sw.js', 'utf8');

  // These pages are precached but were fetched network-first, so opening
  // "About Petals" always paid for a round trip before showing anything.
  assert.match(sw, /const CACHE_FIRST = new Set\(\[[^\]]*'\/about\.html'/, 'about.html must be cache-first');
  assert.match(sw, /const CACHE_FIRST = new Set\(\[[^\]]*'\/privacy\.html'/, 'privacy.html must be cache-first');

  // The cache-first branch must come before the network fetch.
  const cacheFirst = sw.indexOf('CACHE_FIRST.has(url.pathname)');
  const networkFirst = sw.indexOf('const response = await fetch(request);');
  assert.ok(cacheFirst > -1 && networkFirst > cacheFirst, 'cache lookup must run before the network fetch');

  // Serve-then-revalidate: the cached copy is returned, a refresh runs behind it.
  const branch = sw.slice(cacheFirst, networkFirst);
  assert.match(branch, /await cache\.match\(request\)/);
  assert.match(branch, /return cached;/);
  assert.match(branch, /cache\.put\(request, response\.clone\(\)\)/);
});

test('static pages are precached so the cache-first path can hit', async () => {
  const sw = await readFile('public/sw.js', 'utf8');
  assert.match(sw, /'\/about\.html'/);
  assert.match(sw, /'\/privacy\.html'/);
});

test('About and Privacy pages do not block first paint on Google Fonts', async () => {
  for (const page of ['public/about.html', 'public/privacy.html']) {
    const html = stripComments(await readFile(page, 'utf8'));
    const blocking = html.match(/<link[^>]*fonts\.googleapis[^>]*rel="stylesheet"[^>]*>/g) ?? [];
    // The only allowed stylesheet link is inside <noscript>.
    const noscriptBlocks = html.match(/<noscript>[\s\S]*?<\/noscript>/g) ?? [];
    const allowed = noscriptBlocks.join('');
    for (const tag of blocking) {
      assert.ok(allowed.includes(tag), `${page}: render-blocking font stylesheet outside <noscript>: ${tag}`);
    }
    assert.match(html, /<link rel="preload" as="style"[^>]*fonts\.googleapis/, `${page}: should preload fonts without blocking`);
  }
});

test('the service worker cache version is bumped when its behaviour changes', async () => {
  const sw = await readFile('public/sw.js', 'utf8');
  const version = /const CACHE = 'petals-v(\d+)'/.exec(sw);
  assert.ok(version, 'cache name missing');
  assert.ok(Number(version[1]) >= 18, 'cache-first for static pages needs a fresh cache');
});
