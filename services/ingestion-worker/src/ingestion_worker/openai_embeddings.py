"""Explicitly configured OpenAI embeddings adapter; no implicit credentials or consent."""

from collections.abc import Sequence

from openai import AsyncOpenAI


class OpenAIEmbeddingProvider:
    def __init__(self, *, client: AsyncOpenAI, model: str, provider_authorized: bool):
        if not provider_authorized:
            raise PermissionError("embedding provider is not authorized")
        if not model.strip():
            raise ValueError("embedding model is required")
        self._client = client
        self._model = model

    async def embed(self, texts: Sequence[str]) -> Sequence[Sequence[float]]:
        if not texts or any(not text.strip() for text in texts):
            raise ValueError("embedding input must contain nonempty texts")
        response = await self._client.embeddings.create(model=self._model, input=list(texts))
        items = sorted(response.data, key=lambda item: item.index)
        if [item.index for item in items] != list(range(len(texts))):
            raise ValueError("provider returned invalid embedding indexes")
        return [item.embedding for item in items]
