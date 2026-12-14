from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, field_validator


class ProcessingRequested(BaseModel):
    """Untrusted event envelope. Authorization must be checked separately."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    event_id: UUID
    event_type: Literal["DocumentProcessingRequested", "AudioTranscriptionRequested"]
    schema_version: Literal[1]
    organization_id: UUID
    document_id: UUID
    correlation_id: UUID
    occurred_at: datetime

    @field_validator("occurred_at")
    @classmethod
    def require_timezone(cls, value: datetime) -> datetime:
        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError("occurred_at must include a timezone")
        return value
