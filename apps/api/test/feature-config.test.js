const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { identityConfig, isAllowedOrigin, parseTrustProxy } = require('../dist/feature-config');

test('database pool size and read replica config are bounded for each API instance', () => {
  const env = { IDENTITY_ENABLED: 'true', DATABASE_URL: 'postgresql://localhost/test', WEB_ORIGIN: 'http://localhost:3000', IDENTITY_DELIVERY_KEY_BASE64: randomBytes(32).toString('base64'), IDENTITY_RATE_LIMIT_KEY_BASE64: randomBytes(32).toString('base64') };
  const base = identityConfig(env);
  assert.equal(base.poolMax, 10);
  assert.equal(base.readPoolMax, 10);
  assert.equal(base.databaseReadUrl, undefined);

  const withReplica = identityConfig({ ...env, DATABASE_POOL_MAX: '5', DATABASE_READ_URL: 'postgresql://replica/test', DATABASE_READ_POOL_MAX: '15' });
  assert.equal(withReplica.poolMax, 5);
  assert.equal(withReplica.readPoolMax, 15);
  assert.equal(withReplica.databaseReadUrl, 'postgresql://replica/test');

  const sameUrl = identityConfig({ ...env, DATABASE_READ_URL: env.DATABASE_URL });
  assert.equal(sameUrl.databaseReadUrl, undefined);

  for (const value of ['0', '-1', '51', '1.5', '02', 'abc']) {
    assert.throws(() => identityConfig({ ...env, DATABASE_POOL_MAX: value }));
    assert.throws(() => identityConfig({ ...env, DATABASE_READ_POOL_MAX: value }));
  }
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

test('parseTrustProxy supports hop count, boolean and CIDR strings safely', () => {
  assert.equal(parseTrustProxy(undefined), false);
  assert.equal(parseTrustProxy(''), false);
  assert.equal(parseTrustProxy('false'), false);
  assert.equal(parseTrustProxy('true'), true);
  const oneHop = parseTrustProxy('1');
  assert.equal(typeof oneHop, 'function');
  assert.equal(oneHop('127.0.0.1', 1), true);
  assert.equal(oneHop('127.0.0.1', 2), false);
  assert.equal(parseTrustProxy('10.0.0.0/8,127.0.0.1'), '10.0.0.0/8,127.0.0.1');
});
