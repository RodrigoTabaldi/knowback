const { test } = require('node:test');
const assert = require('node:assert/strict');
const { SessionService } = require('../dist/identity/application/session-service');
const { hashPassword } = require('../dist/identity/infrastructure/password-hasher');
const { digestOpaqueToken } = require('../dist/identity/domain/opaque-token');

test('login requires verified identity and stores only token digest', async () => {
  const hash = await hashPassword('a long enough password');
  let saved;
  const repo = { findByEmail: async () => ({ id: 'u1', passwordHash: hash, emailVerified: true }), createSession: async s => { saved = s; }, revokeSession: async () => {}, revokeAllSessions: async () => {} };
  const service = new SessionService(repo, hash, 60000);
  const session = await service.login('USER@EXAMPLE.COM', 'a long enough password', new Date('2026-01-01T00:00:00Z'));
  assert.ok(session);
  assert.equal(saved.tokenDigest, digestOpaqueToken(session.token));
  assert.notEqual(saved.tokenDigest, session.token);
  assert.equal(session.expiresAt.toISOString(), '2026-01-01T00:01:00.000Z');
  assert.equal(await service.login('a@b.com', 'wrong password'), null);
  repo.findByEmail = async () => ({ id: 'u1', passwordHash: hash, emailVerified: false });
  assert.equal(await service.login('a@b.com', 'a long enough password'), null);
  repo.findByEmail = async () => null;
  assert.equal(await service.login('a@b.com', 'a long enough password'), null);
});

test('logout revokes by digest and logout-all requires an authenticated user', async () => {
  const hash = await hashPassword('a long enough password');
  let digest; let user;
  const repo = { findByEmail: async () => null, createSession: async () => {}, revokeSession: async d => { digest = d; }, revokeAllSessions: async id => { user = id; } };
  const service = new SessionService(repo, hash, 60000);
  await service.logout('a'.repeat(43));
  assert.equal(digest, digestOpaqueToken('a'.repeat(43)));
  await service.logoutAll('u1');
  assert.equal(user, 'u1');
  await assert.rejects(() => service.logoutAll(''));
});

test('session authentication accepts only correctly shaped opaque tokens', async () => {
  const hash = await hashPassword('a long enough password');
  let requested;
  const repo = { findByEmail: async () => null, createSession: async () => {}, findActiveSession: async digest => { requested = digest; return { userId: 'u1' }; }, revokeSession: async () => {}, revokeAllSessions: async () => {} };
  const service = new SessionService(repo, hash, 60000);
  assert.equal(await service.authenticate('invalid'), null);
  assert.equal(requested, undefined);
  const token = 'a'.repeat(43);
  assert.deepEqual(await service.authenticate(token), { userId: 'u1' });
  assert.equal(requested, digestOpaqueToken(token));
});
