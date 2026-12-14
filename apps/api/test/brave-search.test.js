const { test } = require('node:test');
const assert = require('node:assert/strict');
const { BraveSearchProvider } = require('../dist/assistant/infrastructure/brave-search');

test('search uses fixed endpoint and rejects unsafe citation schemes', async () => {
  let observed;
  const request = async (url, options) => { observed = { url, options }; return { ok: true, json: async () => ({ web: { results: [
    { title: 'Official', url: 'https://example.com/docs', description: 'documentation' },
    { title: 'bad', url: 'javascript:alert(1)' },
    { title: 'bad', url: 'https://user:pass@example.com/' },
  ] } }) }; };
  const result = await new BraveSearchProvider('key', request).search('fluig error');
  assert.equal(observed.url.origin, 'https://api.search.brave.com');
  assert.equal(observed.options.redirect, 'error');
  assert.equal(result.length, 1);
  assert.equal(result[0].url, 'https://example.com/docs');
});

test('search fails closed on invalid query and provider failure', async () => {
  const provider = new BraveSearchProvider('key', async () => ({ ok: false, status: 429 }));
  await assert.rejects(() => provider.search('  '));
  await assert.rejects(() => provider.search('query'), /429/);
  assert.throws(() => new BraveSearchProvider(''));
});
