import { sessionRequestFor, type InterviewLaunch } from "./interviewModes";
import type { Language, Problem, TestsResponse } from "../types";
import { supabase } from "./supabase";
import { API_BASE_URL } from "./apiConfig";


/** The editor calls it "python3"; the backend executes "python". */
const BACKEND_LANGUAGE: Record<Language, "python" | "java"> = {
  python3: "python",
  java: "java",
};

/** Thrown when the backend responds with a non-2xx status. */
export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function request<T>(path: string, init: RequestInit = {}, authenticated = false): Promise<T> {
  const headers = new Headers(init.headers);
  if (authenticated && !(import.meta.env.DEV && import.meta.env.VITE_DEV_BYPASS_AUTH === "true")) {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (!session) throw new ApiError("Please sign in to continue.", 401);
    headers.set("Authorization", "Bearer " + session.access_token);
  }
  const response = await fetch(API_BASE_URL + path, { ...init, headers });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}.`;
    try {
      const body = (await response.json()) as { detail?: unknown };
      if (typeof body?.detail === "string") {
        message = body.detail;
      }
    } catch {
      // Non-JSON error body (e.g. a proxy/HTML error page); keep the default.
    }
    throw new ApiError(message, response.status);
  }

  return (await response.json()) as T;
}

/** GET /api/problems/{slug} */
export function getProblem(slug: string, signal?: AbortSignal): Promise<Problem> {
  return request<Problem>(`/api/problems/${encodeURIComponent(slug)}`, { signal });
}

export type RunTestsInput = {
  slug: string;
  language: Language;
  code: string;
  session_id?: string;
};

/** POST /run/tests — runs `code` against the problem's test cases. */
export function runTests(
  { slug, language, code, session_id }: RunTestsInput,
  signal?: AbortSignal,
): Promise<TestsResponse> {
  return request<TestsResponse>("/run/tests", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      slug,
      language: BACKEND_LANGUAGE[language],
      code,
      session_id,
    }),
    signal,
  }, Boolean(session_id));
}

export interface InterviewSession {
  id: string;
  mode?: string;
  problem_slug: string;
  language: Language;
  status: string;
  started_at: string;
  ended_at: string | null;
}

export function createSession(problem_slug: string, mode: "practice" | "full_mock" | "recommended" | "surprise" | "custom" | "company", language: Language) {
  return request<InterviewSession>("/api/sessions", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ problem_slug, mode, language }),
  }, true);
}

export function listSessions() {
  return request<(InterviewSession & Record<string, unknown>)[]>("/api/sessions", {}, true);
}

export function getSession(id: string, signal?: AbortSignal) {
  return request<InterviewSession & { problem: Problem | null; latest_code: string | null }>(
    "/api/sessions/" + encodeURIComponent(id), { signal }, true);
}

export function saveSnapshot(id: string, code: string) {
  return request<{ created_at: string; version: number | null }>("/api/sessions/" + encodeURIComponent(id) + "/snapshots", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }),
  }, true);
}

export function endSession(id: string) {
  return request<InterviewSession>("/api/sessions/" + encodeURIComponent(id) + "/end", { method: "PATCH" }, true);
}

  // Preserve Recommended and Custom as their own storage modes; Surprise me is stored as full_mock.
export async function createModeSession(selection: InterviewLaunch): Promise<InterviewSession> {
  // Execution and tests are Python-only, so every interview runs in Python; the editor
  // shows Java and C++ as display-only tabs.
  const body = sessionRequestFor({ ...selection, language: "python3" });
  return createSession(body.problem_slug, body.mode, body.language);
}

export function getRandomProblem(signal?: AbortSignal): Promise<Problem> {
  return request<Problem>("/api/problems/random", { signal });
}
export interface ScenarioSummary {
  slug: string; company: string; title: string; difficulty: "Easy" | "Medium" | "Hard";
}
export interface Scenario extends ScenarioSummary {
  prompt: string; starter_code: Partial<Record<Language, string>>;
}
export function listScenarios(signal?: AbortSignal): Promise<ScenarioSummary[]> {
  return request<ScenarioSummary[]>("/api/scenarios", { signal });
}
export function getScenario(slug: string, signal?: AbortSignal): Promise<Scenario> {
  return request<Scenario>("/api/scenarios/" + encodeURIComponent(slug), { signal });
}

export function getFeedbackHistory(signal?: AbortSignal): Promise<unknown[]> {
  return request<unknown[]>("/api/feedback", { signal }, true);
}
export function generateSessionFeedback(sessionId: string, refreshOrSignal?: boolean | AbortSignal): Promise<unknown> {
  const refreshDetails = refreshOrSignal === true;
  const signal = typeof refreshOrSignal === "object" ? refreshOrSignal : undefined;
  return request<unknown>("/api/feedback/" + encodeURIComponent(sessionId) + (refreshDetails ? "?refresh_details=true" : ""), { method: "POST", signal }, true);
}

export type FeedbackPreview = {
  synthetic: boolean;
  saved: boolean;
  evidence: { code: string; candidate_transcript: string };
  report: {
    summary: string;
    technical_score: number | null;
    reasoning_score: number | null;
    communication_score: number | null;
    overall_score: number | null;
    strengths: string[];
    weaknesses: string[];
    recommendations: string[];
    evidence_limitations: string[];
    technique_gaps?: { technique: string; evidence: string; practice: string }[];
    model: string;
  };
};
export function previewGeminiFeedback(): Promise<FeedbackPreview> {
  return request<FeedbackPreview>("/api/feedback/preview/two-sum", { method: "POST" }, true);
}

export function getSessionFeedback(sessionId: string, signal?: AbortSignal): Promise<import("./reportLoader").SessionFeedbackState> {
  return request<import("./reportLoader").SessionFeedbackState>("/api/feedback/" + encodeURIComponent(sessionId), { signal }, true);
}

export function listCompanies(signal?: AbortSignal): Promise<string[]> {
  return request<string[]>("/api/companies", { signal });
}
export function generateCompanyScenario(company: string, signal?: AbortSignal): Promise<Scenario> {
  return request<Scenario>("/api/scenarios/generate?" + new URLSearchParams({ company }), { signal });
}
export interface SystemDesignQuestion {
  slug: string; company: string; title: string; difficulty: string; prompt: string;
}
export function listSystemDesignQuestions(company: string, signal?: AbortSignal) {
  return request<{ questions: SystemDesignQuestion[] }>("/api/system-design?" + new URLSearchParams({ company }), { signal });
}
export async function runCompanyTests(slug: string, language: Language, code: string): Promise<TestsResponse> {
  if (language !== "python3") throw new Error("Company test execution currently supports Python only. You can still submit your Java solution for review.");
  const result = await request<{ all_passed: boolean; passed: number; total: number; results: { test_number: number; passed: boolean; status: string }[] }>("/api/run/candidate/tests", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ scenario_slug: slug, solution_code: code }),
  }, true);
  const failure = result.results.find(item => !item.passed);
  const status: TestsResponse["status"] = result.all_passed ? "Accepted" : failure?.status === "Time Limit Exceeded" ? "Time Limit Exceeded" : failure?.status === "Compile Error" ? "Compile Error" : failure?.status === "Runtime Error" || failure?.status === "Invalid Output" ? "Runtime Error" : "Wrong Answer";
  return { status, passed: result.passed, total: result.total,
    cases: result.results.map(item => ({ case: item.test_number, passed: item.passed, input: "Hidden", expected: "Hidden", output: null })), stdout: "", error: null };
}

export interface SystemDesignQuestionDetail {
  id: string;
  company: string;
  title: string;
  slug: string;
  prompt: string;
  difficulty: "easy" | "medium" | "hard";
  key_points: string[];
  follow_ups: string[];
  created_at: string;
}

export interface SystemDesignResponse {
  company: string;
  count: number;
  questions: SystemDesignQuestionDetail[];
}

export function getSystemDesignQuestions(
  company: string,
  signal?: AbortSignal
): Promise<SystemDesignResponse> {
  return request<SystemDesignResponse>(
    `/api/system-design?company=${encodeURIComponent(company)}`,
    { signal }
  );
}
