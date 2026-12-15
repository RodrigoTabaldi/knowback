import { isAuthorized, Membership } from '../../organizations/domain/authorization';
import { WebSearchProvider, WebSource } from './providers';

export interface SearchAuthorization {
  readonly membership: Membership | null;
  readonly companyAllows: boolean;
  readonly userAllowed: boolean;
  readonly providerAuthorized: boolean;
}

/** Implementations must use current trusted settings and a human-reviewed public query. */
export interface WebSearchPolicyRepository {
  authorization(organizationId: string, actorId: string): Promise<SearchAuthorization>;
  approvedPublicQuery(organizationId: string, queryId: string): Promise<string | null>;
}

/** Reserve atomically before calling the provider; a failed search still consumes quota. */
export interface WebSearchQuota {
  reserve(organizationId: string, actorId: string): Promise<boolean>;
}

export interface DatedWebSource extends WebSource { readonly accessedAt: string }

export class AuthorizedWebSearch {
  constructor(private readonly policy: WebSearchPolicyRepository, private readonly quota: WebSearchQuota,
    private readonly provider: WebSearchProvider, private readonly clock: () => Date = () => new Date()) {}

  async search(organizationId: string, actorId: string, queryId: string, signal?: AbortSignal): Promise<readonly DatedWebSource[]> {
    if (!organizationId || !actorId || !queryId || queryId.length > 200) throw new Error('Invalid search request');
    const authorization = await this.policy.authorization(organizationId, actorId);
    if (!authorization.companyAllows || !authorization.userAllowed || !authorization.providerAuthorized ||
        !isAuthorized(authorization.membership, { organizationId, actorId, permission: 'use_ai' })) {
      throw new Error('External search is not authorized');
    }
    const query = await this.policy.approvedPublicQuery(organizationId, queryId);
    if (!query || !query.trim() || query.length > 400) throw new Error('No approved public query');
    if (signal?.aborted) throw new Error('Search cancelled');
    if (!await this.quota.reserve(organizationId, actorId)) throw new Error('External search quota exceeded');
    const sources = await this.provider.search(query, signal);
    const accessedAt = this.clock().toISOString();
    return sources.map((source) => ({ ...source, accessedAt }));
  }
}
