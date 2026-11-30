import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const read = (p) => readFile(p, 'utf8');

test('no local notes or AI context files are committed', async () => {
  // These belong in the working copy, not the public repository. The check
  // runs against the tree, so a stray commit is caught by CI.
  const root = await readdir('.');
  const forbidden = root.filter((name) => /^(AGENTS|agents|CLAUDE|GEMINI|TODO|NOTES)\.md$/.test(name));
  assert.deepEqual(forbidden, [], `local-only files must not be committed: ${forbidden.join(', ')}`);

  // docs/ is private planning. If it is ever committed, the ignore rule failed.
  const gitignore = await read('.gitignore');
  assert.match(gitignore, /^\/docs\/$/m, 'the whole docs directory must be ignored');
});

test('.env files are ignored but .env.example is tracked', async () => {
  const gitignore = await read('.gitignore');
  assert.match(gitignore, /^\.env$/m);
  assert.match(gitignore, /^\.env\.\*$/m);
  assert.match(gitignore, /^!\.env\.example$/m, 'the example file must stay committable');
});

test('the example env file documents only what has an effect', async () => {
  const example = await read('.env.example');
  // This variable is read by the app but never rendered while a support link
  // already exists, so documenting it would describe an effect users cannot see.
  assert.doesNotMatch(example, /VITE_SUPPORT_PAYPAL_URL/);
  assert.match(example, /VITE_SUPPORT_URL/);
  assert.match(example, /never put an api key, secret/i, 'must warn that the value ships publicly');
});

test('package metadata identifies the project, not the starter template', async () => {
  const pkg = JSON.parse(await read('package.json'));
  // The package name should match the repository, not the old app name.
  assert.equal(pkg.name, 'peaceful-momentum');
  assert.equal(pkg.description, 'A calm, local-first to-do list built around gentle momentum');
  assert.equal(pkg.license, 'MIT');
  assert.match(pkg.repository.url, /peaceful-momentum/);
  // The README promises Node 22; declare it so npm can warn.
  assert.equal(pkg.engines.node, '>=22');
  // The commands the README tells people to run should exist as scripts.
  assert.ok(pkg.scripts.test, 'a test script should exist');
  assert.ok(pkg.scripts.typecheck, 'a typecheck script should exist');
});

test('there are no unused runtime dependencies', async () => {
  const pkg = JSON.parse(await read('package.json'));
  const sources = (await readdir('src', { recursive: true }))
    .filter((f) => /\.(ts|tsx)$/.test(f))
    .map((f) => `src/${f}`);

  const code = (await Promise.all(sources.map((f) => read(f)))).join('\n');
  for (const dep of Object.keys(pkg.dependencies)) {
    // Match `from 'dep'` or `from 'dep/sub'`.
    const used = new RegExp(`from ['"]${dep}(/[^'"]*)?['"]`).test(code);
    assert.ok(used, `${dep} is declared but never imported`);
  }
});

test('the license file matches the declared license', async () => {
  const license = await read('LICENSE');
  const pkg = JSON.parse(await read('package.json'));
  assert.match(license, /MIT License/);
  assert.equal(pkg.license, 'MIT');
});

test('attribution lives in the repository, not the deployed site', async () => {
  // CC0 assets need no attribution; the credit is a courtesy for contributors
  // reading the repo, so it should not be shipped in the public bundle.
  const credits = await read('CREDITS.md');
  assert.match(credits, /CC0/, 'credits must state the licence');

  // Resolve the links and compare hostnames. A substring check would accept a
  // lookalike such as https://evil.example/freesound.org/people/... .
  const hosts = [...credits.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)]
    .map((match) => new URL(match[1]).hostname);
  assert.ok(
    hosts.some((host) => host === 'freesound.org'),
    'credits must link the source recording',
  );

  await assert.rejects(read('public/audio/CREDITS.md'), 'credits should not ship to the site');
});

test('the README links only to files that exist', async () => {
  const readme = await read('README.md');
  const links = [...readme.matchAll(/\]\((?!#)([^)]+)\)/g)]
    .map((m) => m[1])
    .filter((href) => !/^https?:/.test(href));

  for (const href of links) {
    await assert.doesNotReject(read(href), `README links a missing file: ${href}`);
  }
});
