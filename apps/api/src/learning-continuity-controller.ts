import { Body, Controller, Get, HttpException, Param, Post, Req, Res } from '@nestjs/common';
import { IdentityRuntime } from './identity-runtime';
import { isAllowedOrigin } from './feature-config';
import { PostgresLearning } from './learning/infrastructure/postgres-learning';
import { PostgresContinuity } from './continuity/infrastructure/postgres-continuity';

interface RequestContext { readonly headers: Record<string, string | string[] | undefined>; readonly cookies: Record<string, string | undefined> }
interface ReplyContext { header(name: string, value: string): ReplyContext }

@Controller('organizations/:organizationId')
export class LearningContinuityController {
  private readonly learning: PostgresLearning;
  private readonly continuity: PostgresContinuity;

  constructor(private readonly runtime: IdentityRuntime) {
    this.learning = new PostgresLearning(runtime.orm);
    this.continuity = new PostgresContinuity(runtime.orm);
  }

  private async actor(request: RequestContext, reply: ReplyContext, write = false): Promise<string> {
    reply.header('Cache-Control', 'no-store');
    if (write && !isAllowedOrigin(request.headers.origin, this.runtime.config.webOrigin)) throw new HttpException('Forbidden', 403);
    const name = this.runtime.config.secureCookie ? '__Host-kb_session' : 'kb_session';
    const session = await this.runtime.sessions.authenticate(request.cookies[name] ?? '');
    if (!session) throw new HttpException('Unauthorized', 401);
    return session.userId;
  }

  private body(value: unknown): Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new HttpException('Invalid request', 400);
    return value as Record<string, unknown>;
  }

  private async translate<T>(operation: () => Promise<T>): Promise<T> {
    try { return await operation(); } catch (error) {
      if (error instanceof Error && error.message === 'Forbidden') throw new HttpException('Forbidden', 403);
      if (error instanceof Error && error.message === 'Invalid request') throw new HttpException('Invalid request', 400);
      throw error;
    }
  }

  private async limit(scope: string, actor: string, maximum: number): Promise<void> {
    if (!await this.runtime.limiter.allow(scope, actor, maximum, 60)) throw new HttpException('Too many requests', 429);
  }

  @Get('learning-paths')
  async paths(@Param('organizationId') org: string, @Req() req: RequestContext, @Res({ passthrough: true }) reply: ReplyContext) {
    const actor = await this.actor(req, reply);
    await this.limit('learning-list', actor, 120);
    return this.translate(() => this.learning.list(org, actor));
  }

  @Post('learning-paths')
  async createPath(@Param('organizationId') org: string, @Req() req: RequestContext, @Res({ passthrough: true }) reply: ReplyContext, @Body() input: unknown) {
    const actor = await this.actor(req, reply, true), body = this.body(input);
    await this.limit('learning-create', actor, 30);
    if (typeof body.title !== 'string' || (body.departmentId != null && typeof body.departmentId !== 'string') || (body.jobTitleId != null && typeof body.jobTitleId !== 'string')) throw new HttpException('Invalid request', 400);
    return { id: await this.translate(() => this.learning.create(org, actor, body.title as string, (body.departmentId as string | null | undefined) ?? null, (body.jobTitleId as string | null | undefined) ?? null)) };
  }

  @Get('continuity-interviews')
  async interviews(@Param('organizationId') org: string, @Req() req: RequestContext, @Res({ passthrough: true }) reply: ReplyContext) {
    const actor = await this.actor(req, reply);
    await this.limit('interview-list', actor, 120);
    return this.translate(() => this.continuity.list(org, actor));
  }

  @Post('continuity-interviews')
  async createInterview(@Param('organizationId') org: string, @Req() req: RequestContext, @Res({ passthrough: true }) reply: ReplyContext, @Body() input: unknown) {
    const actor = await this.actor(req, reply, true), body = this.body(input);
    await this.limit('interview-create', actor, 30);
    if (typeof body.subjectUserId !== 'string' || typeof body.reason !== 'string') throw new HttpException('Invalid request', 400);
    return { id: await this.translate(() => this.continuity.create(org, actor, body.subjectUserId as string, body.reason as string)) };
  }

  @Post('continuity-interviews/:interviewId/status')
  async transitionInterview(@Param('organizationId') org: string, @Param('interviewId') interviewId: string, @Req() req: RequestContext, @Res({ passthrough: true }) reply: ReplyContext, @Body() input: unknown) {
    const actor = await this.actor(req, reply, true), body = this.body(input);
    await this.limit('interview-status', actor, 40);
    if (typeof body.status !== 'string') throw new HttpException('Invalid request', 400);
    await this.translate(() => this.continuity.transition(org, actor, interviewId, body.status as string));
    return { status: body.status };
  }

  @Get('continuity-interviews/:interviewId/answers')
  async answers(@Param('organizationId') org: string, @Param('interviewId') interviewId: string, @Req() req: RequestContext, @Res({ passthrough: true }) reply: ReplyContext) {
    const actor = await this.actor(req, reply);
    await this.limit('interview-answers-list', actor, 120);
    return this.translate(() => this.continuity.listAnswers(org, actor, interviewId));
  }

  @Post('continuity-interviews/:interviewId/answers')
  async addAnswer(@Param('organizationId') org: string, @Param('interviewId') interviewId: string, @Req() req: RequestContext, @Res({ passthrough: true }) reply: ReplyContext, @Body() input: unknown) {
    const actor = await this.actor(req, reply, true), body = this.body(input);
    await this.limit('interview-answers-create', actor, 60);
    if (typeof body.question !== 'string' || typeof body.answer !== 'string') throw new HttpException('Invalid request', 400);
    return { id: await this.translate(() => this.continuity.addAnswer(org, actor, interviewId, body.question as string, body.answer as string)) };
  }
}
