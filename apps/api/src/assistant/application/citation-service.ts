/** Identifiers and authorization are resolved against current trusted storage. */
export interface CitationRecord {
  readonly id: string;
  readonly organizationId: string;
  readonly versionId: string;
  readonly title: string;
  readonly published: boolean;
}

export interface CitationRepository {
  findCurrentAuthorized(organizationId: string, actorId: string, ids: readonly string[]): Promise<readonly CitationRecord[]>;
}

export interface CitationReference {
  readonly id: string;
  readonly versionId: string;
}

export class CitationService {
  constructor(private readonly repository: CitationRepository) {}

  /** Re-resolve on every display: stored citations are not authorization grants. */
  async resolve(organizationId: string, actorId: string, references: readonly CitationReference[]): Promise<readonly CitationRecord[]> {
    if (!organizationId || !actorId || references.length > 50 || references.some((reference) =>
      !reference.id || reference.id.length > 200 || !reference.versionId || reference.versionId.length > 200)) {
      throw new Error('Invalid citation request');
    }
    const requested = new Set(references.map((reference) => JSON.stringify([reference.id, reference.versionId])));
    const ids = [...new Set(references.map((reference) => reference.id))];
    const records = await this.repository.findCurrentAuthorized(organizationId, actorId, ids);
    const seen = new Set<string>();
    return records.filter((record) => {
      const key = JSON.stringify([record.id, record.versionId]);
      if (record.organizationId !== organizationId || !record.published || !requested.has(key) || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
}
