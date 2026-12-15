const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { identityConfig, isAllowedOrigin } = require('../dist/feature-config');

test('database pool size is bounded for each API instance', () => {
  const env = { IDENTITY_ENABLED: 'true', DATABASE_URL: 'postgresql://localhost/test', WEB_ORIGIN: 'http://localhost:3000', IDENTITY_DELIVERY_KEY_BASE64: randomBytes(32).toString('base64'), IDENTITY_RATE_LIMIT_KEY_BASE64: randomBytes(32).toString('base64') };
  assert.equal(identityConfig(env).poolMax, 10);
  assert.equal(identityConfig({ ...env, DATABASE_POOL_MAX: '5' }).poolMax, 5);
  for (const value of ['0', '-1', '51', '1.5', '02', 'abc']) assert.throws(() => identityConfig({ ...env, DATABASE_POOL_MAX: value }));
});

test('isAllowedOrigin enforces exact match and allows localhost/127.0.0.1 loopback parity on same port', () => {
  assert.equal(isAllowedOrigin('http://localhost:3000', 'http://localhost:3000'), true);
  assert.equal(isAllowedOrigin('http://127.0.0.1:3000', 'http://localhost:3000'), true);
  assert.equal(isAllowedOrigin('http://localhost:3000', 'http://127.0.0.1:3000'), true);
  assert.equal(isAllowedOrigin('http://127.0.0.1:3001', 'http://localhost:3000'), false);
  assert.equal(isAllowedOrigin('https://127.0.0.1:3000', 'http://localhost:3000'), false);
  assert.equal(isAllowedOrigin('https://evil.example', 'http://localhost:3000'), false);
  assert.equal(isAllowedOrigin(undefined, 'http://localhost:3000'), false);
  assert.equal(isAllowedOrigin('https://app.knowback.com', 'https://app.knowback.com'), true);
  assert.equal(isAllowedOrigin('http://localhost:3000', 'https://app.knowback.com'), false);
  assert.equal(isAllowedOrigin('http://192.168.18.45:3000', 'http://localhost:3000'), true);
  assert.equal(isAllowedOrigin('http://10.0.0.5:3000', 'http://localhost:3000'), true);
  assert.equal(isAllowedOrigin('http://192.168.18.45:3001', 'http://localhost:3000'), false);
  assert.equal(isAllowedOrigin('http://8.8.8.8:3000', 'http://localhost:3000'), false);
  assert.equal(isAllowedOrigin('http://192.168.18.45:3000', 'https://app.knowback.com'), false);
});
