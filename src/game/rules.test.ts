import test from 'node:test';
import assert from 'node:assert/strict';
import { ERAS_DATA, ERA_ORDER, ERA_TIMELINE_META } from '../data/erasData';
import { ERA_WORLD_PROPS } from '../data/worldPropsData';
import {
  RELIC_COLLECT_MAX_DISTANCE,
  RELIC_RADAR_REVEAL_RADIUS,
  clampPlayerPosition,
  computeSolarPhaseInfo,
  createInitialProgress,
  cycleTimeOfDay,
  cycleWeatherIntensity,
  formatTimeMMSS,
  getEraRelicCount,
  getEraSolvedCount,
  getNearestUncollectedRelicDistance,
  getTotalChestCount,
  getTotalPlaqueCount,
  getTotalPuzzleCount,
  getTotalRelicCount,
  isChestUnlockedByLever,
  isEraPortalUnlocked,
  isRelicRevealedOnMinimap,
  markChestOpened,
  markLeverActivated,
  markNpcTalked,
  markPlaqueRead,
  markPuzzleSolved,
  markRelicCollected,
  parseProgress,
  serializeProgress,
  validateCodePuzzle,
  validateDialsPuzzle,
  validateHotspotPuzzle,
  validateMatchPuzzle,
  validateSequencePuzzle,
} from './rules';

test('initial progress unlocks only Ancient Egypt across 14 chronological eras', () => {
  const p = createInitialProgress();
  assert.deepEqual(p.unlockedEras, ['egypt']);
  assert.equal(p.currentEra, 'egypt');
  assert.equal(p.timeOfDay, 'noon');
  assert.equal(p.musicEnabled, true);
  assert.equal(isEraPortalUnlocked(p, 'egypt'), false);
  assert.equal(ERA_ORDER.length, 14);
  assert.equal(getTotalPuzzleCount(), 30);
  assert.equal(getTotalRelicCount(), 42);
});

test('solving both Egypt puzzles unlocks Egypt portal and First Temple era', () => {
  let p = createInitialProgress();
  const [p1, p2] = ERAS_DATA.egypt.puzzles;

  const r1 = markPuzzleSolved(p, p1);
  p = r1.progress;
  assert.equal(getEraSolvedCount(p, 'egypt'), 1);
  assert.equal(isEraPortalUnlocked(p, 'egypt'), false);
  assert.equal(r1.newlyUnlockedEra, null);

  const r2 = markPuzzleSolved(p, p2);
  p = r2.progress;
  assert.equal(getEraSolvedCount(p, 'egypt'), 2);
  assert.equal(isEraPortalUnlocked(p, 'egypt'), true);
  assert.equal(r2.newlyUnlockedEra, 'first_temple');
  assert.ok(p.unlockedEras.includes('first_temple'));
});

test('solving all 30 puzzles marks completedJourney true and unlocks all 14 eras', () => {
  let p = createInitialProgress();
  let lastResult = { completedAll: false };
  for (const id of ERA_ORDER) {
    for (const puzzle of ERAS_DATA[id].puzzles) {
      const r = markPuzzleSolved(p, puzzle);
      p = r.progress;
      lastResult = r;
    }
  }
  assert.equal(lastResult.completedAll, true);
  assert.equal(p.completedJourney, true);
  assert.equal(p.unlockedEras.length, 14);
});

test('puzzle validators enforce exact historical answers across original and new eras', () => {
  const hieroglyph = ERAS_DATA.egypt.puzzles[0];
  assert.equal(
    validateMatchPuzzle(hieroglyph, {
      ankh: 'life',
      eye: 'protection',
      scarab: 'rebirth',
      feather: 'truth',
    }),
    true,
  );
  assert.equal(
    validateMatchPuzzle(hieroglyph, {
      ankh: 'truth',
      eye: 'protection',
      scarab: 'rebirth',
      feather: 'life',
    }),
    false,
  );

  const mirrors = ERAS_DATA.egypt.puzzles[1];
  assert.equal(
    validateDialsPuzzle(mirrors, {
      mirror_dawn: 90,
      mirror_zenith: 45,
      mirror_portal: 180,
    }),
    true,
  );

  const romeCode = ERAS_DATA.rome.puzzles[1];
  assert.equal(validateCodePuzzle(romeCode, '80'), true);
  assert.equal(validateCodePuzzle(romeCode, '79'), false);

  const islamicAstrolabe = ERAS_DATA.islamic_golden_age.puzzles[0];
  assert.equal(
    validateDialsPuzzle(islamicAstrolabe, {
      dial_circle: 360,
      dial_lunar: 354,
      dial_base: 10,
    }),
    true,
  );

  const manuscript = ERAS_DATA.middle_ages.puzzles[1];
  assert.equal(validateCodePuzzle(manuscript, '1215'), true);
  assert.equal(validateCodePuzzle(manuscript, ' 12-15 '), true);
  assert.equal(validateCodePuzzle(manuscript, '1066'), false);

  const japanSeq = ERAS_DATA.feudal_japan.puzzles[0];
  assert.equal(validateSequencePuzzle(japanSeq, ['torii', 'water', 'tea', 'haiku']), true);
  assert.equal(validateSequencePuzzle(japanSeq, ['water', 'torii', 'tea', 'haiku']), false);

  const chinaMatch = ERAS_DATA.imperial_china.puzzles[0];
  assert.equal(
    validateMatchPuzzle(chinaMatch, {
      paper: 'writing',
      print: 'books',
      compass_cn: 'nav',
      powder: 'fireworks',
    }),
    true,
  );

  const invention = ERAS_DATA.renaissance.puzzles[0];
  assert.equal(
    validateSequencePuzzle(invention, ['frame', 'wings', 'pulleys', 'controls']),
    true,
  );

  const perspective = ERAS_DATA.renaissance.puzzles[1];
  assert.equal(
    validateHotspotPuzzle(perspective, ['vanishing_point', 'humanism', 'astronomy']),
    true,
  );

  const indSteam = ERAS_DATA.industrial_revolution.puzzles[0];
  assert.equal(validateSequencePuzzle(indSteam, ['heat', 'pressure', 'piston', 'flywheel']), true);
  const indCode = ERAS_DATA.industrial_revolution.puzzles[1];
  assert.equal(validateCodePuzzle(indCode, '1769'), true);

  // New eras: Maya Empire, Viking Age, Space Age
  const mayaCalendar = ERAS_DATA.maya_empire.puzzles[0];
  assert.equal(
    validateMatchPuzzle(mayaCalendar, {
      maya_zero_shell: 'zero',
      maya_sun_glyph: 'calendar',
      maya_pyramid_glyph: 'equinox',
      maya_jaguar_glyph: 'night_power',
    }),
    true,
  );
  const mayaQuiz = ERAS_DATA.maya_empire.puzzles[1];
  assert.equal(mayaQuiz.config.type, 'quiz');
  if (mayaQuiz.config.type === 'quiz') {
    assert.equal(mayaQuiz.config.questions.length, 3);
    for (const q of mayaQuiz.config.questions) {
      assert.ok(q.options.some((o) => o.id === q.correctOptionId));
    }
  }

  const vikingRunes = ERAS_DATA.viking_age.puzzles[0];
  assert.equal(
    validateMatchPuzzle(vikingRunes, {
      rune_fehu: 'trade',
      rune_raido: 'voyage',
      rune_sowilo: 'sun',
      rune_tiwaz: 'justice',
    }),
    true,
  );
  const vikingDials = ERAS_DATA.viking_age.puzzles[1];
  assert.equal(
    validateDialsPuzzle(vikingDials, {
      polarization: 90,
      latitude: 60,
      star: 2,
    }),
    true,
  );

  const spaceSeq = ERAS_DATA.space_age.puzzles[0];
  assert.equal(
    validateSequencePuzzle(spaceSeq, ['sp_step1', 'sp_step2', 'sp_step3', 'sp_step4']),
    true,
  );
  assert.equal(
    validateSequencePuzzle(spaceSeq, ['sp_step2', 'sp_step1', 'sp_step3', 'sp_step4']),
    false,
  );
  const spaceCode = ERAS_DATA.space_age.puzzles[1];
  assert.equal(validateCodePuzzle(spaceCode, '1969'), true);
  assert.equal(validateCodePuzzle(spaceCode, '1961'), false);

  // First Temple & Second Temple (6 missions total)
  const ftMatch = ERAS_DATA.first_temple.puzzles[0];
  assert.equal(
    validateMatchPuzzle(ftMatch, {
      ft_pair_pillars: 'pillars',
      ft_pair_cedar: 'cedar',
      ft_pair_laver: 'laver',
      ft_pair_harp: 'music',
    }),
    true,
  );
  const ftSeq = ERAS_DATA.first_temple.puzzles[1];
  assert.equal(
    validateSequencePuzzle(ftSeq, ['ft_seq_1', 'ft_seq_2', 'ft_seq_3', 'ft_seq_4']),
    true,
  );
  assert.equal(
    validateSequencePuzzle(ftSeq, ['ft_seq_2', 'ft_seq_1', 'ft_seq_3', 'ft_seq_4']),
    false,
  );
  const ftQuiz = ERAS_DATA.first_temple.puzzles[2];
  assert.equal(ftQuiz.config.type, 'quiz');
  if (ftQuiz.config.type === 'quiz') {
    assert.equal(ftQuiz.config.questions.length, 3);
    for (const q of ftQuiz.config.questions) {
      assert.ok(q.options.some((o) => o.id === q.correctOptionId));
    }
  }

  const stMatch = ERAS_DATA.second_temple.puzzles[0];
  assert.equal(
    validateMatchPuzzle(stMatch, {
      st_pair_menorah: 'light',
      st_pair_altar: 'altar',
      st_pair_kiyor: 'wash',
      st_pair_shofar: 'call',
    }),
    true,
  );
  const stDials = ERAS_DATA.second_temple.puzzles[1];
  assert.equal(
    validateDialsPuzzle(stDials, {
      menorah_branches: 7,
      leap_months: 13,
      pilgrimage_festivals: 2,
    }),
    true,
  );
  const stCode = ERAS_DATA.second_temple.puzzles[2];
  assert.equal(validateCodePuzzle(stCode, '15'), true);
  assert.equal(validateCodePuzzle(stCode, '12'), false);
});

test('talked NPC updates codex without duplicates', () => {
  let p = createInitialProgress();
  p = markNpcTalked(p, 'egypt_scribe', ['egypt_hieroglyphs']);
  p = markNpcTalked(p, 'egypt_scribe', ['egypt_hieroglyphs']);
  assert.equal(p.talkedNpcs.length, 1);
  assert.equal(p.discoveredCodex.length, 1);
});

test('progress serialization handles musicEnabled, valid, and corrupted localStorage', () => {
  const initial = {
    ...markNpcTalked(createInitialProgress(), 'egypt_scribe', ['egypt_hieroglyphs']),
    musicEnabled: false,
  };
  const restored = parseProgress(serializeProgress(initial));
  assert.deepEqual(restored.talkedNpcs, ['egypt_scribe']);
  assert.deepEqual(restored.discoveredCodex, ['egypt_hieroglyphs']);
  assert.equal(restored.timeOfDay, 'noon');
  assert.equal(restored.musicEnabled, false);

  const corrupted = parseProgress('{bad-json');
  assert.deepEqual(corrupted.unlockedEras, ['egypt']);
  assert.equal(corrupted.currentEra, 'egypt');
  assert.equal(corrupted.musicEnabled, true);
});

test('clampPlayerPosition keeps player inside arena and outside colliders', () => {
  const outside = clampPlayerPosition(50, 0, 18, 0.8, []);
  assert.ok(Math.hypot(outside.x, outside.z) <= 17.21);

  const pushed = clampPlayerPosition(0, 0.2, 18, 0.8, [{ x: 0, z: 0, radius: 1.0 }]);
  assert.ok(Math.hypot(pushed.x, pushed.z) >= 1.79);
});

test('formatTimeMMSS formats tabular clock readout', () => {
  assert.equal(formatTimeMMSS(0), '00:00');
  assert.equal(formatTimeMMSS(125), '02:05');
});

test('collecting all 42 relics updates counts and grants all_relics achievement', () => {
  let p = createInitialProgress();
  assert.equal(getTotalRelicCount(), 42);

  const first = markRelicCollected(p, 'relic_egypt_scarab');
  p = first.progress;
  assert.equal(first.newlyCollected, true);
  assert.equal(getEraRelicCount(p, 'egypt'), 1);
  assert.ok(p.achievements.includes('first_relic'));

  const dup = markRelicCollected(p, 'relic_egypt_scarab');
  assert.equal(dup.newlyCollected, false);
  assert.equal(dup.progress.collectedRelics.length, 1);

  for (const era of Object.values(ERAS_DATA)) {
    for (const r of era.relics) {
      p = markRelicCollected(p, r.id).progress;
    }
  }
  assert.equal(p.collectedRelics.length, 42);
  assert.ok(p.achievements.includes('all_relics'));
});

test('solving all 30 puzzles without hints grants all 14 era badges and no_hints_master', () => {
  let p = createInitialProgress();
  for (const id of ERA_ORDER) {
    for (const puzzle of ERAS_DATA[id].puzzles) {
      p = markPuzzleSolved(p, puzzle).progress;
    }
  }
  assert.ok(p.achievements.includes('egypt_scholar'));
  assert.ok(p.achievements.includes('solomon_builder'));
  assert.ok(p.achievements.includes('greece_citizen'));
  assert.ok(p.achievements.includes('menorah_keeper'));
  assert.ok(p.achievements.includes('rome_senator'));
  assert.ok(p.achievements.includes('maya_astronomer'));
  assert.ok(p.achievements.includes('baghdad_astronomer'));
  assert.ok(p.achievements.includes('viking_navigator'));
  assert.ok(p.achievements.includes('castle_keeper'));
  assert.ok(p.achievements.includes('samurai_sage'));
  assert.ok(p.achievements.includes('imperial_scholar'));
  assert.ok(p.achievements.includes('renaissance_mind'));
  assert.ok(p.achievements.includes('steam_engineer'));
  assert.ok(p.achievements.includes('space_pioneer'));
  assert.ok(p.achievements.includes('no_hints_master'));
});

test('weather and timeOfDay cycle cleanly and legacy saves migrate safely across 14 eras', () => {
  assert.equal(cycleWeatherIntensity('full'), 'subtle');
  assert.equal(cycleWeatherIntensity('subtle'), 'off');
  assert.equal(cycleWeatherIntensity('off'), 'full');

  assert.equal(cycleTimeOfDay('noon'), 'dusk');
  assert.equal(cycleTimeOfDay('dusk'), 'night');
  assert.equal(cycleTimeOfDay('night'), 'dawn');
  assert.equal(cycleTimeOfDay('dawn'), 'auto');
  assert.equal(cycleTimeOfDay('auto'), 'noon');

  const legacyRaw = JSON.stringify({
    unlockedEras: ['egypt', 'greece', 'middle_ages', 'renaissance'],
    solvedPuzzles: ['egypt_hieroglyphs_puzzle'],
    discoveredCodex: [],
    talkedNpcs: [],
    hintsUsed: 1,
    currentEra: 'renaissance',
    completedJourney: true,
    elapsedSeconds: 30,
  });
  const upgraded = parseProgress(legacyRaw);
  assert.equal(upgraded.timeOfDay, 'noon');
  assert.equal(upgraded.musicEnabled, true);
  assert.equal(upgraded.unlockedEras.length, 14);
  assert.equal(upgraded.completedJourney, false);
  assert.ok(upgraded.unlockedEras.includes('first_temple'));
  assert.ok(upgraded.unlockedEras.includes('second_temple'));
  assert.ok(upgraded.unlockedEras.includes('rome'));
  assert.ok(upgraded.unlockedEras.includes('maya_empire'));
  assert.ok(upgraded.unlockedEras.includes('viking_age'));
  assert.ok(upgraded.unlockedEras.includes('industrial_revolution'));
  assert.ok(upgraded.unlockedEras.includes('space_age'));

  // Timeline metadata exists for every single era
  for (const id of ERA_ORDER) {
    const meta = ERA_TIMELINE_META[id];
    assert.ok(meta.shortYear.length > 0, `${id} missing shortYear`);
    assert.ok(meta.musicTitle.length > 0, `${id} missing musicTitle`);
    assert.ok(meta.musicInstruments.length > 0, `${id} missing musicInstruments`);
  }
});

test('all 14 eras have expanded arenas with all points inside bounds and relics hidden far from spawn', () => {
  for (const id of ERA_ORDER) {
    const era = ERAS_DATA[id];
    assert.ok(era.arenaRadius >= 36, `${id} arenaRadius should be >= 36`);
    const maxAllowed = era.arenaRadius - 2;

    const spawnDist = Math.hypot(era.spawn.x, era.spawn.z);
    assert.ok(spawnDist <= maxAllowed, `${id} spawn out of bounds`);

    const portalDist = Math.hypot(era.portalPosition.x, era.portalPosition.z);
    assert.ok(portalDist <= maxAllowed, `${id} portal out of bounds`);

    for (const npc of era.npcs) {
      const d = Math.hypot(npc.position.x, npc.position.z);
      assert.ok(d <= maxAllowed, `${id} npc ${npc.id} out of bounds (${d.toFixed(1)} > ${maxAllowed})`);
    }

    for (const puzzle of era.puzzles) {
      const d = Math.hypot(puzzle.position.x, puzzle.position.z);
      assert.ok(d <= maxAllowed, `${id} puzzle ${puzzle.id} out of bounds (${d.toFixed(1)} > ${maxAllowed})`);
    }

    for (const relic of era.relics) {
      const d = Math.hypot(relic.position.x, relic.position.z);
      assert.ok(d <= maxAllowed, `${id} relic ${relic.id} out of bounds (${d.toFixed(1)} > ${maxAllowed})`);

      const distFromSpawn = Math.hypot(
        relic.position.x - era.spawn.x,
        relic.position.z - era.spawn.z,
      );
      assert.ok(
        distFromSpawn > RELIC_RADAR_REVEAL_RADIUS + 2,
        `${id} relic ${relic.id} too close to spawn (${distFromSpawn.toFixed(1)}m)`,
      );
    }
  }
});

test('relic minimap radar and proximity detection gate discovery until player explores close', () => {
  assert.ok(RELIC_COLLECT_MAX_DISTANCE < RELIC_RADAR_REVEAL_RADIUS);

  assert.equal(isRelicRevealedOnMinimap(0, 0, 20, 0), false);
  assert.equal(isRelicRevealedOnMinimap(0, 0, RELIC_RADAR_REVEAL_RADIUS, 0), true);
  assert.equal(isRelicRevealedOnMinimap(10, 10, 14, 13), true);

  const egypt = ERAS_DATA.egypt;
  const firstRelic = egypt.relics[0];

  // At spawn, nearest uncollected relic is beyond radar reveal radius
  const atSpawn = getNearestUncollectedRelicDistance('egypt', [], egypt.spawn.x, egypt.spawn.z);
  assert.ok(atSpawn !== null && atSpawn > RELIC_RADAR_REVEAL_RADIUS);

  // Standing 3m from the first relic detects it accurately
  const nearFirst = getNearestUncollectedRelicDistance(
    'egypt',
    [],
    firstRelic.position.x + 3,
    firstRelic.position.z,
  );
  assert.ok(nearFirst !== null && Math.abs(nearFirst - 3) < 0.001);

  // Collecting the first relic makes it ignored by proximity radar
  const afterCollect = getNearestUncollectedRelicDistance(
    'egypt',
    [firstRelic.id],
    firstRelic.position.x + 3,
    firstRelic.position.z,
  );
  assert.ok(afterCollect !== null && afterCollect > 10);

  // Collecting all relics in the era returns null
  const allCollected = getNearestUncollectedRelicDistance(
    'egypt',
    egypt.relics.map((r) => r.id),
    0,
    0,
  );
  assert.equal(allCollected, null);
});

test('solar phase math smoothly drives starry night, twilight, fireflies, and lantern boost', () => {
  const noon = computeSolarPhaseInfo(0.5);
  assert.equal(noon.nightFactor, 0);
  assert.equal(noon.starOpacity, 0);
  assert.equal(noon.lanternBoost, 1);

  const midnight = computeSolarPhaseInfo(0.0);
  assert.ok(midnight.nightFactor > 0.9);
  assert.ok(midnight.starOpacity > 0.9);
  assert.ok(midnight.fireflyOpacity > 0.8);
  assert.ok(midnight.lanternBoost > 2.2);

  const dusk = computeSolarPhaseInfo(0.75);
  assert.ok(dusk.twilightFactor > 0.8);
  assert.ok(dusk.fireflyOpacity > 0.4);
});

test('all 14 eras have valid plaques, linked secret levers and chests inside bounds with proper unlock flow', () => {
  assert.equal(getTotalPlaqueCount(), 28);
  assert.equal(getTotalChestCount(), 14);

  for (const id of ERA_ORDER) {
    const era = ERAS_DATA[id];
    const props = ERA_WORLD_PROPS[id];
    const maxAllowed = era.arenaRadius - 3;

    assert.equal(props.plaques.length, 2);
    for (const plaque of props.plaques) {
      const d = Math.hypot(plaque.position.x, plaque.position.z);
      assert.ok(d <= maxAllowed, `${id} plaque ${plaque.id} out of bounds`);
    }

    assert.equal(props.lever.linkedChestId, props.chest.id);
    assert.equal(props.chest.leverId, props.lever.id);
    assert.ok(Math.hypot(props.lever.position.x, props.lever.position.z) <= maxAllowed);
    assert.ok(Math.hypot(props.chest.position.x, props.chest.position.z) <= maxAllowed);
    assert.ok(
      Math.hypot(props.lever.position.x - era.spawn.x, props.lever.position.z - era.spawn.z) >
        RELIC_RADAR_REVEAL_RADIUS,
    );
    assert.ok(
      Math.hypot(props.chest.position.x - era.spawn.x, props.chest.position.z - era.spawn.z) >
        RELIC_RADAR_REVEAL_RADIUS,
    );
  }

  // Test locked chest -> pull lever -> open chest + achievements
  let p = createInitialProgress();
  const egyptProps = ERA_WORLD_PROPS.egypt;
  assert.equal(isChestUnlockedByLever(p, egyptProps.chest.id), false);
  const lockedAttempt = markChestOpened(p, egyptProps.chest.id);
  assert.equal(lockedAttempt.locked, true);
  assert.equal(lockedAttempt.newlyOpened, false);

  const pulled = markLeverActivated(p, egyptProps.lever.id);
  p = pulled.progress;
  assert.equal(pulled.newlyActivated, true);
  assert.equal(isChestUnlockedByLever(p, egyptProps.chest.id), true);

  const opened = markChestOpened(p, egyptProps.chest.id);
  p = opened.progress;
  assert.equal(opened.locked, false);
  assert.equal(opened.newlyOpened, true);

  // Reading 5 plaques grants plaque_scholar
  const allPlaques = ERA_ORDER.flatMap((id) => ERA_WORLD_PROPS[id].plaques);
  for (let i = 0; i < 5; i++) {
    p = markPlaqueRead(p, allPlaques[i].id).progress;
  }
  assert.ok(p.achievements.includes('plaque_scholar'));
});


