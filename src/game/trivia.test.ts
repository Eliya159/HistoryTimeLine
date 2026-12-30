import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ERA_ORDER, ERA_TIMELINE_META } from '../data/erasData';
import { TRIVIA_QUESTIONS, type TriviaOptionId } from '../data/triviaData';
import {
  TRIVIA_QUIZ_LENGTH,
  buildTriviaDeck,
  computeTriviaSummary,
  evaluateTriviaAnswer,
  getTriviaRank,
} from './trivia';
import {
  createInitialProgress,
  parseProgress,
  recordTriviaResult,
  serializeProgress,
} from './rules';

describe('Timeline Trivia Question Bank', () => {
  it('contains at least 2 distinct valid questions for each of the 14 eras (28 total)', () => {
    assert.equal(TRIVIA_QUESTIONS.length, 28);

    const seenIds = new Set<string>();
    const perEra = new Map<string, number>();

    for (const q of TRIVIA_QUESTIONS) {
      assert.ok(!seenIds.has(q.id), `Duplicate trivia question id: ${q.id}`);
      seenIds.add(q.id);
      assert.ok(ERA_ORDER.includes(q.eraId), `Unknown eraId: ${q.eraId}`);
      assert.ok(q.question.trim().length > 8, `Question too short: ${q.id}`);
      assert.ok(q.explanation.trim().length > 10, `Explanation too short: ${q.id}`);
      assert.equal(q.options.length, 4, `Expected 4 options for ${q.id}`);

      const optIds = new Set(q.options.map((o) => o.id));
      assert.equal(optIds.size, 4, `Option IDs must be unique for ${q.id}`);
      assert.ok(optIds.has(q.correctOptionId), `Missing correctOptionId for ${q.id}`);
      for (const opt of q.options) {
        assert.ok(opt.label.trim().length > 0, `Empty option label for ${q.id}`);
      }

      perEra.set(q.eraId, (perEra.get(q.eraId) ?? 0) + 1);
    }

    for (const eraId of ERA_ORDER) {
      assert.ok(
        (perEra.get(eraId) ?? 0) >= 2,
        `Era ${eraId} should have at least 2 trivia questions`,
      );
    }
  });
});

describe('buildTriviaDeck & evaluation logic', () => {
  it('builds a balanced 12-question chronological deck across 12 distinct eras and all 3 epochs', () => {
    const deck = buildTriviaDeck('chronological', 42);
    assert.equal(deck.length, TRIVIA_QUIZ_LENGTH);
    assert.equal(deck.length, 12);

    const eraSet = new Set(deck.map((q) => q.eraId));
    assert.equal(eraSet.size, 12, 'All 12 questions should come from 12 distinct eras');

    // Verify strictly chronological ordering along ERA_ORDER
    for (let i = 1; i < deck.length; i++) {
      const prevIdx = ERA_ORDER.indexOf(deck[i - 1].eraId);
      const currIdx = ERA_ORDER.indexOf(deck[i].eraId);
      assert.ok(
        currIdx > prevIdx,
        `Expected chronological order: ${deck[i - 1].eraId} (${prevIdx}) < ${deck[i].eraId} (${currIdx})`,
      );
    }

    // Verify all 3 epochs are covered (5 ancient, 4 medieval, 3 modern)
    const epochCounts = { ancient: 0, medieval: 0, modern: 0 };
    for (const q of deck) {
      epochCounts[ERA_TIMELINE_META[q.eraId].epoch] += 1;
    }
    assert.equal(epochCounts.ancient, 5);
    assert.equal(epochCounts.medieval, 4);
    assert.equal(epochCounts.modern, 3);
  });

  it('builds a 12-question shuffled deck and varies selection across seeds', () => {
    const deckA = buildTriviaDeck('shuffled', 101);
    const deckB = buildTriviaDeck('shuffled', 9999);
    assert.equal(deckA.length, 12);
    assert.equal(deckB.length, 12);
    assert.equal(new Set(deckA.map((q) => q.eraId)).size, 12);
    assert.equal(new Set(deckB.map((q) => q.eraId)).size, 12);

    const idsA = deckA.map((q) => q.id).join(',');
    const idsB = deckB.map((q) => q.id).join(',');
    assert.notEqual(idsA, idsB, 'Different seeds should produce varied trivia decks');
  });

  it('evaluates answers and computes streak, score, percentage, rank, and epoch stats accurately', () => {
    const deck = buildTriviaDeck('chronological', 7);
    const answers: Record<string, TriviaOptionId> = {};

    // Correct for indices 0,1,2,3 (streak 4), wrong for 4, correct for 5..11 (streak 7) => 11/12
    deck.forEach((q, idx) => {
      if (idx === 4) {
        const wrong = q.options.find((o) => o.id !== q.correctOptionId)!;
        answers[q.id] = wrong.id;
        assert.equal(evaluateTriviaAnswer(q, wrong.id).correct, false);
      } else {
        answers[q.id] = q.correctOptionId;
        assert.equal(evaluateTriviaAnswer(q, q.correctOptionId).correct, true);
      }
    });

    const summary = computeTriviaSummary(deck, answers);
    assert.equal(summary.total, 12);
    assert.equal(summary.correctCount, 11);
    assert.equal(summary.percentage, 92);
    assert.equal(summary.bestStreak, 7);
    assert.equal(summary.rankTitle, getTriviaRank(11, 12).title);
    assert.equal(summary.epochStats.length, 3);
    assert.equal(
      summary.epochStats.reduce((sum, e) => sum + e.total, 0),
      12,
    );
    assert.equal(
      summary.epochStats.reduce((sum, e) => sum + e.correct, 0),
      11,
    );
  });
});

describe('Trivia score persistence & trivia_champion achievement', () => {
  it('records best score, increments games played, persists safely, and unlocks trivia_champion at 10+', () => {
    const initial = createInitialProgress();
    assert.equal(initial.triviaBestScore, 0);
    assert.equal(initial.triviaGamesPlayed, 0);

    const run1 = recordTriviaResult(initial, 8);
    assert.equal(run1.isNewBest, true);
    assert.equal(run1.progress.triviaBestScore, 8);
    assert.equal(run1.progress.triviaGamesPlayed, 1);
    assert.ok(!run1.progress.achievements.includes('trivia_champion'));

    const run2 = recordTriviaResult(run1.progress, 6);
    assert.equal(run2.isNewBest, false);
    assert.equal(run2.progress.triviaBestScore, 8);
    assert.equal(run2.progress.triviaGamesPlayed, 2);

    const run3 = recordTriviaResult(run2.progress, 11);
    assert.equal(run3.isNewBest, true);
    assert.equal(run3.progress.triviaBestScore, 11);
    assert.equal(run3.progress.triviaGamesPlayed, 3);
    assert.ok(run3.newlyUnlockedAchievements.includes('trivia_champion'));
    assert.ok(run3.progress.achievements.includes('trivia_champion'));

    // Roundtrip serialization
    const restored = parseProgress(serializeProgress(run3.progress));
    assert.equal(restored.triviaBestScore, 11);
    assert.equal(restored.triviaGamesPlayed, 3);
    assert.ok(restored.achievements.includes('trivia_champion'));
  });

  it('defaults trivia fields cleanly when migrating legacy saves without trivia keys', () => {
    const legacy = JSON.stringify({
      unlockedEras: ['egypt', 'greece'],
      solvedPuzzles: ['egypt_hiero'],
      currentEra: 'egypt',
    });
    const parsed = parseProgress(legacy);
    assert.equal(parsed.triviaBestScore, 0);
    assert.equal(parsed.triviaGamesPlayed, 0);
  });
});
