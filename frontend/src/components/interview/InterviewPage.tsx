import "./sandbox-skin.css";
import ProblemLoading from "../ui/ProblemLoading";
import { useSandboxAppearance } from "../../lib/appearance";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { TopBar } from "./TopBar";
import { ProblemPanel } from "./ProblemPanel";
import { TestResultPanel, type ExecutionTab } from "./TestResultPanel";
import { CodePanel } from "./CodePanel";
import { VideoCallPanel } from "./VideoCallPanel";
import { ResizableSplit } from "./ResizableSplit";
import { session } from "./data";
import { type Problem, type TestsResponse } from "../../types";
import { modeLabels, parseInterviewMode, type InterviewMode } from "../../lib/interviewModes";
import { ApiError, getProblem, runTests, runCompanyTests, getSession, saveSnapshot, endSession, createModeSession } from "../../lib/api";
import { request } from "../../lib/api";
import type { VoiceControls } from "../../lib/interviewVoice";
import { useCodeSnapshots } from "../../lib/useCodeSnapshots";
import { codeActivityUpdate } from "../../lib/codeActivity";
import { isCompletedSessionError } from "../../lib/snapshotWriter";

function InterviewPage() {
  const navigate = useNavigate();
  const { problemId } = useParams<{ problemId: string }>();
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session");
  const [clock, setClock] = useState<{ start: number; end?: number }>(() => ({ start: Date.now() }));
  const [ending, setEnding] = useState(false);
  const endingRef = useRef(false);
  const createdSession = useRef<string | null>(null);
  const sessionCreation = useRef<ReturnType<typeof createModeSession> | null>(null);
  const voiceControls = useRef<VoiceControls>(null);
  // Saved session for this room (from the URL or created on load); drives autosave and run logging.
  const [liveSessionId, setLiveSessionId] = useState<string | null>(sessionId);
  const [submitted, setSubmitted] = useState(false);
  const submittedRef = useRef(false);
  const [reviewing, setReviewing] = useState(false);
  const [reviewStatus, setReviewStatus] = useState("");
  const requestedMode = parseInterviewMode(searchParams.get("mode")) ?? "custom";
  const [activeMode, setActiveMode] = useState<InterviewMode>(requestedMode);
  const isMock = activeMode === "surprise_me" || activeMode === "company";
  const [problem, setProblem] = useState<Problem | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "not-found" | "server-error">("loading");
  const [openInfo, setOpenInfo] = useState<"topics" | "hint" | null>(null);
  const [language, setLanguage] = useState<"python3" | "java">("python3");
  const [code, setCode] = useState("");
  // The platform's Python starter (function signature), so Cue never credits it to the candidate.
  const starterRef = useRef("");
  const [runResult, setRunResult] = useState<TestsResponse | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [executionTab, setExecutionTab] = useState<ExecutionTab>("testcases");
  const [resultsSplitSize, setResultsSplitSize] = useState<number | undefined>(undefined);
  const theme = useSandboxAppearance();
  // Autosave keeps the interviewer's get_current_code tool current, and each saved
  // version reaches the call as a versioned "Code activity" update that the backend
  // prompt tells Cue to react to.
  const snapshots = useCodeSnapshots(liveSessionId, code, loadState === "ready" && !ending && !submitted,
    (_id, saved, previous) => voiceControls.current?.sendContext(codeActivityUpdate(saved, language, previous, starterRef.current)) ?? false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProblem() {
      submittedRef.current = false; setSubmitted(false); setReviewStatus("");
      setProblem(null);
      setLoadState("loading");
      setRunResult(null);
      setRunError(null);

      if (!problemId) {
        setLoadState("not-found");
        return;
      }

      try {
        if (sessionId) {
          const saved = await getSession(sessionId, controller.signal);
          if (controller.signal.aborted) return;
          if (saved.status === "completed") {
            navigate("/report/" + encodeURIComponent(sessionId), { replace: true });
            return;
          }
          const start = Date.parse(saved.started_at);
          const end = saved.ended_at ? Date.parse(saved.ended_at) : NaN;
          setClock({ start: Number.isFinite(start) ? start : Date.now(), ...(Number.isFinite(end) ? { end } : {}) });
          setActiveMode(parseInterviewMode(saved.mode) ?? requestedMode);
          if (saved.problem_slug !== problemId) throw new Error("Session problem mismatch.");
          const loaded = saved.problem ?? await getProblem(problemId, controller.signal);
          // Interviews always run in Python (Piston and the tests are Python-only);
          // Java and C++ are display-only tabs in the editor.
          starterRef.current = loaded.starter_code.python3 ?? "";
          const python = saved.language === "python3" && saved.latest_code !== null ? saved.latest_code : starterRef.current;
          setProblem({ ...loaded, starter_code: { python3: python, java: loaded.starter_code.java ?? "" } });
          setLanguage("python3");
          setCode(python);
        } else {
          const loaded = await getProblem(problemId, controller.signal);
          if (controller.signal.aborted) return;
          sessionCreation.current ??= createModeSession({ mode: requestedMode === "company" ? "custom" : requestedMode, problemSlug: loaded.slug, language: "python3" });
          const saved = await sessionCreation.current;
          createdSession.current = saved.id;
          if (controller.signal.aborted) return;
          setLiveSessionId(saved.id);
          setProblem(loaded);
          starterRef.current = loaded.starter_code.python3 ?? "";
          setCode(starterRef.current);
        }
        try {
          const final = JSON.parse(sessionStorage.getItem("clario:submitted:" + (sessionId ?? createdSession.current)) || "null");
          if (final && typeof final.code === "string" && final.language === "python3") {
            setCode(final.code); setLanguage("python3"); submittedRef.current = true; setSubmitted(true);
            setProblem(previous => previous ? { ...previous, starter_code: { ...previous.starter_code, python3: final.code } } : previous);
            setReviewStatus("Final code submitted. Follow-up questions are now in progress.");
          }
        } catch { /* Storage can be unavailable. */ }
        setLoadState("ready");
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        setLoadState(
          error instanceof ApiError && error.status === 404 ? "not-found" : "server-error",
        );
      }
    }

    void loadProblem();
    return () => controller.abort();
  }, [problemId, sessionId, requestedMode, navigate]);

  const ensureSession = async () => {
    const existing = sessionId ?? createdSession.current ?? (sessionCreation.current ? (await sessionCreation.current).id : null);
    if (!existing) throw new Error("The interview session is not ready yet.");
    return existing;
  };

  const handleEndInterview = async () => {
    if (endingRef.current || !problem) return;
    endingRef.current = true;
    snapshots.stop();
    setEnding(true);
    setRunError(null);
    try {
      const evidence = await voiceControls.current?.finish();
      let reportSessionId = sessionId ?? createdSession.current;
      if (!reportSessionId) {
        const saved = await createModeSession({ mode: activeMode === "company" ? "custom" : activeMode, problemSlug: problem.slug, language });
        reportSessionId = saved.id;
        createdSession.current = saved.id;
      }
      await snapshots.save(reportSessionId, code);
      if (evidence) await request(`/api/sessions/${encodeURIComponent(reportSessionId)}/evidence`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(evidence),
      }, true);
      try {
        await endSession(reportSessionId);
      } catch (error) {
        if (!isCompletedSessionError(error)) throw error;
      }
      navigate("/report/" + encodeURIComponent(reportSessionId));
    } catch (error) {
      setRunError(error instanceof Error ? error.message : "Could not save your interview. Please try again.");
      setExecutionTab("results");
      setResultsSplitSize(45);
    } finally {
      setEnding(false);
      endingRef.current = false;
    }
  };

  const reviewCode = async () => {
    if (submittedRef.current || reviewing || ending || running || !voiceControls.current) return;
    submittedRef.current = true;
    setReviewing(true); setRunError(null); setReviewStatus("");
    try {
      if (sessionId ?? createdSession.current) await saveSnapshot((sessionId ?? createdSession.current)!, code);
      await voiceControls.current.reviewCode(code);
      setSubmitted(true);
      try { sessionStorage.setItem("clario:submitted:" + (sessionId ?? createdSession.current), JSON.stringify({code, language})); } catch { /* Keep the active session locked. */ }
      setReviewStatus("Final code submitted. Follow-up questions are now in progress.");
    } catch (error) {
      submittedRef.current = false;
      setRunError(error instanceof Error ? error.message : "Could not send your code to the duck.");
      setExecutionTab("results"); setResultsSplitSize(45);
    } finally { setReviewing(false); }
  };

  const runCode = async () => {
    if (submittedRef.current || running || reviewing || ending) return;
    if (!problem) {
      setRunError("Problem data is not available.");
      return;
    }

    setRunning(true);
    setExecutionTab("results");
    setResultsSplitSize(45);
    setRunError(null);
    setRunResult(null);

    const sourceCode = code;
    const run_id = crypto.randomUUID();
    const files = { [language === "python3" ? "main.py" : "Main.java"]: sourceCode };
    voiceControls.current?.observeRun({ run_id, language, phase: "running", files });
    try {
      if (sessionId ?? createdSession.current) await saveSnapshot((sessionId ?? createdSession.current)!, sourceCode);
      const runSessionId = sessionId ?? createdSession.current ?? undefined;
      const result = activeMode === "company" ? await runCompanyTests(problem.slug, language, sourceCode) : await runTests({ slug: problem.slug, language, code: sourceCode, session_id: runSessionId });
      setRunResult(result);
      voiceControls.current?.observeRun({ run_id, language, phase: "completed", files, result });
    } catch (error) {
      voiceControls.current?.observeRun({ run_id, language, phase: "unavailable", files, result: { error: error instanceof Error ? error.message : "Execution unavailable" } });
      setRunError(error instanceof Error ? error.message : "Unable to run code.");
    } finally {
      setRunning(false);
    }
  };

  if (loadState === "loading" || (loadState === "ready" && !problem)) {
    return <ProblemLoading fullScreen dark={theme === "dark"} />;
  }

  if (loadState !== "ready" || !problem) {
    const message = {
      loading: "Loading problem…",
      ready: "Loading problem…",
      "not-found": "Problem not found",
      "server-error": "Couldn't reach the server",
    }[loadState];

    return (
      <main
        className="flex min-h-screen items-center justify-center bg-[#0a1120] px-6 text-center text-lg font-semibold text-white"
        role="status"
        aria-live="polite"
      >
        {message}
      </main>
    );
  }

  return (
    <div data-theme={theme} className={"interview-page [--sandbox-blue:#4c68c4] [--sandbox-blue-hover:#3f59ae] [&.interview-page[data-theme=dark]]:[--page-bg:#0a1120] [&.interview-page[data-theme=dark]]:[--panel-bg:#0f1a2e] [&.interview-page[data-theme=dark]]:[--line:#34445e] [&.interview-page[data-theme=dark]]:[--text-main:#f4f7fc] [&.interview-page[data-theme=dark]]:[--text-body:#c3cde0] [&.interview-page[data-theme=dark]]:[--text-muted:#8a97ad] [&.interview-page[data-theme=dark]]:[--surface:#1a2842] [&.interview-page[data-theme=dark]]:[--surface-hover:#22345a] [&.interview-page[data-theme=dark]]:[--code-surface:#16233b] [&.interview-page[data-theme=dark]]:[--video-self:#0c1626] [&.interview-page[data-theme=dark]]:[--video-interviewer:var(--sandbox-blue)] [&.interview-page[data-theme=dark]]:[--avatar-ring:#0c1a30] [&.interview-page[data-theme=dark]]:[--accent-text:#6fa4ee] [&.interview-page[data-theme=dark]]:[--wave-a:#1c3d73] [&.interview-page[data-theme=dark]]:[--wave-b:#2c5ba8] [&.interview-page[data-theme=dark]]:[color-scheme:dark] [&.interview-page[data-theme=dark]]:[--editor-footer-bg:#0f1a2e] [&.interview-page[data-theme=dark]]:[--editor-footer-text:#a9bce0] [&.interview-page[data-theme=light]]:[--page-bg:var(--page-background)] [&.interview-page[data-theme=light]]:[--panel-bg:#fff] [&.interview-page[data-theme=light]]:[--line:transparent] [&.interview-page[data-theme=light]]:[--text-main:#292929] [&.interview-page[data-theme=light]]:[--text-body:#454545] [&.interview-page[data-theme=light]]:[--text-muted:#666] [&.interview-page[data-theme=light]]:[--surface:#fbf4df] [&.interview-page[data-theme=light]]:[--surface-hover:#f6e9bf] [&.interview-page[data-theme=light]]:[--code-surface:#fbf4df] [&.interview-page[data-theme=light]]:[--video-self:#fbf4df] [&.interview-page[data-theme=light]]:[--video-interviewer:var(--sandbox-blue)] [&.interview-page[data-theme=light]]:[--avatar-ring:#e8efff] [&.interview-page[data-theme=light]]:[--accent-text:#454545] [&.interview-page[data-theme=light]]:[--wave-a:#527db5] [&.interview-page[data-theme=light]]:[--wave-b:#2c5ba8] [&.interview-page[data-theme=light]]:[color-scheme:light] [&.interview-page[data-theme=light]]:[--editor-footer-bg:#fff] [&.interview-page[data-theme=light]]:[--editor-footer-text:#587096] [&.interview-page_.theme-panel]:[border-color:var(--line)] [&.interview-page_.theme-panel]:[background-color:var(--panel-bg)] [&.interview-page_.theme-border]:[border-color:var(--line)] [&.interview-page_.theme-main-text]:[color:var(--text-main)] [&.interview-page_.theme-body-text]:[color:var(--text-body)] [&.interview-page_.theme-muted-text]:[color:var(--text-muted)] [&.interview-page_.theme-surface]:[background-color:var(--surface)] [&.interview-page_.theme-surface-hover:hover]:[background-color:var(--surface-hover)] [&.interview-page_.theme-code-surface]:[background-color:var(--code-surface)] [&.interview-page_.theme-video-self]:[border-color:var(--line)] [&.interview-page_.theme-video-self]:[background-color:var(--video-self)] [&.interview-page_.theme-video-interviewer]:[background-color:var(--video-interviewer)] [&.interview-page_.theme-avatar-ring]:[--tw-ring-color:var(--avatar-ring)] [&.interview-page_.problem-title]:[font-size:24px] [&.interview-page_header_>_div:nth-child(2)_>_button:first-child]:[border:1px_solid_var(--line)] [&.interview-page_header_>_div:nth-child(2)_>_button:first-child]:[border-radius:11px] [&.interview-page_header_>_div:nth-child(2)_>_button:first-child]:[background:var(--sandbox-blue)] [&.interview-page_header_>_div:nth-child(2)_>_button:first-child]:[color:#fff] [&.interview-page_header_>_div:nth-child(2)_>_button:first-child:hover]:[background:var(--sandbox-blue-hover)] [&.interview-page_button:focus-visible]:[outline:2px_solid_#305ed1] [&.interview-page_button:focus-visible]:[outline-offset:3px] [&.interview-page_summary:focus-visible]:[outline:2px_solid_#305ed1] [&.interview-page_summary:focus-visible]:[outline-offset:3px] [@media_(max-width:_950px)]:[&.interview-page]:[height:auto] [@media_(max-width:_950px)]:[&.interview-page]:[min-height:100vh] [@media_(max-width:_950px)]:[&.interview-page]:[overflow:auto] [@media_(max-width:_950px)]:[&.interview-page_header]:[flex-wrap:wrap] [@media_(max-width:_950px)]:[&.interview-page_header]:[height:auto] [@media_(max-width:_950px)]:[&.interview-page_header]:[min-height:110px] [@media_(max-width:_950px)]:[&.interview-page_header]:[gap:12px] [@media_(max-width:_950px)]:[&.interview-page_header]:[padding:12px_16px] [@media_(max-width:_950px)]:[&.interview-page_header_>_div:nth-child(2)]:[position:static] [@media_(max-width:_950px)]:[&.interview-page_header_>_div:nth-child(2)]:[transform:none] [@media_(max-width:_950px)]:[&.interview-page_header_>_div:nth-child(2)]:[order:3] [@media_(max-width:_950px)]:[&.interview-page_header_>_div:nth-child(2)]:[width:100%] [@media_(max-width:_950px)]:[&.interview-page_header_>_div:nth-child(2)]:[justify-content:center] [&.interview-page_.sandbox-code_>_div:last-child]:[background:var(--editor-footer-bg)] [&.interview-page_.sandbox-code_>_div:last-child]:[color:var(--editor-footer-text)] [&.interview-page_.sandbox-code_>_div:last-child]:[border-color:var(--line)] [&.interview-page_.sandbox-code_>_div:last-child_.theme-muted-text]:[color:var(--editor-footer-text)] [&.interview-page_.sandbox-problem_nav]:[border-color:var(--line)] [&.interview-page_.sandbox-problem_pre]:[border-color:var(--line)] [&.interview-page_.sandbox-theme-toggle_button[aria-pressed=true]]:[background:#fac52e] [&.interview-page_.sandbox-theme-toggle_button[aria-pressed=true]]:[color:#122b50] [&.interview-page[data-theme=dark]_.difficulty-easy]:[background:#173a2c] [&.interview-page[data-theme=dark]_.difficulty-easy]:[color:#79dfac] [&.interview-page[data-theme=dark]_.difficulty-easy]:[border-color:#397653] [&.interview-page[data-theme=dark]_.difficulty-medium]:[background:#3a3217] [&.interview-page[data-theme=dark]_.difficulty-medium]:[color:#f0cf76] [&.interview-page[data-theme=dark]_.difficulty-medium]:[border-color:#806a2b] [&.interview-page[data-theme=dark]_.difficulty-hard]:[background:#3a1c20] [&.interview-page[data-theme=dark]_.difficulty-hard]:[color:#ffa2ac] [&.interview-page[data-theme=dark]_.difficulty-hard]:[border-color:#8d4550] [&.interview-page[data-theme=dark]_.sandbox-result-count]:[background:#3a3217] [&.interview-page[data-theme=dark]_.sandbox-result-count]:[color:#f0cf76] [&.interview-page[data-theme=dark]_.sandbox-result-count]:[border-color:#806a2b] [&.interview-page[data-theme=dark]_.sandbox-case.failed]:[background:#3a1c20] [&.interview-page[data-theme=dark]_.sandbox-case.failed]:[color:#ffa2ac] [&.interview-page[data-theme=dark]_.sandbox-case.failed]:[border-color:#aa5360] [&.interview-page[data-theme=dark]_.sandbox-case.failed_>_span:nth-of-type(2)]:[color:#ffa2ac] [&.interview-page[data-theme=dark]_.sandbox-case.failed_.sandbox-case-dot]:[background:#ff8796] [&.interview-page[data-theme=dark]_.sandbox-case.passed_.sandbox-case-dot]:[background:#79a9ff] [&.interview-page[data-theme=dark]_button:focus-visible]:[outline-color:#fac52e] [&.interview-page[data-theme=dark]_summary:focus-visible]:[outline-color:#fac52e] [&.interview-page_.sandbox-layout]:[display:flex] [&.interview-page_.sandbox-input-cases_.sandbox-case]:[border:0] [&.interview-page_.sandbox-input-cases_.sandbox-case]:[border-radius:18px] [&.interview-page[data-theme=light]_.sandbox-input-cases_.sandbox-case.failed]:[background:var(--surface)] [&.interview-page[data-theme=light]_.sandbox-input-cases_.sandbox-case.failed]:[color:#cc3c09] [&.interview-page[data-theme=light]_.sandbox-input-cases_.sandbox-case.failed_>_span:nth-of-type(2)]:[color:#cc3c09] [&.interview-page[data-theme=light]_.sandbox-input-cases_.sandbox-case.failed_.sandbox-case-dot]:[background:#cc3c09] relative flex h-screen flex-col overflow-hidden bg-[var(--page-bg)] font-sans text-[var(--text-main)]"}>
      <TopBar
        timer="00:00"
        startedAt={clock.start}
        endedAt={clock.end}
        modeLabel={modeLabels[activeMode]}
        onRun={runCode}
        onSubmit={() => void reviewCode()}
        running={running || ending || reviewing}
        runLabel="Run Tests"
        submitted={submitted}
      />
      {reviewStatus && <p role="status" className="theme-surface theme-body-text px-5 py-2 text-sm">{reviewStatus}</p>}

      <main className={"sandbox-layout [&.sandbox-layout]:[display:grid] [&.sandbox-layout]:[grid-template-columns:minmax(0,_1fr)_minmax(290px,_24.2%)] [&.sandbox-layout]:[gap:16px] [&.sandbox-layout]:[flex:1] [&.sandbox-layout]:[min-height:0] [&.sandbox-layout]:[padding:16px] [@media_(max-width:_950px)]:[&.sandbox-layout]:[grid-template-columns:minmax(0,_1fr)] [@media_(max-width:_600px)]:[&.sandbox-layout]:[padding:10px] [@media_(max-width:_600px)]:[&.sandbox-layout]:[gap:10px] [&.sandbox-layout_>_.resizable-split]:[flex:1] [@media_(max-width:_950px)]:[&.sandbox-layout_>_.resizable-split-horizontal]:[height:auto] [@media_(max-width:_950px)]:[&.sandbox-layout_>_.resizable-split-horizontal]:[grid-template-columns:minmax(0,_1fr)]! [@media_(max-width:_950px)]:[&.sandbox-layout_>_.resizable-split-horizontal]:[gap:16px] [@media_(max-width:_950px)]:[&.sandbox-layout_>_.resizable-split-horizontal_>_[role=separator]]:[display:none] [@media_(max-width:_950px)]:[&.sandbox-layout_>_.resizable-split-horizontal_>_div:first-child]:[height:850px] [@media_(max-width:_600px)]:[&.sandbox-layout_>_.resizable-split-horizontal_>_div:first-child]:[height:1100px]"}>
        <ResizableSplit direction="horizontal" storageKey="clario-sandbox-call-width" initialSize={76}
          label="Resize workspace and interview call"
          first={
            <ResizableSplit direction="vertical" storageKey="clario-sandbox-results-height" initialSize={81} size={resultsSplitSize} onSizeChange={setResultsSplitSize}
              label="Resize editor and test results"
              first={
                <ResizableSplit direction="horizontal" storageKey="clario-sandbox-problem-width" initialSize={36}
                  label="Resize problem and code editor"
                  first={<ProblemPanel problem={problem} solved={runResult?.status === "Accepted"} />}
                  second={<CodePanel readOnly={submitted} key={sessionId ?? problem.slug} starterCode={problem.starter_code} theme={theme}
                    onChange={(nextLanguage, nextCode) => { if (submittedRef.current) return; setLanguage(nextLanguage); setCode(nextCode); }} />}
                />
              }
              second={<TestResultPanel descriptionHtml={problem.description_html} tab={executionTab} onTabChange={setExecutionTab} running={running} starterCode={problem.starter_code.python3} testcases={problem.example_testcases} result={runResult} error={runError} />}
            />
          }
          second={
        <div className={"sandbox-call [&.sandbox-call]:[border-radius:18px] [&.sandbox-call]:[display:flex] [&.sandbox-call]:[flex-direction:column] [&.sandbox-call]:[min-height:0] [&.sandbox-call]:[border:1px_solid_var(--line)] [&.sandbox-call]:[background:var(--panel-bg)] [&.sandbox-call]:[padding:16px] [@media_(max-width:_1150px)]:[&.sandbox-call]:[padding:12px] [@media_(max-width:_950px)]:[&.sandbox-call]:[min-height:440px]"}>
          <div className={"sandbox-call-heading [&.sandbox-call-heading]:[position:relative] [&.sandbox-call-heading]:[display:flex] [&.sandbox-call-heading]:[justify-content:space-between] [&.sandbox-call-heading]:[align-items:center] [&.sandbox-call-heading]:[gap:8px] [&.sandbox-call-heading]:[padding-bottom:12px] [&.sandbox-call-heading_h2]:[font-size:18px] [&.sandbox-call-heading_h2]:[font-weight:600] [@media_(max-width:_1150px)]:[&.sandbox-call-heading_h2]:[font-size:15px]"}>
            <h2>Interview call</h2>
            <div className="flex gap-2">
              {!isMock && (["topics", "hint"] as const).map((item) => (
                <button key={item} className={`rounded-lg border border-[var(--line)] px-3 py-2 text-[13px] transition-colors ${openInfo === item ? "bg-[#3054ed] text-white" : "bg-[var(--panel-bg)] hover:bg-[var(--surface-hover)]"}`} aria-expanded={openInfo === item}
                  aria-controls="sandbox-info" onClick={() => setOpenInfo(openInfo === item ? null : item)}
                  onKeyDown={(event) => { if (event.key === "Escape") setOpenInfo(null); }}>
                  {item === "topics" ? "Topics" : "Hint"}
                </button>
              ))}
            </div>
            {!isMock && openInfo && <div id="sandbox-info"
              className="absolute inset-x-0 top-full z-20 max-h-60 overflow-y-auto rounded-xl border border-[var(--line)] bg-[var(--panel-bg)] p-4 shadow-lg"
              role="region" aria-label={openInfo === "topics" ? "Problem topics" : "Problem hint"}
              onKeyDown={(event) => { if (event.key === "Escape") setOpenInfo(null); }}>
              <p className="theme-main-text mb-3 text-sm font-semibold">{openInfo === "topics" ? "Topics" : "Hint"}</p>
              {openInfo === "topics" ? <div className="flex flex-wrap gap-2">
                {problem.topics.length ? problem.topics.map((topic) => <span key={topic}
                  className="theme-surface theme-body-text max-w-full rounded-lg px-3 py-1.5 text-xs [overflow-wrap:anywhere]">{topic}</span>)
                  : <p className="theme-muted-text text-sm">No topics available.</p>}
              </div> : <p className="theme-muted-text text-sm">Hints coming soon.</p>}
            </div>}
          </div>
          <VideoCallPanel key={sessionId ?? createdSession.current ?? problem.slug} finalSubmission={submitted ? code : undefined} controlsRef={voiceControls} ensureSession={ensureSession} ending={ending} round={session.round} interviewer={session.interviewer} problemSlug={problem.slug}
            onVoiceStarted={() => {
              // Give Cue the current code as soon as the call connects, before any new edit.
              const id = liveSessionId ?? sessionId ?? createdSession.current;
              const saved = id ? snapshots.latestSaved(id) : null;
              voiceControls.current?.sendContext(codeActivityUpdate(saved ?? { code, version: null }, language, undefined, starterRef.current));
            }}
            onEndInterview={handleEndInterview} />
        </div>
          }
        />
      </main>
    </div>
  );
}

export default function InterviewRoom() {
  const [searchParams] = useSearchParams();
  return <InterviewPage key={searchParams.get("session") ?? window.location.pathname}/>;
}
