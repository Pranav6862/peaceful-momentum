import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';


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

// Index ranges covered by <noscript> blocks, so we can tell whether a tag is
// inside one without rewriting the file.
const noscriptRanges = (html) => {
  const ranges = [];
  let open = html.indexOf('<noscript>');
  while (open !== -1) {
    const close = html.indexOf('</noscript>', open);
    if (close === -1) break;
    ranges.push([open, close]);
    open = html.indexOf('<noscript>', close);
  }
  return ranges;
};

test('About and Privacy pages do not block first paint on Google Fonts', async () => {
  for (const page of ['public/about.html', 'public/privacy.html']) {
    const html = await readFile(page, 'utf8');
    const ranges = noscriptRanges(html);
    const insideNoscript = (index) => ranges.some(([from, to]) => index > from && index < to);

    // Walk every font stylesheet reference and inspect the tag that holds it.
    let cursor = html.indexOf('fonts.googleapis.com/css2');
    let checked = 0;
    while (cursor !== -1) {
      const tagStart = html.lastIndexOf('<', cursor);
      const tagEnd = html.indexOf('>', cursor);
      const tag = html.slice(tagStart, tagEnd + 1);
      if (/rel="stylesheet"/.test(tag)) {
        assert.ok(
          insideNoscript(tagStart),
          `${page}: render-blocking font stylesheet outside <noscript>`,
        );
        checked += 1;
      }
      cursor = html.indexOf('fonts.googleapis.com/css2', cursor + 1);
    }

    assert.ok(checked >= 1, `${page}: expected a <noscript> font fallback`);
    assert.match(html, /<link rel="preload" as="style"[^>]*fonts\.googleapis/, `${page}: should preload fonts without blocking`);
  }
});

test('the service worker cache version is bumped when its behaviour changes', async () => {
  const sw = await readFile('public/sw.js', 'utf8');
  const version = /const CACHE = 'petals-v(\d+)'/.exec(sw);
  assert.ok(version, 'cache name missing');
  assert.ok(Number(version[1]) >= 18, 'cache-first for static pages needs a fresh cache');
});

test('the app shell is served cache-first, not re-downloaded on every launch', async () => {
  const sw = await readFile('public/sw.js', 'utf8');
  const cacheFirst = /const CACHE_FIRST = new Set\(\[([\s\S]*?)\]\)/.exec(sw)[1];

  // The whole app is inlined into index.html, so a network-first shell means
  // every launch pays for the full document before showing anything.
  assert.match(cacheFirst, /'\/'/, 'the app shell route must be cache-first');
  assert.match(cacheFirst, /'\/index\.html'/, 'index.html must be cache-first');

  // Images needed at launch should not be revalidated either.
  assert.match(cacheFirst, /'\/favicon\.svg'/);
  assert.match(cacheFirst, /'\/site\.webmanifest'/);
});

test('the favicon stays small', async () => {
  const svg = await readFile('public/favicon.svg', 'utf8');
  // It was an 81 KB PNG wrapped in an SVG; an icon should never weigh that much.
  assert.ok(Buffer.byteLength(svg) < 20_000, `favicon.svg is ${Buffer.byteLength(svg)} bytes`);
  assert.match(svg, /viewBox="0 0 1000 1000"/, 'must stay scalable so favicon consumers can scale it');
});

test('the manifest icons are reasonably sized', async () => {
  for (const file of ['public/web-app-manifest-192x192.png', 'public/web-app-manifest-512x512.png']) {
    const bytes = (await readFile(file)).byteLength;
    assert.ok(bytes < 80_000, `${file} is ${(bytes / 1024).toFixed(0)} KB`);
  }
});

test('the app shell does not block first paint on fonts', async () => {
  const html = await readFile('index.html', 'utf8');
  const ranges = noscriptRanges(html);
  const blocking = [...html.matchAll(/<link[^>]*fonts\.googleapis[^>]*rel="stylesheet"[^>]*>/g)];
  for (const tag of blocking) {
    assert.ok(ranges.some(([from, to]) => tag.index > from && tag.index < to),
      'font stylesheet must not block rendering outside <noscript>');
  }
  assert.match(html, /<link rel="preload" as="style"[^>]*fonts\.googleapis/);
});

test('decorative icons do not compete with first paint', async () => {
  const html = await readFile('index.html', 'utf8');
  for (const file of ['favicon.ico', 'apple-touch-icon.png']) {
    const tag = new RegExp(`<link[^>]*${file.replace('.', '\\.')}[^>]*>`).exec(html)[0];
    assert.match(tag, /fetchpriority="low"/, `${file} should be low priority`);
  }
});

test('the app calls itself Peaceful Momentum everywhere a person can read it', async () => {
  const { readFile } = await import('node:fs/promises');
  const app = await readFile('src/App.tsx', 'utf8');
  const settings = await readFile('src/components/SettingsPanel.tsx', 'utf8');

  // The header must carry the real name.
  assert.match(app, /<h1[^>]*>\s*Peaceful Momentum\s*<\/h1>/s);

  // Any line of code that mentions the old name, other than the two places it
  // is deliberate: the backup format marker and the tree-stage description.
  const allowed = [/app: 'Petals'/, /app !== 'Petals'/, /value\.app !== 'Petals'/,
                   /Petals drifting/, /PetalsBackup/, /installPetals/, /sharePetals/,
                   /\/\//, /\{?\/\*/];

  const offenders = [...app.split('\n'), ...settings.split('\n')].filter((line) =>
    /\bPetals\b/.test(line) && !allowed.some((pattern) => pattern.test(line)),
  );

  assert.deepEqual(offenders, [], `these lines still use the old name:\n${offenders.join('\n')}`);
});
