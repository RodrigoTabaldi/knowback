import { Migration } from '@mikro-orm/migrations';

export class Migration20261215000009 extends Migration {
  async up(): Promise<void> {
    this.addSql('alter table identity_delivery_outbox drop constraint if exists identity_delivery_outbox_kind_check;');
    this.addSql("alter table identity_delivery_outbox add constraint identity_delivery_outbox_kind_check check (kind in ('verify_email', 'reset_password'));");

    this.addSql(`create table if not exists organization_member_departments (
      organization_id uuid not null,
      user_id uuid not null,
      department_id uuid not null,
      primary key (organization_id, user_id, department_id),
      foreign key (organization_id, user_id) references organization_memberships (organization_id, user_id) on delete cascade,
      foreign key (organization_id, department_id) references organization_departments (organization_id, id) on delete cascade
    );`);
    this.addSql('alter table organization_member_departments enable row level security;');
    this.addSql('alter table organization_member_departments force row level security;');
    this.addSql("create policy tenant_isolation on organization_member_departments using (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid) with check (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);");

    this.addSql("alter table knowledge_entries add column if not exists visibility text not null default 'organization' check (visibility in ('organization', 'department', 'job_title', 'private'));");
    this.addSql('alter table knowledge_entries add column if not exists department_id uuid;');
    this.addSql('alter table knowledge_entries add column if not exists job_title_id uuid;');
    this.addSql('alter table knowledge_entries add column if not exists version integer not null default 1 check (version >= 1);');
    this.addSql('alter table knowledge_entries add column if not exists updated_at timestamptz not null default now();');
    this.addSql('alter table knowledge_entries add constraint knowledge_entries_department_fk foreign key (organization_id, department_id) references organization_departments (organization_id, id) on delete set null;');
    this.addSql('alter table knowledge_entries add constraint knowledge_entries_job_title_fk foreign key (organization_id, job_title_id) references organization_job_titles (organization_id, id) on delete set null;');
  }

  async down(): Promise<void> {
    this.addSql('alter table knowledge_entries drop constraint if exists knowledge_entries_job_title_fk;');
    this.addSql('alter table knowledge_entries drop constraint if exists knowledge_entries_department_fk;');
    this.addSql('alter table knowledge_entries drop column if exists updated_at;');
    this.addSql('alter table knowledge_entries drop column if exists version;');
    this.addSql('alter table knowledge_entries drop column if exists job_title_id;');
    this.addSql('alter table knowledge_entries drop column if exists department_id;');
    this.addSql('alter table knowledge_entries drop column if exists visibility;');
    this.addSql('drop table if exists organization_member_departments;');
    this.addSql('alter table identity_delivery_outbox drop constraint if exists identity_delivery_outbox_kind_check;');
    this.addSql("alter table identity_delivery_outbox add constraint identity_delivery_outbox_kind_check check (kind = 'verify_email');");
  }
}
