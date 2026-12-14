import { Migration } from '@mikro-orm/migrations';

/** Tenant-scoped relations use composite foreign keys to prohibit cross-tenant links. */
export class Migration20261214000001 extends Migration {
  async up(): Promise<void> {
    this.addSql(`create table organizations (
      id uuid primary key, name text not null check (length(trim(name)) > 0),
      slug text not null unique, created_at timestamptz not null default now()
    );`);
    this.addSql(`create table organization_memberships (
      organization_id uuid not null references organizations(id) on delete cascade,
      user_id uuid not null references identity_users(id) on delete cascade,
      role text not null check (role in ('owner','admin','manager','reviewer','contributor','member','viewer')),
      status text not null check (status in ('active','suspended')),
      primary key (organization_id, user_id)
    );`);
    this.addSql(`create table organization_departments (
      organization_id uuid not null references organizations(id) on delete cascade,
      id uuid not null, name text not null check (length(trim(name)) > 0),
      primary key (organization_id, id), unique (organization_id, name)
    );`);
    this.addSql(`create table organization_job_titles (
      organization_id uuid not null references organizations(id) on delete cascade,
      id uuid not null, name text not null check (length(trim(name)) > 0), description text not null default '',
      primary key (organization_id, id), unique (organization_id, name)
    );`);
    this.addSql(`create table organization_member_titles (
      organization_id uuid not null, user_id uuid not null, job_title_id uuid not null,
      primary key (organization_id, user_id, job_title_id),
      foreign key (organization_id, user_id) references organization_memberships (organization_id, user_id) on delete cascade,
      foreign key (organization_id, job_title_id) references organization_job_titles (organization_id, id) on delete cascade
    );`);
    for (const table of ['organization_memberships', 'organization_departments', 'organization_job_titles', 'organization_member_titles']) {
      this.addSql(`alter table ${table} enable row level security;`);
      this.addSql(`alter table ${table} force row level security;`);
      this.addSql(`create policy tenant_isolation on ${table} using (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid) with check (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);`);
    }
  }
  async down(): Promise<void> {
    this.addSql('drop table organization_member_titles;');
    this.addSql('drop table organization_job_titles;');
    this.addSql('drop table organization_departments;');
    this.addSql('drop table organization_memberships;');
    this.addSql('drop table organizations;');
  }
}
