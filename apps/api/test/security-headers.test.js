const { test } = require('node:test');
const assert = require('node:assert/strict');
const { applyApiSecurityHeaders } = require('../dist/security-headers');

test('API responses declare conservative browser security headers', () => {
  const headers = {};
  applyApiSecurityHeaders({ header(name, value) { headers[name] = value; } });
  assert.equal(headers['X-Content-Type-Options'], 'nosniff');
  assert.equal(headers['X-Frame-Options'], 'DENY');
  assert.equal(headers['Referrer-Policy'], 'no-referrer');
  assert.match(headers['Permissions-Policy'], /camera=\(\)/);
  assert.equal(headers['Cache-Control'], 'no-store');
  assert.equal(headers['Vary'], 'Cookie, Origin');
});
