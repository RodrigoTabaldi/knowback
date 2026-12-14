const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes, randomUUID } = require('node:crypto');
const { MikroORM } = require('@mikro-orm/postgresql');
const { DeliveryCipher } = require('../../dist/identity/infrastructure/delivery-cipher');
const { PostgresRegistrationRepository } = require('../../dist/identity/infrastructure/postgres-registration-repository');
const { PostgresIdentityRepository } = require('../../dist/identity/infrastructure/postgres-identity-repository');
const { RegistrationService } = require('../../dist/identity/application/registration-service');
const { EmailVerificationService } = require('../../dist/identity/application/email-verification-service');
const { SessionService } = require('../../dist/identity/application/session-service');
const { hashPassword } = require('../../dist/identity/infrastructure/password-hasher');
const { VerificationOutboxWorker } = require('../../dist/identity/infrastructure/verification-outbox-worker');

const url = process.env.TEST_DATABASE_URL;
test('registration, verification, session, and revocation work with postgres', { skip: !url }, async () => {
  const orm = await MikroORM.init({ clientUrl: url, entities: [], discovery: { warnWhenNoEntities: false } });
  const conn = orm.em.getConnection();
  const cipher = new DeliveryCipher(randomBytes(32));
  const email = `${randomUUID()}@example.com`;
  let payload; let outboxId;
  try {
    const registration = new RegistrationService(new PostgresRegistrationRepository(orm, cipher));
    await registration.register({ fullName: 'Integration User', email, password: 'a long enough password', confirmPassword: 'a long enough password', acceptTerms: true, acceptPrivacy: true });
    const rows = await conn.execute("select id, encrypted_payload from identity_delivery_outbox where sent_at is null order by created_at desc limit 1");
    outboxId = rows[0].id;
    payload = rows[0].encrypted_payload;
    const message = JSON.parse(cipher.decrypt(payload));
    assert.equal(message.email, email);
    let delivered;
    const worker = new VerificationOutboxWorker(orm, cipher, { sendVerification: async (to, link) => { delivered = { to, link }; } }, 'http://localhost:3000');
    assert.equal(await worker.processOne(), 'sent');
    assert.equal(delivered.to, email);
    assert.equal(new URL(delivered.link).searchParams.get('token'), message.token);
    const deliveredRows = await conn.execute('select encrypted_payload, sent_at from identity_delivery_outbox where id = ?', [outboxId]);
    assert.equal(deliveredRows[0].encrypted_payload, '');
    assert.ok(deliveredRows[0].sent_at);
    const repository = new PostgresIdentityRepository(orm);
    const verification = new EmailVerificationService(repository);
    assert.equal(await verification.verify(message.token), true);
    assert.equal(await verification.verify(message.token), false);
    const dummy = await hashPassword('another long enough password');
    const sessions = new SessionService(repository, dummy, 60000);
    const session = await sessions.login(email, 'a long enough password');
    assert.ok(session);
    assert.ok(await sessions.authenticate(session.token));
    await sessions.logout(session.token);
    assert.equal(await sessions.authenticate(session.token), null);
  } finally {
    if (outboxId) await conn.execute('delete from identity_delivery_outbox where id = ?', [outboxId]);
    await conn.execute('delete from identity_users where email = ?', [email]);
    await orm.close();
  }
});
