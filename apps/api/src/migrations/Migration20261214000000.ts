import { Migration } from '@mikro-orm/migrations';

/** Global identities; organization memberships are introduced separately. */
export class Migration20261214000000 extends Migration {
  async up(): Promise<void> {
    this.addSql(`create table identity_users (
      id uuid primary key,
      email text not null,
      full_name text not null,
      password_hash text,
      email_verified_at timestamptz,
      terms_accepted_at timestamptz not null,
      privacy_accepted_at timestamptz not null,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(),
      constraint identity_users_email_nonempty check (length(trim(email)) > 0),
      constraint identity_users_name_nonempty check (length(trim(full_name)) > 0)
    );`);
    this.addSql('create unique index identity_users_email_unique on identity_users (lower(email));');
    this.addSql(`create table identity_sessions (
      id uuid primary key,
      user_id uuid not null references identity_users(id) on delete cascade,
      token_digest char(64) not null unique,
      created_at timestamptz not null default now(),
      expires_at timestamptz not null,
      revoked_at timestamptz,
      constraint identity_session_expiration check (expires_at > created_at)
    );`);
    this.addSql('create index identity_sessions_user_id_idx on identity_sessions(user_id);');
    this.addSql(`create table identity_challenges (
      id uuid primary key,
      user_id uuid not null references identity_users(id) on delete cascade,
      purpose text not null check (purpose in ('verify_email', 'reset_password')),
      token_digest char(64) not null unique,
      created_at timestamptz not null default now(),
      expires_at timestamptz not null,
      consumed_at timestamptz,
      constraint identity_challenge_expiration check (expires_at > created_at)
    );`);
    this.addSql('create index identity_challenges_user_id_idx on identity_challenges(user_id);');
    this.addSql(`create table identity_delivery_outbox (
      id uuid primary key, kind text not null check (kind = 'verify_email'),
      encrypted_payload text not null, created_at timestamptz not null default now(),
      sent_at timestamptz, attempts integer not null default 0 check (attempts >= 0)
    );`);
  }

  async down(): Promise<void> {
    this.addSql('drop table identity_delivery_outbox;');
    this.addSql('drop table identity_challenges;');
    this.addSql('drop table identity_sessions;');
    this.addSql('drop table identity_users;');
  }
}
