const { test } = require('node:test');
const assert = require('node:assert/strict');
const { DeliveryCipher } = require('../dist/identity/infrastructure/delivery-cipher');

test('delivery secrets are encrypted with randomized authenticated encryption', () => {
  const cipher = new DeliveryCipher(Buffer.alloc(32, 42));
  const first = cipher.encrypt('token');
  const second = cipher.encrypt('token');
  assert.notEqual(first, second);
  assert.equal(cipher.decrypt(first), 'token');
  const bytes = Buffer.from(first, 'base64url');
  bytes[bytes.length - 1] ^= 1;
  assert.throws(() => cipher.decrypt(bytes.toString('base64url')));
  assert.throws(() => new DeliveryCipher(Buffer.alloc(31)));
});
