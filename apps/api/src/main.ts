import 'reflect-metadata';
import cookie from '@fastify/cookie';
import { IdentityRuntime } from './identity-runtime';
import { FeatureModule } from './feature-module';
import { identityConfig } from './feature-config';
import { Controller, Get, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

@Controller('health')
class HealthController { @Get() health() { return { status: 'ok' }; } }
@Module({ controllers: [HealthController] })
class AppModule {}
async function bootstrap() {
  const port = Number(process.env.PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT');
  const configIdentity = identityConfig(process.env);
  const runtime = configIdentity ? await IdentityRuntime.create(configIdentity) : null;
  @Module({ imports: runtime ? [FeatureModule.register(runtime)] : [AppModule], controllers: runtime ? [HealthController] : [] })
  class RuntimeModule {}
  const app = await NestFactory.create<NestFastifyApplication>(RuntimeModule, new FastifyAdapter({ logger: true }));
  if (runtime) {
    await app.register(cookie);
    app.enableShutdownHooks();
    app.getHttpAdapter().getInstance().addHook('onClose', async () => { await runtime.orm.close(); });
  }
  const config = new DocumentBuilder().setTitle('KnowBack API').setVersion('0.1.0').build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));
  await app.listen(port, '0.0.0.0');
}
void bootstrap();
