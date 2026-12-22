import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ARCHIVAL_QUIZ_QUESTIONS,
  computeQuizScoreSummary,
  createInitialQuizState,
  recordQuizAnswer,
  resolveUnlockedBadges,
} from './archivalQuiz';

test('recordQuizAnswer tracks streaks, deduplicates correctIds, and unlocks badges', () => {
  let state = createInitialQuizState();
  state = recordQuizAnswer(state, ARCHIVAL_QUIZ_QUESTIONS[0].id, true, '2026-01-01T00:00:00Z');
  assert.equal(state.correctIds.length, 1);
  assert.equal(state.currentStreak, 1);
  assert.equal(state.unlockedBadgeIds.length, 0);

  state = recordQuizAnswer(state, ARCHIVAL_QUIZ_QUESTIONS[1].id, true, '2026-01-01T00:01:00Z');
  assert.equal(state.correctIds.length, 2);
  assert.ok(state.unlockedBadgeIds.includes('badge-observer'));

  state = recordQuizAnswer(state, ARCHIVAL_QUIZ_QUESTIONS[2].id, true, '2026-01-01T00:02:00Z');
  assert.equal(state.bestStreak, 3);
  assert.ok(state.unlockedBadgeIds.includes('badge-streak'));

  // Wrong answer resets currentStreak but preserves bestStreak & unlocked badges
  state = recordQuizAnswer(state, ARCHIVAL_QUIZ_QUESTIONS[3].id, false, '2026-01-01T00:03:00Z');
  assert.equal(state.currentStreak, 0);
  assert.equal(state.bestStreak, 3);
  assert.ok(state.unlockedBadgeIds.includes('badge-streak'));
});

test('computeQuizScoreSummary calculates accuracy and completion percentages safely', () => {
  const empty = computeQuizScoreSummary(createInitialQuizState());
  assert.equal(empty.accuracyPct, 0);
  assert.equal(empty.completionPct, 0);

  let s = createInitialQuizState();
  s = recordQuizAnswer(s, 'a', true);
  s = recordQuizAnswer(s, 'b', true);
  s = recordQuizAnswer(s, 'c', true);
  s = recordQuizAnswer(s, 'd', false);
  const summary = computeQuizScoreSummary(s, 8);
  assert.equal(summary.correct, 3);
  assert.equal(summary.accuracyPct, 75);
  assert.equal(summary.completionPct, 38);
});

test('resolveUnlockedBadges unlocks Chief Curator when all 8 are correct', () => {
  const badges = resolveUnlockedBadges({
    correctIds: ARCHIVAL_QUIZ_QUESTIONS.map((q) => q.id),
    bestStreak: 8,
  });
  assert.ok(badges.includes('badge-curator'));
  assert.ok(badges.includes('badge-archivist'));
  assert.ok(badges.includes('badge-observer'));
});
