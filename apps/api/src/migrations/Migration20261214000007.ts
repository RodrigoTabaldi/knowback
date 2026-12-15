import { Migration } from '@mikro-orm/migrations';

export class Migration20261214000007 extends Migration {
  async up(): Promise<void> {
    this.addSql(`create table knowledge_entries (
      organization_id uuid not null, id uuid not null, author_id uuid not null,
      title text not null check (length(trim(title)) between 1 and 200),
      body text not null check (length(trim(body)) between 1 and 20000),
      status text not null check (status in ('draft','pending_review','approved','published')),
      reviewed_by uuid, reviewed_at timestamptz, published_at timestamptz,
      created_at timestamptz not null default now(), primary key (organization_id, id),
      foreign key (organization_id, author_id) references organization_memberships (organization_id, user_id),
      foreign key (organization_id, reviewed_by) references organization_memberships (organization_id, user_id)
    );`);
    this.addSql("create index knowledge_entries_search_idx on knowledge_entries using gin (to_tsvector('portuguese', title || ' ' || body)) where status = 'published';");
    this.addSql('alter table knowledge_entries enable row level security;');
    this.addSql('alter table knowledge_entries force row level security;');
    this.addSql("create policy tenant_isolation on knowledge_entries using (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid) with check (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);");
  }
  async down(): Promise<void> { this.addSql('drop table knowledge_entries;'); }
}
