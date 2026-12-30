import { ERA_ORDER, ERA_TIMELINE_META } from '../data/erasData';
import { TRIVIA_QUESTIONS, type TriviaOptionId, type TriviaQuestion } from '../data/triviaData';
import type { EpochCategory, EraId } from '../types/game';

export const TRIVIA_QUIZ_LENGTH = 12;

export type TriviaOrderMode = 'chronological' | 'shuffled';

export interface TriviaEpochStat {
  epoch: EpochCategory;
  label: string;
  correct: number;
  total: number;
}

export interface TriviaSummary {
  correctCount: number;
  total: number;
  percentage: number;
  bestStreak: number;
  rankTitle: string;
  rankSubtitle: string;
  epochStats: TriviaEpochStat[];
}

function createSeededRng(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Builds a balanced 12-question trivia deck spanning 12 distinct eras
 * across the entire 14-era timeline (always including Ancient, Medieval, and Modern epochs).
 * Picks one question per selected era and orders either chronologically along the timeline or shuffled.
 */
export function buildTriviaDeck(
  orderMode: TriviaOrderMode = 'chronological',
  seed: number = Date.now(),
): TriviaQuestion[] {
  const rng = createSeededRng(seed);

  // Group available questions by era
  const byEra = new Map<EraId, TriviaQuestion[]>();
  for (const q of TRIVIA_QUESTIONS) {
    const list = byEra.get(q.eraId) ?? [];
    list.push(q);
    byEra.set(q.eraId, list);
  }

  // Group eras by epoch so every 12-question quiz covers the full span of the timeline
  const ancientEras = ERA_ORDER.filter((id) => ERA_TIMELINE_META[id].epoch === 'ancient');
  const medievalEras = ERA_ORDER.filter((id) => ERA_TIMELINE_META[id].epoch === 'medieval');
  const modernEras = ERA_ORDER.filter((id) => ERA_TIMELINE_META[id].epoch === 'modern');

  // 14 eras total: 6 ancient, 5 medieval, 3 modern -> pick 5 ancient, 4 medieval, 3 modern = 12 distinct eras!
  const chosenEras: EraId[] = [
    ...shuffleWithRng(ancientEras, rng).slice(0, 5),
    ...shuffleWithRng(medievalEras, rng).slice(0, 4),
    ...shuffleWithRng(modernEras, rng).slice(0, 3),
  ];

  const orderedEras =
    orderMode === 'chronological'
      ? chosenEras.sort((a, b) => ERA_ORDER.indexOf(a) - ERA_ORDER.indexOf(b))
      : shuffleWithRng(chosenEras, rng);

  return orderedEras.slice(0, TRIVIA_QUIZ_LENGTH).map((eraId) => {
    const pool = byEra.get(eraId) ?? [];
    const picked = pool[Math.floor(rng() * pool.length)];
    return picked;
  });
}

export function evaluateTriviaAnswer(
  question: TriviaQuestion,
  chosenOptionId: TriviaOptionId,
): { correct: boolean; correctOptionId: TriviaOptionId } {
  return {
    correct: question.correctOptionId === chosenOptionId,
    correctOptionId: question.correctOptionId,
  };
}

export function getTriviaRank(correctCount: number, total: number): { title: string; subtitle: string } {
  const ratio = total > 0 ? correctCount / total : 0;
  if (ratio >= 0.92) {
    return {
      title: 'אלוף ההיסטוריה העולמית',
      subtitle: 'שליטה יוצאת דופן לאורך אלפי שנות היסטוריה — ממצרים וירושלים ועד הנחיתה על הירח!',
    };
  }
  if (ratio >= 0.75) {
    return {
      title: 'חוקר זמן מומחה',
      subtitle: 'ידע מרשים ומעמיק בכל התקופות של ציר הזמן ההיסטורי.',
    };
  }
  if (ratio >= 0.5) {
    return {
      title: 'סייר תקופות סקרן',
      subtitle: 'התחלה מצוינת! ביקור נוסף בתקופות וביומן ההיסטורי יקדם אתכם לפסגה.',
    };
  }
  return {
    title: 'מתלמד במסע בזמן',
    subtitle: 'כל שאלה היא הזדמנות לגלות סוד חדש — המשיכו לחקור את ציר הזמן ונסו שוב!',
  };
}

export function computeTriviaSummary(
  deck: TriviaQuestion[],
  answers: Record<string, TriviaOptionId>,
): TriviaSummary {
  let correctCount = 0;
  let currentStreak = 0;
  let bestStreak = 0;

  const epochMap: Record<EpochCategory, { correct: number; total: number }> = {
    ancient: { correct: 0, total: 0 },
    medieval: { correct: 0, total: 0 },
    modern: { correct: 0, total: 0 },
  };

  for (const q of deck) {
    const epoch = ERA_TIMELINE_META[q.eraId].epoch;
    epochMap[epoch].total += 1;
    const isCorrect = answers[q.id] === q.correctOptionId;
    if (isCorrect) {
      correctCount += 1;
      currentStreak += 1;
      if (currentStreak > bestStreak) bestStreak = currentStreak;
      epochMap[epoch].correct += 1;
    } else {
      currentStreak = 0;
    }
  }

  const total = deck.length;
  const percentage = total > 0 ? Math.round((correctCount / total) * 100) : 0;
  const rank = getTriviaRank(correctCount, total);

  const epochStats: TriviaEpochStat[] = [
    { epoch: 'ancient', label: 'העת העתיקה', ...epochMap.ancient },
    { epoch: 'medieval', label: 'ימי הביניים', ...epochMap.medieval },
    { epoch: 'modern', label: 'העת החדשה והחלל', ...epochMap.modern },
  ];

  return {
    correctCount,
    total,
    percentage,
    bestStreak,
    rankTitle: rank.title,
    rankSubtitle: rank.subtitle,
    epochStats,
  };
}
