const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { identityConfig } = require('../dist/feature-config');

test('database pool size is bounded for each API instance', () => {
  const env = { IDENTITY_ENABLED: 'true', DATABASE_URL: 'postgresql://localhost/test', WEB_ORIGIN: 'http://localhost:3000', IDENTITY_DELIVERY_KEY_BASE64: randomBytes(32).toString('base64'), IDENTITY_RATE_LIMIT_KEY_BASE64: randomBytes(32).toString('base64') };
  assert.equal(identityConfig(env).poolMax, 10);
  assert.equal(identityConfig({ ...env, DATABASE_POOL_MAX: '5' }).poolMax, 5);
  for (const value of ['0', '-1', '51', '1.5', '02', 'abc']) assert.throws(() => identityConfig({ ...env, DATABASE_POOL_MAX: value }));
});
