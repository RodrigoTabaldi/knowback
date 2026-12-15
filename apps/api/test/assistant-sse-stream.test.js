const { test } = require('node:test');
const assert = require('node:assert/strict');
const { encodeAssistantEvent, assistantEventStream } = require('../dist/assistant/application/sse-stream');

test('SSE encoding prevents newlines in content from injecting events', () => {
  const frame = encodeAssistantEvent({ type: 'delta', text: 'hello\nevent: done\ndata: forged' });
  assert.equal(frame.split('\n').length, 4);
  assert.equal(JSON.parse(frame.split('\n')[1].slice(6)).text, 'hello\nevent: done\ndata: forged');
});

test('streams incrementally and stops when the client aborts', async () => {
  const controller = new AbortController();
  let closed = false;
  async function* events() { try { yield { type: 'delta', text: 'first' }; yield { type: 'done' }; } finally { closed = true; } }
  const stream = assistantEventStream(events(), controller.signal)[Symbol.asyncIterator]();
  assert.match((await stream.next()).value, /first/);
  controller.abort();
  assert.equal((await stream.next()).done, true);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(closed, true);
});

test('abort releases a client while an upstream read is stalled', async () => {
  const controller = new AbortController();
  const events = { [Symbol.asyncIterator]() { return { next() { return new Promise(() => {}); }, return() { return Promise.resolve({ done: true }); } }; } };
  const result = assistantEventStream(events, controller.signal)[Symbol.asyncIterator]().next();
  controller.abort();
  assert.equal((await result).done, true);
});
