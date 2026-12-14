from uuid import uuid4

import pytest
from pydantic import ValidationError

from ingestion_worker.metadata import ChunkMetadata


def metadata():
    return dict(
        organization_id=uuid4(), document_id=uuid4(), knowledge_id=uuid4(),
        version_id=uuid4(), author_id=uuid4(), visibility="organization",
        source_type="text", position=0, content_hash="a" * 64,
        embedding_model="model", embedding_version="1", publication_status="published",
        created_at="2026-01-01T00:00:00Z", published_at="2026-01-02T00:00:00Z",
    )


def test_metadata_supports_multiple_roles_and_traceability():
    roles = [uuid4(), uuid4()]
    result = ChunkMetadata.model_validate({**metadata(), "visibility": "job_titles", "job_title_ids": roles})
    assert result.job_title_ids == tuple(roles)
    assert result.version_id is not None


@pytest.mark.parametrize("changes", [
    {"visibility": "job_titles"}, {"visibility": "departments"}, {"visibility": "users"},
    {"publication_status": "draft"}, {"content_hash": "bad"}, {"position": -1},
    {"created_at": "2026-01-01T00:00:00"}, {"unknown": True},
])
def test_metadata_rejects_invalid_values(changes):
    with pytest.raises(ValidationError):
        ChunkMetadata.model_validate({**metadata(), **changes})
