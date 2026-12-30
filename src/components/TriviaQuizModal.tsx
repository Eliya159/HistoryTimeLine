import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Check,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { ERAS_DATA, ERA_TIMELINE_META } from '../data/erasData';
import type { TriviaOptionId } from '../data/triviaData';
import {
  TRIVIA_QUIZ_LENGTH,
  buildTriviaDeck,
  computeTriviaSummary,
  evaluateTriviaAnswer,
  type TriviaOrderMode,
} from '../game/trivia';
import { soundEngine } from '../audio/soundEngine';
import type { EraTheme } from '../types/game';
import { EraBadgeSvg } from './PuzzleSymbols';

interface TriviaQuizModalProps {
  theme: EraTheme;
  bestScore: number;
  gamesPlayed: number;
  onComplete: (correctCount: number, total: number) => void;
  onClose: () => void;
}

const HEBREW_LETTERS: Record<TriviaOptionId, string> = {
  a: 'א׳',
  b: 'ב׳',
  c: 'ג׳',
  d: 'ד׳',
};

const OPTION_KEYS: TriviaOptionId[] = ['a', 'b', 'c', 'd'];

export function TriviaQuizModal({
  theme,
  bestScore,
  gamesPlayed,
  onComplete,
  onClose,
}: TriviaQuizModalProps) {
  const [orderMode, setOrderMode] = useState<TriviaOrderMode>('chronological');
  const [seed, setSeed] = useState<number>(() => Date.now());
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, TriviaOptionId>>({});
  const [finished, setFinished] = useState(false);

  // Remember best score before this run so we can celebrate a new personal record cleanly
  const bestBeforeRunRef = useRef(bestScore);
  const reportedRef = useRef(false);

  const deck = useMemo(() => buildTriviaDeck(orderMode, seed), [orderMode, seed]);
  const currentQuestion = deck[currentIndex];
  const chosenOptionId = currentQuestion ? answers[currentQuestion.id] : undefined;
  const isAnswered = Boolean(chosenOptionId);

  const evaluation = useMemo(() => {
    if (!currentQuestion || !chosenOptionId) return null;
    return evaluateTriviaAnswer(currentQuestion, chosenOptionId);
  }, [currentQuestion, chosenOptionId]);

  const liveCorrectCount = useMemo(() => {
    let count = 0;
    for (const q of deck) {
      if (answers[q.id] === q.correctOptionId) count += 1;
    }
    return count;
  }, [deck, answers]);

  const summary = useMemo(
    () => (finished ? computeTriviaSummary(deck, answers) : null),
    [finished, deck, answers],
  );

  const startFreshQuiz = useCallback(
    (nextMode: TriviaOrderMode) => {
      soundEngine.playClick();
      bestBeforeRunRef.current = Math.max(bestBeforeRunRef.current, bestScore);
      reportedRef.current = false;
      setOrderMode(nextMode);
      setSeed((prev) => prev + 7919);
      setCurrentIndex(0);
      setAnswers({});
      setFinished(false);
    },
    [bestScore],
  );

  const handleSelectOption = useCallback(
    (optionId: TriviaOptionId) => {
      if (!currentQuestion || answers[currentQuestion.id] || finished) return;
      const res = evaluateTriviaAnswer(currentQuestion, optionId);
      if (res.correct) {
        soundEngine.playRelicCollect();
      } else {
        soundEngine.playError();
      }
      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionId }));
    },
    [currentQuestion, answers, finished],
  );

  const handleNext = useCallback(() => {
    if (!isAnswered) return;
    if (currentIndex + 1 < deck.length) {
      soundEngine.playClick();
      setCurrentIndex((prev) => prev + 1);
    } else {
      const finalSummary = computeTriviaSummary(deck, answers);
      setFinished(true);
      if (!reportedRef.current) {
        reportedRef.current = true;
        if (finalSummary.correctCount >= 10) {
          soundEngine.playPortalUnlock();
        } else {
          soundEngine.playPuzzleSolved();
        }
        onComplete(finalSummary.correctCount, finalSummary.total);
      }
    }
  }, [isAnswered, currentIndex, deck, answers, onComplete]);

  // Keyboard shortcuts: 1-4 to pick an answer, Enter to proceed to next question
  useEffect(() => {
    if (finished) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '1' && e.key <= '4' && !isAnswered) {
        const idx = Number(e.key) - 1;
        const opt = OPTION_KEYS[idx];
        if (opt) {
          e.preventDefault();
          handleSelectOption(opt);
        }
      } else if (e.key === 'Enter' && isAnswered) {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finished, isAnswered, handleSelectOption, handleNext]);

  const currentEra = currentQuestion ? ERAS_DATA[currentQuestion.eraId] : null;
  const currentMeta = currentQuestion ? ERA_TIMELINE_META[currentQuestion.eraId] : null;
  const displayedBest = Math.max(bestScore, summary?.correctCount ?? 0);
  const isNewPersonalBest =
    Boolean(summary) && summary!.correctCount > bestBeforeRunRef.current && summary!.correctCount > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-label="חידון טריוויה על כל ציר הזמן"
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden text-right"
        style={{
          backgroundColor: theme.surfaceCss,
          borderColor: theme.borderCss,
          color: theme.textCss,
        }}
      >
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-white/10 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-bold leading-tight">
              חידון טריוויה: כל ציר הזמן
            </h2>
            <p className="text-xs mt-1 tabular-nums" style={{ color: theme.mutedCss }}>
              {TRIVIA_QUIZ_LENGTH} שאלות ממצרים העתיקה ועד עידן החלל
              {displayedBest > 0 ? ` · שיא אישי: ${displayedBest}/${TRIVIA_QUIZ_LENGTH}` : ''}
              {gamesPlayed > 0 ? ` · משחקים: ${gamesPlayed}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Order Mode Segmented Switch */}
            <div
              className="flex items-center gap-1 p-1 rounded-xl bg-black/35 border border-white/10"
              role="tablist"
              aria-label="סדר השאלות בטריוויה"
            >
              <button
                type="button"
                role="tab"
                aria-selected={orderMode === 'chronological'}
                onClick={() => {
                  if (orderMode !== 'chronological') startFreshQuiz('chronological');
                }}
                className={`px-3 py-1.5 text-xs rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  orderMode === 'chronological'
                    ? 'text-[#14100b] font-bold'
                    : 'text-white/75 hover:text-white font-medium'
                }`}
                style={
                  orderMode === 'chronological'
                    ? { backgroundColor: theme.accentCss }
                    : undefined
                }
              >
                לפי ציר הזמן
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={orderMode === 'shuffled'}
                onClick={() => {
                  if (orderMode !== 'shuffled') startFreshQuiz('shuffled');
                }}
                className={`px-3 py-1.5 text-xs rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  orderMode === 'shuffled'
                    ? 'text-[#14100b] font-bold'
                    : 'text-white/75 hover:text-white font-medium'
                }`}
                style={
                  orderMode === 'shuffled'
                    ? { backgroundColor: theme.accentCss }
                    : undefined
                }
              >
                סדר אקראי
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="סגור חידון טריוויה"
              className="p-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 12-Node Timeline Progress Strip */}
        <div className="px-5 sm:px-6 py-3 border-b border-white/10 bg-black/25 shrink-0">
          <div className="relative flex items-center justify-between gap-1 sm:gap-1.5">
            <div
              aria-hidden="true"
              className="absolute top-1/2 right-4 left-4 h-[2px] -translate-y-1/2 pointer-events-none"
              style={{ backgroundColor: 'rgba(255, 255, 255, 0.14)' }}
            />
            {deck.map((q, idx) => {
              const ans = answers[q.id];
              const isCurrent = !finished && idx === currentIndex;
              const isCorrect = ans ? ans === q.correctOptionId : false;
              const eraName = ERAS_DATA[q.eraId].name;
              const shortYear = ERA_TIMELINE_META[q.eraId].shortYear;

              return (
                <div
                  key={q.id}
                  title={`שאלה ${idx + 1}: ${eraName} (${shortYear})`}
                  aria-label={`שאלה ${idx + 1}: ${eraName}`}
                  className={`relative z-10 w-6 h-6 sm:w-7 sm:h-7 rounded-full border-2 flex items-center justify-center text-[11px] font-bold tabular-nums transition-transform ${
                    isCurrent ? 'scale-110' : ''
                  }`}
                  style={{
                    backgroundColor: ans
                      ? isCorrect
                        ? '#064e3b'
                        : '#7f1d1d'
                      : isCurrent
                        ? theme.accentCss
                        : '#16110d',
                    borderColor: ans
                      ? isCorrect
                        ? '#34d399'
                        : '#f87171'
                      : isCurrent
                        ? '#fff7dc'
                        : 'rgba(255,255,255,0.22)',
                    color: ans
                      ? '#ffffff'
                      : isCurrent
                        ? '#14100b'
                        : 'rgba(255,255,255,0.65)',
                  }}
                >
                  {ans ? (
                    isCorrect ? (
                      <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                    ) : (
                      <X className="w-3.5 h-3.5 stroke-[2.8]" />
                    )
                  ) : (
                    idx + 1
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Body: Active Question OR Final Results Summary */}
        <div className="flex-1 overflow-y-auto historical-scroll px-5 sm:px-6 py-5">
          {!finished && currentQuestion && currentEra && currentMeta ? (
            <div className="space-y-5">
              {/* Unboxed Era & Question Meta Line */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <EraBadgeSvg eraId={currentQuestion.eraId} className="w-6 h-6 shrink-0" />
                  <div className="flex flex-wrap items-baseline gap-1.5 text-xs sm:text-sm">
                    <span
                      className="font-bold"
                      style={{ color: currentEra.theme.accentCss }}
                    >
                      {currentEra.name}
                    </span>
                    <span aria-hidden="true" style={{ color: theme.mutedCss }}>·</span>
                    <span className="tabular-nums" style={{ color: theme.mutedCss }}>
                      {currentMeta.shortYear}
                    </span>
                    <span aria-hidden="true" style={{ color: theme.mutedCss }}>·</span>
                    <span className="tabular-nums font-semibold">
                      שאלה {currentIndex + 1} מתוך {deck.length}
                    </span>
                  </div>
                </div>

                <div
                  className="text-xs sm:text-sm font-semibold tabular-nums whitespace-nowrap"
                  style={{ color: theme.mutedCss }}
                >
                  ניקוד מצטבר:{' '}
                  <span style={{ color: theme.accentCss }}>
                    {liveCorrectCount}/{deck.length}
                  </span>
                </div>
              </div>

              {/* Question Prompt */}
              <h3 className="font-display text-xl sm:text-2xl font-bold leading-snug text-balance">
                {currentQuestion.question}
              </h3>

              {/* 4 Accessible Answer Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQuestion.options.map((opt, idx) => {
                  const isChosen = chosenOptionId === opt.id;
                  const isRightOption = opt.id === currentQuestion.correctOptionId;

                  let borderColor = 'rgba(255,255,255,0.16)';
                  let bgColor = 'rgba(255,255,255,0.05)';
                  let opacity = 1;

                  if (isAnswered) {
                    if (isRightOption) {
                      borderColor = '#34d399';
                      bgColor = 'rgba(16, 185, 129, 0.18)';
                    } else if (isChosen) {
                      borderColor = '#f87171';
                      bgColor = 'rgba(239, 68, 68, 0.18)';
                    } else {
                      opacity = 0.55;
                    }
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isAnswered}
                      data-trivia-option={opt.id}
                      onClick={() => handleSelectOption(opt.id)}
                      className={`w-full min-h-[54px] px-4 py-3 rounded-xl border text-right flex items-center justify-between gap-3 transition-colors ${
                        isAnswered ? 'cursor-default' : 'cursor-pointer hover:bg-white/12'
                      }`}
                      style={{
                        borderColor,
                        backgroundColor: bgColor,
                        opacity,
                      }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 border"
                          style={{
                            borderColor: isAnswered && isRightOption
                              ? '#34d399'
                              : isAnswered && isChosen
                                ? '#f87171'
                                : 'rgba(255,255,255,0.2)',
                            backgroundColor: 'rgba(0,0,0,0.3)',
                          }}
                        >
                          {HEBREW_LETTERS[opt.id]}
                        </span>
                        <span className="text-sm sm:text-base font-medium leading-snug">
                          {opt.label}
                        </span>
                      </div>

                      {isAnswered && isRightOption && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300 shrink-0 whitespace-nowrap">
                          <CheckCircle2 className="w-4 h-4" />
                          נכון
                        </span>
                      )}
                      {isAnswered && isChosen && !isRightOption && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-300 shrink-0 whitespace-nowrap">
                          <XCircle className="w-4 h-4" />
                          בחרתם
                        </span>
                      )}
                      {!isAnswered && (
                        <span
                          className="text-[11px] tabular-nums shrink-0 opacity-50"
                          aria-hidden="true"
                        >
                          {idx + 1}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Historical Explanation & Next Button */}
              {isAnswered && evaluation ? (
                <div
                  className="rounded-xl border p-4 space-y-3"
                  style={{
                    borderColor: evaluation.correct
                      ? 'rgba(52, 211, 153, 0.5)'
                      : 'rgba(248, 113, 113, 0.45)',
                    backgroundColor: evaluation.correct
                      ? 'rgba(6, 78, 59, 0.28)'
                      : 'rgba(127, 29, 29, 0.24)',
                  }}
                >
                  <div className="flex items-center gap-2 font-bold text-sm sm:text-base">
                    {evaluation.correct ? (
                      <>
                        <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
                        <span className="text-emerald-200">תשובה נכונה!</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-5 h-5 text-rose-300 shrink-0" />
                        <span className="text-rose-200">
                          לא מדויק — התשובה הנכונה מודגשת בירוק
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-sm leading-relaxed text-white/90">
                    {currentQuestion.explanation}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span className="text-xs" style={{ color: theme.mutedCss }}>
                      טיפ: ניתן ללחוץ על Enter להמשך
                    </span>
                    <button
                      type="button"
                      data-trivia-next="true"
                      onClick={handleNext}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm text-[#14100b] transition-opacity hover:opacity-95 cursor-pointer"
                      style={{ backgroundColor: theme.accentCss }}
                    >
                      <span>
                        {currentIndex + 1 < deck.length ? 'לשאלה הבאה' : 'הצג תוצאות'}
                      </span>
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-xs" style={{ color: theme.mutedCss }}>
                  בחרו תשובה אחת מתוך ארבע (או הקישו 1–4 במקלדת) כדי לחשוף את ההסבר ההיסטורי.
                </p>
              )}
            </div>
          ) : summary ? (
            /* Final Results Summary Screen */
            <div className="space-y-6">
              {/* Hero Rank & Score Lockup */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
                <div className="flex items-start gap-4">
                  <div
                    className="w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.06)',
                      borderColor: theme.accentCss,
                    }}
                  >
                    {summary.correctCount >= 10 ? (
                      <Trophy className="w-7 h-7" style={{ color: theme.accentCss }} />
                    ) : (
                      <Award className="w-7 h-7" style={{ color: theme.accentCss }} />
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-2xl sm:text-3xl font-black">
                        {summary.rankTitle}
                      </h3>
                      {isNewPersonalBest && (
                        <span
                          className="inline-flex items-center gap-1 text-xs font-bold"
                          style={{ color: theme.accentCss }}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          שיא אישי חדש!
                        </span>
                      )}
                    </div>
                    <p className="text-sm mt-1 leading-relaxed" style={{ color: theme.mutedCss }}>
                      {summary.rankSubtitle}
                    </p>
                  </div>
                </div>

                <div className="text-right sm:text-left shrink-0 tabular-nums">
                  <div
                    className="font-display text-4xl sm:text-5xl font-black leading-none"
                    style={{ color: theme.accentCss }}
                  >
                    {summary.correctCount}/{summary.total}
                  </div>
                  <div className="text-xs mt-1" style={{ color: theme.mutedCss }}>
                    {summary.percentage}% הצלחה
                  </div>
                </div>
              </div>

              {/* 3 Compact Stat Readouts */}
              <div className="grid grid-cols-3 gap-3 tabular-nums">
                <div className="p-3.5 rounded-xl bg-black/25 border border-white/10">
                  <div className="text-xs" style={{ color: theme.mutedCss }}>
                    שיא אישי
                  </div>
                  <div className="font-display text-xl font-bold mt-0.5">
                    {displayedBest}/{summary.total}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-black/25 border border-white/10">
                  <div className="text-xs" style={{ color: theme.mutedCss }}>
                    רצף שיא
                  </div>
                  <div className="font-display text-xl font-bold mt-0.5">
                    {summary.bestStreak} ברצף
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-black/25 border border-white/10">
                  <div className="text-xs" style={{ color: theme.mutedCss }}>
                    תג אלוף הטריוויה
                  </div>
                  <div
                    className={`font-display text-base sm:text-lg font-bold mt-0.5 ${
                      displayedBest >= 10 ? 'text-emerald-300' : ''
                    }`}
                  >
                    {displayedBest >= 10 ? 'הושג!' : '10/12 נדרש'}
                  </div>
                </div>
              </div>

              {/* 3-Epoch Timeline Breakdown */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold tracking-wide" style={{ color: theme.mutedCss }}>
                  פירוט לפי עידנים בציר הזמן
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {summary.epochStats.map((ep) => {
                    const pct = ep.total > 0 ? Math.round((ep.correct / ep.total) * 100) : 0;
                    return (
                      <div
                        key={ep.epoch}
                        className="p-3 rounded-xl bg-black/20 border border-white/10 space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs tabular-nums">
                          <span className="font-semibold">{ep.label}</span>
                          <span style={{ color: theme.accentCss }}>
                            {ep.correct}/{ep.total}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: theme.accentCss,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Compact 12-Question Review List */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold tracking-wide" style={{ color: theme.mutedCss }}>
                  סיכום 12 השאלות
                </h4>
                <div className="max-h-52 overflow-y-auto historical-scroll space-y-2 pl-1">
                  {deck.map((q, idx) => {
                    const userChoice = answers[q.id];
                    const correct = userChoice === q.correctOptionId;
                    const correctLabel =
                      q.options.find((o) => o.id === q.correctOptionId)?.label ?? '';
                    const era = ERAS_DATA[q.eraId];
                    return (
                      <div
                        key={q.id}
                        className="p-3 rounded-xl bg-black/20 border border-white/10 flex items-start justify-between gap-3 text-xs"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <EraBadgeSvg eraId={q.eraId} className="w-5 h-5 shrink-0 mt-0.5" />
                          <div className="min-w-0 space-y-0.5">
                            <div className="font-semibold text-white/95">
                              {idx + 1}. {era.name} — {q.question}
                            </div>
                            <div style={{ color: theme.mutedCss }}>
                              תשובה נכונה: <span className="text-white/90">{correctLabel}</span>
                            </div>
                          </div>
                        </div>
                        <div className="shrink-0 mt-0.5">
                          {correct ? (
                            <span className="inline-flex items-center gap-1 text-emerald-300 font-bold whitespace-nowrap">
                              <CheckCircle2 className="w-4 h-4" />
                              נכון
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-rose-300 font-bold whitespace-nowrap">
                              <XCircle className="w-4 h-4" />
                              שגוי
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 font-semibold text-sm transition-colors cursor-pointer"
                >
                  חזרה למשחק
                </button>
                <button
                  type="button"
                  onClick={() => startFreshQuiz(orderMode)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm text-[#14100b] transition-opacity hover:opacity-95 cursor-pointer"
                  style={{ backgroundColor: theme.accentCss }}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>חידון חדש (12 שאלות)</span>
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
