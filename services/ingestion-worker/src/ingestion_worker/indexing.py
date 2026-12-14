"""Indexing preparation with a fail-closed storage boundary."""

from dataclasses import dataclass
from math import isfinite
from typing import Protocol, Sequence
from uuid import UUID

from .ports import EmbeddingProvider
from .retrieval import Chunk, chunk_text


@dataclass(frozen=True)
class PublishedVersion:
    organization_id: UUID
    knowledge_id: UUID
    version_id: UUID
    text: str
    is_current_published: bool


@dataclass(frozen=True)
class EmbeddedChunk:
    chunk: Chunk
    vector: tuple[float, ...]


class IndexRepository(Protocol):
    async def replace_if_current(
        self, version: PublishedVersion, model: str, chunks: Sequence[EmbeddedChunk]
    ) -> bool:
        """Atomically verify the live version and replace that model's index.

        A production adapter must recheck publication/tenant against the primary
        within this transaction; false means the version is no longer current.
        """
        ...


async def index_version(
    version: PublishedVersion,
    *,
    model: str,
    dimensions: int,
    provider: EmbeddingProvider,
    repository: IndexRepository,
    size: int = 1000,
    overlap: int = 100,
) -> bool:
    if not version.is_current_published or not model.strip() or dimensions < 1:
        raise ValueError("indexing requires a current published version and model")
    chunks = chunk_text(version.text, size=size, overlap=overlap)
    if not chunks:
        raise ValueError("cannot index empty content")
    vectors = await provider.embed([chunk.text for chunk in chunks])
    if len(vectors) != len(chunks):
        raise ValueError("embedding count does not match chunks")
    embedded = []
    for chunk, vector in zip(chunks, vectors, strict=True):
        values = tuple(vector)
        if len(values) != dimensions or not all(isfinite(value) for value in values):
            raise ValueError("invalid embedding dimensions or values")
        embedded.append(EmbeddedChunk(chunk, values))
    return await repository.replace_if_current(version, model, embedded)
