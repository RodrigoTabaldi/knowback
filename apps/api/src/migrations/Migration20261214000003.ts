import { Migration } from '@mikro-orm/migrations';

export class Migration20261214000003 extends Migration {
  async up(): Promise<void> {
    this.addSql('alter table identity_delivery_outbox add column next_attempt_at timestamptz not null default now();');
    this.addSql('create index identity_delivery_outbox_pending_idx on identity_delivery_outbox (next_attempt_at) where sent_at is null;');
  }
  async down(): Promise<void> {
    this.addSql('drop index identity_delivery_outbox_pending_idx;');
    this.addSql('alter table identity_delivery_outbox drop column next_attempt_at;');
  }
}
