const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { SmtpVerificationMailer } = require('../../dist/identity/infrastructure/smtp-verification-mailer');

const smtp = process.env.TEST_SMTP_URL, mailpit = process.env.TEST_MAILPIT_API;
test('verification mail is delivered to a local test SMTP server', { skip: !smtp || !mailpit }, async () => {
  const email = `${randomUUID()}@example.test`;
  const mailer = new SmtpVerificationMailer(smtp, 'knowback@example.test');
  try {
    await mailer.sendVerification(email, 'http://localhost:3000/verify-email?token=test');
    const query = new URL('/api/v1/search', mailpit);
    query.searchParams.set('query', `to:${email}`);
    const response = await fetch(query);
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.messages.length, 1);
    assert.equal(result.messages[0].Subject, 'Confirme seu e-mail na KnowBack');
  } finally { mailer.close(); }
});
