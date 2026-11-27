/**
 * Seconds of interviewer silence before a code-check cue. Just above ElevenLabs' 10s turn
 * timeout so the two do not collide, and short enough that a quiet candidate hears about
 * their code within a few seconds of the hosted prompt.
 */
export const NUDGE_INTERVAL_SECONDS = 12;

/** Wall-clock cadence survives timer throttling without replaying missed nudges. */
export class InterviewNudges {
  private lastSlot = 0;
  private readonly interval: number;
  constructor(interval = NUDGE_INTERVAL_SECONDS) { this.interval = interval; }
  due(elapsedSeconds: number, ready: boolean): boolean {
    const slot = Math.floor(Math.max(0, elapsedSeconds) / this.interval);
    if (!ready || slot <= this.lastSlot) return false;
    this.lastSlot = slot;
    return true;
  }
}
export const NUDGE_PREFIX = "[Interview time check]";
export function interviewNudge(elapsedSeconds: number, submitted: boolean): string {
  return `${NUDGE_PREFIX} The candidate has been quiet. ${Math.floor(elapsedSeconds)} seconds into the interview; phase: ${submitted ? "after final submission" : "coding"}.`;
}

/** Provider silence prompts and client timers share a minimum speaking gap. */
export function canNudge(now: number, lastAgentTurn: number, speaking: boolean, intervalSeconds = NUDGE_INTERVAL_SECONDS): boolean {
  return !speaking && now - lastAgentTurn >= intervalSeconds * 1000;
}

export const RUN_CUE_PREFIX = "[Run finished]";
/** Sent as a user message so the interviewer replies now; a contextual update alone never gets a reply. */
export function runFinishedCue(phase: "completed" | "unavailable", result?: unknown): string {
  if (phase === "unavailable") return `${RUN_CUE_PREFIX} The test runner was unavailable for this run.`;
  const counts = result && typeof result === "object" ? result as { passed?: unknown; total?: unknown } : {};
  return typeof counts.passed === "number" && typeof counts.total === "number"
    ? `${RUN_CUE_PREFIX} ${counts.passed} of ${counts.total} tests passed.`
    : `${RUN_CUE_PREFIX} Results are in the latest Execution update.`;
}
