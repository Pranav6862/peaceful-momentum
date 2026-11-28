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
