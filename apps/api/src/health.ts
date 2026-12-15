import { Controller, Get, Inject, ServiceUnavailableException } from '@nestjs/common';

/** Single-flight bounds concurrent database probes if a network call stalls. */
export class ReadinessCheck {
  private pending: Promise<boolean> | null = null;
  constructor(private readonly probe: (() => Promise<void>) | null, private readonly timeoutMs = 2000) {}

  async ready(): Promise<boolean> {
    if (!this.probe) return false;
    if (!this.pending) {
      const pending = Promise.resolve().then(this.probe).then(() => true, () => false);
      this.pending = pending;
      void pending.finally(() => { if (this.pending === pending) this.pending = null; });
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([this.pending, new Promise<boolean>(resolve => { timer = setTimeout(() => resolve(false), this.timeoutMs); })]);
    } finally { if (timer) clearTimeout(timer); }
  }
}

@Controller('health')
export class HealthController {
  constructor(@Inject(ReadinessCheck) private readonly check: ReadinessCheck) {}
  @Get() health() { return { status: 'ok' }; }
  @Get('ready') async ready() {
    if (!await this.check.ready()) throw new ServiceUnavailableException('Not ready');
    return { status: 'ready' };
  }
}
