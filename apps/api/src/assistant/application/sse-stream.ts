export type AssistantEvent =
  | { readonly type: 'delta'; readonly text: string }
  | { readonly type: 'citation'; readonly id: string; readonly title: string }
  | { readonly type: 'done' }
  | { readonly type: 'error'; readonly message: string };

/** Serialize all untrusted values as JSON so embedded newlines cannot inject SSE fields. */
export function encodeAssistantEvent(event: AssistantEvent): string {
  return `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`;
}

/** The caller must abort the signal when the HTTP connection closes. */
export async function* assistantEventStream(events: AsyncIterable<AssistantEvent>, signal: AbortSignal): AsyncIterable<string> {
  const iterator = events[Symbol.asyncIterator]();
  let abort: (() => void) | undefined;
  const cancelled = new Promise<IteratorResult<AssistantEvent>>((resolve) => {
    abort = () => resolve({ done: true, value: undefined });
    if (signal.aborted) abort(); else signal.addEventListener('abort', abort, { once: true });
  });
  try {
    while (!signal.aborted) {
      const next = await Promise.race([iterator.next(), cancelled]);
      if (signal.aborted || next.done) return;
      yield encodeAssistantEvent(next.value);
    }
  } finally {
    if (abort) signal.removeEventListener('abort', abort);
    // Do not wait for an uncooperative provider after a disconnected client.
    if (iterator.return) void Promise.resolve(iterator.return()).catch(() => undefined);
  }
}
