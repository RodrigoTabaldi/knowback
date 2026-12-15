import { Migration } from '@mikro-orm/migrations';

/** Invitations are single-use bearer secrets stored only as digests. */
export class Migration20261214000006 extends Migration {
  async up(): Promise<void> {
    this.addSql(`create table organization_invitations (
      organization_id uuid not null references organizations(id) on delete cascade,
      id uuid not null, token_digest char(64) not null unique,
      created_by uuid not null, expires_at timestamptz not null,
      consumed_at timestamptz, consumed_by uuid,
      primary key (organization_id, id),
      foreign key (organization_id, created_by) references organization_memberships (organization_id, user_id),
      foreign key (consumed_by) references identity_users(id)
    );`);
    this.addSql('alter table organization_invitations enable row level security;');
    this.addSql('alter table organization_invitations force row level security;');
    this.addSql(`create policy tenant_isolation on organization_invitations using (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid) with check (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);`);
    this.addSql(`create policy invitation_lookup on organization_invitations for select using (token_digest = nullif(current_setting('app.invitation_digest', true), ''));`);
  }

  async down(): Promise<void> { this.addSql('drop table organization_invitations;'); }
}
