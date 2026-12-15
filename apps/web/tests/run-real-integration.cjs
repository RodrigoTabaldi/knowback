// Local disposable PostgreSQL and Mailpit must already be running on ports 55432, 11025 and 18025.
const { spawn } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const path = require('node:path');
const root = path.resolve(__dirname, '../../..');
const env = { ...process.env, DATABASE_URL: 'postgresql://knowback_test:local_test_only@127.0.0.1:55432/knowback_test', WEB_ORIGIN: 'http://127.0.0.1:3100', IDENTITY_ENABLED: 'true', IDENTITY_DELIVERY_KEY_BASE64: randomBytes(32).toString('base64'), IDENTITY_RATE_LIMIT_KEY_BASE64: randomBytes(32).toString('base64'), SMTP_URL: 'smtp://127.0.0.1:11025', EMAIL_FROM: 'knowback@example.test', PORT: '33101', API_INTERNAL_ORIGIN: 'http://127.0.0.1:33101', KNOWBACK_REAL_E2E: 'true' };
const api = spawn(process.execPath, ['apps/api/dist/main.js'], { cwd: root, env, stdio: 'ignore', windowsHide: true });
const worker = spawn(process.execPath, ['apps/api/dist/identity-delivery-worker.js'], { cwd: root, env, stdio: 'ignore', windowsHide: true });
const test = spawn(process.execPath, ['node_modules/@playwright/test/cli.js', 'test', 'tests/real-integration.spec.ts', '--project', 'desktop', '--workers', '1'], { cwd: path.join(root, 'apps/web'), env, stdio: 'inherit', windowsHide: true });
test.on('error', error => { console.error(error.message); api.kill(); worker.kill(); process.exitCode = 1; });
test.on('exit', code => { api.kill(); worker.kill(); process.exitCode = code ?? 1; });
