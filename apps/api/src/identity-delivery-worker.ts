import 'reflect-metadata';
import { MikroORM } from '@mikro-orm/postgresql';
import { DeliveryCipher } from './identity/infrastructure/delivery-cipher';
import { VerificationOutboxWorker } from './identity/infrastructure/verification-outbox-worker';
import { SmtpVerificationMailer } from './identity/infrastructure/smtp-verification-mailer';

async function main(): Promise<void> {
  const { DATABASE_URL: databaseUrl, WEB_ORIGIN: origin, IDENTITY_DELIVERY_KEY_BASE64: encoded, SMTP_URL: smtpUrl, EMAIL_FROM: from } = process.env;
  if (!databaseUrl || !origin || !encoded || !smtpUrl || !from || !/^[A-Za-z0-9+/]{43}=$/.test(encoded)) throw new Error('Delivery configuration is incomplete');
  const cipher = new DeliveryCipher(Buffer.from(encoded, 'base64'));
  const mailer = new SmtpVerificationMailer(smtpUrl, from);
  const orm = new MikroORM({
    clientUrl: databaseUrl,
    entities: [],
    discovery: { warnWhenNoEntities: false },
    pool: { min: 0, max: 2, idleTimeoutMillis: 30000 },
    driverOptions: {
      connectionTimeoutMillis: 5000,
      statement_timeout: 15000,
      idle_in_transaction_session_timeout: 10000,
    },
  });
  let stopping = false;
  const stop = () => { stopping = true; };
  process.once('SIGTERM', stop); process.once('SIGINT', stop);
  try {
    await orm.connect();
    const worker = new VerificationOutboxWorker(orm, cipher, mailer, origin);
    while (!stopping) {
      const result = await worker.processOne();
      if (result !== 'sent') await new Promise<void>(resolve => setTimeout(resolve, 2000));
    }
  } finally {
    mailer.close();
    await orm.close();
    process.removeListener('SIGTERM', stop); process.removeListener('SIGINT', stop);
  }
}

void main().catch(() => { console.error('Identity delivery worker failed'); process.exitCode = 1; });
