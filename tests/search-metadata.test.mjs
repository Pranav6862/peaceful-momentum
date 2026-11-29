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
