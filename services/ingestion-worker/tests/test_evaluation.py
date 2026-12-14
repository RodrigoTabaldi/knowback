import pytest

from ingestion_worker.evaluation import precision_at_k, recall_at_k


def test_metrics_use_unique_results_and_fixed_cutoff():
    retrieved = ["a", "a", "b", "c"]
    assert precision_at_k(retrieved, {"a", "c"}, 3) == pytest.approx(2 / 3)
    assert recall_at_k(retrieved, {"a", "c", "d"}, 3) == pytest.approx(2 / 3)
    assert precision_at_k([], {"a"}, 3) == 0


def test_metrics_reject_undefined_parameters():
    with pytest.raises(ValueError):
        precision_at_k([], set(), 0)
    with pytest.raises(ValueError):
        recall_at_k([], set(), 3)


def test_evaluation_checks_forbidden_results_beyond_cutoff():
    from ingestion_worker.evaluation import evaluate_results

    result = evaluate_results(["authorized", "other_tenant"], {"authorized"}, {"other_tenant"}, 1)
    assert result == {"precision_at_k": 1.0, "recall_at_k": 1.0, "forbidden_result": True, "no_relevant_expected": False}
    no_match = evaluate_results([], set(), {"revoked"}, 5)
    assert no_match["recall_at_k"] is None
    assert no_match["no_relevant_expected"] is True
    with pytest.raises(ValueError):
        evaluate_results([], {"same"}, {"same"}, 1)
