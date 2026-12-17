import { DynamicModule, Module } from '@nestjs/common';
import { IdentityRuntime } from './identity-runtime';
import { IdentityController } from './identity-controller';
import { LearningContinuityController } from './learning-continuity-controller';
import { OrganizationsController } from './organizations/organizations-controller';
import { KnowledgeController } from './knowledge-controller';
import { KNOWLEDGE_REPOSITORY } from './knowledge/application/knowledge-repository';
import { PostgresKnowledge } from './knowledge/infrastructure/postgres-knowledge';

@Module({})
export class FeatureModule {
  static register(runtime: IdentityRuntime): DynamicModule {
    return { module: FeatureModule, controllers: [IdentityController, LearningContinuityController, OrganizationsController, KnowledgeController], providers: [{ provide: IdentityRuntime, useValue: runtime }, { provide: KNOWLEDGE_REPOSITORY, useFactory: (identity: IdentityRuntime) => new PostgresKnowledge(identity.orm, identity.readOrm ?? identity.orm), inject: [IdentityRuntime] }] };
  }
}
