import { Controller, Get, Inject, ServiceUnavailableException } from '@nestjs/common';

export interface PoolSnapshot {
  readonly total: number;
  readonly idle: number;
  readonly waiting: number;
  readonly max: number;
}

/** Bounded in-memory latency & request counter for lightweight observability. */
export class RequestMetrics {
  private total = 0;
  private errors5xx = 0;
  private readonly samples: number[] = [];

  constructor(
    private readonly maxSamples = 512,
    private readonly poolStats: (() => PoolSnapshot | null) | null = null,
    private readonly readPoolStats: (() => PoolSnapshot | null) | null = null,
  ) {}

  record(durationMs: number, statusCode: number): void {
    this.total += 1;
    if (statusCode >= 500) this.errors5xx += 1;
    if (Number.isFinite(durationMs) && durationMs >= 0) {
      if (this.samples.length >= this.maxSamples) this.samples.shift();
      this.samples.push(Math.round(durationMs * 100) / 100);
    }
  }

  snapshot() {
    const sorted = [...this.samples].sort((a, b) => a - b);
    const pct = (q: number) => (sorted.length === 0 ? 0 : sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * q))]);
    return {
      requestsTotal: this.total,
      errors5xx: this.errors5xx,
      sampleCount: sorted.length,
      p50Ms: pct(0.5),
      p95Ms: pct(0.95),
      p99Ms: pct(0.99),
      ...(this.poolStats ? { dbPool: this.poolStats() } : {}),
      ...(this.readPoolStats ? { dbReadPool: this.readPoolStats() } : {}),
    };
  }
}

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
  constructor(
    @Inject(ReadinessCheck) private readonly check: ReadinessCheck,
    @Inject(RequestMetrics) private readonly metrics: RequestMetrics,
  ) {}
  @Get() health() { return { status: 'ok' }; }
  @Get('ready') async ready() {
    if (!await this.check.ready()) throw new ServiceUnavailableException('Not ready');
    return { status: 'ready' };
  }
  @Get('metrics') getMetrics() {
    return this.metrics.snapshot();
  }
}
