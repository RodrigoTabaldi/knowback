import { Migration } from '@mikro-orm/migrations';

/** Allows an authenticated user to discover only their own active memberships. */
export class Migration20261214000005 extends Migration {
  async up(): Promise<void> {
    this.addSql(`create policy membership_self_discovery on organization_memberships for select
      using (user_id = nullif(current_setting('app.user_id', true), '')::uuid and status = 'active');`);
  }

  async down(): Promise<void> {
    this.addSql('drop policy membership_self_discovery on organization_memberships;');
  }
}
