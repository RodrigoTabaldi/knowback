import uuid

import pytest
from pydantic import ValidationError

from ingestion_worker.events import ProcessingRequested


def event():
    return {
        "event_id": str(uuid.uuid4()),
        "event_type": "AudioTranscriptionRequested",
        "schema_version": 1,
        "organization_id": str(uuid.uuid4()),
        "document_id": str(uuid.uuid4()),
        "correlation_id": str(uuid.uuid4()),
        "occurred_at": "2026-01-01T12:00:00Z",
    }


def test_valid_event():
    assert ProcessingRequested.model_validate(event()).schema_version == 1


@pytest.mark.parametrize("changes", [
    {"schema_version": 2},
    {"event_type": "Unknown"},
    {"organization_id": ""},
    {"occurred_at": "2026-01-01T12:00:00"},
    {"extra_field": "unexpected"},
])
def test_invalid_event_rejected(changes):
    with pytest.raises(ValidationError):
        ProcessingRequested.model_validate({**event(), **changes})
