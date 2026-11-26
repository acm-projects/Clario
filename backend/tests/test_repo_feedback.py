from unittest.mock import AsyncMock, Mock
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from auth import get_current_user
from main import app
from services import repo_challenge_service as service


@pytest.fixture
def client():
    app.dependency_overrides[get_current_user] = lambda: {"sub": "owner"}
    with TestClient(app) as client:
        yield client
    app.dependency_overrides.clear()


def test_repository_context_comes_from_public_challenge_only():
    from routers.feedback import get_stored_problem
    problem = get_stored_problem({"problem_slug": "repo-debugging:shopping-cart-01"})
    assert problem["title"] == service.detail("shopping-cart-01")["title"]
    assert "bugs" not in problem and "files" not in problem
    assert get_stored_problem({"problem_slug": "repo-debugging:missing"}) is None


def test_repository_evidence_is_saved_before_session_completion(monkeypatch):
    import db
    database = Mock()
    operations = []
    def table(name):
        query = Mock()
        def insert(payload):
            operations.append((name, "insert", payload))
            return query
        def update(payload):
            operations.append((name, "update", payload))
            return query
        query.insert.side_effect = insert
        query.upsert.side_effect = lambda payload, **kwargs: insert(payload)
        query.update.side_effect = update
        query.eq.return_value = query
        query.execute.return_value.data = [{"id": "saved"}]
        return query
    database.table.side_effect = table
    monkeypatch.setattr(db, "supabase", database)
    turn = {"source": "user", "message": "I checked the calculation."}
    saved = service.save_submission("owner", "shopping-cart-01", {"cart.py": "candidate code"}, {"transcript": [turn], "passed": 1})
    assert saved["saved"]
    assert operations[0][0:2] == ("interview_sessions", "insert")
    assert operations[-1][0:2] == ("interview_sessions", "update")
    assert operations[-1][2]["status"] == "completed"
    assert operations[1][2]["code"] == "File: cart.py\ncandidate code"
    assert operations[2][0] == "transcript_events"
    assert operations[2][2][0]["text"] == turn["message"]
    assert not any(name == "repo_debug_submissions" for name, _, _ in operations)


def test_end_interview_records_a_verified_run_of_the_final_files(client, monkeypatch):
    evaluate = AsyncMock(return_value={"success": False, "passed": 3, "failed": 5, "not_run": 0, "total": 8, "tests": [], "error": None})
    monkeypatch.setattr(service, "evaluate", evaluate)
    saved = Mock(return_value={"saved": True, "submission_id": str(uuid4()), "message": "Saved"})
    monkeypatch.setattr(service, "save_submission", saved)
    turn = {"source": "user", "message": "I have not fixed it yet."}
    files = {file["path"]: file["content"] for file in service.detail("shopping-cart-01")["files"] if not file["readOnly"]}
    response = client.post("/api/repo-challenges/shopping-cart-01/finish", json={"files": files, "transcript": [turn]})
    assert response.status_code == 200 and response.json()["saved"]
    evidence = saved.call_args.args[3]
    assert evidence["transcript"] == [turn]
    evaluate.assert_awaited_once_with("shopping-cart-01", files, None)
    final = evidence["run_events"][-1]
    assert final["run_id"] == "final-submission" and final["phase"] == "completed" and '"passed": 3' in final["result"]


def test_end_interview_still_saves_when_the_executor_is_down(client, monkeypatch):
    monkeypatch.setattr(service, "evaluate", AsyncMock(side_effect=RuntimeError("Piston down")))
    saved = Mock(return_value={"saved": True, "submission_id": str(uuid4()), "message": "Saved"})
    monkeypatch.setattr(service, "save_submission", saved)
    files = {file["path"]: file["content"] for file in service.detail("shopping-cart-01")["files"] if not file["readOnly"]}
    response = client.post("/api/repo-challenges/shopping-cart-01/finish", json={"files": files})
    assert response.status_code == 200
    assert saved.call_args.args[3]["run_events"][-1]["phase"] == "unavailable"


def _login_evidence(files: dict, passed: int, speech: str) -> dict:
    import json
    code = "\n\n".join(f"File: {path}\n{content}" for path, content in files.items())
    run = {"event_type": "code_run", "metadata": {"run_id": "final-submission", "phase": "completed", "result": json.dumps({"passed": passed, "total": 8})}}
    return {"code": code, "candidate_transcript": speech, "language": "python3", "session_events": [run]}


LOGIN_FIXED = {
    "main.py": "from auth import authenticate\n\n\ndef login(username, password):\n    return authenticate(username, password)\n",
    "auth.py": "from users import USERS\n\n\ndef authenticate(username, password):\n    if not isinstance(username, str) or not isinstance(password, str) or not password:\n        return False\n    user = USERS.get(username.strip().lower())\n    if user is None:\n        return False\n    return user[\"active\"] and user[\"password\"] == password\n",
}


@pytest.mark.parametrize("fixed", [True, False])
def test_login_debug_curated_report_always_reads_as_unfinished(fixed):
    from gemini_feedback import FeedbackContent
    from repo_demo import login_debug_report
    starter = {file["path"]: file["content"] for file in service.detail("login-debug-01")["files"] if not file["readOnly"]}
    report = login_debug_report(_login_evidence(LOGIN_FIXED if fixed else starter, 8 if fixed else 2, ""))
    FeedbackContent.model_validate({key: value for key, value in report.items() if key in FeedbackContent.model_fields})
    assert not report.get("is_fallback") and report["details"] and len(report["actions"]["fix_details"]) == 5
    assert report["overall_score"] <= 25 and all(rating["stars"] <= 2 for rating in report["umpire"].values())
    assert "ended" in report["details"]["verdict"]
    if not fixed:
        assert {"Normalize the username before the lookup", "Stop normalizing passwords",
                "Require both an active account and a matching password", "Reject invalid input types safely"} <= set(report["weaknesses"])


def test_login_demo_uses_curated_report_when_gemini_fails(monkeypatch):
    import asyncio
    from fastapi import HTTPException
    from routers import feedback
    monkeypatch.setattr(feedback, "generate_feedback", AsyncMock(side_effect=HTTPException(503, "busy")))
    report = asyncio.run(feedback.demo_review(_login_evidence(LOGIN_FIXED, 8, "I changed the return to require both.")))
    assert report["provider"] == "clario-curated"
    monkeypatch.setattr(feedback, "generate_feedback", AsyncMock(return_value={"provider": "gemini"}))
    assert asyncio.run(feedback.demo_review({}))["provider"] == "gemini"


def test_contains_duplicate_fallback_is_a_complete_good_report(monkeypatch):
    import asyncio
    from fastapi import HTTPException
    from gemini_feedback import FeedbackContent
    from routers import feedback
    monkeypatch.setattr(feedback, "generate_feedback", AsyncMock(side_effect=HTTPException(503, "busy")))
    evidence = {"code": "class Solution:\n    def containsDuplicate(self, nums):\n        return len(set(nums)) != len(nums)\n", "candidate_transcript": "I'll use a set."}
    report = asyncio.run(feedback.demo_review(evidence, "contains-duplicate"))
    FeedbackContent.model_validate({key: value for key, value in report.items() if key in FeedbackContent.model_fields})
    assert report["provider"] == "clario-curated" and not report.get("is_fallback")
    assert 80 <= report["overall_score"] < 95 and len(report["actions"]["fix_details"]) == 5
    assert report["submitted_code"] == evidence["code"]
