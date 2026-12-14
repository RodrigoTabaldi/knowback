const { test } = require('node:test');
const assert = require('node:assert/strict');
const { EmailVerificationService } = require('../dist/identity/application/email-verification-service');
const { digestOpaqueToken } = require('../dist/identity/domain/opaque-token');

test('verification rejects malformed tokens and delegates only the digest', async () => {
  let received;
  const service = new EmailVerificationService({ consumeEmailVerification: async value => { received = value; return true; } });
  assert.equal(await service.verify('invalid'), false);
  assert.equal(received, undefined);
  const token = 'a'.repeat(43);
  assert.equal(await service.verify(token), true);
  assert.equal(received, digestOpaqueToken(token));
});
