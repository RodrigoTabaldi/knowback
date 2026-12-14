"""Provider boundaries for RAG. Implementations must enforce authorization upstream."""

from dataclasses import dataclass
from typing import Protocol, Sequence
from uuid import UUID

from .retrieval import Chunk


@dataclass(frozen=True)
class SearchScope:
    organization_id: UUID
    user_id: UUID
    # Identifiers must be resolved from authoritative membership data, never request input.
    job_title_ids: tuple[UUID, ...]
    department_ids: tuple[UUID, ...]


@dataclass(frozen=True)
class SearchResult:
    chunk_id: UUID
    knowledge_id: UUID
    version_id: UUID
    text: str
    score: float


class EmbeddingProvider(Protocol):
    async def embed(self, texts: Sequence[str]) -> Sequence[Sequence[float]]: ...


class ChunkingStrategy(Protocol):
    def chunk(self, text: str) -> Sequence[Chunk]: ...


class RetrievalProvider(Protocol):
    async def search(self, scope: SearchScope, query: str, limit: int) -> Sequence[SearchResult]:
        """Return only currently published documents authorized for the given scope."""
        ...


class RerankingProvider(Protocol):
    async def rerank(self, query: str, candidates: Sequence[SearchResult]) -> Sequence[SearchResult]:
        """Only candidates previously authorized for the requesting user may be supplied."""
        ...
