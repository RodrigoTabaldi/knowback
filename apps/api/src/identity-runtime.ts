import { MikroORM } from '@mikro-orm/postgresql';
import { hashPassword } from './identity/infrastructure/password-hasher';
import { DeliveryCipher } from './identity/infrastructure/delivery-cipher';
import { PostgresRegistrationRepository } from './identity/infrastructure/postgres-registration-repository';
import { PostgresIdentityRepository } from './identity/infrastructure/postgres-identity-repository';
import { PostgresRateLimiter } from './identity/infrastructure/postgres-rate-limiter';
import { RegistrationService } from './identity/application/registration-service';
import { SessionService } from './identity/application/session-service';
import { EmailVerificationService } from './identity/application/email-verification-service';
import { PasswordResetService } from './identity/application/password-reset-service';
import { PostgresPasswordResetRepository } from './identity/infrastructure/postgres-password-reset-repository';

export interface IdentityConfig {
  readonly databaseUrl: string;
  readonly databaseReadUrl?: string;
  readonly webOrigin: string;
  readonly deliveryKey: Buffer;
  readonly rateLimitKey: Buffer;
  readonly secureCookie: boolean;
  readonly poolMax: number;
  readonly readPoolMax?: number;
}

export class IdentityRuntime {
  private constructor(
    readonly orm: MikroORM,
    readonly readOrm: MikroORM,
    readonly config: IdentityConfig,
    readonly registration: RegistrationService,
    readonly sessions: SessionService,
    readonly verification: EmailVerificationService,
    readonly limiter: PostgresRateLimiter,
    readonly passwordReset: PasswordResetService,
  ) {}

  async close(): Promise<void> {
    if (this.readOrm !== this.orm) {
      await this.readOrm.close();
    }
    await this.orm.close();
  }

  static async create(config: IdentityConfig): Promise<IdentityRuntime> {
    const origin = new URL(config.webOrigin);
    if (origin.origin !== config.webOrigin || (origin.protocol !== 'https:' && !(origin.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(origin.hostname)))) throw new Error('Invalid WEB_ORIGIN');
    if (!config.secureCookie && origin.protocol !== 'http:') throw new Error('Secure cookies are required for HTTPS');
    const cipher = new DeliveryCipher(config.deliveryKey);
    if (config.rateLimitKey.length < 32) throw new Error('Invalid rate limit key');
    const orm = new MikroORM({
      clientUrl: config.databaseUrl,
      entities: [],
      discovery: { warnWhenNoEntities: false },
      pool: { min: 0, max: config.poolMax, idleTimeoutMillis: 30000 },
      driverOptions: {
        connectionTimeoutMillis: 5000,
        statement_timeout: 15000,
        idle_in_transaction_session_timeout: 10000,
      },
    });
    await orm.connect();
    let readOrm: MikroORM = orm;
    try {
      if (config.databaseReadUrl) {
        readOrm = new MikroORM({
          clientUrl: config.databaseReadUrl,
          entities: [],
          discovery: { warnWhenNoEntities: false },
          pool: { min: 0, max: config.readPoolMax ?? config.poolMax, idleTimeoutMillis: 30000 },
          driverOptions: {
            connectionTimeoutMillis: 5000,
            statement_timeout: 15000,
            idle_in_transaction_session_timeout: 10000,
          },
        });
        await readOrm.connect();
      }
      const repository = new PostgresIdentityRepository(orm);
      const dummyHash = await hashPassword(randomDummyPassword());
      return new IdentityRuntime(orm, readOrm, config,
        new RegistrationService(new PostgresRegistrationRepository(orm, cipher)),
        new SessionService(repository, dummyHash, 7 * 24 * 60 * 60 * 1000),
        new EmailVerificationService(repository), new PostgresRateLimiter(orm, config.rateLimitKey),
        new PasswordResetService(new PostgresPasswordResetRepository(orm, cipher)));
    } catch (error) {
      if (readOrm !== orm) await readOrm.close().catch(() => undefined);
      await orm.close();
      throw error;
    }
  }
}

function randomDummyPassword(): string {
  return require('node:crypto').randomBytes(32).toString('base64url');
}
