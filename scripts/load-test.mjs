#!/usr/bin/env node
/**
 * Lightweight load test runner for KnowBack API endpoints.
 * Usage: node scripts/load-test.mjs --url=http://127.0.0.1:8080/health --requests=200 --concurrency=20
 */
const args = Object.fromEntries(
  process.argv.slice(2).map(arg => {
    const [k, v] = arg.replace(/^--/, '').split('=');
    return [k, v ?? 'true'];
  }),
);

const url = args.url ?? 'http://127.0.0.1:3001/health';
const totalRequests = Number(args.requests ?? 200);
const concurrency = Number(args.concurrency ?? 20);

if (!Number.isInteger(totalRequests) || totalRequests < 1 || !Number.isInteger(concurrency) || concurrency < 1) {
  console.error('Invalid --requests or --concurrency');
  process.exit(1);
}

const latencies = [];
let ok = 0;
let failed = 0;
let nextIndex = 0;

async function worker() {
  while (true) {
    const idx = nextIndex++;
    if (idx >= totalRequests) break;
    const start = process.hrtime.bigint();
    try {
      const response = await fetch(url, { cache: 'no-store' });
      await response.arrayBuffer();
      const ms = Number(process.hrtime.bigint() - start) / 1e6;
      latencies.push(ms);
      if (response.ok) ok += 1;
      else failed += 1;
    } catch {
      const ms = Number(process.hrtime.bigint() - start) / 1e6;
      latencies.push(ms);
      failed += 1;
    }
  }
}

const started = Date.now();
await Promise.all(Array.from({ length: concurrency }, () => worker()));
const elapsedSec = Math.max(0.001, (Date.now() - started) / 1000);
latencies.sort((a, b) => a - b);
const pct = q => (latencies.length ? latencies[Math.min(latencies.length - 1, Math.floor((latencies.length - 1) * q))].toFixed(2) : '0.00');

console.log(JSON.stringify({
  url,
  totalRequests,
  concurrency,
  ok,
  failed,
  rps: Number((totalRequests / elapsedSec).toFixed(1)),
  p50Ms: Number(pct(0.5)),
  p95Ms: Number(pct(0.95)),
  p99Ms: Number(pct(0.99)),
}, null, 2));

if (failed > 0) process.exit(1);
