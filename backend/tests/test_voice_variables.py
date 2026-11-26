from types import SimpleNamespace
from unittest.mock import Mock

import pytest
from voice import router
from services import repo_challenge_service


@pytest.fixture
def signed_session(monkeypatch):
    client = Mock()
    client.conversational_ai.conversations.get_signed_url.return_value = SimpleNamespace(signed_url="wss://example.test/session")
    monkeypatch.setattr(router, "get_elevenlabs", lambda: client)
    monkeypatch.setattr(router, "require_setting", lambda *args: "test-agent")
    return client


def assert_required_variables(session):
    assert session["signed_url"] == "wss://example.test/session"
    assert all(isinstance(session["variables"][key], str) and session["variables"][key].strip()
               for key in ("problem_title", "problem_description", "repo_name", "bug_summary", "root_cause"))


def test_coding_greeting_has_required_agent_variables(signed_session, monkeypatch):
    monkeypatch.setattr(router, "get_problem", lambda slug: {"slug": slug, "title": "Two Sum", "description_html": "<p>Find two indices &amp; return them.</p>"})
    session = router.get_session("two-sum", user={"sub": "owner"})
    assert_required_variables(session)
    assert session["variables"]["repo_name"] == "Two Sum"
    assert session["variables"]["bug_summary"] == "Find two indices & return them."


def test_repository_greeting_uses_public_bug_report_not_source_files(signed_session):
    challenge = repo_challenge_service.detail("shopping-cart-01")
    session = router.get_repo_session("shopping-cart-01", user={"sub": "owner"})
    assert_required_variables(session)
    assert session["variables"]["repo_name"] == challenge["title"]
    assert session["variables"]["bug_summary"] == challenge["description"]
    assert "File:" not in session["variables"]["bug_summary"]
    cause = repo_challenge_service.interviewer_root_cause("shopping-cart-01")
    assert session["variables"]["root_cause"] == cause
    assert cause not in session["variables"]["bug_summary"]


def test_design_greeting_does_not_include_private_criteria(signed_session):
    scenario = router.system_design_scenario("bumble-matching")
    session = router.get_system_design_session("bumble-matching", user={"sub": "owner"})
    assert_required_variables(session)
    assert session["variables"]["repo_name"] == f'{scenario["company"]}: {scenario["title"]}'
    assert session["variables"]["bug_summary"] == scenario["prompt"]
    assert "Private evaluation criteria" not in session["variables"]["bug_summary"]


@pytest.mark.parametrize("language", ["python", "cpp"])
def test_every_repository_language_has_private_root_cause_context(language):
    for identifier in repo_challenge_service.catalog():
        cause = repo_challenge_service.interviewer_root_cause(identifier, language)
        assert isinstance(cause, str) and cause.strip()
        public = repo_challenge_service.detail(identifier, language)
        assert "root_cause" not in public
        assert cause not in public["description"]
        assert cause not in public["expectedBehavior"]


def test_selected_repository_language_sets_the_agent_root_cause(signed_session):
    python = router.get_repo_session("seat-reservations-01", language="python", user={"sub": "owner"})
    cpp = router.get_repo_session("seat-reservations-01", language="cpp", user={"sub": "owner"})
    assert_required_variables(python)
    assert_required_variables(cpp)
    assert python["variables"]["root_cause"] != cpp["variables"]["root_cause"]
    assert "autocommit" in python["variables"]["root_cause"]
    assert "one second early" in cpp["variables"]["root_cause"]
    assert cpp["variables"]["repo_name"] == "The Oversold Event"


def test_legacy_javascript_worker_has_its_own_root_cause():
    assert "forEach" in repo_challenge_service.interviewer_root_cause("webhook-worker-01", "javascript")


def test_voice_sessions_send_only_variables_never_prompts(signed_session, monkeypatch):
    """Prompts live in the ElevenLabs dashboard. Removing a variable listed here breaks
    any agent prompt that uses it, because ElevenLabs rejects calls with missing variables."""
    monkeypatch.setattr(router, "get_problem", lambda slug: {"slug": slug, "title": "Two Sum", "description_html": "<p>Find two indices.</p>"})
    coding = router.get_session("two-sum", user={"sub": "owner"})
    assert {"problem_title", "problem_description", "language", "session_id"} <= set(coding["variables"])
    repo = router.get_repo_session("login-debug-01", user={"sub": "owner"})
    assert {"repo_name", "bug_summary", "root_cause"} <= set(repo["variables"])
    for session in (coding, repo):
        assert set(session) == {"signed_url", "variables"}
