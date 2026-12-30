import { useState } from 'react';
import { CheckCircle2, Lightbulb, RotateCcw, X } from 'lucide-react';
import {
  validateCodePuzzle,
  validateDialsPuzzle,
  validateHotspotPuzzle,
  validateMatchPuzzle,
  validateSequencePuzzle,
} from '../game/rules';
import type { EraTheme, PuzzleDefinition } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { PuzzleSymbolSvg } from './PuzzleSymbols';

interface PuzzleModalProps {
  puzzle: PuzzleDefinition;
  theme: EraTheme;
  alreadySolved: boolean;
  onSolved: (puzzle: PuzzleDefinition) => void;
  onUseHint: () => void;
  onClose: () => void;
}

export function PuzzleModal({
  puzzle,
  theme,
  alreadySolved,
  onSolved,
  onUseHint,
  onClose,
}: PuzzleModalProps) {
  const [hintLevel, setHintLevel] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [solved, setSolved] = useState(alreadySolved);

  // Match puzzle state
  const [selectedSymbolId, setSelectedSymbolId] = useState<string | null>(null);
  const [matchAssignments, setMatchAssignments] = useState<Record<string, string>>({});

  // Dials puzzle state
  const [dialValues, setDialValues] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    if (puzzle.config.type === 'dials') {
      for (const d of puzzle.config.dials) {
        initial[d.id] = d.options[0].value;
      }
    }
    return initial;
  });

  // Quiz puzzle state
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);
  const [quizCorrectCount, setQuizCorrectCount] = useState(0);

  // Code puzzle state
  const [codeInput, setCodeInput] = useState('');

  // Sequence puzzle state
  const [sequencePicked, setSequencePicked] = useState<string[]>([]);

  // Hotspot puzzle state
  const [foundHotspots, setFoundHotspots] = useState<string[]>([]);
  const [activeHotspotNote, setActiveHotspotNote] = useState<string | null>(null);

  const handleSuccess = () => {
    setErrorMsg(null);
    setSolved(true);
    soundEngine.playPuzzleSolved();
    onSolved(puzzle);
  };

  const handleFail = (message: string) => {
    setErrorMsg(message);
    soundEngine.playError();
  };

  const handleRequestHint = () => {
    if (hintLevel < puzzle.hints.length) {
      soundEngine.playClick();
      setHintLevel((h) => h + 1);
      onUseHint();
    }
  };

  // Shuffled deterministic meanings order for match puzzle
  const meaningOptions =
    puzzle.config.type === 'match'
      ? [...puzzle.config.pairs].sort((a, b) => a.meaningLabel.localeCompare(b.meaningLabel, 'he'))
      : [];

  // Deterministic non-sorted display for sequence puzzle
  const sequenceOptions =
    puzzle.config.type === 'sequence'
      ? [
          puzzle.config.items[2],
          puzzle.config.items[0],
          puzzle.config.items[3],
          puzzle.config.items[1],
        ].filter(Boolean)
      : [];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-modal="true"
      aria-label={puzzle.title}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden text-right"
        style={{
          backgroundColor: theme.surfaceCss,
          borderColor: theme.borderCss,
          color: theme.textCss,
        }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-white/10">
          <div>
            <p className="text-xs font-medium mb-0.5" style={{ color: theme.accentCss }}>
              {puzzle.artifactName}
            </p>
            <h2 className="font-display text-2xl font-bold leading-tight">{puzzle.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור חידה"
            className="p-2 rounded-lg hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto historical-scroll px-6 py-5 space-y-5">
          {solved ? (
            <div className="p-6 rounded-xl border border-emerald-400/40 bg-emerald-950/40 space-y-3">
              <div className="flex items-center gap-2.5 text-emerald-300">
                <CheckCircle2 className="w-6 h-6 shrink-0" />
                <h3 className="font-display text-2xl font-bold">החידה נפתרה בהצלחה!</h3>
              </div>
              <p className="text-base leading-relaxed text-emerald-50">{puzzle.solvedFact}</p>
              <p className="text-xs text-emerald-200/80">
                העובדה ההיסטורית נשמרה אוטומטית ביומן ההיסטורי שלך.
              </p>
            </div>
          ) : (
            <>
              <p className="text-sm md:text-base leading-relaxed" style={{ color: theme.mutedCss }}>
                {puzzle.description}
              </p>

              {/* MATCH PUZZLE (Hieroglyphs / Heraldry) */}
              {puzzle.config.type === 'match' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold" style={{ color: theme.accentCss }}>
                        1. בחרו סמל:
                      </p>
                      {puzzle.config.pairs.map((pair) => {
                        const assigned = matchAssignments[pair.id];
                        const isSelected = selectedSymbolId === pair.id;
                        const assignedLabel = meaningOptions.find((m) => m.meaningId === assigned)?.meaningLabel;
                        return (
                          <button
                            key={pair.id}
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              setSelectedSymbolId(pair.id);
                              setErrorMsg(null);
                            }}
                            className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-colors text-right ${
                              isSelected ? 'bg-white/15' : 'bg-black/25 hover:bg-white/10'
                            }`}
                            style={{ borderColor: isSelected ? theme.accentCss : 'rgba(255,255,255,0.12)' }}
                          >
                            <PuzzleSymbolSvg symbolKey={pair.symbolKey} className="w-11 h-11 shrink-0" />
                            <div className="flex-1 min-w-0">
                              <div className="font-bold text-sm">{pair.symbolLabel}</div>
                              <div className="text-xs truncate" style={{ color: assigned ? theme.accentCss : theme.mutedCss }}>
                                {assignedLabel ? `מותאם ל: ${assignedLabel}` : 'טרם הותאם'}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold" style={{ color: theme.accentCss }}>
                        2. התאימו למשמעות ההיסטורית:
                      </p>
                      {meaningOptions.map((opt) => {
                        const usedBy = Object.entries(matchAssignments).find(([, v]) => v === opt.meaningId)?.[0];
                        return (
                          <button
                            key={opt.meaningId}
                            type="button"
                            onClick={() => {
                              if (!selectedSymbolId) {
                                handleFail('בחרו קודם סמל מהטור הימני.');
                                return;
                              }
                              soundEngine.playClick();
                              setErrorMsg(null);
                              setMatchAssignments((prev) => {
                                const next = { ...prev };
                                // Remove duplicate assignment of same meaning
                                for (const k of Object.keys(next)) {
                                  if (next[k] === opt.meaningId) delete next[k];
                                }
                                next[selectedSymbolId] = opt.meaningId;
                                return next;
                              });
                              setSelectedSymbolId(null);
                            }}
                            className={`w-full flex items-center justify-between p-4 rounded-xl border transition-colors text-right min-h-[68px] ${
                              usedBy ? 'bg-white/10' : 'bg-black/25 hover:bg-white/10'
                            }`}
                            style={{ borderColor: usedBy ? theme.accentCss : 'rgba(255,255,255,0.12)' }}
                          >
                            <span className="font-medium text-sm md:text-base">{opt.meaningLabel}</span>
                            {usedBy && (
                              <span className="text-xs" style={{ color: theme.accentCss }}>
                                נבחר
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMatchAssignments({});
                        setSelectedSymbolId(null);
                        setErrorMsg(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm bg-white/10 hover:bg-white/15"
                    >
                      <RotateCcw className="w-4 h-4" />
                      אפס
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (validateMatchPuzzle(puzzle, matchAssignments)) {
                          handleSuccess();
                        } else {
                          handleFail('חלק מההתאמות עדיין אינן נכונות. בדקו שוב את רמזי הדמויות או את היומן.');
                        }
                      }}
                      className="px-5 py-2.5 rounded-lg text-sm font-bold text-[#14100b]"
                      style={{ backgroundColor: theme.accentCss }}
                    >
                      בדוק התאמות
                    </button>
                  </div>
                </div>
              )}

              {/* DIALS PUZZLE (Egypt Mirrors / Greece Antikythera Gears) */}
              {puzzle.config.type === 'dials' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {puzzle.config.dials.map((dial) => {
                      const val = dialValues[dial.id] ?? dial.options[0].value;
                      const optIdx = Math.max(0, dial.options.findIndex((o) => o.value === val));
                      const rotationDeg =
                        puzzle.config.type === 'dials' && puzzle.config.theme === 'mirrors'
                          ? val
                          : optIdx * 90;
                      return (
                        <div
                          key={dial.id}
                          className="p-4 rounded-xl border border-white/12 bg-black/25 flex flex-col items-center text-center gap-3"
                        >
                          <div className="w-24 h-24 rounded-full border-2 flex items-center justify-center relative bg-black/35"
                            style={{ borderColor: theme.accentCss }}>
                            <svg
                              viewBox="0 0 80 80"
                              className="w-20 h-20 transition-transform duration-300"
                              style={{ transform: `rotate(${rotationDeg}deg)` }}
                              aria-hidden="true"
                            >
                              {puzzle.config.type === 'dials' && puzzle.config.theme === 'mirrors' ? (
                                <>
                                  <rect x="36" y="10" width="8" height="60" rx="4" fill="#d9a441" />
                                  <rect x="38" y="14" width="4" height="52" rx="2" fill="#8ae8f2" />
                                  <circle cx="40" cy="40" r="6" fill="#fff0b3" />
                                </>
                              ) : (
                                <>
                                  <circle cx="40" cy="40" r="26" stroke="#d9a441" strokeWidth="6" strokeDasharray="8 6" fill="none" />
                                  <circle cx="40" cy="40" r="14" stroke="#b38742" strokeWidth="3" fill="none" />
                                  <line x1="40" y1="10" x2="40" y2="40" stroke="#ffe082" strokeWidth="4" strokeLinecap="round" />
                                  <circle cx="40" cy="40" r="5" fill="#ffe082" />
                                </>
                              )}
                            </svg>
                          </div>
                          <div>
                            <div className="font-bold text-base">{dial.label}</div>
                            <p className="text-xs mt-0.5" style={{ color: theme.mutedCss }}>
                              {dial.description}
                            </p>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5 w-full">
                            {dial.options.map((opt) => {
                              const active = val === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() => {
                                    soundEngine.playClick();
                                    setErrorMsg(null);
                                    setDialValues((prev) => ({ ...prev, [dial.id]: opt.value }));
                                  }}
                                  className={`px-2 py-2 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                                    active ? 'text-[#14100b]' : 'bg-white/10 hover:bg-white/15'
                                  }`}
                                  style={active ? { backgroundColor: theme.accentCss } : undefined}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (validateDialsPuzzle(puzzle, dialValues)) {
                          handleSuccess();
                        } else {
                          handleFail('הזווית או היחס אינם תואמים. הקשיבו לרמזי הכוהן/האדריכל או בדקו את היומן.');
                        }
                      }}
                      className="px-5 py-2.5 rounded-lg text-sm font-bold text-[#14100b]"
                      style={{ backgroundColor: theme.accentCss }}
                    >
                      הפעל מנגנון
                    </button>
                  </div>
                </div>
              )}

              {/* QUIZ PUZZLE (Classical Greece Philosophy & Democracy) */}
              {puzzle.config.type === 'quiz' && (() => {
                const q = puzzle.config.questions[quizIndex];
                const totalQ = puzzle.config.questions.length;
                return (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs tabular-nums" style={{ color: theme.accentCss }}>
                      <span>שאלה {quizIndex + 1} מתוך {totalQ}</span>
                      <span>תשובות נכונות: {quizCorrectCount}/{totalQ}</span>
                    </div>
                    <h3 className="font-display text-xl font-bold leading-snug">{q.question}</h3>
                    <div className="space-y-2.5">
                      {q.options.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            if (opt.id === q.correctOptionId) {
                              soundEngine.playClick();
                              setErrorMsg(null);
                              setQuizFeedback(q.explanation);
                              const nextCount = quizCorrectCount + 1;
                              setQuizCorrectCount(nextCount);
                              if (quizIndex + 1 >= totalQ) {
                                handleSuccess();
                              }
                            } else {
                              setQuizFeedback(null);
                              handleFail('לא בדיוק — נסו שוב על פי העקרונות שדיבר עליהם הפילוסוף.');
                            }
                          }}
                          className="w-full text-right p-4 rounded-xl border border-white/15 bg-black/25 hover:bg-white/10 transition-colors text-sm md:text-base"
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    {quizFeedback && (
                      <div className="p-4 rounded-xl bg-emerald-950/50 border border-emerald-400/35 space-y-3">
                        <p className="text-sm text-emerald-100">{quizFeedback}</p>
                        {quizIndex + 1 < totalQ && (
                          <button
                            type="button"
                            onClick={() => {
                              setQuizIndex((i) => i + 1);
                              setQuizFeedback(null);
                              setErrorMsg(null);
                            }}
                            className="px-4 py-2 rounded-lg text-sm font-bold text-[#14100b]"
                            style={{ backgroundColor: theme.accentCss }}
                          >
                            לשאלה הבאה
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* CODE PUZZLE (Middle Ages Illuminated Manuscript) */}
              {puzzle.config.type === 'code' && (
                <div className="space-y-4">
                  <div className="p-5 rounded-xl border border-amber-300/35 bg-[#f2e4c4] text-[#2c1e12] shadow-inner space-y-2.5">
                    <h3 className="font-display text-lg font-bold text-center border-b border-[#b89763] pb-2">
                      {puzzle.config.manuscriptTitle}
                    </h3>
                    {puzzle.config.manuscriptExcerpt.map((line, i) => (
                      <p key={i} className="text-sm md:text-base leading-relaxed font-display">
                        {line}
                      </p>
                    ))}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (validateCodePuzzle(puzzle, codeInput)) {
                        handleSuccess();
                      } else {
                        handleFail('הצופן אינו נכון. בדקו את הרמזים בלוח או שוחחו עם הדמויות.');
                      }
                    }}
                    className="flex flex-wrap items-end gap-3"
                  >
                    <label className="flex-1 min-w-[200px] block">
                      <span className="text-xs font-medium block mb-1.5" style={{ color: theme.accentCss }}>
                        {puzzle.config.codeLabel} · {puzzle.config.cluesNote}
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={codeInput}
                        onChange={(e) => {
                          setCodeInput(e.target.value);
                          setErrorMsg(null);
                        }}
                        placeholder={puzzle.config.placeholder}
                        className="w-full px-4 py-2.5 rounded-lg bg-black/40 border border-white/25 text-lg font-bold tabular-nums tracking-widest text-white"
                      />
                    </label>
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-lg text-sm font-bold text-[#14100b] h-[48px]"
                      style={{ backgroundColor: theme.accentCss }}
                    >
                      אמת צופן
                    </button>
                  </form>
                </div>
              )}

              {/* SEQUENCE PUZZLE (Renaissance Flying Machine Assembly) */}
              {puzzle.config.type === 'sequence' && (
                <div className="space-y-4">
                  <p className="text-sm font-medium" style={{ color: theme.accentCss }}>
                    {puzzle.config.goalDescription}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {sequenceOptions.map((item) => {
                      const pickIndex = sequencePicked.indexOf(item.id);
                      const isPicked = pickIndex !== -1;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setErrorMsg(null);
                            setSequencePicked((prev) =>
                              prev.includes(item.id)
                                ? prev.filter((id) => id !== item.id)
                                : [...prev, item.id],
                            );
                          }}
                          className={`p-4 rounded-xl border text-right transition-colors flex items-start gap-3 ${
                            isPicked ? 'bg-white/15' : 'bg-black/25 hover:bg-white/10'
                          }`}
                          style={{ borderColor: isPicked ? theme.accentCss : 'rgba(255,255,255,0.14)' }}
                        >
                          <div
                            className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center font-bold text-sm tabular-nums"
                            style={{
                              backgroundColor: isPicked ? theme.accentCss : 'rgba(255,255,255,0.1)',
                              color: isPicked ? '#14100b' : theme.textCss,
                            }}
                          >
                            {isPicked ? pickIndex + 1 : '–'}
                          </div>
                          <div>
                            <div className="font-bold text-base">{item.label}</div>
                            <p className="text-xs mt-0.5" style={{ color: theme.mutedCss }}>
                              {item.detail}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSequencePicked([]);
                        setErrorMsg(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm bg-white/10 hover:bg-white/15"
                    >
                      <RotateCcw className="w-4 h-4" />
                      סדר מחדש
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (validateSequencePuzzle(puzzle, sequencePicked)) {
                          handleSuccess();
                        } else {
                          handleFail('סדר השלבים אינו נכון. בדקו את הרמזים ההיסטוריים ונסו שוב.');
                        }
                      }}
                      className="px-5 py-2.5 rounded-lg text-sm font-bold text-[#14100b]"
                      style={{ backgroundColor: theme.accentCss }}
                    >
                      בדוק סדר
                    </button>
                  </div>
                </div>
              )}

              {/* HOTSPOT PUZZLE (Renaissance Perspective Fresco) */}
              {puzzle.config.type === 'hotspot' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span style={{ color: theme.accentCss }}>{puzzle.config.instruction}</span>
                    <span className="tabular-nums font-bold">
                      נמצאו: {foundHotspots.length}/{puzzle.config.hotspots.length}
                    </span>
                  </div>
                  <div className="relative w-full aspect-[16/10] rounded-xl overflow-hidden border border-amber-300/35 bg-[#20160f]">
                    <svg viewBox="0 0 800 500" className="w-full h-full block" aria-label="פרסקו רנסאנסי עם פרספקטיבה קווית">
                      <defs>
                        <linearGradient id="renSky" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#3c6e9f" />
                          <stop offset="100%" stopColor="#efd3a3" />
                        </linearGradient>
                      </defs>
                      <rect width="800" height="270" fill="url(#renSky)" />
                      <rect y="270" width="800" height="230" fill="#c79a6b" />
                      {/* Perspective floor orthogonals converging at (400, 200) */}
                      {[-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((i) => (
                        <line key={i} x1="400" y1="200" x2={400 + i * 115} y2="500" stroke="#664026" strokeWidth="2.5" strokeOpacity="0.65" />
                      ))}
                      {[295, 330, 375, 430].map((y) => (
                        <line key={y} x1="0" y1={y} x2="800" y2={y} stroke="#664026" strokeWidth="2" strokeOpacity="0.55" />
                      ))}
                      {/* Classical vaulted arch */}
                      <path d="M110 500V210C110 90 690 90 690 210V500" stroke="#855a3b" strokeWidth="44" fill="none" />
                      <path d="M210 470V220C210 135 590 135 590 220V470" stroke="#a6754e" strokeWidth="24" fill="none" />
                      {/* Horizon line hint */}
                      <line x1="150" y1="200" x2="650" y2="200" stroke="#ffe599" strokeWidth="2" strokeDasharray="8 6" opacity="0.6" />
                      {/* Sunlit vanishing point emblem */}
                      <circle cx="400" cy="200" r="18" fill="#fff0b3" opacity="0.9" />
                      <circle cx="400" cy="200" r="6" fill="#b85c38" />
                      {/* Humanism philosopher figure & books (left) */}
                      <g transform="translate(200, 310)">
                        <ellipse cx="0" cy="40" rx="44" ry="70" fill="#8f2c24" />
                        <circle cx="0" cy="-42" r="24" fill="#e8c3a0" />
                        <rect x="-32" y="18" width="44" height="32" rx="4" fill="#f3e6c8" stroke="#6b4423" strokeWidth="3" />
                      </g>
                      {/* Astronomy armillary globe (right) */}
                      <g transform="translate(608, 310)">
                        <rect x="-12" y="42" width="24" height="48" fill="#5e3c24" />
                        <circle cx="0" cy="0" r="46" fill="#2f6690" stroke="#e5b857" strokeWidth="6" />
                        <ellipse cx="0" cy="0" rx="46" ry="18" stroke="#f5d98e" strokeWidth="4" fill="none" />
                        <line x1="-2" y1="-48" x2="-2" y2="48" stroke="#f5d98e" strokeWidth="4" />
                      </g>
                    </svg>

                    {puzzle.config.hotspots.map((spot) => {
                      const found = foundHotspots.includes(spot.id);
                      return (
                        <button
                          key={spot.id}
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setErrorMsg(null);
                            setActiveHotspotNote(`${spot.label}: ${spot.description}`);
                            const nextFound = foundHotspots.includes(spot.id)
                              ? foundHotspots
                              : [...foundHotspots, spot.id];
                            setFoundHotspots(nextFound);
                            if (validateHotspotPuzzle(puzzle, nextFound)) {
                              handleSuccess();
                            }
                          }}
                          aria-label={found ? `נמצא: ${spot.label}` : `בחן אזור: ${spot.label}`}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full border-2 flex items-center justify-center transition-transform hover:scale-110 ${
                            found
                              ? 'bg-emerald-500/80 border-white text-white'
                              : 'bg-amber-400/25 border-amber-200 hover:bg-amber-400/45 text-amber-100'
                          }`}
                          style={{
                            left: `${spot.xPercent}%`,
                            top: `${spot.yPercent}%`,
                          }}
                        >
                          {found ? <CheckCircle2 className="w-6 h-6" /> : <span className="text-lg font-bold">?</span>}
                        </button>
                      );
                    })}
                  </div>
                  {activeHotspotNote && (
                    <p className="text-sm p-3 rounded-lg bg-white/10 border border-white/15">
                      {activeHotspotNote}
                    </p>
                  )}
                </div>
              )}

              {/* Progressive hints */}
              {hintLevel > 0 && (
                <div className="p-4 rounded-xl bg-amber-950/45 border border-amber-400/35 space-y-2">
                  <div className="flex items-center gap-2 text-amber-300 text-sm font-bold">
                    <Lightbulb className="w-4 h-4 shrink-0" />
                    רמזים היסטוריים ({hintLevel}/{puzzle.hints.length})
                  </div>
                  <ul className="space-y-1.5 text-sm text-amber-50 list-disc list-inside">
                    {puzzle.hints.slice(0, hintLevel).map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-red-950/60 border border-red-400/45 text-red-100 text-sm"
                >
                  {errorMsg}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-3.5 border-t border-white/10 bg-black/20">
          {!solved ? (
            <button
              type="button"
              onClick={handleRequestHint}
              disabled={hintLevel >= puzzle.hints.length}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-white/10 hover:bg-white/15 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <Lightbulb className="w-4 h-4" />
              {hintLevel >= puzzle.hints.length ? 'אין עוד רמזים' : 'בקש רמז'}
            </button>
          ) : (
            <span className="text-xs text-emerald-300 font-medium">הושלם</span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg text-sm font-medium bg-white/10 hover:bg-white/15 transition-colors"
          >
            {solved ? 'חזור לזירה' : 'סגור'}
          </button>
        </div>
      </div>
    </div>
  );
}
