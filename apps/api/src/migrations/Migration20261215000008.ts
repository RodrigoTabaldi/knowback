import { Migration } from '@mikro-orm/migrations';

export class Migration20261215000008 extends Migration {
  async up(): Promise<void> {
    this.addSql('create index if not exists knowledge_entries_org_created_idx on knowledge_entries (organization_id, created_at desc, id);');
    this.addSql('create index if not exists learning_paths_org_created_idx on learning_paths (organization_id, created_at desc, id);');
    this.addSql('create index if not exists continuity_interviews_org_created_idx on continuity_interviews (organization_id, created_at desc, id);');
  }

  async down(): Promise<void> {
    this.addSql('drop index if exists continuity_interviews_org_created_idx;');
    this.addSql('drop index if exists learning_paths_org_created_idx;');
    this.addSql('drop index if exists knowledge_entries_org_created_idx;');
  }
}
