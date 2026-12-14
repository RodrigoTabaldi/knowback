import hashlib

import pytest

from ingestion_worker.retrieval import chunk_text, reciprocal_rank_fusion


def test_chunk_boundaries_overlap_and_hash():
    chunks = chunk_text("  abcdefghij\r\n  ", size=4, overlap=1)
    assert [c.text for c in chunks] == ["abcd", "defg", "ghij"]
    assert [c.position for c in chunks] == [0, 1, 2]
    assert chunks[0].content_hash == hashlib.sha256(b"abcd").hexdigest()
    assert chunk_text(" \r\n ") == []


@pytest.mark.parametrize("size,overlap", [(0, 0), (2, -1), (2, 2)])
def test_invalid_chunk_settings(size, overlap):
    with pytest.raises(ValueError):
        chunk_text("text", size=size, overlap=overlap)


def test_fusion_combines_lists_deduplicates_and_sorts_ties():
    result = reciprocal_rank_fusion([["a", "b", "a"], ["b", "a"]], k=1)
    assert [item for item, _ in result] == ["a", "b"]
    assert result[0][1] == pytest.approx(1 / 2 + 1 / 3)
    assert result[1][1] == pytest.approx(1 / 3 + 1 / 2)
    assert reciprocal_rank_fusion([[], []]) == []


def test_fusion_rejects_invalid_inputs():
    with pytest.raises(ValueError):
        reciprocal_rank_fusion([[""]])
    with pytest.raises(ValueError):
        reciprocal_rank_fusion([["a"]], k=0)
