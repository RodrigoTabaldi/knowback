import asyncio
from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest

from ingestion_worker.openai_embeddings import OpenAIEmbeddingProvider


def test_requires_explicit_authorization_and_model():
    with pytest.raises(PermissionError):
        OpenAIEmbeddingProvider(client=None, model="model", provider_authorized=False)
    with pytest.raises(ValueError):
        OpenAIEmbeddingProvider(client=None, model=" ", provider_authorized=True)


def test_orders_embeddings_and_calls_sdk():
    create = AsyncMock(return_value=SimpleNamespace(data=[
        SimpleNamespace(index=1, embedding=[2.0]), SimpleNamespace(index=0, embedding=[1.0]),
    ]))
    provider = OpenAIEmbeddingProvider(client=SimpleNamespace(embeddings=SimpleNamespace(create=create)), model="model", provider_authorized=True)
    assert asyncio.run(provider.embed(["first", "second"])) == [[1.0], [2.0]]
    create.assert_awaited_once_with(model="model", input=["first", "second"])


def test_rejects_invalid_response_without_returning_partial_vectors():
    create = AsyncMock(return_value=SimpleNamespace(data=[SimpleNamespace(index=1, embedding=[1.0])]))
    provider = OpenAIEmbeddingProvider(client=SimpleNamespace(embeddings=SimpleNamespace(create=create)), model="model", provider_authorized=True)
    with pytest.raises(ValueError):
        asyncio.run(provider.embed(["one"]))
    with pytest.raises(ValueError):
        asyncio.run(provider.embed([" "]))
