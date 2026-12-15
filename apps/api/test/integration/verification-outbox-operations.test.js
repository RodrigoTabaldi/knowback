require('reflect-metadata');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { MikroORM } = require('@mikro-orm/postgresql');
const { VerificationOutboxOperations } = require('../../dist/identity/infrastructure/verification-outbox-operations');
const url = process.env.TEST_DATABASE_URL;

test('operator can retry exhausted, unexpired delivery without exposing its payload', { skip: !url }, async () => {
  const orm = await MikroORM.init({ clientUrl: url, entities: [], discovery: { warnWhenNoEntities: false } });
  const conn = orm.em.getConnection(), current = randomUUID(), expired = randomUUID(), sent = randomUUID();
  const operations = new VerificationOutboxOperations(orm);
  try {
    const before = await operations.status();
    await conn.execute("insert into identity_delivery_outbox (id,kind,encrypted_payload,attempts,created_at,sent_at) values (?, 'verify_email', 'private-payload', 10, now(), null), (?, 'verify_email', 'old-payload', 10, now() - interval '25 hours', null), (?, 'verify_email', '', 0, now(), now())", [current, expired, sent]);
    const status = await operations.status();
    assert.equal(status.exhausted, before.exhausted + 2); assert.equal(status.sent, before.sent + 1);
    const list = await operations.exhausted(), entry = list.find(row => row.id === current);
    assert.ok(entry); assert.equal('encrypted_payload' in entry, false);
    assert.equal(await operations.retry(expired), false); assert.equal(await operations.retry(sent), false);
    assert.equal(await operations.retry(current), true); assert.equal(await operations.retry(current), false);
    const row = await conn.execute('select attempts from identity_delivery_outbox where id = ?', [current]);
    assert.equal(row[0].attempts, 0);
    await assert.rejects(() => operations.retry('invalid'));
  } finally {
    await conn.execute('delete from identity_delivery_outbox where id in (?, ?, ?)', [current, expired, sent]);
    await orm.close();
  }
});
