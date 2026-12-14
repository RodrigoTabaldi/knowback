"""Deterministic text segmentation and rank fusion, independent of providers."""

from dataclasses import dataclass
from hashlib import sha256
from typing import Iterable


@dataclass(frozen=True)
class Chunk:
    position: int
    text: str
    content_hash: str


def chunk_text(text: str, *, size: int = 1000, overlap: int = 100) -> list[Chunk]:
    """Segment by Unicode code points; size and overlap are not token counts."""
    if size < 1 or overlap < 0 or overlap >= size:
        raise ValueError("size must be positive and overlap must be smaller than size")
    normalized = text.replace("\r\n", "\n").replace("\r", "\n").strip()
    if not normalized:
        return []
    chunks: list[Chunk] = []
    start = 0
    while start < len(normalized):
        content = normalized[start : start + size]
        chunks.append(Chunk(len(chunks), content, sha256(content.encode("utf-8")).hexdigest()))
        if start + size >= len(normalized):
            break
        start += size - overlap
    return chunks


def reciprocal_rank_fusion(rankings: Iterable[Iterable[str]], *, k: int = 60) -> list[tuple[str, float]]:
    """Fuse already-authorized, version-filtered chunk IDs; do not pass raw search results."""
    if k < 1:
        raise ValueError("k must be positive")
    scores: dict[str, float] = {}
    for ranking in rankings:
        seen: set[str] = set()
        for position, item in enumerate(ranking, start=1):
            if not item:
                raise ValueError("chunk ID must not be empty")
            if item in seen:
                continue
            seen.add(item)
            scores[item] = scores.get(item, 0.0) + 1.0 / (k + position)
    return sorted(scores.items(), key=lambda item: (-item[1], item[0]))
