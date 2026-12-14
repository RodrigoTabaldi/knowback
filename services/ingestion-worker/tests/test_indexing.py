import asyncio
from uuid import uuid4

import pytest

from ingestion_worker.indexing import PublishedVersion, index_version


class Embeddings:
    def __init__(self, output):
        self.output = output
        self.calls = 0

    async def embed(self, texts):
        self.calls += 1
        return self.output


class Repository:
    def __init__(self, current=True):
        self.current = current
        self.calls = []

    async def replace_if_current(self, version, model, chunks):
        self.calls.append((version, model, chunks))
        return self.current


def version(current=True, text="test"):
    return PublishedVersion(uuid4(), uuid4(), uuid4(), text, current)


def run(v, provider, repo, **kwargs):
    return asyncio.run(index_version(v, model="test-model", dimensions=2, provider=provider, repository=repo, **kwargs))


def test_indexes_only_valid_vectors():
    repo = Repository()
    assert run(version(), Embeddings([[0.1, 0.2]]), repo)
    assert len(repo.calls[0][2]) == 1


@pytest.mark.parametrize("vectors", [[], [[1.0]], [[float('nan'), 1.0]], [[float('inf'), 1.0]]])
def test_rejects_invalid_provider_output_without_writing(vectors):
    repo = Repository()
    with pytest.raises(ValueError):
        run(version(), Embeddings(vectors), repo)
    assert not repo.calls


def test_draft_never_reaches_provider_and_stale_version_is_not_published():
    provider = Embeddings([[1.0, 2.0]])
    repo = Repository(current=False)
    with pytest.raises(ValueError):
        run(version(False), provider, repo)
    assert provider.calls == 0
    assert not run(version(), provider, repo)
