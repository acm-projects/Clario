import test from 'node:test';
import assert from 'node:assert/strict';
import { InterviewNudges, interviewNudge, NUDGE_PREFIX, canNudge } from '../src/lib/interviewNudges.ts';

test('nudges every twelve seconds without duplicate ticks', () => {
  const clock = new InterviewNudges();
  assert.equal(clock.due(11.9, true), false);
  assert.equal(clock.due(12, true), true);
  assert.equal(clock.due(13, true), false);
  assert.equal(clock.due(24, true), true);
});
test('background throttling emits one current nudge without replaying missed intervals', () => {
  const clock = new InterviewNudges();
  assert.equal(clock.due(12, true), true);
  assert.equal(clock.due(185, true), true);
  assert.equal(clock.due(186, true), false);
  assert.equal(clock.due(192, true), true);
});
test('speaking defers a nudge and reconnect retains cadence', () => {
  const clock = new InterviewNudges();
  assert.equal(clock.due(12, false), false);
  assert.equal(clock.due(16, true), true);
  assert.equal(clock.due(17, true), false);
});
test('timer cue uses elapsed time and the current interview phase', () => {
  assert.ok(interviewNudge(61, false).startsWith(NUDGE_PREFIX));
  assert.match(interviewNudge(61, false), /61 seconds/);
  assert.match(interviewNudge(61, false), /phase: coding/);
  assert.match(interviewNudge(61, true), /after final submission/);
  // Behavior lives in the ElevenLabs prompt; cues only report facts.
  assert.doesNotMatch(interviewNudge(61, false), /ask|mention|never|do not/i);
});

test('hosted silence prompts cannot be followed by a second timer prompt five seconds later', () => {
  assert.equal(canNudge(35000, 30000, false), false);
  assert.equal(canNudge(41999, 30000, false), false);
  assert.equal(canNudge(42000, 30000, false), true);
  assert.equal(canNudge(42000, 30000, true), false);
});

test('run cue reports the pass count as a fact', async () => {
  const { runFinishedCue } = await import('../src/lib/interviewNudges.ts');
  assert.equal(runFinishedCue('completed', { passed: 3, total: 3 }), '[Run finished] 3 of 3 tests passed.');
  assert.match(runFinishedCue('unavailable'), /unavailable/);
});
