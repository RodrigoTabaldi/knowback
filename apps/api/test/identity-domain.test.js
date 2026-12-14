const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createOpaqueToken, digestOpaqueToken } = require('../dist/identity/domain/opaque-token');
const { isValidPassword } = require('../dist/identity/domain/password-policy');

test('opaque tokens have 256 bits, are unique, and digest deterministically', () => {
  const first = createOpaqueToken();
  const second = createOpaqueToken();
  assert.equal(Buffer.from(first, 'base64url').length, 32);
  assert.notEqual(first, second);
  assert.equal(digestOpaqueToken(first), digestOpaqueToken(first));
  assert.notEqual(digestOpaqueToken(first), digestOpaqueToken(second));
  assert.match(digestOpaqueToken(first), /^[0-9a-f]{64}$/);
});

test('password length is bounded by Unicode code points', () => {
  assert.equal(isValidPassword('a'.repeat(11)), false);
  assert.equal(isValidPassword('a'.repeat(12)), true);
  assert.equal(isValidPassword('a'.repeat(128)), true);
  assert.equal(isValidPassword('a'.repeat(129)), false);
  assert.equal(isValidPassword('😀'.repeat(12)), true);
});
