import { DynamicModule, Module } from '@nestjs/common';
import { IdentityRuntime } from './identity-runtime';
import { IdentityController } from './identity-controller';
import { LearningContinuityController } from './learning-continuity-controller';
import { OrganizationsController } from './organizations/organizations-controller';

@Module({})
export class FeatureModule {
  static register(runtime: IdentityRuntime): DynamicModule {
    return { module: FeatureModule, controllers: [IdentityController, LearningContinuityController, OrganizationsController], providers: [{ provide: IdentityRuntime, useValue: runtime }] };
  }
}
