const { test } = require('node:test');
const assert = require('node:assert/strict');
const { hashPassword, verifyPassword } = require('../dist/identity/infrastructure/password-hasher');

test('password hashes use Argon2id and a unique salt', async () => {
  const a = await hashPassword('long secure password');
  const b = await hashPassword('long secure password');
  assert.match(a, /^\$argon2id\$/);
  assert.notEqual(a, b);
  assert.equal(await verifyPassword(a, 'long secure password'), true);
  assert.equal(await verifyPassword(a, 'incorrect password'), false);
});

test('rejects invalid hashes and out-of-policy new passwords', async () => {
  assert.equal(await verifyPassword('not-a-hash', 'password'), false);
  await assert.rejects(() => hashPassword('short'));
});
