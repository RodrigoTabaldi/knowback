import { Body, Controller, Get, HttpException, Param, Post, Req, Res } from '@nestjs/common';
import { IdentityRuntime } from '../identity-runtime';
import { PostgresOrganizationCreator } from './infrastructure/postgres-organization-creator';
import { UniqueConstraintViolationException } from '@mikro-orm/core';
import { PostgresOrganizationList } from './infrastructure/postgres-organization-list';
import { PostgresInvitations } from './infrastructure/postgres-invitations';

interface RequestContext {
  readonly ip: string;
  readonly headers: Record<string, string | string[] | undefined>;
  readonly cookies: Record<string, string | undefined>;
}
interface ReplyContext { header(name: string, value: string): ReplyContext }

@Controller('organizations')
export class OrganizationsController {
  private readonly creator: PostgresOrganizationCreator;
  private readonly organizations: PostgresOrganizationList;
  private readonly invitations: PostgresInvitations;
  constructor(private readonly runtime: IdentityRuntime) { this.creator = new PostgresOrganizationCreator(runtime.orm); this.organizations = new PostgresOrganizationList(runtime.orm); this.invitations = new PostgresInvitations(runtime.orm); }

  private async actor(request: RequestContext, reply: ReplyContext): Promise<string> {
    reply.header('Cache-Control', 'no-store');
    if (request.headers.origin !== this.runtime.config.webOrigin) throw new HttpException('Forbidden', 403);
    const cookieName = this.runtime.config.secureCookie ? '__Host-kb_session' : 'kb_session';
    const session = await this.runtime.sessions.authenticate(request.cookies[cookieName] ?? '');
    if (!session) throw new HttpException('Unauthorized', 401);
    return session.userId;
  }

  @Post(':organizationId/invitations')
  async invite(@Param('organizationId') organizationId: string, @Req() request: RequestContext, @Res({ passthrough: true }) reply: ReplyContext) {
    const userId = await this.actor(request, reply);
    if (!await this.runtime.limiter.allow('invitation-create', userId, 20, 3600)) throw new HttpException('Too many requests', 429);
    try { return { token: await this.invitations.create(organizationId, userId) }; }
    catch (error) {
      if (error instanceof Error && error.message === 'Forbidden') throw new HttpException('Forbidden', 403);
      if (error instanceof Error && error.message === 'Invalid request') throw new HttpException('Invalid request', 400);
      throw error;
    }
  }

  @Post('invitations/accept')
  async acceptInvitation(@Req() request: RequestContext, @Res({ passthrough: true }) reply: ReplyContext, @Body() raw: unknown) {
    const userId = await this.actor(request, reply);
    if (!await this.runtime.limiter.allow('invitation-accept', userId, 20, 3600)) throw new HttpException('Too many requests', 429);
    if (!raw || typeof raw !== 'object' || !('token' in raw) || typeof raw.token !== 'string') throw new HttpException('Invalid invitation', 400);
    try { await this.invitations.accept(userId, raw.token); return { joined: true }; }
    catch (error) {
      if (error instanceof Error && error.message === 'Invalid invitation') throw new HttpException('Invalid invitation', 400);
      throw error;
    }
  }

  @Get()
  async list(@Req() request: RequestContext, @Res({ passthrough: true }) reply: ReplyContext) {
    reply.header('Cache-Control', 'no-store');
    const cookieName = this.runtime.config.secureCookie ? '__Host-kb_session' : 'kb_session';
    const session = await this.runtime.sessions.authenticate(request.cookies[cookieName] ?? '');
    if (!session) throw new HttpException('Unauthorized', 401);
    return this.organizations.list(session.userId);
  }

  @Post()
  async create(@Req() request: RequestContext, @Res({ passthrough: true }) reply: ReplyContext, @Body() raw: unknown): Promise<{ id: string }> {
    reply.header('Cache-Control', 'no-store');
    if (request.headers.origin !== this.runtime.config.webOrigin) throw new HttpException('Forbidden', 403);
    const cookieName = this.runtime.config.secureCookie ? '__Host-kb_session' : 'kb_session';
    const session = await this.runtime.sessions.authenticate(request.cookies[cookieName] ?? '');
    if (!session) throw new HttpException('Unauthorized', 401);
    if (!await this.runtime.limiter.allow('organization-create-user', session.userId, 10, 3600)) throw new HttpException('Too many requests', 429);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new HttpException('Invalid organization', 400);
    const body = raw as Record<string, unknown>;
    if (typeof body.name !== 'string' || typeof body.slug !== 'string' ||
        !body.name.trim() || body.name.trim().length > 200 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(body.slug) || body.slug.length > 80) {
      throw new HttpException('Invalid organization', 400);
    }
    try {
      const id = await this.creator.create(session.userId, body.name, body.slug);
      return { id };
    } catch (error) {
      if (error instanceof UniqueConstraintViolationException ||
          (error instanceof Error && 'code' in error && error.code === '23505')) throw new HttpException('Organization identifier unavailable', 409);
      throw error;
    }
  }
}
