const { test } = require('node:test');
const assert = require('node:assert/strict');
const { SmtpVerificationMailer } = require('../dist/identity/infrastructure/smtp-verification-mailer');

test('SMTP adapter rejects dangerous configuration and invalid recipients', async () => {
  assert.throws(() => new SmtpVerificationMailer('http://localhost:1025', 'from@example.com'));
  assert.throws(() => new SmtpVerificationMailer('smtp://localhost:1025?ignoreTLS=true', 'from@example.com'));
  assert.throws(() => new SmtpVerificationMailer('smtp://localhost:1025', 'from@example.com\nBcc:attacker@example.com'));
  const mailer = new SmtpVerificationMailer('smtp://localhost:1025', 'from@example.com');
  try {
    await assert.rejects(() => mailer.sendVerification('a@example.com\nBcc:x@example.com', 'https://example.com'));
    await assert.rejects(() => mailer.sendVerification('a@example.com', 'http://example.com/verify'));
  }
  finally { mailer.close(); }
});

test('nonlocal SMTP requires TLS and uses bounded timeouts', () => {
  const mailer = new SmtpVerificationMailer('smtp://smtp.example.com:587', 'from@example.com');
  try {
    assert.equal(mailer.transport.transporter.options.requireTLS, true);
    assert.equal(mailer.transport.transporter.options.connectionTimeout, 10000);
  } finally { mailer.close(); }
});
