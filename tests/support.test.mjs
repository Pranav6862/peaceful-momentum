import test from 'node:test';
import assert from 'node:assert/strict';
import { getSupportUrl, getSupportLinks } from '../src/utils/support.ts';

test('only absolute HTTPS links without embedded credentials are accepted', () => {
  assert.equal(getSupportUrl(' https://example.org/support '), 'https://example.org/support');
  for (const value of ['', undefined, '/support', 'javascript:alert(1)', 'data:text/html,hi', 'http://example.org', 'https://user:password@example.org']) {
    assert.equal(getSupportUrl(value), null);
  }
});

test('support links list Indian and international pages separately', () => {
  const both = getSupportLinks({
    india: 'https://rzp.io/rzp/petals',
    international: 'https://paypal.me/petals',
  });
  assert.deepEqual(both.map((link) => link.key), ['india', 'international']);

  assert.deepEqual(getSupportLinks({ india: 'https://rzp.io/rzp/petals' }).map((l) => l.key), ['india']);
  assert.deepEqual(getSupportLinks({ international: 'https://paypal.me/petals' }).map((l) => l.key), ['international']);
});

test('invalid links are dropped instead of rendered', () => {
  const links = getSupportLinks({
    india: 'http://insecure.example/pay',
    international: 'javascript:alert(1)',
  });
  assert.deepEqual(links, []);
});

test('a single legacy link still works on its own', () => {
  const links = getSupportLinks({ legacy: 'https://example.org/tip' });
  assert.equal(links.length, 1);
  assert.equal(links[0].url, 'https://example.org/tip');
  // Separate links take priority over the legacy fallback.
  assert.equal(getSupportLinks({ india: 'https://example.org/a', legacy: 'https://example.org/b' }).length, 1);
});
