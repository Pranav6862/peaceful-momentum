import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Minimal PNG header reader: width, height, bit depth, colour type.
function pngHeader(bytes) {
  assert.equal(bytes.toString('latin1', 1, 4), 'PNG', 'not a PNG');
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  const colorType = bytes[25];
  // 4 = grey+alpha, 6 = RGBA, 3 = palette (may carry tRNS).
  const hasAlphaChannel = colorType === 4 || colorType === 6;
  return { width, height, colorType, hasAlphaChannel };
}

const MANIFEST = JSON.parse(await readFile('public/site.webmanifest', 'utf8'));

test('every manifest icon exists at the size it claims', async () => {
  for (const icon of MANIFEST.icons) {
    const png = pngHeader(await readFile(`public/${icon.src}`));
    const [w, h] = icon.sizes.split('x').map(Number);
    assert.equal(png.width, w, `${icon.src} width`);
    assert.equal(png.height, h, `${icon.src} height`);
  }
});

test('the manifest offers a purpose="any" icon at 192 and 512', () => {
  // "maskable any" as one token is ambiguous: some launchers only look for an
  // "any" icon, find none, and draw a generated letter instead.
  for (const size of ['192x192', '512x512']) {
    const any = MANIFEST.icons.filter((i) => i.sizes === size && i.purpose === 'any');
    const maskable = MANIFEST.icons.filter((i) => i.sizes === size && i.purpose === 'maskable');
    assert.equal(any.length, 1, `missing purpose="any" ${size}`);
    assert.equal(maskable.length, 1, `missing purpose="maskable" ${size}`);
  }
  for (const icon of MANIFEST.icons) {
    assert.ok(!/maskable\s+any|any\s+maskable/.test(icon.purpose ?? ''), 'purposes must be separate entries');
  }
});

test('the manifest is installable', () => {
  assert.ok(MANIFEST.name, 'name is required');
  assert.ok(MANIFEST.short_name, 'short_name is required');
  assert.ok(MANIFEST.start_url, 'start_url is required');
  assert.ok(['standalone', 'fullscreen', 'minimal-ui'].includes(MANIFEST.display), 'display must be installable');
  assert.ok(MANIFEST.id, 'id helps the launcher keep the icon stable across updates');
  assert.ok(MANIFEST.icons.some((i) => i.sizes === '512x512'), 'needs a 512px icon to be installable');
});

test('home-screen icons are opaque', async () => {
  // iOS composites a transparent apple-touch-icon onto black, and Android
  // treats it as broken. Both then fall back to a lettered placeholder.
  for (const file of ['public/apple-touch-icon.png', 'public/web-app-manifest-192x192.png', 'public/web-app-manifest-512x512.png']) {
    const png = pngHeader(await readFile(file));
    assert.ok(!png.hasAlphaChannel, `${file} must not carry an alpha channel`);
  }
});

test('the declared apple-touch-icon is the 180px one', async () => {
  const html = await readFile('index.html', 'utf8');
  const tag = /<link rel="apple-touch-icon"[^>]*>/.exec(html)[0];
  assert.match(tag, /href="\/apple-touch-icon\.png"/, 'must be an absolute path so it resolves everywhere');
  const png = pngHeader(await readFile('public/apple-touch-icon.png'));
  assert.equal(png.width, 180);
  assert.equal(png.height, 180);
});

test('the favicon svg is a real scalable image', async () => {
  const svg = await readFile('public/favicon.svg', 'utf8');
  // The original had no viewBox and carried an 81 KB base64 PNG, which is why
  // some browsers refused it and drew a letter instead.
  assert.match(svg, /viewBox="0 0 1000 1000"/, 'a viewBox is required to scale');
  assert.ok(Buffer.byteLength(svg) < 20_000, `favicon.svg is ${Buffer.byteLength(svg)} bytes`);
});

test('raster icons are offered before the svg', async () => {
  const html = await readFile('index.html', 'utf8');
  const png = html.indexOf('favicon-96x96.png');
  const svg = html.indexOf('favicon.svg');
  assert.ok(png > -1 && svg > -1 && png < svg, 'a dependable PNG should come before the SVG');
});

test('the ico carries several sizes', async () => {
  const ico = await readFile('public/favicon.ico');
  const count = ico.readUInt16LE(4);
  assert.ok(count >= 2, `favicon.ico only has ${count} frame(s)`);
  const sizes = [];
  for (let i = 0; i < count; i += 1) {
    const entry = 6 + i * 16;
    sizes.push((ico[entry] || 256) * (ico[entry + 1] || 256));
  }
  assert.ok(sizes.includes(256) || sizes.includes(1024), 'needs a 16px or 32px frame for tabs');
});
