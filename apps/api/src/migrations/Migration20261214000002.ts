import { Migration } from '@mikro-orm/migrations';

export class Migration20261214000002 extends Migration {
  async up(): Promise<void> {
    this.addSql(`create table identity_rate_limits (
      key_digest char(64) primary key,
      attempts integer not null check (attempts > 0),
      expires_at timestamptz not null
    );`);
    this.addSql('create index identity_rate_limits_expiry_idx on identity_rate_limits(expires_at);');
  }
  async down(): Promise<void> { this.addSql('drop table identity_rate_limits;'); }
}
