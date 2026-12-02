"""Hardcoded feedback reports for the demoed problems.

Used when Gemini fails or is slow, so a demo always ends on a complete report. These
are saved like normal reports (not the generic "AI review pending" fallback).
"""
from __future__ import annotations

from communication import transcript_fillers
from repo_demo import DEMO_PROBLEM_SLUG as LOGIN_DEBUG_SLUG, login_debug_report

CONTAINS_DUPLICATE_SLUG = "contains-duplicate"

CONTAINS_DUPLICATE_SOLUTION = """class Solution:
    def containsDuplicate(self, nums: List[int]) -> bool:
        seen = set()
        for num in nums:
            if num in seen:
                return True
            seen.add(num)
        return False"""


def _rating(stars: int, summary: str, details: str) -> dict:
    return {"stars": stars, "summary": summary, "details": details, "evidence_quotes": []}


def _step(step: str, status: str, summary: str, did_well: str, improve: str) -> dict:
    return {"step": step, "status": status, "summary": summary, "did_well": did_well, "improve": improve, "evidence": []}


def contains_duplicate_report(evidence: dict) -> dict:
    """A solid, slightly above-average Contains Duplicate run: correct one-pass set
    solution, but thin explanation and process gaps keep it out of the top tier."""
    fixes = [
        ("Clarify constraints before coding",
         "You moved into the hash set idea quickly. Asking one or two clarifying questions first, such as how large the input can be or whether it can be empty, shows the interviewer you are scoping the problem before solving it.",
         ["Before your first line of code, restate the input and output in one sentence.", "Ask about input size and empty arrays, then confirm your approach still fits."],
         "Try opening your next attempt with: the input is a list of integers, I return true if any value repeats; can the list be empty?"),
        ("Compare the alternatives out loud",
         "You chose a set right away, which was correct, but naming the alternatives makes the choice convincing. Sorting first uses less extra space, and the brute-force pair check is quadratic.",
         ["Mention the brute-force pair check and why it is too slow.", "Mention sorting as the lower-space option and its O(n log n) cost."],
         "In one or two sentences, explain why the set beats sorting when time matters more than memory."),
        ("Trace one example before running",
         "You ran the tests as soon as the code was written. Walking one small input through the loop first catches mistakes earlier and shows the interviewer your reasoning.",
         ["Pick a short input such as 1, 2, 3, 1.", "Say what the set holds after each step and when the function returns."],
         "Tracing 1, 2, 3, 1 should show the set as {1, 2, 3} before the second 1 returns true."),
        ("Call out the early return",
         "Your loop returns as soon as it finds a repeat, which is a real advantage on inputs with early duplicates. Saying so shows you understand best-case behavior, not only the worst case.",
         ["When you state complexity, add that the loop stops at the first duplicate.", "Contrast that with building the whole set and comparing lengths."],
         "Explain why an input like 5, 5, 1, 2, 3 finishes after two iterations."),
        ("Cover the empty and single-element cases",
         "Your code already handles them correctly, but you did not mention them. Naming these edge cases out loud is an easy way to show thoroughness.",
         ["After coding, list the empty array and one-element array as edge cases.", "Say what your function returns for each and why."],
         "Both an empty list and a list with one number should return false without entering the duplicate branch."),
    ]
    speech = evidence.get("candidate_transcript") or ""
    code = evidence.get("code") or ""
    summary = ("Solid, working solution. You picked a hash set and stated O(n) time and O(n) space, but your explanation was brief "
               "and you skipped clarifying the problem and comparing alternatives. Those process gaps kept this from a stronger score.")
    return {
        "provider": "clario-curated", "model": "contains-duplicate-reviewer", "version": 2,
        "summary": summary,
        "full_summary": "\n\n".join([
            summary,
            "Your solution walks the array once, checks each number against a set of values already seen, and returns as soon as it finds a repeat. "
            "That is the optimal time complexity for this problem, and the early return means inputs with an early duplicate finish quickly.",
            "The main room to grow is in how you open and close. You went straight to the set without restating the problem or asking about "
            "constraints, and you did not compare it with sorting, which trades time for lower memory. Adding those two habits would turn a "
            "correct answer into a clearly strong interview.",
        ]),
        "corrected_solution": CONTAINS_DUPLICATE_SOLUTION,
        "technical_score": 79, "reasoning_score": 74, "communication_score": 72, "overall_score": 75,
        "strengths": [
            "Chose a hash set for constant-time lookups instead of a nested loop.",
            "Returned early on the first duplicate, avoiding unnecessary work.",
            "Stated O(n) time and O(n) space correctly and concisely.",
        ],
        "weaknesses": [
            "Started coding before restating the problem or asking about constraints.",
            "Did not compare the set approach with sorting or brute force.",
        ],
        "recommendations": [title for title, *_ in fixes],
        "coach_quote": "You already have the right answer; now make the interviewer see how you got there.",
        "coach_note": "Your code was right, but the interviewer saw little of your reasoning. Open with a clarifying question, explain your plan out loud, and close by naming one alternative and its trade-off.",
        "evidence_limitations": ["Code was reviewed without execution; correctness is an estimate, not a test verdict."],
        "technique_gaps": [{"technique": "Comparing alternative approaches",
                            "evidence": "The set approach was chosen without discussing sorting or brute force.",
                            "practice": "For your next three problems, name one alternative and its time and space cost before coding."}],
        "umpire": {
            "understand": _rating(3, "You understood the goal but did not restate it or ask about constraints.", "You identified that the task is to detect any repeated value. Restating the input and output and asking about input size or empty arrays would make this stage stronger."),
            "match": _rating(4, "You recognized this as a hash set membership problem immediately.", "You connected the need to remember previously seen values to a set with constant-time lookups, which is the ideal pattern for this problem."),
            "plan": _rating(3, "You sketched the one-pass check-then-add plan briefly before coding.", "Your plan was mostly clear: walk the array, check the set, add the number if new. Naming the early return in your plan would make it complete."),
            "implement": _rating(5, "Clean, correct implementation that matches your plan.", "The loop, membership check, early return, and final false are all correct, with clear variable names and no unnecessary work."),
            "review": _rating(3, "You verified with the tests and confirmed they all passed.", "Running the tests confirmed correctness. Tracing one small example out loud before running would show your reasoning more directly."),
            "evaluate": _rating(3, "You stated O(n) time and O(n) space correctly.", "Your complexity analysis was correct. Mentioning sorting as a lower-memory alternative would round out the trade-off discussion."),
        },
        "details": {
            "verdict": "Correct solution, but a thin explanation and skipped steps held the interview back.",
            "sectors": {
                "coding": {"summary": "Optimal one-pass hash set solution with an early return.", "evidence": []},
                "reasoning": {"summary": "Correct complexity analysis, but little justification for the chosen approach.", "evidence": []},
                "communication": {"summary": "Brief and sometimes hard to follow; narrate more of your thinking.", "evidence": []},
                "overall": {"summary": "A slightly above-average interview: good code, average process.", "evidence": []},
            },
            "umpire": [
                _step("Understand", "okay", "Understood the goal; skipped clarifying questions.", "Identified the task quickly.", "Restate the problem and ask about constraints."),
                _step("Match", "strong", "Matched the problem to a hash set right away.", "Picked the ideal pattern.", "Briefly justify why a set fits better than a list."),
                _step("Plan", "okay", "Briefly explained a one-pass check-then-add plan.", "Plan was clear and ordered.", "Mention the early return in your plan."),
                _step("Implement", "strong", "Clean, correct code that matched the plan.", "Correct logic with clear names.", "Keep this standard."),
                _step("Review", "okay", "Ran the tests and confirmed they passed.", "Verified correctness.", "Trace one small example out loud before running."),
                _step("Evaluate", "okay", "Stated O(n) time and O(n) space.", "Correct complexity.", "Compare with sorting as an alternative."),
            ],
            "moments": [],
            "fix_first": [
                {"habit": "Clarify before coding.", "drill": "Start each practice problem by restating it and asking one constraint question."},
                {"habit": "Name an alternative.", "drill": "Before coding, say one other approach and its time and space cost."},
            ],
            "dont_worry": ["A brief pause before explaining complexity is normal.", "Small wording slips while thinking aloud were not scored."],
            "specific_strengths": [
                {"transcript_id": None, "observation": "Chose a hash set for constant-time lookups.", "effect": "raised"},
                {"transcript_id": None, "observation": "Stated time and space complexity correctly.", "effect": "raised"},
            ],
        },
        "actions": {
            "fix_details": [{"title": t, "explanation": e, "steps": s, "verification": v, "code_excerpt": None} for t, e, s, v in fixes],
            "fix": [f"{t}. {e}" for t, e, *_ in fixes],
            "keep": ["Reach for a hash set when you need fast membership checks.", "Return early as soon as the answer is known.", "State complexity in terms of the input size."],
        },
        "filler_words": transcript_fillers(speech),
        "submitted_code": code,
    }


# problem_slug -> hardcoded report builder
DEMO_FALLBACKS = {
    LOGIN_DEBUG_SLUG: login_debug_report,
    CONTAINS_DUPLICATE_SLUG: contains_duplicate_report,
}
