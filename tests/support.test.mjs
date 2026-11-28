import test from 'node:test';
import assert from 'node:assert/strict';
import { getSupportUrl } from '../src/utils/support.ts';

test('only absolute HTTPS links without embedded credentials are accepted', () => {
  assert.equal(getSupportUrl(' https://example.org/support '), 'https://example.org/support');
  for (const value of ['', undefined, '/support', 'javascript:alert(1)', 'data:text/html,hi', 'http://example.org', 'https://user:password@example.org']) {
    assert.equal(getSupportUrl(value), null);
  }
});
