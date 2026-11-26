import re
import json
from pathlib import Path
from html import unescape
from io import BytesIO

from elevenlabs.client import ElevenLabs
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import Response
from google import genai

from auth import get_current_user
from config import require_setting, settings
from leetcode import get_problem
from interview_evidence import InterviewEvidence, persist_evidence
from datetime import datetime, timezone
from uuid import uuid4
from starlette.concurrency import run_in_threadpool

from routers.sessions import get_owned_session
from uuid import UUID

router = APIRouter(prefix="/voice", tags=["voice"])

def interview_variables(title: str, description: str, opening_summary: str,
                        root_cause: str = "Not applicable.") -> dict[str, str]:
    """Supply the shared agent's prompt and first-message variables in every mode.

    Keep the opening summary candidate-visible: descriptions may contain private
    evaluation instructions that must never be read in the greeting.
    """
    return {
        "problem_title": title,
        "problem_description": description,
        "repo_name": title,
        "bug_summary": opening_summary,
        "root_cause": root_cause,
    }


@router.post("/system-design/{scenario_slug}/finish")
async def finish_system_design(scenario_slug: str, body: InterviewEvidence, user: dict = Depends(get_current_user)):
    system_design_scenario(scenario_slug)
    def save():
        from db import supabase
        session_id = str(uuid4())
        try:
            supabase.table("interview_sessions").insert({"id": session_id, "user_id": user["sub"], "problem_slug": "system-design:" + scenario_slug, "mode": "practice", "status": "in_progress"}).execute()
            persist_evidence(supabase, session_id, body)
            rows = supabase.table("interview_sessions").update({"status": "completed", "ended_at": datetime.now(timezone.utc).isoformat()}).eq("id", session_id).eq("user_id", user["sub"]).execute().data
            if not rows:
                raise RuntimeError("Session was not saved")
            return {"session_id": session_id}
        except Exception:
            supabase.table("interview_sessions").delete().eq("id", session_id).eq("user_id", user["sub"]).execute()
            raise HTTPException(503, "Could not save your interview. Please try again.") from None
    return await run_in_threadpool(save)


def system_design_scenario(slug: str):
    if slug == "bumble-matching":
        path = Path(__file__).resolve().parents[1] / "challenges" / "system-design" / "bumble-matching.json"
        return json.loads(path.read_text(encoding="utf-8"))
    if not re.fullmatch(r"[a-zA-Z0-9_-]+", slug):
        raise HTTPException(404, "System design scenario not found")
    from db import supabase
    try:
        rows = supabase.table("system_design_questions").select("*").eq("slug", slug).limit(1).execute().data
    except Exception:
        if slug not in {"bumble-matching", "bumble-nearby-matches"}:
            raise HTTPException(503, "System design questions are temporarily unavailable") from None
        rows = []
    if rows:
        return rows[0]
    if slug not in {"bumble-matching", "bumble-nearby-matches"}:
        raise HTTPException(404, "System design scenario not found")
    path = Path(__file__).resolve().parents[1] / "challenges" / "system-design" / "bumble-matching.json"
    return json.loads(path.read_text(encoding="utf-8"))


@router.get("/system-design/scenarios/{slug}")
def get_system_design_scenario(slug: str, user: dict = Depends(get_current_user)):
    scenario = system_design_scenario(slug)
    return {key: scenario[key] for key in ("slug", "company", "title", "difficulty", "prompt")}


@router.get("/system-design-session")
def get_system_design_session(scenario_slug: str, user: dict = Depends(get_current_user)):
    """The interviewer prompt lives in the system design agent's ElevenLabs dashboard and
    reads the scenario fields below ({{company}}, {{prompt}}, {{curveballs}}, ...)."""
    scenario = system_design_scenario(scenario_slug)
    fields =("company", "prompt", "functional_requirements", "non_functional_requirements", "scale", "out_of_scope", "deep_dive_topics", "curveballs", "strong_signals", "red_flags")
    def as_text(value):
        if value is None: return ""
        if isinstance(value, list): return "\n".join(str(item) for item in value)
        if isinstance(value, dict): return json.dumps(value)
        return str(value)
    # Older scenarios (the bundled Bumble one) name these key_points and follow_ups.
    aliases = {"strong_signals": "key_points", "curveballs": "follow_ups"}
    context = {field: as_text(scenario.get(field) or scenario.get(aliases.get(field, ""))) for field in fields}
    try:
        signed = get_elevenlabs().conversational_ai.conversations.get_signed_url(
            agent_id=require_setting("ELEVENLABS_SYSTEM_DESIGN_AGENT_ID or ELEVENLABS_AGENT_ID", settings.elevenlabs_system_design_agent_id or settings.elevenlabs_agent_id)
        )
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(502, "Could not create system design voice session.")
    return {"signed_url": signed.signed_url, "variables": {**context, **interview_variables(f'{scenario["company"]}: {scenario["title"]}', scenario["prompt"], scenario["prompt"])}}

def get_elevenlabs():
    if not settings.elevenlabs_api_key:
        raise HTTPException(503, "Voice service is not configured")
    return ElevenLabs(api_key=settings.elevenlabs_api_key)


def get_gemini():
    if not settings.gemini_api_key:
        raise HTTPException(503, "Voice response service is not configured")
    return genai.Client(api_key=settings.gemini_api_key)


def html_to_text(html: str) -> str:
    """Strip tags so the agent gets readable plain text."""
    text = re.sub(r"<br\s*/?>|</p>|</pre>", "\n", html)
    text = re.sub(r"<[^>]+>", "", text)
    return unescape(text).strip()


@router.get("/repo-session")
def get_repo_session(challenge_id: str, language: str | None = None, user: dict = Depends(get_current_user)):
    """Repository interview on the repo-debugging agent, never private tests.

    The prompt is hardcoded in the agent's ElevenLabs dashboard; it reads
    {{repo_name}}, {{bug_summary}} and {{root_cause}}, which must always be sent.
    """
    from services.repo_challenge_service import detail, interviewer_root_cause, InvalidRepository
    try:
        challenge = detail(challenge_id, language)
        root_cause = interviewer_root_cause(challenge_id, language)
    except KeyError:
        raise HTTPException(404, "Repository challenge not found")
    except InvalidRepository as error:
        raise HTTPException(422, str(error))
    try:
        signed = get_elevenlabs().conversational_ai.conversations.get_signed_url(
            agent_id=require_setting("ELEVENLABS_REPO_AGENT_ID or ELEVENLABS_AGENT_ID", getattr(settings, "elevenlabs_repo_agent_id", "") or settings.elevenlabs_agent_id)
        )
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(502, "Could not create repository voice session. Check the configured ElevenLabs agent and API permissions.")
    return {"signed_url": signed.signed_url, "variables": interview_variables(challenge["title"], challenge["description"], challenge["description"], root_cause)}


@router.get("/session")
def get_session(problem_slug: str | None = None, session_id: UUID | None = None,
                user: dict = Depends(get_current_user)):
    """Returns a signed URL + problem variables for the frontend to start a session.

    Session-linked calls (session_id) verify ownership and pass the live-interview
    prompt; problem_slug-only calls serve practice, company and preview flows.
    """
    session = None
    if session_id is not None:
        session = get_owned_session(str(session_id), user["sub"])
        if session["status"] != "in_progress":
            raise HTTPException(400, "Session is not in progress")
        if session.get("conversation_id"):
            raise HTTPException(409, "This session already has a voice conversation")
        problem_slug = session["problem_slug"]
    if not problem_slug:
        raise HTTPException(400, "session_id or problem_slug is required")
    if session is not None:
        # Shared with Run, so starting the call also warms the test-case cache.
        from piston.router import load_problem
        problem = load_problem(problem_slug)
    else:
        problem = get_problem(problem_slug)
    opening_summary = None
    if problem is None:
        from routers.scenarios import fetch_scenario
        scenario = fetch_scenario(problem_slug)
        if scenario is None:
            raise HTTPException(404, "Problem not found")
        problem = {"slug": scenario["slug"], "title": scenario["title"], "description_html": scenario["prompt"]}
        opening_summary = html_to_text(scenario["prompt"])
        problem["description_html"] += "\nPrivate interviewer reference (never recite): " + json.dumps(scenario.get("hidden_details", []))

    try:
        signed = get_elevenlabs().conversational_ai.conversations.get_signed_url(
            agent_id=require_setting("ELEVENLABS_AGENT_ID", settings.elevenlabs_agent_id)
        )
    except Exception as e:
        raise HTTPException(502, f"Could not create voice session: {e}")

    description = html_to_text(problem["description_html"])
    language = {"python3": "Python", "python": "Python", "java": "Java"}.get((session or {}).get("language") or "", "the candidate's chosen language")
    # The interviewer prompt lives in the ElevenLabs dashboard (prompts/leetcode-agent.md)
    # and reads these variables. session_id is also the get_current_code tool's path.
    return {
        "signed_url": signed.signed_url,
        "variables": {
            **interview_variables(
                problem.get("title") or problem["slug"].replace("-", " ").title(),
                description,
                opening_summary or description,
            ),
            "session_id": str(session_id) if session_id else "",
            "language": language,
        },
    }


@router.post("/turn")
def voice_turn(
    audio: UploadFile = File(...),
    user: dict = Depends(get_current_user),
):
    # Step 1: Speech to text
    audio_bytes = audio.file.read()
    if not audio_bytes:
        raise HTTPException(400, "Empty recording")

    recording = BytesIO(audio_bytes)
    recording.name = audio.filename or "recording.webm"

    transcript = get_elevenlabs().speech_to_text.convert(
        file=recording,
        model_id="scribe_v2",
    )
    user_text = transcript.text

    if not user_text.strip():
        raise HTTPException(400, "No speech detected")

    # Step 2: Gemini generates interviewer response
    response = get_gemini().models.generate_content(
        model="gemini-2.5-flash",
        contents=user_text,
        config={
            "system_instruction": (
                "You are Clario, a friendly technical interviewer. "
                "Ask one concise follow-up question at a time. "
                "Keep responses short and conversational."
            )
        },
    )
    response_text = response.text
    if not response_text:
        raise HTTPException(502, "Gemini returned no response")

    # Step 3: Text to speech
    audio_stream = get_elevenlabs().text_to_speech.convert(
        text=response_text,
        voice_id=settings.elevenlabs_voice_id,
        model_id="eleven_v3",
        output_format="mp3_44100_128",
    )
    audio_output = b"".join(audio_stream)

    # Step 4: Return playable audio
    return Response(content=audio_output, media_type="audio/mpeg")
