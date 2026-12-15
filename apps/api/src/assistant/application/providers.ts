export interface WebSource {
  readonly title: string;
  readonly url: string;
  readonly description: string;
}

export interface WebSearchProvider {
  search(query: string, signal?: AbortSignal): Promise<readonly WebSource[]>;
}

export interface LLMProvider {
  stream(input: { readonly system: string; readonly prompt: string; readonly maxOutputTokens: number; readonly signal?: AbortSignal }): AsyncIterable<string>;
}
