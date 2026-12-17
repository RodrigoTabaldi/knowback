import { Migration } from '@mikro-orm/migrations';

const tenantTables = [
  'organization_memberships',
  'organization_departments',
  'organization_job_titles',
  'organization_member_titles',
  'organization_member_departments',
  'learning_paths',
  'learning_steps',
  'learning_step_completions',
  'continuity_interviews',
  'continuity_interview_answers',
  'continuity_interview_drafts',
  'organization_invitations',
  'knowledge_entries',
] as const;

/**
 * Performance and scalability optimizations:
 * - Tenant-scoped composite GIN index on stored tsvector for Portuguese FTS
 * - Cursor-aligned (organization_id, created_at desc, id desc) index for knowledge pagination
 * - Missing indexes for membership discovery and continuity interview filters
 * - Outbox lease column (locked_until) to avoid holding DB transactions during SMTP I/O
 * - InitPlan-wrapped current_setting() in RLS policies so PostgreSQL evaluates it once per query
 */
export class Migration20261217000010 extends Migration {
  async up(): Promise<void> {
    this.addSql('create extension if not exists btree_gin;');

    this.addSql(
      "alter table knowledge_entries add column if not exists search_vector tsvector generated always as (to_tsvector('portuguese', title || ' ' || body)) stored;",
    );
    this.addSql('drop index if exists knowledge_entries_search_idx;');
    this.addSql(
      "create index if not exists knowledge_entries_org_search_idx on knowledge_entries using gin (organization_id, search_vector) where status = 'published';",
    );

    this.addSql('drop index if exists knowledge_entries_org_created_idx;');
    this.addSql(
      'create index if not exists knowledge_entries_org_created_desc_idx on knowledge_entries (organization_id, created_at desc, id desc);',
    );

    this.addSql(
      "create index if not exists organization_memberships_user_active_idx on organization_memberships (user_id) where status = 'active';",
    );

    this.addSql(
      'create index if not exists continuity_interviews_org_subject_idx on continuity_interviews (organization_id, subject_user_id, created_at desc, id);',
    );
    this.addSql(
      'create index if not exists continuity_interviews_org_creator_idx on continuity_interviews (organization_id, created_by, created_at desc, id);',
    );
    this.addSql(
      'create index if not exists continuity_interview_answers_org_interview_created_idx on continuity_interview_answers (organization_id, interview_id, created_at, id);',
    );

    this.addSql('alter table identity_delivery_outbox add column if not exists locked_until timestamptz;');
    this.addSql('drop index if exists identity_delivery_outbox_pending_idx;');
    this.addSql(
      'create index if not exists identity_delivery_outbox_pending_idx on identity_delivery_outbox (next_attempt_at, created_at) where sent_at is null and attempts < 10;',
    );

    for (const table of tenantTables) {
      this.addSql(
        `alter policy tenant_isolation on ${table} using (organization_id = (select nullif(current_setting('app.organization_id', true), '')::uuid)) with check (organization_id = (select nullif(current_setting('app.organization_id', true), '')::uuid));`,
      );
    }
    this.addSql(
      "alter policy membership_self_discovery on organization_memberships using (user_id = (select nullif(current_setting('app.user_id', true), '')::uuid) and status = 'active');",
    );
    this.addSql(
      "alter policy invitation_lookup on organization_invitations using (token_digest = (select nullif(current_setting('app.invitation_digest', true), '')));",
    );
  }

  async down(): Promise<void> {
    this.addSql(
      "alter policy invitation_lookup on organization_invitations using (token_digest = nullif(current_setting('app.invitation_digest', true), ''));",
    );
    this.addSql(
      "alter policy membership_self_discovery on organization_memberships using (user_id = nullif(current_setting('app.user_id', true), '')::uuid and status = 'active');",
    );
    for (const table of tenantTables) {
      this.addSql(
        `alter policy tenant_isolation on ${table} using (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid) with check (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);`,
      );
    }

    this.addSql('drop index if exists identity_delivery_outbox_pending_idx;');
    this.addSql(
      'create index if not exists identity_delivery_outbox_pending_idx on identity_delivery_outbox (next_attempt_at) where sent_at is null;',
    );
    this.addSql('alter table identity_delivery_outbox drop column if exists locked_until;');

    this.addSql('drop index if exists continuity_interview_answers_org_interview_created_idx;');
    this.addSql('drop index if exists continuity_interviews_org_creator_idx;');
    this.addSql('drop index if exists continuity_interviews_org_subject_idx;');
    this.addSql('drop index if exists organization_memberships_user_active_idx;');

    this.addSql('drop index if exists knowledge_entries_org_created_desc_idx;');
    this.addSql(
      'create index if not exists knowledge_entries_org_created_idx on knowledge_entries (organization_id, created_at desc, id);',
    );

    this.addSql('drop index if exists knowledge_entries_org_search_idx;');
    this.addSql('alter table knowledge_entries drop column if exists search_vector;');
    this.addSql(
      "create index if not exists knowledge_entries_search_idx on knowledge_entries using gin (to_tsvector('portuguese', title || ' ' || body)) where status = 'published';",
    );
  }
}
