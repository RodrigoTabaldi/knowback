import { Migration } from '@mikro-orm/migrations';

/** Tenant-local keys prevent relationships across organizations. */
export class Migration20261214000004 extends Migration {
  async up(): Promise<void> {
    this.addSql(`create table learning_paths (
      organization_id uuid not null, id uuid not null, title text not null check (length(trim(title)) between 1 and 200),
      department_id uuid, job_title_id uuid, status text not null check (status in ('draft', 'pending_review', 'published', 'archived')),
      created_by uuid not null, created_at timestamptz not null default now(),
      primary key (organization_id, id),
      foreign key (organization_id, created_by) references organization_memberships (organization_id, user_id),
      foreign key (organization_id, department_id) references organization_departments (organization_id, id),
      foreign key (organization_id, job_title_id) references organization_job_titles (organization_id, id),
      check (department_id is not null or job_title_id is not null)
    );`);
    this.addSql(`create table learning_steps (
      organization_id uuid not null, path_id uuid not null, id uuid not null,
      title text not null check (length(trim(title)) between 1 and 200), content text not null,
      required boolean not null default false, position integer not null check (position >= 0),
      primary key (organization_id, path_id, id), unique (organization_id, path_id, position),
      foreign key (organization_id, path_id) references learning_paths (organization_id, id) on delete cascade
    );`);
    this.addSql(`create table learning_step_completions (
      organization_id uuid not null, path_id uuid not null, step_id uuid not null, user_id uuid not null,
      completed_at timestamptz not null default now(), primary key (organization_id, path_id, step_id, user_id),
      foreign key (organization_id, path_id, step_id) references learning_steps (organization_id, path_id, id) on delete cascade,
      foreign key (organization_id, user_id) references organization_memberships (organization_id, user_id) on delete cascade
    );`);
    this.addSql(`create table continuity_interviews (
      organization_id uuid not null, id uuid not null, subject_user_id uuid not null, created_by uuid not null,
      reason text not null check (reason in ('departure', 'role_change', 'vacation', 'leave', 'transfer', 'replacement', 'project_end')),
      status text not null check (status in ('draft', 'in_progress', 'completed', 'cancelled')),
      created_at timestamptz not null default now(), primary key (organization_id, id),
      foreign key (organization_id, subject_user_id) references organization_memberships (organization_id, user_id),
      foreign key (organization_id, created_by) references organization_memberships (organization_id, user_id)
    );`);
    this.addSql(`create table continuity_interview_answers (
      organization_id uuid not null, interview_id uuid not null, id uuid not null,
      question text not null, answer text not null, created_at timestamptz not null default now(),
      primary key (organization_id, interview_id, id),
      foreign key (organization_id, interview_id) references continuity_interviews (organization_id, id) on delete cascade
    );`);
    this.addSql(`create table continuity_interview_drafts (
      organization_id uuid not null, interview_id uuid not null, id uuid not null,
      body text not null, status text not null default 'draft' check (status = 'draft'),
      created_at timestamptz not null default now(), primary key (organization_id, interview_id, id),
      foreign key (organization_id, interview_id) references continuity_interviews (organization_id, id) on delete cascade
    );`);
    for (const table of ['learning_paths', 'learning_steps', 'learning_step_completions', 'continuity_interviews', 'continuity_interview_answers', 'continuity_interview_drafts']) {
      this.addSql(`alter table ${table} enable row level security;`);
      this.addSql(`alter table ${table} force row level security;`);
      this.addSql(`create policy tenant_isolation on ${table} using (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid) with check (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);`);
    }
  }

  async down(): Promise<void> {
    for (const table of ['continuity_interview_drafts', 'continuity_interview_answers', 'continuity_interviews', 'learning_step_completions', 'learning_steps', 'learning_paths']) {
      this.addSql(`drop table ${table};`);
    }
  }
}
