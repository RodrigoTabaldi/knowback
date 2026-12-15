import { DynamicModule, Module } from '@nestjs/common';
import { IdentityRuntime } from './identity-runtime';
import { IdentityController } from './identity-controller';
import { LearningContinuityController } from './learning-continuity-controller';

@Module({})
export class FeatureModule {
  static register(runtime: IdentityRuntime): DynamicModule {
    return { module: FeatureModule, controllers: [IdentityController, LearningContinuityController], providers: [{ provide: IdentityRuntime, useValue: runtime }] };
  }
}
