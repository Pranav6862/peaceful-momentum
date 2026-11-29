import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('public pages have descriptive titles and descriptions without blocking indexing', async () => {
  for (const file of ['index.html', 'public/about.html']) {
    const html = await readFile(file, 'utf8');
    assert.match(html, /<title>[^<]*Petals[^<]*<\/title>/i);
    assert.match(html, /<meta\s+name=["']description["']\s+content=["'][^"']+["']/i);
    assert.doesNotMatch(html, /<meta\s+name=["']robots["'][^>]*noindex/i);
  }
  const robots = await readFile('public/robots.txt', 'utf8');
  assert.match(robots, /^User-agent:\s*\*/im);
  assert.doesNotMatch(robots, /^Disallow:\s*\/\s*$/im);
});

test('About page is linked from the app and links back to the task list', async () => {
  const settings = await readFile('src/components/SettingsPanel.tsx', 'utf8');
  const shell = await readFile('index.html', 'utf8');
  const about = await readFile('public/about.html', 'utf8');
  assert.match(settings, /href="\/about\.html"/);
  assert.match(shell, /href="\/about\.html"/);
  assert.match(about, /href="\/"/);
});

test('sitemap and robots point at the verified production URL', async () => {
  const sitemap = await readFile('public/sitemap.xml', 'utf8');
  const robots = await readFile('public/robots.txt', 'utf8');
  assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(sitemap, /<loc>https:\/\/peaceful-momentum\.vercel\.app\/<\/loc>/);
  assert.match(sitemap, /<loc>https:\/\/peaceful-momentum\.vercel\.app\/about\.html<\/loc>/);
  assert.match(robots, /^Sitemap:\s*https:\/\/peaceful-momentum\.vercel\.app\/sitemap\.xml$/im);
  // Robots rules must live before the Sitemap line, which is not a rule.
  const ruleLines = robots.split('\n').filter((line) => /^(User-agent|Disallow|Allow):/i.test(line));
  assert.ok(ruleLines.length >= 2);
  assert.doesNotMatch(robots, /^Disallow:\s*\/\s*$/im);
});

test('each indexable page declares a self-referencing canonical URL', async () => {
  const page = await readFile('index.html', 'utf8');
  const about = await readFile('public/about.html', 'utf8');
  assert.match(page, /<link\s+rel="canonical"\s+href="https:\/\/peaceful-momentum\.vercel\.app\/"/);
  assert.match(about, /<link\s+rel="canonical"\s+href="https:\/\/peaceful-momentum\.vercel\.app\/about\.html"/);
});

test('the verification tag and social preview image stay in place', async () => {
  const page = await readFile('index.html', 'utf8');
  // Removing this tag would break the Search Console property.
  assert.match(page, /<meta name="google-site-verification" content="t9skDFCNZT5qaFhSU74-PHOIJRC4OGmR0p8Hn6i_NJU" \/>/);
  assert.match(page, /<meta property="og:image" content="https:\/\/peaceful-momentum\.vercel\.app\/og-image\.png" \/>/);
  assert.match(page, /<meta name="twitter:card" content="summary_large_image" \/>/);
  assert.match(page, /<meta name="robots" content="index, follow, max-image-preview:large" \/>/);
});

test('the shared preview image exists at the size social sites expect', async () => {
  const image = await readFile('public/og-image.png');
  // PNG header: width and height are big-endian 32-bit at bytes 16-23.
  assert.equal(image.subarray(1, 4).toString('ascii'), 'PNG');
  assert.equal(image.readUInt32BE(16), 1200);
  assert.equal(image.readUInt32BE(20), 630);
});

test('structured data parses and describes a free web app', async () => {
  const page = await readFile('index.html', 'utf8');
  const match = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(page);
  assert.ok(match, 'expected a JSON-LD block');
  const data = JSON.parse(match[1]);
  assert.equal(data['@type'], 'WebApplication');
  assert.equal(data.name, 'Petals');
  assert.equal(data.offers.price, '0');
  assert.equal(data.url, 'https://peaceful-momentum.vercel.app/');
});

test('the privacy page is reachable and listed in the sitemap', async () => {
  const privacy = await readFile('public/privacy.html', 'utf8');
  const sitemap = await readFile('public/sitemap.xml', 'utf8');
  const about = await readFile('public/about.html', 'utf8');
  const sw = await readFile('public/sw.js', 'utf8');

  assert.match(privacy, /<link rel="canonical" href="https:\/\/peaceful-momentum\.vercel\.app\/privacy\.html">/);
  assert.match(privacy, /<title>Privacy — Petals<\/title>/);
  assert.match(sitemap, /<loc>https:\/\/peaceful-momentum\.vercel\.app\/privacy\.html<\/loc>/);
  // Discoverable from the About page, not orphaned.
  assert.match(about, /href="\/privacy\.html"/);
  assert.match(sw, /'\/privacy\.html'/);
});

test('the privacy page describes what actually happens to data', async () => {
  const privacy = await readFile('public/privacy.html', 'utf8');
  // The claims that matter must be present and unambiguous.
  assert.match(privacy, /local storage/i);
  assert.match(privacy, /No analytics or usage tracking/i);
  assert.match(privacy, /Razorpay/);
  assert.match(privacy, /Tally/);
  assert.match(privacy, /Backup files are not encrypted/i);
});

test('security headers cover the protections claimed in SECURITY.md', async () => {
  const { headers } = JSON.parse(await readFile('vercel.json', 'utf8'));
  const global = headers.find((entry) => entry.source === '/(.*)');
  const map = Object.fromEntries(global.headers.map((h) => [h.key.toLowerCase(), h.value]));
  const csp = map['content-security-policy'];

  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /base-uri 'self'/);
  assert.match(csp, /upgrade-insecure-requests/);
  // No third-party scripts: only self and inline styles/scripts.
  assert.doesNotMatch(csp, /script-src[^;]*https:/);
  assert.equal(map['strict-transport-security'] !== undefined, true);
  assert.equal(map['x-frame-options'], 'DENY');
  assert.equal(map['x-content-type-options'], 'nosniff');
  assert.match(map['permissions-policy'], /camera=\(\)/);
  assert.match(map['permissions-policy'], /geolocation=\(\)/);
  assert.equal(map['cross-origin-opener-policy'], 'same-origin');
});
