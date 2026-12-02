"""Login-debug demo: simulated unit tests and the curated fallback feedback report.

The login-debug repository is the only demoed repo challenge. Its tests are simulated
(no code runs) and its report falls back to a hand-written review when Gemini is slow
or unavailable. The interviewer prompt lives in the ElevenLabs dashboard.
"""
from __future__ import annotations

import json
import re

from communication import transcript_fillers

DEMO_CHALLENGE_ID = "login-debug-01"
DEMO_PROBLEM_SLUG = "repo-debugging:" + DEMO_CHALLENGE_ID

# --------------------------------------------------------------------------- simulated tests

def login_checks(code: str) -> dict[str, bool]:
    """Which of the login-debug fixes are present in the submitted source (Python or C++)."""
    return {
        "password_untouched": not re.search(r"password\s*\.\s*(strip|lower|upper|casefold)\s*\(", code),
        "username_normalized": bool(re.search(r"username\s*\.\s*(strip\s*\(\s*\)\s*\.\s*lower|lower\s*\(\s*\)\s*\.\s*strip|casefold)|tolower", code, re.I)),
        "and_logic": not re.search(r"""active["']?\s*\]?\s*(or|\|\|)""", code) and bool(re.search(r"""active["']?\s*\]?\s*(and|&&)|(and|&&)\s*user""", code)),
        "input_checks": bool(re.search(r"isinstance\s*\(|has_value|nullopt", code)),
    }


# Failure messages copied from real Piston runs of the starter code.
_LOGIN_FAILURES = {
    "test_inactive_user": "AssertionError: True is not False",
    "test_invalid_inputs": "AttributeError: 'NoneType' object has no attribute 'strip'\nmain.py:6 in login\n  return authenticate(username, password.strip().lower())",
    "test_invalid_password": "AssertionError: True is not False",
    "test_password_case": "AssertionError: True is not False",
    "test_password_whitespace": "AssertionError: True is not False",
    "test_unknown_user": "AssertionError: True is not False",
    "test_username_normalization": "AssertionError: False is not True",
    "test_valid_credentials": "AssertionError: False is not True",
}


def simulate_login_tests(files: dict[str, str], test_names: list[str]) -> dict:
    """Demo-only stand-in for Piston: no code is executed.

    Results follow which fixes the code contains, and match real Piston output for the
    starter (2/8 passing) and for a full fix (8/8).
    """
    c = login_checks("\n".join(files.values()))
    p, u, a, i = c["password_untouched"], c["username_normalized"], c["and_logic"], c["input_checks"]
    outcome = {
        "test_inactive_user": a,
        "test_invalid_inputs": i,
        "test_invalid_password": a,
        "test_password_case": a,
        "test_password_whitespace": a and p,
        "test_unknown_user": True,
        "test_username_normalization": u and (p or not a),
        "test_valid_credentials": p or not a,
    }
    rows = [{"name": name, "passed": outcome.get(name, all(c.values())),
             "status": "passed" if outcome.get(name, all(c.values())) else "failed",
             "message": None if outcome.get(name, all(c.values())) else _LOGIN_FAILURES.get(name, "AssertionError: Behavior did not satisfy this unit test; review the documented contract.")}
            for name in sorted(test_names)]
    passed = sum(row["passed"] for row in rows)
    return {"success": passed == len(rows), "passed": passed, "failed": len(rows) - passed, "not_run": 0,
            "total": len(rows), "tests": rows, "error": None}


# --------------------------------------------------------------------------- fallback

def _final_run(evidence: dict) -> dict | None:
    """The server-side run of the final submitted files, if one was recorded."""
    for event in reversed(evidence.get("session_events") or []):
        meta = event.get("metadata") or {}
        if event.get("event_type") == "code_run" and meta.get("run_id") == "final-submission" and meta.get("phase") == "completed":
            try:
                result = json.loads(meta.get("result") or "null")
            except ValueError:
                return None
            if isinstance(result, dict) and isinstance(result.get("total"), int) and result["total"] > 0:
                return result
    return None


CORRECTED_LOGIN = '''# main.py
from auth import authenticate


def login(username, password):
    # Pass raw form values through; authenticate owns the normalization rules.
    return authenticate(username, password)


# auth.py
from users import USERS


def authenticate(username, password):
    if not isinstance(username, str) or not isinstance(password, str):
        return False
    key = username.strip().lower()
    if not key or not password:
        return False
    user = USERS.get(key)
    if user is None:
        return False
    return user["active"] and user["password"] == password'''


_UNFINISHED_ISSUES = {
    "password_untouched": ("Stop normalizing passwords",
        "login still strips and lowercases the password before comparing it. Passwords must match exactly, so a user whose password has capitals or spaces is rejected.",
        ["Remove the strip and lower calls on the password in login.", "Leave password handling to a single exact comparison in authenticate."],
        "Logging in as alice with RiverDuck42! should succeed, and with riverduck42! should fail."),
    "username_normalized": ("Normalize the username before the lookup",
        "authenticate still looks up the raw username, so '  ALIce  ' does not find the alice record even though usernames are case-insensitive.",
        ["Trim surrounding whitespace and lowercase the username before looking it up.", "Do this in authenticate so both public functions behave the same."],
        "authenticate('  ALIce  ', 'RiverDuck42!') should return True."),
    "and_logic": ("Require both an active account and a matching password",
        "The return line still uses OR, so an active user with a wrong password, or an inactive user with the right one, can log in.",
        ["Write a truth table for active and password-matches.", "Return True only when both are true."],
        "paused with Paused123! should return False, and alice with 'wrong' should return False."),
    "input_checks": ("Reject invalid input types safely",
        "There is no type check on the inputs, so None or a number raises an exception instead of returning False.",
        ["Check that both username and password are strings before using them.", "Return False for empty fields."],
        "authenticate(None, None) and authenticate('alice', 42) should both return False without raising."),
}

_UNFINISHED_PROCESS = [
    ("Spend the first minutes reproducing the bug",
     "The session ended before you ran the tests or traced a failing login, so there was no hypothesis to work from.",
     ["Run the test suite first and read which cases fail.", "Pick one failing case and trace it through login and authenticate."],
     "Within the first two minutes, be able to say which test fails and which line you suspect."),
]

_UNFINISHED_UMPIRE = {
    "understand": (1, "You opened the repository, but the interview ended before you restated the login contract.",
                   "State the contract up front: usernames are case-insensitive and trimmed, passwords are exact, and only active users log in."),
    "match": (1, "No debugging approach was named before the session ended.",
              "Name your approach out loud, for example tracing one failing input through each function or building a truth table."),
    "plan": (0, "Not reached. There was no plan for which file to change first.",
             "Before editing, say which file you will change first and what you expect each change to fix."),
    "implement": (0, "Not reached. None of the authentication bugs were fixed.",
                  "Make each fix in the function that owns the rule, and keep login and authenticate consistent."),
    "review": (0, "Not reached. No fix was verified against the tests.",
               "After each change, run the tests and name the case you expect to flip from failing to passing."),
    "evaluate": (0, "Not reached. Production risks were not discussed.",
                 "Close by naming remaining risks, such as plaintext passwords or timing-safe comparison in production."),
}


def login_debug_report(evidence: dict) -> dict:
    """Curated report for the login-debug demo when Gemini is unavailable.

    The demo ends the interview a few seconds in to show the report, so this always reads
    as an unfinished attempt: low scores, unresolved bugs, and every UMPIRE step a focus area.
    """
    code = evidence.get("code") or ""
    speech = evidence.get("candidate_transcript") or ""
    python = "cpp" not in str(evidence.get("language") or "")
    run = _final_run(evidence)

    found = login_checks(code)
    issues = [_UNFINISHED_ISSUES[key] for key in _UNFINISHED_ISSUES if not found[key]] or list(_UNFINISHED_ISSUES.values())
    issues = (issues + _UNFINISHED_PROCESS)[:5]
    bugs = [title for title, *_ in issues if any(title == item[0] for item in _UNFINISHED_ISSUES.values())]

    # The demo ends right after Cue's intro, so the report always shows zero progress.
    run_text = f"Your final submission passed 0 of {run['total'] if run else 8} unit tests."
    technical, reasoning, communication, overall = 0, 0, 0, 0

    umpire = {key: {"stars": stars, "summary": summary, "details": f"{summary} {tip}", "evidence_quotes": []}
              for key, (stars, summary, tip) in _UNFINISHED_UMPIRE.items()}

    verdict = "The interview ended before the login bugs were found or fixed."
    summary = (f"{run_text} The session ended almost immediately, before you reproduced the failing logins, formed a hypothesis, "
               f"or changed the authentication logic. Start next time by running the tests and tracing one failing case; the first fix to make is to "
               f"{issues[0][0][0].lower() + issues[0][0][1:]}.")
    full_summary = "\n\n".join([
        summary,
        "The incident has three causes: login strips and lowercases the password, authenticate looks up the raw username without normalizing or validating it, "
        f"and the return line uses OR so either an active account or a matching password is enough. Still unresolved in your final code: {'; '.join(title.lower() for title in bugs)}.",
        "Because so little of the interview was recorded, there was not enough evidence of your reasoning or communication to score them well. "
        "A complete attempt would reproduce the bug, state a hypothesis, fix one rule at a time, and confirm each fix with a named test.",
    ])

    fix_details = [{"title": title, "explanation": explanation, "steps": steps, "verification": verification, "code_excerpt": None}
                   for title, explanation, steps, verification in issues]
    fix = [f"{title}. {explanation} {steps[0]}" for title, explanation, steps, _ in issues]

    def sector(text: str) -> dict:
        return {"summary": text, "evidence": []}

    details = {
        "verdict": verdict,
        "sectors": {
            "coding": sector(f"Technical score {technical}: none of the authentication fixes were completed. {run_text}"),
            "reasoning": sector("No hypothesis about the failing logins was stated before the session ended."),
            "communication": sector("Too little was said to follow your debugging process."),
            "overall": sector(verdict),
        },
        "umpire": [{"step": key.capitalize(), "status": "needs work" if stars else "insufficient evidence",
                    "summary": summary_text, "did_well": "", "improve": tip, "evidence": []}
                   for key, (stars, summary_text, tip) in _UNFINISHED_UMPIRE.items()],
        "moments": [],
        "fix_first": [{"habit": "Reproduce before you edit.", "drill": "Open every debugging round by running the tests and reading the first failure aloud."},
                      {"habit": "State a hypothesis before each edit.", "drill": "Say the failing input, the suspected line, and the expected result before touching the code."}],
        "dont_worry": ["Pauses while you read unfamiliar code are normal."],
        "specific_strengths": [],
    }

    return {
        "provider": "clario-curated", "model": "login-debug-reviewer", "version": 3,
        "details": details,
        "summary": summary[:1500], "full_summary": full_summary[:6000],
        "corrected_solution": CORRECTED_LOGIN if python else None,
        "technical_score": technical, "reasoning_score": reasoning, "communication_score": communication, "overall_score": overall,
        "strengths": ["You opened the repository and started reading the login code."],
        "weaknesses": bugs[:4] + ["Ended the interview before reproducing or fixing the bug."],
        "recommendations": [title for title, *_ in issues],
        "coach_quote": "Say the bug out loud before you fix it; the interviewer grades the path, not just the patch.",
        "coach_note": "A debugging round rewards the process: reproduce the failure, name a hypothesis, fix one rule, and verify it with a test.",
        "evidence_limitations": ["This report was produced by Clario's built-in reviewer because the AI reviewer was unavailable or slow.",
                                 "The interview ended very early, so most steps had no evidence to assess."],
        "technique_gaps": [{"technique": issues[0][0], "evidence": issues[0][1], "practice": issues[0][2][0]}],
        "umpire": umpire,
        "actions": {"fix_details": fix_details, "fix": fix, "keep": []},
        "filler_words": transcript_fillers(speech),
        "submitted_code": code,
    }
