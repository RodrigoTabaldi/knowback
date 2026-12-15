import { Body, Controller, Get, HttpException, Inject, Param, Post, Query, Req, Res } from '@nestjs/common';
import { IdentityRuntime } from './identity-runtime';
import { KNOWLEDGE_REPOSITORY, type KnowledgeRepository } from './knowledge/application/knowledge-repository';

interface RequestContext { readonly headers: Record<string, string | string[] | undefined>; readonly cookies: Record<string, string | undefined> }
interface ReplyContext { header(name: string, value: string): ReplyContext }

@Controller('organizations/:organizationId/knowledge')
export class KnowledgeController {
  constructor(private readonly runtime: IdentityRuntime, @Inject(KNOWLEDGE_REPOSITORY) private readonly knowledge: KnowledgeRepository) {}

  private async actor(request: RequestContext, reply: ReplyContext, write = false): Promise<string> {
    reply.header('Cache-Control', 'no-store');
    if (write && request.headers.origin !== this.runtime.config.webOrigin) throw new HttpException('Forbidden', 403);
    const name = this.runtime.config.secureCookie ? '__Host-kb_session' : 'kb_session';
    const session = await this.runtime.sessions.authenticate(request.cookies[name] ?? '');
    if (!session) throw new HttpException('Unauthorized', 401);
    return session.userId;
  }
  private body(input: unknown): Record<string, unknown> {
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new HttpException('Invalid request', 400);
    return input as Record<string, unknown>;
  }
  private async translate<T>(fn: () => Promise<T>): Promise<T> {
    try { return await fn(); } catch (error) {
      if (error instanceof Error && error.message === 'Forbidden') throw new HttpException('Forbidden', 403);
      if (error instanceof Error && error.message === 'Invalid request') throw new HttpException('Invalid request', 400);
      throw error;
    }
  }
  @Get()
  async list(@Param('organizationId') org: string, @Query('q') query: unknown, @Query('page') page: unknown, @Req() req: RequestContext, @Res({ passthrough: true }) reply: ReplyContext) {
    const user = await this.actor(req, reply);
    if ((query !== undefined && typeof query !== 'string') || (page !== undefined && (typeof page !== 'string' || !/^(0|[1-9][0-9]{0,4})$/.test(page)))) throw new HttpException('Invalid request', 400);
    return this.translate(() => this.knowledge.list(org, user, (query as string | undefined) ?? '', page === undefined ? 0 : Number(page)));
  }
  @Post()
  async create(@Param('organizationId') org: string, @Req() req: RequestContext, @Res({ passthrough: true }) reply: ReplyContext, @Body() input: unknown) {
    const user = await this.actor(req, reply, true), body = this.body(input);
    if (typeof body.title !== 'string' || typeof body.body !== 'string') throw new HttpException('Invalid request', 400);
    return { id: await this.translate(() => this.knowledge.create(org, user, body.title as string, body.body as string)) };
  }
  @Post(':id/status')
  async transition(@Param('organizationId') org: string, @Param('id') id: string, @Req() req: RequestContext, @Res({ passthrough: true }) reply: ReplyContext, @Body() input: unknown) {
    const user = await this.actor(req, reply, true), body = this.body(input);
    if (typeof body.status !== 'string') throw new HttpException('Invalid request', 400);
    await this.translate(() => this.knowledge.transition(org, user, id, body.status as string));
    return { status: body.status };
  }
}
