import 'reflect-metadata';
import { MikroORM } from '@mikro-orm/postgresql';
import { Migrator } from '@mikro-orm/migrations';
import { Migration20261214000000 } from './migrations/Migration20261214000000';
import { Migration20261214000001 } from './migrations/Migration20261214000001';
import { Migration20261214000002 } from './migrations/Migration20261214000002';
import { Migration20261214000003 } from './migrations/Migration20261214000003';
import { Migration20261214000004 } from './migrations/Migration20261214000004';
import { Migration20261214000005 } from './migrations/Migration20261214000005';
import { Migration20261214000006 } from './migrations/Migration20261214000006';
import { Migration20261214000007 } from './migrations/Migration20261214000007';
import { Migration20261215000008 } from './migrations/Migration20261215000008';
import { Migration20261215000009 } from './migrations/Migration20261215000009';
import { Migration20261217000010 } from './migrations/Migration20261217000010';

async function migrate(): Promise<void> {
  const clientUrl = process.env.DATABASE_URL;
  if (!clientUrl) throw new Error('DATABASE_URL is required');
  const orm = await MikroORM.init({
    clientUrl,
    entities: [],
    discovery: { warnWhenNoEntities: false },
    extensions: [Migrator],
    migrations: { migrationsList: [{ name: 'Migration20261214000000', class: Migration20261214000000 }, { name: 'Migration20261214000001', class: Migration20261214000001 }, { name: 'Migration20261214000002', class: Migration20261214000002 }, { name: 'Migration20261214000003', class: Migration20261214000003 }, { name: 'Migration20261214000004', class: Migration20261214000004 }, { name: 'Migration20261214000005', class: Migration20261214000005 }, { name: 'Migration20261214000006', class: Migration20261214000006 }, { name: 'Migration20261214000007', class: Migration20261214000007 }, { name: 'Migration20261215000008', class: Migration20261215000008 }, { name: 'Migration20261215000009', class: Migration20261215000009 }, { name: 'Migration20261217000010', class: Migration20261217000010 }] },
  });
  try { await orm.migrator.up(); } finally { await orm.close(); }
}

void migrate().catch((error: unknown) => { console.error(error instanceof Error ? error.message : 'Migration failed'); process.exitCode = 1; });

