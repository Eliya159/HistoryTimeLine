import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Trophy,
  Sparkles,
  Gem,
  CloudRain,
  Wind,
  CloudOff,
  Sunrise,
  Sun,
  Sunset,
  Moon,
  RefreshCw,
  Music,
  Snowflake,
  Clock,
  HelpCircle,
} from 'lucide-react';
import { ACHIEVEMENTS, ERAS_DATA, ERA_ORDER, ERA_TIMELINE_META } from './data/erasData';
import { findChestById, findLeverById, findPlaqueById } from './data/worldPropsData';
import {
  STORAGE_KEY,
  createInitialProgress,
  cycleTimeOfDay,
  cycleWeatherIntensity,
  formatTimeMMSS,
  getEraRelicCount,
  getEraSolvedCount,
  getNextEraId,
  getTimeOfDayLabel,
  getTotalPuzzleCount,
  getTotalRelicCount,
  getWeatherIntensityLabel,
  isEraPortalUnlocked,
  markChestOpened,
  markLeverActivated,
  markNpcTalked,
  markPlaqueRead,
  markPuzzleSolved,
  markRelicCollected,
  parseProgress,
  recordTriviaResult,
  serializeProgress,
} from './game/rules';
import type {
  EraId,
  GameMode,
  GameProgress,
  HoverTarget,
  InteractableKind,
  MinimapSnapshot,
  ModalType,
  NearbyPrompt,
  PuzzleDefinition,
} from './types/game';
import { soundEngine } from './audio/soundEngine';
import { GameCanvas, type MobileInputState } from './components/GameCanvas';
import { TitleScreen } from './components/TitleScreen';
import { DialogueModal } from './components/DialogueModal';
import { PuzzleModal } from './components/PuzzleModal';
import { CodexModal } from './components/CodexModal';
import { EraMapModal } from './components/EraMapModal';
import { EraBadgeSvg } from './components/PuzzleSymbols';
import { Minimap } from './components/Minimap';
import { WorldPropModal } from './components/WorldPropModal';
import { TriviaQuizModal } from './components/TriviaQuizModal';

export default function App() {
  const [progress, setProgress] = useState<GameProgress>(() => {
    try {
      return parseProgress(localStorage.getItem(STORAGE_KEY));
    } catch {
      return createInitialProgress();
    }
  });

  const [mode, setMode] = useState<GameMode>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' ? 'playing' : 'title';
  });

  const [modal, setModal] = useState<ModalType>(null);
  const [muted, setMuted] = useState(false);
  const [hoverTarget, setHoverTarget] = useState<HoverTarget | null>(null);
  const [nearbyPrompt, setNearbyPrompt] = useState<NearbyPrompt | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [warpTargetEra, setWarpTargetEra] = useState<EraId | null>(null);

  const mobileInputRef = useRef<MobileInputState>({ moveX: 0, moveZ: 0, turnDelta: 0 });
  const toastTimerRef = useRef<number | null>(null);
  const warpFlashRef = useRef<HTMLDivElement>(null);
  const minimapStateRef = useRef<MinimapSnapshot>({
    playerX: ERAS_DATA[progress.currentEra].spawn.x,
    playerZ: ERAS_DATA[progress.currentEra].spawn.z,
    playerYaw: ERAS_DATA[progress.currentEra].spawnYaw,
    arenaRadius: ERAS_DATA[progress.currentEra].arenaRadius,
  });

  const currentEra = ERAS_DATA[progress.currentEra];
  const portalUnlocked = isEraPortalUnlocked(progress, currentEra.id);
  const eraSolvedCount = getEraSolvedCount(progress, currentEra.id);
  const eraRelicCount = getEraRelicCount(progress, currentEra.id);
  const totalPuzzles = getTotalPuzzleCount();
  const totalRelics = getTotalRelicCount();

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3400);
  }, []);

  // Persist progress to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, serializeProgress(progress));
    } catch {
      // ignore storage quota errors
    }
  }, [progress]);

  // Mirror game state to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = mode === 'victory' ? 'gameover' : mode;
  }, [mode]);

  // Play elapsed session timer only while playing
  useEffect(() => {
    if (mode !== 'playing') return;
    const id = window.setInterval(() => {
      setProgress((prev) => ({ ...prev, elapsedSeconds: prev.elapsedSeconds + 1 }));
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode]);

  // Start ambient era music & reactive weather soundscape when entering playing mode
  useEffect(() => {
    soundEngine.setMusicEnabled(progress.musicEnabled);
    if (mode === 'playing') {
      soundEngine.startEraMusic(progress.currentEra);
      soundEngine.startWeatherAmbience(currentEra.weather, progress.weatherIntensity);
    } else {
      soundEngine.stopMusic();
    }
    return () => {
      if (mode !== 'playing') soundEngine.stopMusic();
    };
  }, [mode, progress.currentEra, progress.musicEnabled, currentEra.weather, progress.weatherIntensity]);

  const startGame = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setModal(null);
    setMode('playing');
  }, []);

  // Title Enter/Space handshake + global Esc / M shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (mode === 'title' && !modal && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        startGame();
        return;
      }
      if (e.code === 'KeyM') {
        const nextMuted = soundEngine.toggleMute();
        setMuted(nextMuted);
        return;
      }
      if (e.code === 'Escape' || (e.code === 'KeyP' && mode !== 'title' && !modal)) {
        if (modal) {
          setModal(null);
        } else if (mode === 'playing') {
          setMode('paused');
        } else if (mode === 'paused') {
          setMode('playing');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, modal, startGame]);

  const handleToggleMute = useCallback((e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.currentTarget.blur();
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
  }, []);

  const handleToggleMusic = useCallback(
    (e?: React.MouseEvent<HTMLButtonElement>) => {
      e?.currentTarget.blur();
      soundEngine.playClick();
      setProgress((prev) => {
        const nextEnabled = !prev.musicEnabled;
        soundEngine.setMusicEnabled(nextEnabled);
        if (nextEnabled) {
          const meta = ERA_TIMELINE_META[prev.currentEra];
          showToast(`פסקול התקופה: ${meta.musicTitle} (${meta.musicInstruments})`);
        } else {
          showToast('מוזיקת הרקע הושתקה');
        }
        return { ...prev, musicEnabled: nextEnabled };
      });
    },
    [showToast],
  );

  const handleCycleWeather = useCallback(
    (e?: React.MouseEvent<HTMLButtonElement>) => {
      e?.currentTarget.blur();
      soundEngine.playClick();
      setProgress((prev) => {
        const next = cycleWeatherIntensity(prev.weatherIntensity);
        soundEngine.setWeatherIntensity(next);
        showToast(`${ERAS_DATA[prev.currentEra].weatherLabel}: ${getWeatherIntensityLabel(next)}`);
        return { ...prev, weatherIntensity: next };
      });
    },
    [showToast],
  );

  const handleCycleTimeOfDay = useCallback(
    (e?: React.MouseEvent<HTMLButtonElement>) => {
      e?.currentTarget.blur();
      soundEngine.playClick();
      setProgress((prev) => {
        const next = cycleTimeOfDay(prev.timeOfDay);
        showToast(`שעת יום: ${getTimeOfDayLabel(next)}`);
        return { ...prev, timeOfDay: next };
      });
    },
    [showToast],
  );

  const announceAchievements = useCallback(
    (newIds: string[]) => {
      if (newIds.length === 0) return;
      const first = ACHIEVEMENTS.find((a) => a.id === newIds[0]);
      if (first) {
        soundEngine.playAchievement();
        showToast(`תג חדש נפתח: ${first.title}!`);
      }
    },
    [showToast],
  );

  const handleSelectEra = useCallback(
    (eraId: EraId) => {
      if (eraId === progress.currentEra && mode === 'playing') {
        setModal(null);
        return;
      }
      setModal(null);
      if (mode === 'playing') {
        soundEngine.playWarpWhoosh();
        setWarpTargetEra(eraId);
      } else {
        soundEngine.playPortalUnlock();
        setProgress((prev) => ({ ...prev, currentEra: eraId }));
        setMode('playing');
        showToast(`הגעת אל ${ERAS_DATA[eraId].name}`);
      }
    },
    [mode, progress.currentEra, showToast],
  );

  const handleWarpComplete = useCallback(
    (eraId: EraId) => {
      setWarpTargetEra(null);
      setProgress((prev) => ({ ...prev, currentEra: eraId }));
      showToast(`הגעת אל ${ERAS_DATA[eraId].name}`);
    },
    [showToast],
  );

  const handleInteract = useCallback(
    (target: { id: string; kind: InteractableKind; tooFar?: boolean }) => {
      if (target.kind === 'npc') {
        const npc = currentEra.npcs.find((n) => n.id === target.id);
        if (!npc) return;
        setProgress((prev) => {
          const prevAch = new Set(prev.achievements);
          const next = markNpcTalked(prev, npc.id, npc.codexIds);
          const added = next.achievements.filter((id) => !prevAch.has(id));
          if (added.length > 0) {
            window.setTimeout(() => announceAchievements(added), 250);
          }
          return next;
        });
        setModal({ kind: 'dialogue', npcId: npc.id });
      } else if (target.kind === 'puzzle') {
        setModal({ kind: 'puzzle', puzzleId: target.id });
      } else if (target.kind === 'relic') {
        if (target.tooFar) {
          soundEngine.playError();
          showToast('התקרבו יותר כדי לאסוף את השריד הנסתר.');
          return;
        }
        const relic = currentEra.relics.find((r) => r.id === target.id);
        if (!relic) return;
        setProgress((prev) => {
          const res = markRelicCollected(prev, relic.id);
          if (res.newlyCollected) {
            soundEngine.playRelicCollect();
            showToast(`נאסף שריד: ${relic.name} — ${relic.fact}`);
            if (res.newlyUnlockedAchievements.length > 0) {
              window.setTimeout(() => announceAchievements(res.newlyUnlockedAchievements), 1600);
            }
          }
          return res.progress;
        });
      } else if (target.kind === 'plaque') {
        if (target.tooFar) {
          soundEngine.playError();
          showToast('התקרבו יותר כדי לקרוא את השלט הארכיאולוגי.');
          return;
        }
        const plaque = findPlaqueById(target.id);
        if (!plaque) return;
        soundEngine.playPageTurn();
        setProgress((prev) => {
          const res = markPlaqueRead(prev, plaque.id);
          if (res.newlyUnlockedAchievements.length > 0) {
            window.setTimeout(() => announceAchievements(res.newlyUnlockedAchievements), 450);
          }
          return res.progress;
        });
        setModal({ kind: 'plaque', plaqueId: plaque.id });
      } else if (target.kind === 'lever') {
        if (target.tooFar) {
          soundEngine.playError();
          showToast('התקרבו יותר כדי להפעיל את המנוף.');
          return;
        }
        const lever = findLeverById(target.id);
        if (!lever) return;
        setProgress((prev) => {
          const res = markLeverActivated(prev, lever.id);
          if (res.newlyActivated) {
            soundEngine.playLeverPull();
            showToast(lever.activatedMessage);
            if (res.newlyUnlockedAchievements.length > 0) {
              window.setTimeout(() => announceAchievements(res.newlyUnlockedAchievements), 1700);
            }
          } else {
            soundEngine.playClick();
            showToast('המנוף כבר הופעל — התיבה הסודית של התקופה פתוחה!');
          }
          return res.progress;
        });
      } else if (target.kind === 'chest') {
        if (target.tooFar) {
          soundEngine.playError();
          showToast('התקרבו יותר כדי לבחון את התיבה הסודית.');
          return;
        }
        const chest = findChestById(target.id);
        if (!chest) return;
        setProgress((prev) => {
          const res = markChestOpened(prev, chest.id);
          if (res.locked) {
            soundEngine.playError();
            showToast(chest.lockedHint);
            return prev;
          }
          if (res.newlyOpened) {
            soundEngine.playChestOpen();
            showToast(`נפתחה תיבה סודית: ${chest.treasureName}!`);
            if (res.newlyUnlockedAchievements.length > 0) {
              window.setTimeout(() => announceAchievements(res.newlyUnlockedAchievements), 1700);
            }
          } else {
            soundEngine.playPageTurn();
          }
          window.setTimeout(() => setModal({ kind: 'chest', chestId: chest.id }), 120);
          return res.progress;
        });
      } else if (target.kind === 'portal') {
        if (!portalUnlocked) {
          soundEngine.playError();
          showToast(`שער הזמן נעול — פתרו את כל ${currentEra.puzzles.length} החידות בתקופה זו כדי לפתוח אותו.`);
          return;
        }
        const nextEra = getNextEraId(currentEra.id);
        if (nextEra) {
          handleSelectEra(nextEra);
        } else {
          soundEngine.playPortalUnlock();
          setMode('victory');
        }
      }
    },
    [currentEra, portalUnlocked, handleSelectEra, announceAchievements, showToast],
  );

  const handlePuzzleSolved = useCallback(
    (puzzle: PuzzleDefinition) => {
      setProgress((prev) => {
        const prevAch = new Set(prev.achievements);
        const result = markPuzzleSolved(prev, puzzle);
        const added = result.progress.achievements.filter((id) => !prevAch.has(id));
        if (result.newlyUnlockedEra) {
          soundEngine.playPortalUnlock();
          showToast(`שער הזמן נפתח! כעת ניתן לעבור אל ${ERAS_DATA[result.newlyUnlockedEra].name}.`);
        } else if (result.completedAll) {
          soundEngine.playPortalUnlock();
          showToast('כל החידות נפתרו! היכנסו לשער הזמן האחרון כדי לסיים את המסע.');
        }
        if (added.length > 0) {
          window.setTimeout(() => announceAchievements(added), 1900);
        }
        return result.progress;
      });
    },
    [showToast, announceAchievements],
  );

  const handleOpenTrivia = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playClick();
    setModal({ kind: 'trivia' });
  }, []);

  const handleTriviaComplete = useCallback(
    (correctCount: number, total: number) => {
      setProgress((prev) => {
        const res = recordTriviaResult(prev, correctCount);
        if (res.isNewBest) {
          showToast(`שיא חדש בטריוויה ההיסטורית: ${correctCount}/${total}!`);
        }
        if (res.newlyUnlockedAchievements.length > 0) {
          window.setTimeout(() => announceAchievements(res.newlyUnlockedAchievements), 900);
        }
        return res.progress;
      });
    },
    [showToast, announceAchievements],
  );

  const handleResetGame = useCallback(() => {
    soundEngine.playClick();
    const fresh = createInitialProgress();
    setProgress(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, serializeProgress(fresh));
    } catch {
      // ignore
    }
    setModal(null);
    setMode('playing');
    showToast('המסע אופס — התחלנו מחדש במצרים העתיקה.');
  }, [showToast]);

  const activeNpc =
    modal?.kind === 'dialogue'
      ? currentEra.npcs.find((n) => n.id === modal.npcId) ?? null
      : null;

  const activePuzzle =
    modal?.kind === 'puzzle'
      ? currentEra.puzzles.find((p) => p.id === modal.puzzleId) ?? null
      : null;

  const activePlaque = modal?.kind === 'plaque' ? findPlaqueById(modal.plaqueId) : null;
  const activeChest = modal?.kind === 'chest' ? findChestById(modal.chestId) : null;

  const hasSavedProgress =
    progress.solvedPuzzles.length > 0 || progress.talkedNpcs.length > 0 || progress.unlockedEras.length > 1;

  return (
    <div className="relative w-full h-full overflow-hidden" dir="rtl">
      {/* Isolated 3D WebGL Canvas */}
      <GameCanvas
        eraId={progress.currentEra}
        mode={mode}
        modalOpen={Boolean(modal)}
        portalUnlocked={portalUnlocked}
        collectedRelics={progress.collectedRelics}
        activatedLevers={progress.activatedLevers}
        openedChests={progress.openedChests}
        weatherIntensity={progress.weatherIntensity}
        timeOfDay={progress.timeOfDay}
        warpTargetEra={warpTargetEra}
        warpFlashRef={warpFlashRef}
        minimapStateRef={minimapStateRef}
        onWarpComplete={handleWarpComplete}
        mobileInputRef={mobileInputRef}
        onInteract={handleInteract}
        onHoverChange={setHoverTarget}
        onNearbyChange={setNearbyPrompt}
      />

      {/* Imperative Chromatic Time-Warp Flash Peak Overlay */}
      <div
        ref={warpFlashRef}
        className="fixed inset-0 z-30 pointer-events-none opacity-0"
        aria-hidden="true"
      />

      {/* Title Screen Overlay */}
      {mode === 'title' && (
        <TitleScreen
          hasSavedProgress={hasSavedProgress}
          onStart={startGame}
          onOpenMap={() => setModal({ kind: 'map' })}
          onOpenTrivia={handleOpenTrivia}
        />
      )}

      {/* Active Gameplay Minimal Perimeter HUD (No backdrop-filter over WebGL!) */}
      {mode === 'playing' && (
        <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2 sm:p-4">
          {/* Top Perimeter Row */}
          <div className="flex items-start justify-between gap-1.5 sm:gap-3">
            {/* Top-Right (RTL start): Current Era & Progress */}
            <div
              className="pointer-events-auto flex items-center gap-1.5 sm:gap-3 px-2 sm:px-4 py-1.5 sm:py-2.5 rounded-xl border shadow-lg min-w-0 shrink"
              style={{
                backgroundColor: currentEra.theme.surfaceCss,
                borderColor: currentEra.theme.borderCss,
                color: currentEra.theme.textCss,
              }}
            >
              <EraBadgeSvg eraId={currentEra.id} className="w-5 h-5 sm:w-7 sm:h-7 shrink-0" />
              <div className="leading-tight min-w-0">
                <div className="font-display font-bold text-xs sm:text-lg truncate max-w-[118px] sm:max-w-none">
                  {currentEra.name}
                </div>
                <div className="text-[10px] sm:text-xs flex items-center gap-1 sm:gap-2 tabular-nums whitespace-nowrap" style={{ color: currentEra.theme.mutedCss }}>
                  <span>{eraSolvedCount}/{currentEra.puzzles.length}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-0.5">
                    <Gem className="w-2.5 h-2.5 sm:w-3 sm:h-3" style={{ color: currentEra.theme.accentCss }} />
                    {eraRelicCount}/{currentEra.relics.length}
                  </span>
                  <span className="hidden md:inline" aria-hidden="true">·</span>
                  <span className="hidden md:inline">{portalUnlocked ? 'השער פתוח' : 'השער נעול'}</span>
                </div>
              </div>
            </div>

            {/* Top-Left (RTL end): Utility Icon Controls */}
            <div className="pointer-events-auto flex items-center gap-1 sm:gap-2 shrink-0">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  soundEngine.playPageTurn();
                  setModal({ kind: 'codex', tab: 'codex' });
                }}
                aria-label="פתח יומן היסטורי"
                className="inline-flex items-center gap-1 sm:gap-1.5 p-2 sm:px-3 sm:py-2.5 rounded-xl border text-xs sm:text-sm font-semibold shadow-lg transition-colors hover:brightness-110 whitespace-nowrap"
                style={{
                  backgroundColor: currentEra.theme.surfaceCss,
                  borderColor: currentEra.theme.borderCss,
                  color: currentEra.theme.textCss,
                }}
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">יומן</span>
                <span className="hidden sm:inline tabular-nums opacity-80">{progress.discoveredCodex.length}</span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  soundEngine.playPageTurn();
                  setModal({ kind: 'codex', tab: 'achievements' });
                }}
                aria-label="הישגים ותגי היסטוריון"
                className="hidden sm:inline-flex items-center gap-1 sm:gap-1.5 p-2 sm:px-3 sm:py-2.5 rounded-xl border text-xs sm:text-sm font-semibold shadow-lg transition-colors hover:brightness-110 whitespace-nowrap"
                style={{
                  backgroundColor: currentEra.theme.surfaceCss,
                  borderColor: currentEra.theme.borderCss,
                  color: currentEra.theme.textCss,
                }}
              >
                <Trophy className="w-4 h-4 shrink-0" style={{ color: currentEra.theme.accentCss }} />
                <span className="hidden lg:inline">הישגים</span>
                <span className="hidden sm:inline tabular-nums opacity-80">{progress.achievements.length}</span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  soundEngine.playClick();
                  setModal({ kind: 'map' });
                }}
                aria-label="ציר הזמן ההיסטורי"
                title="ציר הזמן ההיסטורי"
                className="inline-flex items-center gap-1.5 p-2 sm:px-3 sm:py-2.5 rounded-xl border text-xs sm:text-sm font-semibold shadow-lg transition-colors hover:brightness-110 whitespace-nowrap"
                style={{
                  backgroundColor: currentEra.theme.surfaceCss,
                  borderColor: currentEra.theme.borderCss,
                  color: currentEra.theme.textCss,
                }}
              >
                <Clock className="w-4 h-4 shrink-0" />
                <span className="hidden md:inline">ציר זמן</span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                data-hud-trivia="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleOpenTrivia();
                }}
                aria-label="חידון טריוויה על ציר הזמן (12 שאלות)"
                title="חידון טריוויה (12 שאלות)"
                className="inline-flex items-center gap-1.5 p-2 sm:px-3 sm:py-2.5 rounded-xl border text-xs sm:text-sm font-semibold shadow-lg transition-colors hover:brightness-110 whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  backgroundColor: currentEra.theme.surfaceCss,
                  borderColor: currentEra.theme.borderCss,
                  color: currentEra.theme.textCss,
                }}
              >
                <HelpCircle className="w-4 h-4 shrink-0" style={{ color: currentEra.theme.accentCss }} />
                <span className="hidden lg:inline">טריוויה</span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={handleCycleTimeOfDay}
                aria-label={`שעת יום: ${getTimeOfDayLabel(progress.timeOfDay)}`}
                title={`שעת יום: ${getTimeOfDayLabel(progress.timeOfDay)}`}
                className="inline-flex items-center gap-1 p-1.5 sm:px-2.5 sm:py-2.5 rounded-xl border text-xs font-semibold shadow-lg transition-colors hover:brightness-110 whitespace-nowrap"
                style={{
                  backgroundColor: currentEra.theme.surfaceCss,
                  borderColor: currentEra.theme.borderCss,
                  color: currentEra.theme.textCss,
                }}
              >
                {progress.timeOfDay === 'dawn' ? (
                  <Sunrise className="w-4 h-4" />
                ) : progress.timeOfDay === 'dusk' ? (
                  <Sunset className="w-4 h-4" />
                ) : progress.timeOfDay === 'night' ? (
                  <Moon className="w-4 h-4" />
                ) : progress.timeOfDay === 'auto' ? (
                  <RefreshCw className="w-4 h-4" />
                ) : (
                  <Sun className="w-4 h-4" />
                )}
                <span className="hidden xl:inline">{getTimeOfDayLabel(progress.timeOfDay)}</span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={handleCycleWeather}
                aria-label={`מזג אוויר: ${currentEra.weatherLabel} (${getWeatherIntensityLabel(progress.weatherIntensity)})`}
                title={`${currentEra.weatherLabel}: ${getWeatherIntensityLabel(progress.weatherIntensity)}`}
                className="inline-flex items-center gap-1 p-1.5 sm:px-2.5 sm:py-2.5 rounded-xl border text-xs font-semibold shadow-lg transition-colors hover:brightness-110 whitespace-nowrap"
                style={{
                  backgroundColor: currentEra.theme.surfaceCss,
                  borderColor: currentEra.theme.borderCss,
                  color: currentEra.theme.textCss,
                }}
              >
                {progress.weatherIntensity === 'off' ? (
                  <CloudOff className="w-4 h-4 opacity-70" />
                ) : currentEra.weather === 'rain' ? (
                  <CloudRain className="w-4 h-4" />
                ) : currentEra.weather === 'snowfall' ? (
                  <Snowflake className="w-4 h-4" />
                ) : currentEra.weather === 'meteor_shower' ? (
                  <Sparkles className="w-4 h-4" />
                ) : (
                  <Wind className="w-4 h-4" />
                )}
                <span className="hidden xl:inline">{getWeatherIntensityLabel(progress.weatherIntensity)}</span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={handleToggleMusic}
                aria-label={progress.musicEnabled ? 'השתק מוזיקת תקופה' : 'הפעל מוזיקת תקופה'}
                title={`פסקול: ${ERA_TIMELINE_META[currentEra.id].musicTitle} (${ERA_TIMELINE_META[currentEra.id].musicInstruments})`}
                className="p-2 sm:p-2.5 rounded-xl border shadow-lg transition-colors hover:brightness-110"
                style={{
                  backgroundColor: currentEra.theme.surfaceCss,
                  borderColor: progress.musicEnabled ? currentEra.theme.accentCss : currentEra.theme.borderCss,
                  color: currentEra.theme.textCss,
                  opacity: progress.musicEnabled ? 1 : 0.65,
                }}
              >
                <Music
                  className="w-4 h-4"
                  style={progress.musicEnabled ? { color: currentEra.theme.accentCss } : undefined}
                />
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={handleToggleMute}
                aria-label={muted ? 'בטל השתקה' : 'השתק צלילים'}
                className="p-2 sm:p-2.5 rounded-xl border shadow-lg transition-colors hover:brightness-110"
                style={{
                  backgroundColor: currentEra.theme.surfaceCss,
                  borderColor: currentEra.theme.borderCss,
                  color: currentEra.theme.textCss,
                }}
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setMode('paused');
                }}
                aria-label="השהה משחק"
                className="p-2 sm:p-2.5 rounded-xl border shadow-lg transition-colors hover:brightness-110"
                style={{
                  backgroundColor: currentEra.theme.surfaceCss,
                  borderColor: currentEra.theme.borderCss,
                  color: currentEra.theme.textCss,
                }}
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Top-center transient toast notification (keeps central 3D portal clear) */}
          {toast && (
            <div
              className="fixed top-[68px] sm:top-[78px] left-1/2 -translate-x-1/2 z-20 px-4 sm:px-5 py-2 rounded-xl border shadow-xl text-xs sm:text-sm font-semibold text-center max-w-[90vw] sm:max-w-md whitespace-nowrap truncate"
              style={{
                backgroundColor: currentEra.theme.surfaceCss,
                borderColor: currentEra.theme.accentCss,
                color: currentEra.theme.textCss,
              }}
            >
              {toast}
            </div>
          )}

          {/* Bottom Perimeter Dock: Quick Era Interaction Targets & Mobile Controls */}
          <div className="flex flex-col items-center gap-2">
            {/* Context Prompt when player stands near an NPC / artifact / portal */}
            {nearbyPrompt && !modal && (
              <button
                type="button"
                onClick={() => handleInteract({ id: nearbyPrompt.id, kind: nearbyPrompt.kind })}
                className="pointer-events-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm shadow-xl transition-transform hover:scale-105"
                style={{
                  backgroundColor: currentEra.theme.accentCss,
                  color: '#14100b',
                }}
              >
                <Sparkles className="w-4 h-4" />
                {nearbyPrompt.label} [E]
              </button>
            )}

            {/* Subtle accessible bottom action dock for direct exploration & mouse users */}
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl border shadow-lg max-w-full"
              style={{
                backgroundColor: currentEra.theme.surfaceCss,
                borderColor: currentEra.theme.borderCss,
              }}>
              {currentEra.npcs.map((npc) => (
                <button
                  key={npc.id}
                  type="button"
                  onClick={() => handleInteract({ id: npc.id, kind: 'npc' })}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white/8 hover:bg-white/16 transition-colors whitespace-nowrap"
                  style={{ color: currentEra.theme.textCss }}
                >
                  {npc.name.split(',')[0]}
                </button>
              ))}
              {currentEra.puzzles.map((p) => {
                const isSolved = progress.solvedPuzzles.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleInteract({ id: p.id, kind: 'puzzle' })}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      isSolved ? 'bg-emerald-900/60 text-emerald-200' : 'bg-white/12 hover:bg-white/20'
                    }`}
                    style={!isSolved ? { color: currentEra.theme.accentCss } : undefined}
                  >
                    {p.shortTitle} {isSolved ? '✓' : ''}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => handleInteract({ id: 'portal', kind: 'portal' })}
                className="px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap"
                style={{
                  backgroundColor: portalUnlocked ? currentEra.theme.accentCss : 'rgba(255,255,255,0.08)',
                  color: portalUnlocked ? '#14100b' : currentEra.theme.mutedCss,
                }}
              >
                {portalUnlocked ? 'שער הזמן (פתוח)' : 'שער הזמן'}
              </button>
            </div>

            {/* Mobile/Tablet Touch Controls */}
            <div className="md:hidden pointer-events-auto flex items-center justify-between w-full px-1 pb-1">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="זוז קדימה"
                  onPointerDown={() => { mobileInputRef.current.moveZ = 1; }}
                  onPointerUp={() => { mobileInputRef.current.moveZ = 0; }}
                  onPointerLeave={() => { mobileInputRef.current.moveZ = 0; }}
                  className="w-12 h-12 rounded-xl border bg-black/55 text-white font-bold text-lg"
                  style={{ borderColor: currentEra.theme.borderCss }}
                >
                  ▲
                </button>
                <button
                  type="button"
                  aria-label="זוז אחורה"
                  onPointerDown={() => { mobileInputRef.current.moveZ = -1; }}
                  onPointerUp={() => { mobileInputRef.current.moveZ = 0; }}
                  onPointerLeave={() => { mobileInputRef.current.moveZ = 0; }}
                  className="w-12 h-12 rounded-xl border bg-black/55 text-white font-bold text-lg"
                  style={{ borderColor: currentEra.theme.borderCss }}
                >
                  ▼
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="הסתובב ימינה"
                  onPointerDown={() => { mobileInputRef.current.turnDelta = -1; }}
                  onPointerUp={() => { mobileInputRef.current.turnDelta = 0; }}
                  onPointerLeave={() => { mobileInputRef.current.turnDelta = 0; }}
                  className="w-12 h-12 rounded-xl border bg-black/55 text-white font-bold text-lg"
                  style={{ borderColor: currentEra.theme.borderCss }}
                >
                  ↻
                </button>
                <button
                  type="button"
                  aria-label="הסתובב שמאלה"
                  onPointerDown={() => { mobileInputRef.current.turnDelta = 1; }}
                  onPointerUp={() => { mobileInputRef.current.turnDelta = 0; }}
                  onPointerLeave={() => { mobileInputRef.current.turnDelta = 0; }}
                  className="w-12 h-12 rounded-xl border bg-black/55 text-white font-bold text-lg"
                  style={{ borderColor: currentEra.theme.borderCss }}
                >
                  ↺
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Live Minimap Radar */}
      {mode === 'playing' && !modal && (
        <Minimap
          era={currentEra}
          solvedPuzzles={progress.solvedPuzzles}
          collectedRelics={progress.collectedRelics}
          readPlaques={progress.readPlaques}
          activatedLevers={progress.activatedLevers}
          openedChests={progress.openedChests}
          portalUnlocked={portalUnlocked}
          minimapStateRef={minimapStateRef}
        />
      )}

      {/* Floating Hover Tooltip Prompt */}
      {mode === 'playing' && !modal && hoverTarget && (
        <div
          className="fixed z-30 pointer-events-none px-3 py-1.5 rounded-lg text-xs font-bold shadow-xl whitespace-nowrap border"
          style={{
            left: Math.min(window.innerWidth - 180, Math.max(16, hoverTarget.screenX - 60)),
            top: Math.max(16, hoverTarget.screenY - 42),
            backgroundColor: currentEra.theme.surfaceCss,
            borderColor: currentEra.theme.accentCss,
            color: currentEra.theme.textCss,
          }}
        >
          {hoverTarget.label}
        </div>
      )}

      {/* Modals */}
      {activeNpc && (
        <DialogueModal
          npc={activeNpc}
          theme={currentEra.theme}
          puzzleSolved={Boolean(activeNpc.linkedPuzzleId && progress.solvedPuzzles.includes(activeNpc.linkedPuzzleId))}
          onClose={() => setModal(null)}
          onOpenLinkedPuzzle={(puzzleId) => setModal({ kind: 'puzzle', puzzleId })}
          onOpenCodex={() => setModal({ kind: 'codex' })}
        />
      )}

      {activePuzzle && (
        <PuzzleModal
          puzzle={activePuzzle}
          theme={currentEra.theme}
          alreadySolved={progress.solvedPuzzles.includes(activePuzzle.id)}
          onSolved={handlePuzzleSolved}
          onUseHint={() => setProgress((prev) => ({ ...prev, hintsUsed: prev.hintsUsed + 1 }))}
          onClose={() => setModal(null)}
        />
      )}

      {(activePlaque || activeChest) && (
        <WorldPropModal
          theme={currentEra.theme}
          plaque={activePlaque}
          chest={activeChest}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.kind === 'codex' && (
        <CodexModal
          currentEraId={progress.currentEra}
          theme={currentEra.theme}
          discoveredCodex={progress.discoveredCodex}
          collectedRelics={progress.collectedRelics}
          achievements={progress.achievements}
          initialTab={modal.tab}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.kind === 'map' && (
        <EraMapModal
          progress={progress}
          theme={currentEra.theme}
          onSelectEra={handleSelectEra}
          onOpenTrivia={handleOpenTrivia}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.kind === 'trivia' && (
        <TriviaQuizModal
          theme={currentEra.theme}
          bestScore={progress.triviaBestScore}
          gamesPlayed={progress.triviaGamesPlayed}
          onComplete={handleTriviaComplete}
          onClose={() => setModal(null)}
        />
      )}

      {/* Pause Modal */}
      {mode === 'paused' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
          role="dialog"
          aria-modal="true"
          aria-label="המשחק מושהה"
        >
          <div
            className="w-full max-w-md rounded-2xl border p-6 shadow-2xl text-center space-y-5"
            style={{
              backgroundColor: currentEra.theme.surfaceCss,
              borderColor: currentEra.theme.borderCss,
              color: currentEra.theme.textCss,
            }}
          >
            <h2 className="font-display text-3xl font-bold">המשחק מושהה</h2>
            <div className="grid grid-cols-2 gap-3 text-sm tabular-nums">
              <div className="p-3 rounded-xl bg-black/25 border border-white/10">
                <div className="text-xs" style={{ color: currentEra.theme.mutedCss }}>חידות שנפתרו</div>
                <div className="font-bold text-xl mt-0.5">{progress.solvedPuzzles.length}/{totalPuzzles}</div>
              </div>
              <div className="p-3 rounded-xl bg-black/25 border border-white/10">
                <div className="text-xs" style={{ color: currentEra.theme.mutedCss }}>שרידים שנאספו</div>
                <div className="font-bold text-xl mt-0.5">{progress.collectedRelics.length}/{totalRelics}</div>
              </div>
              <div className="p-3 rounded-xl bg-black/25 border border-white/10">
                <div className="text-xs" style={{ color: currentEra.theme.mutedCss }}>תגי היסטוריון</div>
                <div className="font-bold text-xl mt-0.5">{progress.achievements.length}/{ACHIEVEMENTS.length}</div>
              </div>
              <div className="p-3 rounded-xl bg-black/25 border border-white/10">
                <div className="text-xs" style={{ color: currentEra.theme.mutedCss }}>זמן מסע</div>
                <div className="font-bold text-xl mt-0.5">{formatTimeMMSS(progress.elapsedSeconds)}</div>
              </div>
            </div>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setMode('playing')}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-[#14100b]"
                style={{ backgroundColor: currentEra.theme.accentCss }}
              >
                <Play className="w-4 h-4 fill-current" />
                המשך במשחק
              </button>
              <button
                type="button"
                onClick={handleResetGame}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 font-medium"
              >
                <RotateCcw className="w-4 h-4" />
                התחל מסע חדש
              </button>
              <button
                type="button"
                onClick={() => setMode('title')}
                className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-sm"
              >
                חזרה למסך הפתיחה
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory Modal */}
      {mode === 'victory' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
          role="dialog"
          aria-modal="true"
          aria-label="סיום המסע בזמן"
        >
          <div
            className="w-full max-w-lg rounded-2xl border p-8 shadow-2xl text-center space-y-6"
            style={{
              backgroundColor: 'rgba(22, 17, 12, 0.96)',
              borderColor: '#e5b857',
              color: '#f8eed9',
            }}
          >
            <div className="w-16 h-16 mx-auto rounded-full bg-[#e5b857]/20 border border-[#e5b857] flex items-center justify-center">
              <Trophy className="w-8 h-8 text-[#e5b857]" />
            </div>
            <div>
              <h2 className="font-display text-3xl sm:text-4xl font-black text-[#fbf2dc]">
                המסע בזמן הושלם!
              </h2>
              <p className="text-sm text-[#d9c49c] mt-2 leading-relaxed">
                פתרתם את כל התעלומות בכל {ERA_ORDER.length} התקופות ההיסטוריות — ממצרים העתיקה ועד הנחיתה על הירח בעידן החלל — ושימרתם את הידע האנושי לדורות הבאים.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm tabular-nums">
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <div className="text-xs text-[#d6c198]">זמן כולל</div>
                <div className="font-bold text-lg mt-0.5">{formatTimeMMSS(progress.elapsedSeconds)}</div>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <div className="text-xs text-[#d6c198]">חידות</div>
                <div className="font-bold text-lg mt-0.5">{progress.solvedPuzzles.length}/{totalPuzzles}</div>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <div className="text-xs text-[#d6c198]">שרידים</div>
                <div className="font-bold text-lg mt-0.5">{progress.collectedRelics.length}/{totalRelics}</div>
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <div className="text-xs text-[#d6c198]">תגים</div>
                <div className="font-bold text-lg mt-0.5">{progress.achievements.length}/{ACHIEVEMENTS.length}</div>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={handleResetGame}
                className="px-6 py-3 rounded-xl bg-[#d9a441] hover:bg-[#e8b654] text-[#17110a] font-bold"
              >
                שחקו שוב
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('playing');
                  setModal({ kind: 'map' });
                }}
                className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 font-medium"
              >
                בקרו שוב בתקופות
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('playing');
                  handleOpenTrivia();
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-[#e5b857]/45 font-medium"
              >
                <HelpCircle className="w-4 h-4 text-[#e5b857]" />
                חידון טריוויה (12 שאלות)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
