import { WebSearchProvider, WebSource } from '../application/providers';

/** Call only after authorization and sensitive-data review of the query. */
export class BraveSearchProvider implements WebSearchProvider {
  constructor(private readonly apiKey: string, private readonly request: typeof fetch = fetch) {
    if (!apiKey.trim()) throw new Error('Search API key is required');
  }

  async search(query: string, signal?: AbortSignal): Promise<readonly WebSource[]> {
    const cleaned = query.trim();
    if (!cleaned || cleaned.length > 400) throw new Error('Invalid search query');
    const url = new URL('https://api.search.brave.com/res/v1/web/search');
    url.searchParams.set('q', cleaned);
    url.searchParams.set('count', '5');
    const response = await this.request(url, {
      headers: { Accept: 'application/json', 'X-Subscription-Token': this.apiKey },
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(10000)]) : AbortSignal.timeout(10000),
      redirect: 'error',
    });
    if (!response.ok) throw new Error(`Web search failed (${response.status})`);
    const data: unknown = await response.json();
    if (!data || typeof data !== 'object' || !('web' in data)) return [];
    const web = data.web;
    if (!web || typeof web !== 'object' || !('results' in web) || !Array.isArray(web.results)) return [];
    return web.results.slice(0, 5).flatMap((item: unknown) => {
      if (!item || typeof item !== 'object' || !('url' in item) || !('title' in item) ||
          typeof item.url !== 'string' || typeof item.title !== 'string') return [];
      try {
        const parsed = new URL(item.url);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return [];
        if (parsed.username || parsed.password) return [];
        const description = 'description' in item && typeof item.description === 'string' ? item.description : '';
        return [{ title: item.title.slice(0, 500), url: parsed.href, description: description.slice(0, 2000) }];
      } catch { return []; }
    });
  }
}
