import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import cookie from '@fastify/cookie';
import { IdentityRuntime } from './identity-runtime';
import { FeatureModule } from './feature-module';
import { identityConfig, parseTrustProxy } from './feature-config';
import { Module } from '@nestjs/common';
import { HealthController, ReadinessCheck, RequestMetrics } from './health';
import { applyApiSecurityHeaders } from './security-headers';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

function loadLocalEnv(): void {
  if (typeof process.loadEnvFile !== 'function') return;
  for (const candidate of [resolve(process.cwd(), '.env'), resolve(__dirname, '../../../.env')]) {
    if (existsSync(candidate)) {
      process.loadEnvFile(candidate);
      break;
    }
  }
}

async function bootstrap() {
  loadLocalEnv();
  const port = Number(process.env.PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT');
  const configIdentity = identityConfig(process.env);
  const runtime = configIdentity ? await IdentityRuntime.create(configIdentity) : null;
  let pgPool: { totalCount: number; idleCount: number; waitingCount: number } | null = null;
  let pgReadPool: { totalCount: number; idleCount: number; waitingCount: number } | null = null;
  if (runtime) {
    try {
      const conn = runtime.orm.em.getConnection() as unknown as { getNativeClient?: () => Promise<{ totalCount: number; idleCount: number; waitingCount: number }> };
      pgPool = (await conn.getNativeClient?.()) ?? null;
    } catch {
      pgPool = null;
    }
    if (runtime.readOrm !== runtime.orm) {
      try {
        const readConn = runtime.readOrm.em.getConnection() as unknown as { getNativeClient?: () => Promise<{ totalCount: number; idleCount: number; waitingCount: number }> };
        pgReadPool = (await readConn.getNativeClient?.()) ?? null;
      } catch {
        pgReadPool = null;
      }
    }
  }
  const metrics = new RequestMetrics(
    512,
    runtime && pgPool ? () => ({
      total: pgPool.totalCount,
      idle: pgPool.idleCount,
      waiting: pgPool.waitingCount,
      max: runtime.config.poolMax,
    }) : null,
    runtime && pgReadPool ? () => ({
      total: pgReadPool.totalCount,
      idle: pgReadPool.idleCount,
      waiting: pgReadPool.waitingCount,
      max: runtime.config.readPoolMax ?? runtime.config.poolMax,
    }) : null,
  );

  @Module({
    imports: runtime ? [FeatureModule.register(runtime)] : [],
    controllers: [HealthController],
    providers: [
      { provide: ReadinessCheck, useValue: new ReadinessCheck(runtime ? async () => { await runtime.orm.em.getConnection().execute('select 1'); } : null) },
      { provide: RequestMetrics, useValue: metrics },
    ],
  })
  class RuntimeModule {}

  const app = await NestFactory.create<NestFastifyApplication>(
    RuntimeModule,
    new FastifyAdapter({
      logger: true,
      trustProxy: parseTrustProxy(process.env.TRUST_PROXY),
      keepAliveTimeout: 65_000,
      connectionTimeout: 10_000,
      requestTimeout: 60_000,
      bodyLimit: 1_048_576,
    }),
  );
  const fastify = app.getHttpAdapter().getInstance();
  fastify.server.headersTimeout = 66_000;

  const startTimes = new WeakMap<object, bigint>();

  fastify.addHook('onRequest', async (request, reply) => {
    const rawId = request.headers['x-request-id'];
    const incoming = typeof rawId === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(rawId) ? rawId : randomUUID();
    reply.header('x-request-id', incoming);
    startTimes.set(request, process.hrtime.bigint());
  });

  fastify.addHook('onResponse', async (request, reply) => {
    const start = startTimes.get(request);
    const durationMs = start ? Number(process.hrtime.bigint() - start) / 1e6 : 0;
    metrics.record(durationMs, reply.statusCode);
  });

  fastify.addHook('onSend', async (_request: unknown, reply: { header(name: string, value: string): unknown }, payload: unknown) => {
    applyApiSecurityHeaders(reply);
    return payload;
  });

  app.enableShutdownHooks();
  if (runtime) {
    await app.register(cookie);
    fastify.addHook('onClose', async () => { await runtime.close(); });
  }
  if (process.env.NODE_ENV !== 'production' || process.env.SWAGGER_ENABLED === 'true') {
    const config = new DocumentBuilder().setTitle('KnowBack API').setVersion('0.1.0').build();
    SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));
  }
  await app.listen(port, '0.0.0.0');
}
void bootstrap();
