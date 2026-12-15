import OpenAI from 'openai';
import { LLMProvider } from '../application/providers';

/** Instantiate only after resolving a tenant's provider authorization from trusted storage. */
export class OpenAILLMProvider implements LLMProvider {
  constructor(private readonly client: OpenAI, private readonly model: string, providerAuthorized: boolean) {
    if (providerAuthorized !== true || !model.trim() || model.length > 200) throw new Error('LLM provider is not authorized or model is invalid');
  }

  async *stream(input: { readonly system: string; readonly prompt: string; readonly maxOutputTokens: number; readonly signal?: AbortSignal }): AsyncIterable<string> {
    if (!input.system.trim() || !input.prompt.trim() || input.system.length > 10000 || input.prompt.length > 160000 ||
        !Number.isInteger(input.maxOutputTokens) || input.maxOutputTokens < 1 || input.maxOutputTokens > 4096) {
      throw new Error('Invalid LLM request');
    }
    const signal = input.signal ? AbortSignal.any([input.signal, AbortSignal.timeout(60000)]) : AbortSignal.timeout(60000);
    const events = await this.client.responses.create({
      model: this.model,
      instructions: input.system,
      input: input.prompt,
      max_output_tokens: input.maxOutputTokens,
      stream: true,
      store: false,
    }, { signal, maxRetries: 0 });
    let completed = false;
    for await (const event of events) {
      if (event.type === 'response.output_text.delta') yield event.delta;
      if (event.type === 'response.failed' || event.type === 'error' || event.type === 'response.incomplete') throw new Error('LLM generation failed or was incomplete');
      if (event.type === 'response.completed') completed = true;
    }
    if (!completed) throw new Error('LLM generation ended without completion');
  }
}
