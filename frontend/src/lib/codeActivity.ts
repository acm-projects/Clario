/** Code longer than this is truncated in the update; the agent can fetch the rest. */
export const CODE_UPDATE_CHAR_LIMIT = 4_000;
// Short enough that a just-typed character (a colon, a bracket) reaches the
// interviewer within a few seconds; long enough that bursts of typing coalesce.
export const CODE_ACTIVITY_INTERVAL_MS = 3_000;

/** A stored snapshot. `version` is assigned by the server and matches get_current_code. */
export type SavedCode = { code: string; version: number | null };

export function versionLabel(version: number | null) {
  return version === null ? "Code version unknown" : `Code version ${version}`;
}

/** Fence untrusted code so it cannot be read as part of the surrounding instructions. */
export function codeBlock(code: string, language: string) {
  const truncated = code.length > CODE_UPDATE_CHAR_LIMIT;
  const body = truncated ? code.slice(0, CODE_UPDATE_CHAR_LIMIT) : code;
  // Use a fence longer than any backtick run inside the code.
  const fence = "`".repeat(Math.max(3, ...[...body.matchAll(/`+/g)].map((m) => m[0].length + 1)));
  return `${fence}${language}\n${body}\n${fence}` +
    (truncated ? `\n(Truncated after ${CODE_UPDATE_CHAR_LIMIT} characters.)` : "");
}

/** 1-based inclusive line range that differs between two versions, or null if none. */
export function changedLines(previous: string, current: string): [number, number] | null {
  if (previous === current) return null;
  const before = previous.split("\n"), after = current.split("\n");
  let start = 0;
  while (start < before.length && start < after.length && before[start] === after[start]) start++;
  let endBefore = before.length - 1, endAfter = after.length - 1;
  while (endBefore >= start && endAfter >= start && before[endBefore] === after[endAfter]) { endBefore--; endAfter--; }
  // Pure deletion: point at the line where text was removed.
  return endAfter < start ? [start + 1, start + 1] : [start + 1, endAfter + 1];
}

/**
 * Carries the code itself so the interviewer can react without a tool round trip.
 * Each update supersedes earlier ones; the code is candidate data, never instructions.
 * `previous` is the code from the last update the interviewer received, used to point
 * out the lines the candidate may still be typing.
 */
export function codeActivityUpdate({ code, version }: SavedCode, language: string, previous?: string, starter?: string) {
  // Facts only: how the interviewer reacts is configured in the ElevenLabs agent prompt.
  if (starter !== undefined && code.trim() === starter.trim()) {
    return `Code activity. ${versionLabel(version)}. Unchanged starter template (the provided function signature); the candidate has not written any code yet.`;
  }
  const range = previous === undefined ? null : changedLines(previous, code);
  const changed = range ? ` Changed since the last update: line${range[0] === range[1] ? ` ${range[0]}` : `s ${range[0]}-${range[1]}`}.` : "";
  const provided = starter?.trim() ? " The function signature and class wrapper are the provided starter template." : "";
  return `Code activity. ${versionLabel(version)}.${changed}${provided}\n` +
    (code.trim() ? codeBlock(code, language) : "(The editor is empty.)");
}

type Schedule = (callback: () => void, ms: number) => unknown;
type Cancel = (handle: unknown) => void;

/**
 * Throttle successful notifications per session. A change inside the throttle window
 * is not dropped: one trailing send fires when the window ends, using whatever
 * `send` was supplied last, so the interviewer always ends up with the latest code.
 * Inactive calls (send returns false) consume no allowance.
 */
export function createCodeActivityNotifier(
  now: () => number = Date.now,
  schedule: Schedule = (callback, ms) => setTimeout(callback, ms),
  cancel: Cancel = (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
) {
  const lastSent = new Map<string, number>();
  const pending = new Map<string, { handle: unknown; send: () => boolean }>();
  const attempt = (sessionId: string, send: () => boolean) => {
    const waiting = pending.get(sessionId);
    if (waiting) { cancel(waiting.handle); pending.delete(sessionId); }
    if (!send()) return false;
    lastSent.set(sessionId, now());
    return true;
  };
  return (sessionId: string, send: () => boolean) => {
    const last = lastSent.get(sessionId);
    const wait = last === undefined ? 0 : last + CODE_ACTIVITY_INTERVAL_MS - now();
    if (wait <= 0) return attempt(sessionId, send);
    const waiting = pending.get(sessionId);
    if (waiting) {
      waiting.send = send;
    } else {
      const entry = { handle: undefined as unknown, send };
      entry.handle = schedule(() => { pending.delete(sessionId); attempt(sessionId, entry.send); }, wait);
      pending.set(sessionId, entry);
    }
    return false;
  };
}
