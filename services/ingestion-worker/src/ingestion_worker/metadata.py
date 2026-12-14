"""Metadata required to trace an indexed chunk to its source and model."""

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


class ChunkMetadata(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    organization_id: UUID
    document_id: UUID
    knowledge_id: UUID
    version_id: UUID
    department_ids: tuple[UUID, ...] = ()
    job_title_ids: tuple[UUID, ...] = ()
    visibility: Literal["author", "organization", "departments", "job_titles", "users"]
    authorized_user_ids: tuple[UUID, ...] = ()
    author_id: UUID
    source_type: str = Field(min_length=1, max_length=100)
    position: int = Field(ge=0)
    content_hash: str = Field(pattern=r"^[0-9a-f]{64}$")
    embedding_model: str = Field(min_length=1, max_length=200)
    embedding_version: str = Field(min_length=1, max_length=100)
    publication_status: Literal["published"]
    created_at: datetime
    published_at: datetime

    @model_validator(mode="after")
    def validate_scope_and_dates(self):
        for value in (self.created_at, self.published_at):
            if value.tzinfo is None or value.utcoffset() is None:
                raise ValueError("timestamps must include a timezone")
        scopes = {
            "departments": self.department_ids,
            "job_titles": self.job_title_ids,
            "users": self.authorized_user_ids,
        }
        if self.visibility in scopes and not scopes[self.visibility]:
            raise ValueError("restricted visibility requires at least one assigned scope")
        return self
