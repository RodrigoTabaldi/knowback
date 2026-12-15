import 'reflect-metadata';
import { MikroORM } from '@mikro-orm/postgresql';
import { VerificationOutboxOperations } from './identity/infrastructure/verification-outbox-operations';

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL, [action, id, ...extra] = process.argv.slice(2);
  if (!databaseUrl || extra.length || !['status', 'list', 'retry'].includes(action) || (action !== 'retry' && id) || (action === 'retry' && !id)) throw new Error('Invalid arguments');
  const orm = new MikroORM({ clientUrl: databaseUrl, entities: [], discovery: { warnWhenNoEntities: false } });
  try {
    await orm.connect();
    const operations = new VerificationOutboxOperations(orm);
    if (action === 'status') console.log(JSON.stringify(await operations.status()));
    else if (action === 'list') console.log(JSON.stringify(await operations.exhausted()));
    else {
      if (!await operations.retry(id)) throw new Error('Item unavailable for retry');
      console.log('Item queued for retry');
    }
  } finally { await orm.close(); }
}
void main().catch(error => { console.error(error instanceof Error && ['Invalid outbox ID', 'Item unavailable for retry'].includes(error.message) ? error.message : 'Outbox operation failed'); process.exitCode = 1; });
