// Local disposable PostgreSQL and Mailpit must already be running on ports 55432, 11025 and 18025.
const { spawn } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const path = require('node:path');
const root = path.resolve(__dirname, '../../..');
const externalApi = process.env.KNOWBACK_TEST_EXTERNAL_API_ORIGIN;
if (externalApi && !process.env.KNOWBACK_TEST_DELIVERY_KEY_BASE64) throw new Error('External API tests require the matching delivery key');
const env = { ...process.env, DATABASE_URL: process.env.KNOWBACK_TEST_DATABASE_URL || 'postgresql://knowback_test:local_test_only@127.0.0.1:55432/knowback_test', WEB_ORIGIN: 'http://127.0.0.1:3100', IDENTITY_ENABLED: 'true', IDENTITY_DELIVERY_KEY_BASE64: process.env.KNOWBACK_TEST_DELIVERY_KEY_BASE64 || randomBytes(32).toString('base64'), IDENTITY_RATE_LIMIT_KEY_BASE64: randomBytes(32).toString('base64'), SMTP_URL: process.env.KNOWBACK_TEST_SMTP_URL || 'smtp://127.0.0.1:11025', EMAIL_FROM: 'knowback@example.test', PORT: '33101', API_INTERNAL_ORIGIN: externalApi || 'http://127.0.0.1:33101', KNOWBACK_REAL_E2E: 'true' };
const localHosts = new Set(['127.0.0.1', 'localhost', '[::1]']);
for (const value of [env.DATABASE_URL, env.SMTP_URL, env.API_INTERNAL_ORIGIN, env.KNOWBACK_TEST_MAILPIT_API || 'http://127.0.0.1:18025']) {
  if (!localHosts.has(new URL(value).hostname)) throw new Error('Real integration tests require local disposable services');
}
const api = externalApi ? null : spawn(process.execPath, ['apps/api/dist/main.js'], { cwd: root, env, stdio: 'ignore', windowsHide: true });
const worker = spawn(process.execPath, ['apps/api/dist/identity-delivery-worker.js'], { cwd: root, env, stdio: 'ignore', windowsHide: true });
async function main() {
  const deadline = Date.now() + 30000;
  let ready = false;
  while (Date.now() < deadline && (api === null || api.exitCode === null) && worker.exitCode === null) {
    try { if ((await fetch(`${env.API_INTERNAL_ORIGIN}/health/ready`)).ok) { ready = true; break; } } catch { /* Starting. */ }
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  if (!ready) throw new Error('API or delivery worker did not start');
  const test = spawn(process.execPath, ['node_modules/@playwright/test/cli.js', 'test', 'tests/real-integration.spec.ts', '--project', 'desktop', '--workers', '1'], { cwd: path.join(root, 'apps/web'), env, stdio: 'inherit', windowsHide: true });
  const code = await new Promise((resolve, reject) => { test.once('error', reject); test.once('exit', resolve); });
  if (code !== 0) process.exitCode = 1;
}
main().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => { api?.kill(); worker.kill(); });
