const { test } = require('node:test');
const assert = require('node:assert/strict');
const { OpenAILLMProvider } = require('../dist/assistant/infrastructure/openai-llm');

test('official SDK boundary keeps instructions separate, disables storage and streams deltas', async () => {
  let observed;
  const client = { responses: { async create(params, options) { observed = { params, options }; return (async function* () {
    yield { type: 'response.output_text.delta', delta: 'Olá' }; yield { type: 'response.completed' };
  })(); } } };
  const provider = new OpenAILLMProvider(client, 'configured-model', true);
  const chunks = [];
  for await (const chunk of provider.stream({ system: 'system', prompt: 'untrusted', maxOutputTokens: 42 })) chunks.push(chunk);
  assert.deepEqual(chunks, ['Olá']);
  assert.equal(observed.params.instructions, 'system');
  assert.equal(observed.params.input, 'untrusted');
  assert.equal(observed.params.store, false);
  assert.equal(observed.params.max_output_tokens, 42);
  assert.equal(observed.options.maxRetries, 0);
});

test('provider rejects unauthorized construction and incomplete streams', async () => {
  assert.throws(() => new OpenAILLMProvider({}, 'model', false));
  const client = { responses: { async create() { return (async function* () { yield { type: 'response.incomplete' }; })(); } } };
  const provider = new OpenAILLMProvider(client, 'model', true);
  await assert.rejects(async () => { for await (const _ of provider.stream({ system: 's', prompt: 'p', maxOutputTokens: 10 })) {} }, /incomplete/);
});
