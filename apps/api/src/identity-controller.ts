import { Body, Controller, Get, HttpCode, HttpException, Post, Req, Res } from '@nestjs/common';
import { IdentityRuntime } from './identity-runtime';
import { isAllowedOrigin } from './feature-config';

interface RequestContext { readonly ip: string; readonly headers: Record<string, string | string[] | undefined>; readonly cookies: Record<string, string | undefined> }
interface ReplyContext {
  setCookie(name: string, value: string, options: object): ReplyContext;
  clearCookie(name: string, options: object): ReplyContext;
  header(name: string, value: string): ReplyContext;
}

function objectBody(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new HttpException('Invalid request', 400);
  return value as Record<string, unknown>;
}
function textField(body: Record<string, unknown>, key: string, max = 1024): string {
  const value = body[key];
  if (typeof value !== 'string' || value.length > max) throw new HttpException('Invalid request', 400);
  return value;
}

@Controller('identity')
export class IdentityController {
  constructor(private readonly runtime: IdentityRuntime) {}

  private origin(request: RequestContext): void {
    if (!isAllowedOrigin(request.headers.origin, this.runtime.config.webOrigin)) throw new HttpException('Forbidden', 403);
  }
  private async enforceRateLimit(request: RequestContext, scope: string, limit: number, windowSeconds: number): Promise<void> {
    const allowed = await this.runtime.limiter.allow(scope, request.ip || 'unknown', limit, windowSeconds);
    if (!allowed) throw new HttpException('Too many requests', 429);
  }
  private get cookieName(): string { return this.runtime.config.secureCookie ? '__Host-kb_session' : 'kb_session'; }
  private cookieOptions(): object { return { path: '/', httpOnly: true, secure: this.runtime.config.secureCookie, sameSite: 'strict' }; }
  private async current(request: RequestContext): Promise<{ userId: string }> {
    const session = await this.runtime.sessions.authenticate(request.cookies[this.cookieName] ?? '');
    if (!session) throw new HttpException('Unauthorized', 401);
    return session;
  }

  @Post('register') @HttpCode(202)
  async register(@Req() request: RequestContext, @Body() raw: unknown): Promise<{ message: string }> {
    this.origin(request);
    await this.enforceRateLimit(request, 'identity:register', 20, 60);
    const body = objectBody(raw);
    const email = textField(body, 'email', 254);
    try {
      await this.runtime.registration.register({ fullName: textField(body, 'fullName', 200), email,
        password: textField(body, 'password', 512), confirmPassword: textField(body, 'confirmPassword', 512),
        acceptTerms: body.acceptTerms === true, acceptPrivacy: body.acceptPrivacy === true });
    } catch (error) {
      if (error instanceof Error && (error.message === 'Invalid registration' || error.message === 'Invalid password length')) throw new HttpException('Invalid registration', 400);
      throw error;
    }
    return { message: 'If eligible, a verification message will be sent.' };
  }

  @Post('login') @HttpCode(200)
  async login(@Req() request: RequestContext, @Res({ passthrough: true }) reply: ReplyContext, @Body() raw: unknown): Promise<{ authenticated: boolean }> {
    this.origin(request);
    await this.enforceRateLimit(request, 'identity:login', 20, 60);
    const body = objectBody(raw), email = textField(body, 'email', 254).trim().toLowerCase();
    const password = textField(body, 'password', 512);
    const session = await this.runtime.sessions.login(email, password);
    if (!session) throw new HttpException('Invalid credentials', 401);
    reply.header('Cache-Control', 'no-store').setCookie(this.cookieName, session.token, { ...this.cookieOptions(), expires: session.expiresAt });
    return { authenticated: true };
  }

  @Post('verify-email') @HttpCode(200)
  async verify(@Req() request: RequestContext, @Body() raw: unknown): Promise<{ verified: boolean }> {
    this.origin(request);
    await this.enforceRateLimit(request, 'identity:verify-email', 20, 60);
    return { verified: await this.runtime.verification.verify(textField(objectBody(raw), 'token', 43)) };
  }

  @Get('session')
  async session(@Req() request: RequestContext, @Res({ passthrough: true }) reply: ReplyContext): Promise<{ userId: string }> {
    reply.header('Cache-Control', 'no-store');
    return this.current(request);
  }

  @Post('logout') @HttpCode(204)
  async logout(@Req() request: RequestContext, @Res({ passthrough: true }) reply: ReplyContext): Promise<void> {
    this.origin(request);
    await this.runtime.sessions.logout(request.cookies[this.cookieName] ?? '');
    reply.header('Cache-Control', 'no-store').clearCookie(this.cookieName, this.cookieOptions());
  }

  @Post('logout-all') @HttpCode(204)
  async logoutAll(@Req() request: RequestContext, @Res({ passthrough: true }) reply: ReplyContext): Promise<void> {
    this.origin(request);
    const session = await this.current(request);
    await this.runtime.sessions.logoutAll(session.userId);
    reply.header('Cache-Control', 'no-store').clearCookie(this.cookieName, this.cookieOptions());
  }

  @Post('password-reset/request') @HttpCode(202)
  async requestPasswordReset(@Req() request: RequestContext, @Body() raw: unknown): Promise<{ message: string }> {
    this.origin(request);
    await this.enforceRateLimit(request, 'identity:password-reset-request', 10, 60);
    const body = objectBody(raw);
    const email = textField(body, 'email', 254).trim().toLowerCase();
    await this.runtime.passwordReset.requestReset(email);
    return { message: 'If eligible, password reset instructions will be sent.' };
  }

  @Post('password-reset/confirm') @HttpCode(200)
  async confirmPasswordReset(@Req() request: RequestContext, @Body() raw: unknown): Promise<{ reset: boolean }> {
    this.origin(request);
    await this.enforceRateLimit(request, 'identity:password-reset-confirm', 10, 60);
    const body = objectBody(raw);
    try {
      const reset = await this.runtime.passwordReset.confirmReset(
        textField(body, 'token', 43),
        textField(body, 'password', 512),
        textField(body, 'confirmPassword', 512),
      );
      return { reset };
    } catch (error) {
      if (error instanceof Error && error.message === 'Invalid password reset') throw new HttpException('Invalid password reset', 400);
      throw error;
    }
  }
}
