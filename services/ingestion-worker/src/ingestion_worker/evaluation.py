"""Reproducible relevance metrics; inputs must come from real evaluation runs."""

from collections.abc import Iterable


def precision_at_k(retrieved: Iterable[str], relevant: set[str], k: int) -> float:
    if k <= 0:
        raise ValueError("k must be positive")
    unique = list(dict.fromkeys(retrieved))[:k]
    return sum(item in relevant for item in unique) / k


def recall_at_k(retrieved: Iterable[str], relevant: set[str], k: int) -> float:
    if k <= 0:
        raise ValueError("k must be positive")
    if not relevant:
        raise ValueError("recall is undefined without relevant items")
    unique = list(dict.fromkeys(retrieved))[:k]
    return sum(item in relevant for item in unique) / len(relevant)


def evaluate_results(
    retrieved: Iterable[str], relevant: set[str], forbidden: set[str], k: int
) -> dict[str, float | bool | None]:
    """Score an actual ranking, and report forbidden IDs anywhere in the returned list."""
    if k <= 0:
        raise ValueError("k must be positive")
    ranking = list(retrieved)
    if relevant & forbidden:
        raise ValueError("relevant and forbidden sets must not overlap")
    return {
        "precision_at_k": precision_at_k(ranking, relevant, k),
        "recall_at_k": recall_at_k(ranking, relevant, k) if relevant else None,
        "forbidden_result": any(item in forbidden for item in ranking),
        "no_relevant_expected": not relevant,
    }
