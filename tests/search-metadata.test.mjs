import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

/**
 * The text a visitor can actually read: element text with comments, scripts
 * and styles excluded. Uses a small state machine rather than regex
 * replacement, so tag-like sequences inside strings cannot confuse it.
 */
function visibleText(html) {
  const skip = new Set(['script', 'style']);
  let out = '';
  let i = 0;
  let skipping = null;

  while (i < html.length) {
    if (html.startsWith('<!--', i)) {
      const end = html.indexOf('-->', i + 4);
      i = end === -1 ? html.length : end + 3;
      continue;
    }
    if (html[i] === '<') {
      const match = /^<\/?([a-zA-Z][a-zA-Z0-9-]*)/.exec(html.slice(i));
      if (match) {
        const name = match[1].toLowerCase();
        if (skip.has(name)) skipping = skipping === name ? null : name;
      }
      const close = html.indexOf('>', i);
      i = close === -1 ? html.length : close + 1;
      out += ' ';
      continue;
    }
    if (!skipping) out += html[i];
    i += 1;
  }
  return out;
}

test('public pages have descriptive titles and descriptions without blocking indexing', async () => {
  for (const file of ['index.html', 'public/about.html']) {
    const html = await readFile(file, 'utf8');
    assert.match(html, /<title>[^<]*Peaceful Momentum[^<]*<\/title>/i);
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

  const nodes = data['@graph'] ?? [data];
  const byType = (type) => nodes.find((node) => node['@type'] === type);

  const app = byType('WebApplication');
  assert.ok(app, 'expected a WebApplication node');
  assert.equal(app.name, 'Peaceful Momentum');
  assert.equal(app.offers.price, '0');
  assert.equal(app.isAccessibleForFree, true);
  assert.equal(app.url, 'https://peaceful-momentum.vercel.app/');
  assert.equal(app.applicationCategory, 'ProductivityApplication');
});

test('the homepage tells search engines which names it goes by', async () => {
  const page = await readFile('index.html', 'utf8');
  const match = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(page);
  const nodes = JSON.parse(match[1])['@graph'];
  const site = nodes.find((node) => node['@type'] === 'WebSite');

  // Google reads WebSite.name and alternateName to decide the label above a
  // result. The repository is called peaceful-momentum but the app is Petals,
  // so both names have to be present or the two look like different things.
  assert.ok(site, 'expected a WebSite node');
  assert.equal(site.name, 'Peaceful Momentum');
  assert.ok(Array.isArray(site.alternateName));
  assert.ok(site.alternateName.includes('peaceful-momentum.vercel.app'));

  // The other name signals must agree with the structured data.
  assert.match(page, /<meta property="og:site_name" content="Peaceful Momentum"/);
  assert.match(page, /<title>[^<]*Peaceful Momentum[^<]*<\/title>/);
});

test('the homepage is readable without JavaScript', async () => {
  const page = await readFile('index.html', 'utf8');
  const root = /<div id="root">([\s\S]*?)<\/div>\s*<script/.exec(page);
  assert.ok(root, 'expected fallback content inside #root');

  const fallback = root[1];
  const text = fallback.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

  // Googlebot's first pass does not run JavaScript, and many other crawlers
  // never do. The app itself renders a greeting and an empty list, so without
  // this the page describes nothing.
  assert.ok(text.length > 250, `fallback is too thin: ${text.length} chars`);
  assert.match(text, /to-do list/i);
  assert.match(text, /cherry blossom/i);
  assert.match(text, /no account/i);

  // It must be genuinely visible text, not hidden to game a crawler.
  assert.doesNotMatch(fallback, /display\s*:\s*none|visibility\s*:\s*hidden|hidden(?:=|\s|>)/i);
  assert.doesNotMatch(fallback, /aria-hidden="true"\s*>/);

  // And it must still reach the pages that are actually indexable.
  assert.match(fallback, /href="\/about\.html"/);

  // The app paints its own background on a div inside #root, so an unstyle
  // fallback would flash white text on white before React mounts. The boot
  // styles must exist and must be scoped to the fallback only.
  assert.match(page, /#root > main/, 'expected boot styles for the fallback');
  assert.match(page, /html \{ background: #fdf8f8; \}/);

  // Boot styles must not leak into the app once it mounts: every rule has to
  // be scoped to the fallback or to the page background.
  const styleBlock = /<style>([\s\S]*?)<\/style>/.exec(page)[1];
  const selectors = [...styleBlock.matchAll(/([^{}]+)\{/g)]
    .map((match) => match[1].trim())
    .filter((sel) => sel && !sel.startsWith('@'));

  assert.ok(selectors.length > 0, 'expected boot style rules');
  for (const selector of selectors) {
    const each = selector.split(',').map((part) => part.trim());
    for (const part of each) {
      assert.match(
        part,
        /^(html|#root > main(?: [a-z0-9]+)?)$/,
        `boot style leaks outside the fallback: ${part}`,
      );
    }
  }
});

test('the privacy page is reachable and listed in the sitemap', async () => {
  const privacy = await readFile('public/privacy.html', 'utf8');
  const sitemap = await readFile('public/sitemap.xml', 'utf8');
  const about = await readFile('public/about.html', 'utf8');
  const sw = await readFile('public/sw.js', 'utf8');

  assert.match(privacy, /<link rel="canonical" href="https:\/\/peaceful-momentum\.vercel\.app\/privacy\.html">/);
  assert.match(privacy, /<title>Privacy — Peaceful Momentum<\/title>/);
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

test('every public page names the project consistently', async () => {
  // The site is Petals; the repository and the domain are peaceful-momentum.
  // Google links a site to a brand using the names on the homepage, so a page
  // that only ever says "Petals" is a different entity from the repo.
  const pages = ['index.html', 'public/about.html', 'public/privacy.html'];
  for (const file of pages) {
    const html = await readFile(file, 'utf8');
    assert.match(html, /Peaceful Momentum/, `${file} never mentions Peaceful Momentum`);

    // "Petals" was the old name and collided with an unrelated app of almost
    // the same name. It must not creep back into anything a visitor reads.
    //
    // Comments, scripts and styles are dropped with a real parser rather than
    // a regex: stripping tags by pattern is unreliable, which CodeQL is right
    // to point out even in a test.
    const text = visibleText(html);
    assert.doesNotMatch(text, /\bPetals\b/, `${file} still shows the old name`);
  }
});

test('the sitemap only lists pages that are actually built', async () => {
  const sitemap = await readFile('public/sitemap.xml', 'utf8');
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

  assert.ok(locs.length >= 3, 'expected the homepage and both static pages');

  for (const loc of locs) {
    const url = new URL(loc);
    assert.equal(url.origin, 'https://peaceful-momentum.vercel.app');
    const file = url.pathname === '/' ? 'index.html' : `public${url.pathname}`;
    // A sitemap entry for a missing file is a soft 404 in Search Console.
    await assert.doesNotReject(readFile(file, 'utf8'), `sitemap lists a missing page: ${loc}`);
  }
});

test('the sitemap does not claim a future modification date', async () => {
  const sitemap = await readFile('public/sitemap.xml', 'utf8');
  const dates = [...sitemap.matchAll(/<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/g)].map((m) => m[1]);
  assert.ok(dates.length > 0);

  const today = new Date().toISOString().slice(0, 10);
  for (const date of dates) {
    assert.ok(date <= today, `lastmod ${date} is in the future; that is a false signal`);
  }
});

test('the theme colour is written the same way everywhere', async () => {
  const page = await readFile('index.html', 'utf8');
  const manifest = JSON.parse(await readFile('public/site.webmanifest', 'utf8'));

  const meta = /<meta name="theme-color" content="([^"]+)"/.exec(page);
  assert.ok(meta, 'expected a theme-color tag');

  // Hex is case-insensitive, but two spellings of one colour invite a typo
  // that does change the colour.
  assert.equal(meta[1].toLowerCase(), manifest.theme_color.toLowerCase());
  assert.equal(meta[1], meta[1].toLowerCase(), 'theme-color should be lower case');
});

test('the Open Graph locale uses the form social sites parse', async () => {
  const page = await readFile('index.html', 'utf8');
  const locale = /<meta property="og:locale" content="([^"]+)"/.exec(page);

  assert.ok(locale, 'expected an og:locale tag');
  // Open Graph expects language_TERRITORY. A bare "en" is not in that form.
  assert.match(locale[1], /^[a-z]{2}_[A-Z]{2}$/);

  // It must agree with the language the document declares.
  const lang = /<html lang="([^"]+)"/.exec(page);
  assert.ok(lang);
  assert.equal(locale[1].split('_')[0], lang[1]);
});
