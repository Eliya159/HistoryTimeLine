export type EraId =
  | 'egypt'
  | 'first_temple'
  | 'greece'
  | 'second_temple'
  | 'rome'
  | 'maya_empire'
  | 'islamic_golden_age'
  | 'viking_age'
  | 'middle_ages'
  | 'feudal_japan'
  | 'imperial_china'
  | 'renaissance'
  | 'industrial_revolution'
  | 'space_age';

export type EpochCategory = 'ancient' | 'medieval' | 'modern';

export interface EraTimelineMeta {
  epoch: EpochCategory;
  shortYear: string;
  musicTitle: string;
  musicInstruments: string;
}

export type TimeOfDay = 'dawn' | 'noon' | 'dusk' | 'night' | 'auto';

export type GameMode = 'title' | 'playing' | 'paused' | 'victory';

export type CodexTab = 'codex' | 'relics' | 'achievements';

export type ModalType =
  | null
  | { kind: 'dialogue'; npcId: string }
  | { kind: 'puzzle'; puzzleId: string }
  | { kind: 'codex'; tab?: CodexTab }
  | { kind: 'map' }
  | { kind: 'plaque'; plaqueId: string }
  | { kind: 'chest'; chestId: string }
  | { kind: 'trivia' };

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface WorldCollider {
  x: number;
  z: number;
  radius: number;
}

export interface CodexEntry {
  id: string;
  eraId: EraId;
  title: string;
  period: string;
  summary: string;
  detail: string;
  sourceLabel: string;
}

export interface NpcDialogueLine {
  speaker: string;
  text: string;
}

export interface NpcDefinition {
  id: string;
  eraId: EraId;
  name: string;
  role: string;
  prompt: string;
  position: Vec3;
  rotationY: number;
  accentColor: string;
  greeting: string;
  lines: NpcDialogueLine[];
  codexIds: string[];
  linkedPuzzleId?: string;
}

export interface MatchPair {
  id: string;
  symbolKey: string;
  symbolLabel: string;
  meaningId: string;
  meaningLabel: string;
}

export interface DialSpec {
  id: string;
  label: string;
  description: string;
  options: { value: number; label: string }[];
  correctValue: number;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: { id: string; label: string }[];
  correctOptionId: string;
  explanation: string;
}

export interface SequenceItem {
  id: string;
  label: string;
  detail: string;
  order: number;
}

export interface HotspotItem {
  id: string;
  label: string;
  description: string;
  xPercent: number;
  yPercent: number;
  radiusPercent: number;
  codexId?: string;
}

export type PuzzleConfig =
  | {
      type: 'match';
      pairs: MatchPair[];
    }
  | {
      type: 'dials';
      theme: 'mirrors' | 'gears';
      dials: DialSpec[];
    }
  | {
      type: 'quiz';
      questions: QuizQuestion[];
    }
  | {
      type: 'code';
      manuscriptTitle: string;
      manuscriptExcerpt: string[];
      cluesNote: string;
      targetCode: string;
      codeLabel: string;
      placeholder: string;
    }
  | {
      type: 'sequence';
      items: SequenceItem[];
      goalDescription: string;
    }
  | {
      type: 'hotspot';
      instruction: string;
      hotspots: HotspotItem[];
    };

export interface PuzzleDefinition {
  id: string;
  eraId: EraId;
  title: string;
  shortTitle: string;
  artifactName: string;
  prompt: string;
  description: string;
  position: Vec3;
  hints: string[];
  solvedFact: string;
  codexId: string;
  config: PuzzleConfig;
}

export interface EraTheme {
  skyTop: string;
  skyHorizon: string;
  skyBottom: string;
  fogColor: string;
  fogDensity: number;
  sunColor: string;
  sunIntensity: number;
  sunPosition: Vec3;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  accentHex: string;
  accentCss: string;
  surfaceCss: string;
  borderCss: string;
  textCss: string;
  mutedCss: string;
  portalColor: string;
  exposure: number;
}

export type WeatherIntensity = 'off' | 'subtle' | 'full';

export type WeatherKind =
  | 'sandstorm'
  | 'breeze'
  | 'rain'
  | 'autumn_leaves'
  | 'cherry_blossoms'
  | 'steam_fog'
  | 'golden_lanterns'
  | 'tropical_mist'
  | 'snowfall'
  | 'meteor_shower';

export interface RelicDefinition {
  id: string;
  eraId: EraId;
  name: string;
  fact: string;
  position: Vec3;
  color: string;
  shape: 'scarab' | 'vase' | 'scroll' | 'crown' | 'gem' | 'compass';
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  icon:
    | 'compass'
    | 'gem'
    | 'pyramid'
    | 'columns'
    | 'shield'
    | 'palette'
    | 'trophy'
    | 'spark'
    | 'laurel'
    | 'moon'
    | 'sakura'
    | 'lantern'
    | 'cog'
    | 'maya_glyph'
    | 'viking_helm'
    | 'rocket'
    | 'temple_pillars'
    | 'menorah';
}

export interface EraDefinition {
  id: EraId;
  order: number;
  name: string;
  years: string;
  location: string;
  subtitle: string;
  intro: string;
  spawn: Vec3;
  spawnYaw: number;
  portalPosition: Vec3;
  arenaRadius: number;
  weather: WeatherKind;
  weatherLabel: string;
  theme: EraTheme;
  npcs: NpcDefinition[];
  puzzles: PuzzleDefinition[];
  relics: RelicDefinition[];
  codex: CodexEntry[];
}

export type ChestStyle =
  | 'sandstone_gold'
  | 'marble_bronze'
  | 'iron_oak'
  | 'lacquer_red'
  | 'walnut_brass';

export type PlaqueStyle = 'stele' | 'marble' | 'wood_shrine' | 'iron_victorian';

export interface ArchaeologicalPlaqueDefinition {
  id: string;
  eraId: EraId;
  title: string;
  period: string;
  inscription: string;
  historicalNote: string;
  position: Vec3;
  rotationY: number;
  style: PlaqueStyle;
}

export interface SecretLeverDefinition {
  id: string;
  eraId: EraId;
  title: string;
  prompt: string;
  activatedMessage: string;
  position: Vec3;
  rotationY: number;
  linkedChestId: string;
}

export interface SecretChestDefinition {
  id: string;
  eraId: EraId;
  title: string;
  treasureName: string;
  historicalFact: string;
  lockedHint: string;
  position: Vec3;
  rotationY: number;
  style: ChestStyle;
  leverId: string;
}

export interface EraWorldProps {
  plaques: ArchaeologicalPlaqueDefinition[];
  lever: SecretLeverDefinition;
  chest: SecretChestDefinition;
}

export interface GameProgress {
  unlockedEras: EraId[];
  solvedPuzzles: string[];
  discoveredCodex: string[];
  talkedNpcs: string[];
  collectedRelics: string[];
  readPlaques: string[];
  activatedLevers: string[];
  openedChests: string[];
  achievements: string[];
  weatherIntensity: WeatherIntensity;
  timeOfDay: TimeOfDay;
  musicEnabled: boolean;
  hintsUsed: number;
  currentEra: EraId;
  completedJourney: boolean;
  elapsedSeconds: number;
  triviaBestScore: number;
  triviaGamesPlayed: number;
}

export type InteractableKind =
  | 'npc'
  | 'puzzle'
  | 'portal'
  | 'relic'
  | 'plaque'
  | 'lever'
  | 'chest';

export interface HoverTarget {
  id: string;
  kind: InteractableKind;
  label: string;
  screenX: number;
  screenY: number;
  locked?: boolean;
}

export interface NearbyPrompt {
  id: string;
  kind: InteractableKind;
  label: string;
  locked?: boolean;
}

export interface MinimapSnapshot {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  arenaRadius: number;
}
