const { test } = require('node:test');
const assert = require('node:assert/strict');
const { RegistrationService } = require('../dist/identity/application/registration-service');
const { digestOpaqueToken } = require('../dist/identity/domain/opaque-token');

const input = { fullName: ' Test User ', email: 'USER@EXAMPLE.COM ', password: 'a long enough password', confirmPassword: 'a long enough password', acceptTerms: true, acceptPrivacy: true };

test('registration normalizes identity and stores a digest with an atomic delivery request', async () => {
  let record;
  const service = new RegistrationService({ createUserWithVerification: async r => { record = r; return true; } });
  assert.equal(await service.register(input, new Date('2026-01-01T00:00:00Z')), undefined);
  assert.equal(record.email, 'user@example.com');
  assert.equal(record.fullName, 'Test User');
  assert.equal(record.tokenDigest, digestOpaqueToken(record.token));
  assert.match(record.passwordHash, /^\$argon2id\$/);
});

test('registration rejects invalid consent or passwords before writing', async () => {
  let called = false;
  const service = new RegistrationService({ createUserWithVerification: async () => { called = true; return false; } });
  await assert.rejects(() => service.register({ ...input, acceptPrivacy: false }));
  await assert.rejects(() => service.register({ ...input, confirmPassword: 'different' }));
  assert.equal(called, false);
});
