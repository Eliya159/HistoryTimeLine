import { ERAS_DATA, ERA_ORDER } from '../data/erasData';
import { ERA_WORLD_PROPS, findChestById } from '../data/worldPropsData';
import type {
  EraId,
  GameProgress,
  PuzzleDefinition,
  TimeOfDay,
  WeatherIntensity,
  WorldCollider,
} from '../types/game';

export const STORAGE_KEY = 'time_travel_history_he_v1';

export function createInitialProgress(): GameProgress {
  return {
    unlockedEras: ['egypt'],
    solvedPuzzles: [],
    discoveredCodex: [],
    talkedNpcs: [],
    collectedRelics: [],
    readPlaques: [],
    activatedLevers: [],
    openedChests: [],
    achievements: [],
    weatherIntensity: 'full',
    timeOfDay: 'noon',
    musicEnabled: true,
    hintsUsed: 0,
    currentEra: 'egypt',
    completedJourney: false,
    elapsedSeconds: 0,
    triviaBestScore: 0,
    triviaGamesPlayed: 0,
  };
}

export function getTotalRelicCount(): number {
  return ERA_ORDER.reduce((sum, id) => sum + ERAS_DATA[id].relics.length, 0);
}

export function getEraRelicCount(progress: GameProgress, eraId: EraId): number {
  const era = ERAS_DATA[eraId];
  return era.relics.filter((r) => progress.collectedRelics.includes(r.id)).length;
}

export function cycleWeatherIntensity(current: WeatherIntensity): WeatherIntensity {
  if (current === 'full') return 'subtle';
  if (current === 'subtle') return 'off';
  return 'full';
}

export function getWeatherIntensityLabel(intensity: WeatherIntensity): string {
  if (intensity === 'full') return 'מלא';
  if (intensity === 'subtle') return 'עדין';
  return 'כבוי';
}

export function cycleTimeOfDay(current: TimeOfDay): TimeOfDay {
  if (current === 'noon') return 'dusk';
  if (current === 'dusk') return 'night';
  if (current === 'night') return 'dawn';
  if (current === 'dawn') return 'auto';
  return 'noon';
}

export function getTimeOfDayLabel(timeOfDay: TimeOfDay): string {
  if (timeOfDay === 'dawn') return 'זריחה';
  if (timeOfDay === 'dusk') return 'ערב';
  if (timeOfDay === 'night') return 'לילה';
  if (timeOfDay === 'auto') return 'אוטומטי';
  return 'צהריים';
}

export interface SolarPhaseInfo {
  /** 0..1 continuous day-night cycle (0 = midnight, 0.25 = dawn, 0.5 = noon, 0.75 = dusk) */
  phase: number;
  /** 0 during full day, 1 during deep night */
  nightFactor: number;
  /** Warm twilight factor peaking at dawn and dusk */
  twilightFactor: number;
  /** Starfield visibility 0..1 */
  starOpacity: number;
  /** Fireflies visibility 0..1 */
  fireflyOpacity: number;
  /** Multiplier for torches, braziers, and lanterns */
  lanternBoost: number;
  /** Sun elevation angle in radians (-PI/2 .. PI/2) */
  sunElevation: number;
}

export function getFixedSolarPhase(timeOfDay: Exclude<TimeOfDay, 'auto'>): number {
  if (timeOfDay === 'night') return 0.02;
  if (timeOfDay === 'dawn') return 0.25;
  if (timeOfDay === 'noon') return 0.5;
  return 0.76; // dusk
}

export function computeSolarPhaseInfo(rawPhase: number): SolarPhaseInfo {
  const phase = ((rawPhase % 1) + 1) % 1;
  // cos(2*pi*(phase - 0.5)): +1 at noon (0.5), 0 at dawn/dusk (0.25/0.75), -1 at midnight (0)
  const dayWave = Math.cos((phase - 0.5) * Math.PI * 2);
  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

  const nightFactor = clamp01((-dayWave + 0.12) / 0.85);
  const twilightFactor = clamp01(1 - Math.abs(dayWave) * 2.1);
  const starOpacity = clamp01((nightFactor - 0.28) / 0.55);
  const fireflyOpacity = clamp01(Math.max(starOpacity * 0.95, twilightFactor * 0.65));
  const lanternBoost = 1 + nightFactor * 1.45 + twilightFactor * 0.45;
  const sunElevation = dayWave * (Math.PI * 0.46);

  return {
    phase,
    nightFactor,
    twilightFactor,
    starOpacity,
    fireflyOpacity,
    lanternBoost,
    sunElevation,
  };
}

export function evaluateAchievements(progress: GameProgress): {
  achievements: string[];
  newlyUnlocked: string[];
} {
  const earned = new Set<string>(progress.achievements);
  const newlyUnlocked: string[] = [];

  const grant = (id: string, condition: boolean) => {
    if (condition && !earned.has(id)) {
      earned.add(id);
      newlyUnlocked.push(id);
    }
  };

  grant('first_talk', progress.talkedNpcs.length >= 1);
  grant('first_relic', progress.collectedRelics.length >= 1);
  grant('egypt_scholar', isEraPortalUnlocked(progress, 'egypt'));
  grant('solomon_builder', isEraPortalUnlocked(progress, 'first_temple'));
  grant('greece_citizen', isEraPortalUnlocked(progress, 'greece'));
  grant('menorah_keeper', isEraPortalUnlocked(progress, 'second_temple'));
  grant('rome_senator', isEraPortalUnlocked(progress, 'rome'));
  grant('maya_astronomer', isEraPortalUnlocked(progress, 'maya_empire'));
  grant('baghdad_astronomer', isEraPortalUnlocked(progress, 'islamic_golden_age'));
  grant('viking_navigator', isEraPortalUnlocked(progress, 'viking_age'));
  grant('castle_keeper', isEraPortalUnlocked(progress, 'middle_ages'));
  grant('samurai_sage', isEraPortalUnlocked(progress, 'feudal_japan'));
  grant('imperial_scholar', isEraPortalUnlocked(progress, 'imperial_china'));
  grant('renaissance_mind', isEraPortalUnlocked(progress, 'renaissance'));
  grant('steam_engineer', isEraPortalUnlocked(progress, 'industrial_revolution'));
  grant('space_pioneer', isEraPortalUnlocked(progress, 'space_age'));
  grant('all_relics', progress.collectedRelics.length >= getTotalRelicCount());
  grant(
    'no_hints_master',
    progress.solvedPuzzles.length >= getTotalPuzzleCount() && progress.hintsUsed === 0,
  );
  grant('plaque_scholar', progress.readPlaques.length >= 5);
  grant('mechanism_master', progress.activatedLevers.length >= 3);
  grant('treasure_hunter', progress.openedChests.length >= 3);
  grant('trivia_champion', progress.triviaBestScore >= 10);

  return {
    achievements: Array.from(earned),
    newlyUnlocked,
  };
}

export function recordTriviaResult(
  progress: GameProgress,
  correctCount: number,
): {
  progress: GameProgress;
  isNewBest: boolean;
  newlyUnlockedAchievements: string[];
} {
  const safeScore = Math.max(0, Math.min(12, Math.floor(correctCount)));
  const isNewBest = safeScore > progress.triviaBestScore;
  const updated: GameProgress = {
    ...progress,
    triviaBestScore: Math.max(progress.triviaBestScore, safeScore),
    triviaGamesPlayed: progress.triviaGamesPlayed + 1,
  };
  const ach = evaluateAchievements(updated);
  return {
    progress: { ...updated, achievements: ach.achievements },
    isNewBest,
    newlyUnlockedAchievements: ach.newlyUnlocked,
  };
}

export function getTotalPlaqueCount(): number {
  return ERA_ORDER.reduce((sum, id) => sum + ERA_WORLD_PROPS[id].plaques.length, 0);
}

export function getTotalChestCount(): number {
  return ERA_ORDER.length;
}

export function isChestUnlockedByLever(progress: GameProgress, chestId: string): boolean {
  const chest = findChestById(chestId);
  if (!chest) return false;
  return progress.activatedLevers.includes(chest.leverId);
}

export function markPlaqueRead(
  progress: GameProgress,
  plaqueId: string,
): { progress: GameProgress; newlyRead: boolean; newlyUnlockedAchievements: string[] } {
  if (progress.readPlaques.includes(plaqueId)) {
    return { progress, newlyRead: false, newlyUnlockedAchievements: [] };
  }
  const updated: GameProgress = {
    ...progress,
    readPlaques: [...progress.readPlaques, plaqueId],
  };
  const ach = evaluateAchievements(updated);
  return {
    progress: { ...updated, achievements: ach.achievements },
    newlyRead: true,
    newlyUnlockedAchievements: ach.newlyUnlocked,
  };
}

export function markLeverActivated(
  progress: GameProgress,
  leverId: string,
): { progress: GameProgress; newlyActivated: boolean; newlyUnlockedAchievements: string[] } {
  if (progress.activatedLevers.includes(leverId)) {
    return { progress, newlyActivated: false, newlyUnlockedAchievements: [] };
  }
  const updated: GameProgress = {
    ...progress,
    activatedLevers: [...progress.activatedLevers, leverId],
  };
  const ach = evaluateAchievements(updated);
  return {
    progress: { ...updated, achievements: ach.achievements },
    newlyActivated: true,
    newlyUnlockedAchievements: ach.newlyUnlocked,
  };
}

export function markChestOpened(
  progress: GameProgress,
  chestId: string,
): {
  progress: GameProgress;
  newlyOpened: boolean;
  locked: boolean;
  newlyUnlockedAchievements: string[];
} {
  if (!isChestUnlockedByLever(progress, chestId)) {
    return { progress, newlyOpened: false, locked: true, newlyUnlockedAchievements: [] };
  }
  if (progress.openedChests.includes(chestId)) {
    return { progress, newlyOpened: false, locked: false, newlyUnlockedAchievements: [] };
  }
  const updated: GameProgress = {
    ...progress,
    openedChests: [...progress.openedChests, chestId],
  };
  const ach = evaluateAchievements(updated);
  return {
    progress: { ...updated, achievements: ach.achievements },
    newlyOpened: true,
    locked: false,
    newlyUnlockedAchievements: ach.newlyUnlocked,
  };
}

export function markRelicCollected(
  progress: GameProgress,
  relicId: string,
): { progress: GameProgress; newlyCollected: boolean; newlyUnlockedAchievements: string[] } {
  if (progress.collectedRelics.includes(relicId)) {
    return { progress, newlyCollected: false, newlyUnlockedAchievements: [] };
  }
  const updated: GameProgress = {
    ...progress,
    collectedRelics: [...progress.collectedRelics, relicId],
  };
  const ach = evaluateAchievements(updated);
  return {
    progress: { ...updated, achievements: ach.achievements },
    newlyCollected: true,
    newlyUnlockedAchievements: ach.newlyUnlocked,
  };
}

export function isEraUnlocked(progress: GameProgress, eraId: EraId): boolean {
  return progress.unlockedEras.includes(eraId);
}

export function getEraSolvedCount(progress: GameProgress, eraId: EraId): number {
  const era = ERAS_DATA[eraId];
  return era.puzzles.filter((p) => progress.solvedPuzzles.includes(p.id)).length;
}

export function isEraPortalUnlocked(progress: GameProgress, eraId: EraId): boolean {
  const era = ERAS_DATA[eraId];
  return getEraSolvedCount(progress, eraId) >= era.puzzles.length;
}

export function getNextEraId(eraId: EraId): EraId | null {
  const idx = ERA_ORDER.indexOf(eraId);
  if (idx === -1 || idx >= ERA_ORDER.length - 1) return null;
  return ERA_ORDER[idx + 1];
}

export function markNpcTalked(
  progress: GameProgress,
  npcId: string,
  codexIds: string[],
): GameProgress {
  const talkedNpcs = progress.talkedNpcs.includes(npcId)
    ? progress.talkedNpcs
    : [...progress.talkedNpcs, npcId];
  const discoveredCodex = Array.from(
    new Set([...progress.discoveredCodex, ...codexIds]),
  );
  const nextProgress: GameProgress = {
    ...progress,
    talkedNpcs,
    discoveredCodex,
  };
  const ach = evaluateAchievements(nextProgress);
  return { ...nextProgress, achievements: ach.achievements };
}

export function markCodexDiscovered(
  progress: GameProgress,
  codexIds: string[],
): GameProgress {
  const next = Array.from(new Set([...progress.discoveredCodex, ...codexIds]));
  if (next.length === progress.discoveredCodex.length) return progress;
  return { ...progress, discoveredCodex: next };
}

export function markPuzzleSolved(
  progress: GameProgress,
  puzzle: PuzzleDefinition,
): { progress: GameProgress; newlyUnlockedEra: EraId | null; completedAll: boolean } {
  const solvedPuzzles = progress.solvedPuzzles.includes(puzzle.id)
    ? progress.solvedPuzzles
    : [...progress.solvedPuzzles, puzzle.id];
  const discoveredCodex = progress.discoveredCodex.includes(puzzle.codexId)
    ? progress.discoveredCodex
    : [...progress.discoveredCodex, puzzle.codexId];

  let nextUnlocked = [...progress.unlockedEras];
  let newlyUnlockedEra: EraId | null = null;
  let completedJourney = progress.completedJourney;

  const tempProgress: GameProgress = {
    ...progress,
    solvedPuzzles,
    discoveredCodex,
    unlockedEras: nextUnlocked,
  };

  if (isEraPortalUnlocked(tempProgress, puzzle.eraId)) {
    const nextEra = getNextEraId(puzzle.eraId);
    if (nextEra && !nextUnlocked.includes(nextEra)) {
      nextUnlocked.push(nextEra);
      newlyUnlockedEra = nextEra;
    }
    if (!nextEra) {
      completedJourney = true;
    }
  }

  const allSolved = ERA_ORDER.every((id) =>
    isEraPortalUnlocked(
      { ...tempProgress, unlockedEras: nextUnlocked },
      id,
    ),
  );
  if (allSolved) {
    completedJourney = true;
  }

  const finalized: GameProgress = {
    ...tempProgress,
    unlockedEras: nextUnlocked,
    completedJourney,
  };
  const ach = evaluateAchievements(finalized);

  return {
    progress: {
      ...finalized,
      achievements: ach.achievements,
    },
    newlyUnlockedEra,
    completedAll: allSolved,
  };
}

export function validateMatchPuzzle(
  puzzle: PuzzleDefinition,
  assignments: Record<string, string>,
): boolean {
  if (puzzle.config.type !== 'match') return false;
  return puzzle.config.pairs.every(
    (pair) => assignments[pair.id] === pair.meaningId,
  );
}

export function validateDialsPuzzle(
  puzzle: PuzzleDefinition,
  values: Record<string, number>,
): boolean {
  if (puzzle.config.type !== 'dials') return false;
  return puzzle.config.dials.every(
    (dial) => values[dial.id] === dial.correctValue,
  );
}

export function validateCodePuzzle(
  puzzle: PuzzleDefinition,
  input: string,
): boolean {
  if (puzzle.config.type !== 'code') return false;
  const cleaned = input.replace(/[^\dA-Za-zא-ת]/g, '').trim();
  return cleaned === puzzle.config.targetCode;
}

export function validateSequencePuzzle(
  puzzle: PuzzleDefinition,
  selectedOrder: string[],
): boolean {
  if (puzzle.config.type !== 'sequence') return false;
  const expected = [...puzzle.config.items]
    .sort((a, b) => a.order - b.order)
    .map((item) => item.id);
  if (selectedOrder.length !== expected.length) return false;
  return expected.every((id, idx) => selectedOrder[idx] === id);
}

export function validateHotspotPuzzle(
  puzzle: PuzzleDefinition,
  foundIds: string[],
): boolean {
  if (puzzle.config.type !== 'hotspot') return false;
  return puzzle.config.hotspots.every((h) => foundIds.includes(h.id));
}

export function getTotalPuzzleCount(): number {
  return ERA_ORDER.reduce((sum, id) => sum + ERAS_DATA[id].puzzles.length, 0);
}

export function clampPlayerPosition(
  x: number,
  z: number,
  arenaRadius: number,
  playerRadius: number,
  colliders: WorldCollider[],
): { x: number; z: number } {
  let nx = x;
  let nz = z;

  // Push outside circular prop/NPC colliders
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    const dx = nx - c.x;
    const dz = nz - c.z;
    const minDist = c.radius + playerRadius;
    const distSq = dx * dx + dz * dz;
    if (distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = minDist - dist;
        nx += (dx / dist) * push;
        nz += (dz / dist) * push;
      } else {
        nz += minDist;
      }
    }
  }

  // Clamp inside circular walkable arena perimeter
  const maxR = Math.max(1, arenaRadius - playerRadius);
  const rSq = nx * nx + nz * nz;
  if (rSq > maxR * maxR) {
    const r = Math.sqrt(rSq);
    nx = (nx / r) * maxR;
    nz = (nz / r) * maxR;
  }

  return { x: nx, z: nz };
}

export function serializeProgress(progress: GameProgress): string {
  return JSON.stringify(progress);
}

export function parseProgress(raw: string | null): GameProgress {
  if (!raw) return createInitialProgress();
  try {
    const parsed = JSON.parse(raw) as Partial<GameProgress>;
    const validEras = new Set<EraId>(ERA_ORDER);
    const unlockedEras: EraId[] = Array.isArray(parsed.unlockedEras)
      ? parsed.unlockedEras.filter((id): id is EraId => validEras.has(id as EraId))
      : ['egypt'];
    if (!unlockedEras.includes('egypt')) unlockedEras.unshift('egypt');

    const currentEra: EraId =
      parsed.currentEra &&
      validEras.has(parsed.currentEra) &&
      unlockedEras.includes(parsed.currentEra)
        ? parsed.currentEra
        : 'egypt';

    const validWeather = new Set<WeatherIntensity>(['off', 'subtle', 'full']);
    const weatherIntensity: WeatherIntensity =
      parsed.weatherIntensity && validWeather.has(parsed.weatherIntensity)
        ? parsed.weatherIntensity
        : 'full';

    const validTime = new Set<TimeOfDay>(['dawn', 'noon', 'dusk', 'night', 'auto']);
    const timeOfDay: TimeOfDay =
      parsed.timeOfDay && validTime.has(parsed.timeOfDay)
        ? parsed.timeOfDay
        : 'noon';

    const dedupedUnlocked = new Set<EraId>(unlockedEras);
    // Backward compatibility: unlock any newly inserted chronological eras that precede
    // the player's furthest unlocked era (covers both 4-era and 9-era legacy saves).
    let highestUnlockedIdx = 0;
    for (let i = 0; i < ERA_ORDER.length; i++) {
      if (dedupedUnlocked.has(ERA_ORDER[i])) highestUnlockedIdx = i;
    }
    for (let i = 0; i <= highestUnlockedIdx; i++) {
      dedupedUnlocked.add(ERA_ORDER[i]);
    }
    if (
      parsed.completedJourney &&
      (dedupedUnlocked.has('renaissance') || dedupedUnlocked.has('industrial_revolution'))
    ) {
      for (const id of ERA_ORDER) dedupedUnlocked.add(id);
    }

    const solvedPuzzles = Array.isArray(parsed.solvedPuzzles)
      ? parsed.solvedPuzzles.filter((s): s is string => typeof s === 'string')
      : [];

    const allNowSolved = ERA_ORDER.every((id) =>
      ERAS_DATA[id].puzzles.every((pz) => solvedPuzzles.includes(pz.id)),
    );

    return {
      unlockedEras: ERA_ORDER.filter((id) => dedupedUnlocked.has(id)),
      solvedPuzzles,
      discoveredCodex: Array.isArray(parsed.discoveredCodex)
        ? parsed.discoveredCodex.filter((s): s is string => typeof s === 'string')
        : [],
      talkedNpcs: Array.isArray(parsed.talkedNpcs)
        ? parsed.talkedNpcs.filter((s): s is string => typeof s === 'string')
        : [],
      collectedRelics: Array.isArray(parsed.collectedRelics)
        ? parsed.collectedRelics.filter((s): s is string => typeof s === 'string')
        : [],
      readPlaques: Array.isArray(parsed.readPlaques)
        ? parsed.readPlaques.filter((s): s is string => typeof s === 'string')
        : [],
      activatedLevers: Array.isArray(parsed.activatedLevers)
        ? parsed.activatedLevers.filter((s): s is string => typeof s === 'string')
        : [],
      openedChests: Array.isArray(parsed.openedChests)
        ? parsed.openedChests.filter((s): s is string => typeof s === 'string')
        : [],
      achievements: Array.isArray(parsed.achievements)
        ? parsed.achievements.filter((s): s is string => typeof s === 'string')
        : [],
      weatherIntensity,
      timeOfDay,
      musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : true,
      hintsUsed:
        typeof parsed.hintsUsed === 'number' && Number.isFinite(parsed.hintsUsed)
          ? Math.max(0, Math.floor(parsed.hintsUsed))
          : 0,
      currentEra,
      completedJourney: allNowSolved,
      elapsedSeconds:
        typeof parsed.elapsedSeconds === 'number' && Number.isFinite(parsed.elapsedSeconds)
          ? Math.max(0, parsed.elapsedSeconds)
          : 0,
      triviaBestScore:
        typeof parsed.triviaBestScore === 'number' && Number.isFinite(parsed.triviaBestScore)
          ? Math.max(0, Math.min(12, Math.floor(parsed.triviaBestScore)))
          : 0,
      triviaGamesPlayed:
        typeof parsed.triviaGamesPlayed === 'number' && Number.isFinite(parsed.triviaGamesPlayed)
          ? Math.max(0, Math.floor(parsed.triviaGamesPlayed))
          : 0,
    };
  } catch {
    return createInitialProgress();
  }
}

export function formatTimeMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const RELIC_RADAR_REVEAL_RADIUS = 16;
export const RELIC_COLLECT_MAX_DISTANCE = 9.5;

export function isRelicRevealedOnMinimap(
  playerX: number,
  playerZ: number,
  relicX: number,
  relicZ: number,
  revealRadius = RELIC_RADAR_REVEAL_RADIUS,
): boolean {
  return Math.hypot(relicX - playerX, relicZ - playerZ) <= revealRadius;
}

export function getNearestUncollectedRelicDistance(
  eraId: EraId,
  collectedRelics: string[],
  playerX: number,
  playerZ: number,
): number | null {
  const era = ERAS_DATA[eraId];
  let best: number | null = null;
  for (const relic of era.relics) {
    if (collectedRelics.includes(relic.id)) continue;
    const d = Math.hypot(relic.position.x - playerX, relic.position.z - playerZ);
    if (best === null || d < best) best = d;
  }
  return best;
}

