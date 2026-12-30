import * as THREE from 'three';
import type {
  EraDefinition,
  EraId,
  InteractableKind,
  NpcDefinition,
  PuzzleDefinition,
  RelicDefinition,
  TimeOfDay,
  WeatherIntensity,
  WorldCollider,
} from '../types/game';
import { ERA_WORLD_PROPS } from '../data/worldPropsData';
import { computeSolarPhaseInfo, getFixedSolarPhase } from '../game/rules';
import { ProceduralTextureLibrary } from './textures';
import {
  buildAmbientWalker,
  buildNewEraScene,
  createExtendedWeatherSystem,
  updateAmbientWalkers,
  type AmbientWalker,
  type LanternSway,
  type SteamPuff,
} from './newEraScenes';
import {
  addWorldPropColliders,
  buildArchaeologicalPlaque,
  buildEraWildlife,
  buildSecretChest,
  buildSecretLever,
  createNightSkyAndFireflies,
  updateEraAnimals,
} from './worldUpgrades';
import { buildExtraEraArchitecture } from './extraEraScenes';
import { buildTempleEraArchitecture } from './templeEraScenes';

export interface InteractableHandle {
  id: string;
  kind: InteractableKind;
  label: string;
  hitMesh: THREE.Mesh;
  group: THREE.Group;
  position: THREE.Vector3;
  glowRing: THREE.Mesh;
  baseEmissiveMeshes: THREE.Mesh[];
  npcHead?: THREE.Group;
  npcBody?: THREE.Group;
  baseYaw?: number;
  floatMesh?: THREE.Object3D;
}

export interface FlickerLightHandle {
  light: THREE.PointLight;
  flameMesh: THREE.Mesh;
  baseIntensity: number;
  baseScale: number;
  phase: number;
}

export interface PortalHandle {
  group: THREE.Group;
  ringOuter: THREE.Mesh;
  ringInner: THREE.Mesh;
  energyDisc: THREE.Mesh;
  glowLight: THREE.PointLight;
  unlocked: boolean;
}

export interface WildlifeBird {
  group: THREE.Group;
  leftWing: THREE.Object3D;
  rightWing: THREE.Object3D;
  centerX: number;
  centerZ: number;
  radius: number;
  altitude: number;
  speed: number;
  phase: number;
}

export interface BobbingBoat {
  group: THREE.Group;
  baseY: number;
  baseRotZ: number;
  phase: number;
}

export interface BuiltEraScene {
  group: THREE.Group;
  interactables: InteractableHandle[];
  colliders: WorldCollider[];
  flickerLights: FlickerLightHandle[];
  portal: PortalHandle;
  dustPoints: THREE.Points;
  dustVelocities: Float32Array;
  rotatingProps: { mesh: THREE.Object3D; speed: number; axis: 'x' | 'y' | 'z' }[];
  relicGroups: Map<string, THREE.Group>;
  updatePortalState: (unlocked: boolean) => void;
  updateWeather: (
    dt: number,
    elapsed: number,
    intensity: WeatherIntensity,
    fog: THREE.FogExp2 | null,
    onThunder?: () => void,
  ) => void;
  updateWildlife: (dt: number, elapsed: number) => void;
  applyTimeOfDay: (
    timeOfDay: TimeOfDay,
    dt: number,
    elapsed: number,
    fog: THREE.FogExp2 | null,
    onNightCricket?: () => void,
  ) => { nightFactor: number; twilightFactor: number };
  setCollectedRelics: (collectedIds: string[]) => void;
  syncWorldPropsState: (activatedLevers: string[], openedChests: string[]) => void;
  hideRelic: (relicId: string) => void;
  dispose: () => void;
}

function addShadowDisc(
  parent: THREE.Object3D,
  tex: THREE.Texture,
  radius: number,
  yOffset = 0.02,
): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 20), mat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = yOffset;
  parent.add(disc);
  return disc;
}

function buildGlowRing(colorHex: string, radius: number): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(colorHex),
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(radius * 0.82, radius, 28), mat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  return ring;
}

function buildBrazier(
  x: number,
  z: number,
  metalMat: THREE.Material,
  stoneMat: THREE.Material,
  flameColor: string,
  shadowTex: THREE.Texture,
  withPointLight: boolean,
  phase: number,
): { group: THREE.Group; flicker: FlickerLightHandle | null } {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  addShadowDisc(g, shadowTex, 0.9, 0.02);

  // Pedestal base
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 0.25, 8), stoneMat);
  plinth.position.y = 0.125;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Turned metal stand
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 1.05, 10), metalMat);
  stand.position.y = 0.77;
  stand.castShadow = true;
  g.add(stand);

  // Bowl
  const bowlPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.24, 0.04),
    new THREE.Vector2(0.48, 0.28),
    new THREE.Vector2(0.52, 0.36),
    new THREE.Vector2(0.45, 0.36),
    new THREE.Vector2(0.2, 0.14),
    new THREE.Vector2(0.0, 0.14),
  ];
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 14), metalMat);
  bowl.position.y = 1.24;
  bowl.castShadow = true;
  g.add(bowl);

  // Glowing coal bed
  const coalMat = new THREE.MeshStandardMaterial({
    color: '#2b180e',
    emissive: new THREE.Color('#d9501c'),
    emissiveIntensity: 0.9,
    roughness: 0.9,
  });
  const coals = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.25, 0.1, 10), coalMat);
  coals.position.y = 1.44;
  g.add(coals);

  // Graceful multi-layered teardrop flame
  const outerPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.18, 0.08),
    new THREE.Vector2(0.22, 0.22),
    new THREE.Vector2(0.15, 0.42),
    new THREE.Vector2(0.05, 0.58),
    new THREE.Vector2(0.0, 0.66),
  ];
  const flameMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(flameColor),
    transparent: true,
    opacity: 0.85,
  });
  const flame = new THREE.Mesh(new THREE.LatheGeometry(outerPts, 10), flameMat);
  flame.position.y = 1.46;

  const corePts = outerPts.map((p) => new THREE.Vector2(p.x * 0.52, p.y * 0.68));
  const coreMat = new THREE.MeshBasicMaterial({
    color: '#fff4c2',
    transparent: true,
    opacity: 0.95,
  });
  const core = new THREE.Mesh(new THREE.LatheGeometry(corePts, 8), coreMat);
  core.position.y = 0.03;
  flame.add(core);
  g.add(flame);

  let flicker: FlickerLightHandle | null = null;
  if (withPointLight) {
    const light = new THREE.PointLight(new THREE.Color(flameColor), 5.5, 13, 1.8);
    light.position.set(0, 2.05, 0);
    g.add(light);
    flicker = { light, flameMesh: flame, baseIntensity: 5.5, baseScale: 1, phase };
  }
  return { group: g, flicker };
}

function buildArticulatedNpc(
  npc: NpcDefinition,
  eraId: EraId,
  shadowTex: THREE.Texture,
  goldMat: THREE.Material,
  woodMat: THREE.Material,
  metalMat: THREE.Material,
): { group: THREE.Group; headGroup: THREE.Group; bodyGroup: THREE.Group; hitMesh: THREE.Mesh; glowRing: THREE.Mesh; accentMeshes: THREE.Mesh[] } {
  const root = new THREE.Group();
  root.position.set(npc.position.x, npc.position.y, npc.position.z);
  root.rotation.y = npc.rotationY;

  addShadowDisc(root, shadowTex, 0.95, 0.02);
  const glowRing = buildGlowRing(npc.accentColor, 1.05);
  root.add(glowRing);

  const skinColor =
    eraId === 'egypt'
      ? '#b87f52'
      : eraId === 'greece' || eraId === 'rome' || eraId === 'first_temple' || eraId === 'second_temple'
        ? '#d4a37d'
        : eraId === 'islamic_golden_age'
          ? '#c4916a'
          : eraId === 'feudal_japan' || eraId === 'imperial_china'
            ? '#e3c0a0'
            : '#dfb697';
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.68, metalness: 0.04 });
  const robeMat = new THREE.MeshStandardMaterial({
    color:
      npc.id === 'egypt_priest'
        ? '#ebe0c9'
        : npc.id === 'greece_philosopher' ||
            npc.id === 'rome_senator' ||
            npc.id === 'ft_asaph' ||
            npc.id === 'st_priest'
          ? '#f5efe2'
          : npc.id === 'ft_hiram' || npc.id === 'st_architect'
            ? '#efe2c6'
            : npc.id === 'ft_scribe' || npc.id === 'st_pilgrim'
              ? '#e7edf7'
              : npc.id === 'islamic_scholar'
                ? '#1e3a5f'
                : npc.id === 'japan_priestess'
                  ? '#f7f2ee'
                  : npc.id === 'ind_telegraph'
                    ? '#273240'
                    : npc.accentColor,
    roughness: 0.85,
    metalness: 0.02,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: npc.accentColor,
    roughness: 0.55,
    metalness: npc.id === 'ma_knight' || npc.id === 'japan_samurai' ? 0.62 : 0.15,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#2b2019', roughness: 0.85 });

  // Grounded boots / sandals
  const leftFoot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.3), darkMat);
  leftFoot.position.set(-0.14, 0.05, 0.04);
  const rightFoot = leftFoot.clone();
  rightFoot.position.x = 0.14;
  root.add(leftFoot, rightFoot);

  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.08;
  root.add(bodyGroup);

  // Lower robe / armored greaves
  const skirtGeo =
    npc.id === 'ma_knight'
      ? new THREE.CylinderGeometry(0.28, 0.34, 0.84, 12)
      : new THREE.CylinderGeometry(0.26, 0.42, 0.86, 14);
  const skirt = new THREE.Mesh(skirtGeo, npc.id === 'ma_knight' ? metalMat : robeMat);
  skirt.position.y = 0.44;
  skirt.castShadow = true;
  skirt.receiveShadow = true;
  bodyGroup.add(skirt);

  // Upper torso
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.29, 0.24, 0.62, 12),
    npc.id === 'ma_knight' ? metalMat : trimMat,
  );
  torso.position.y = 1.12;
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Sash / belt / shoulder collar
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.05, 8, 16), goldMat);
  sash.rotation.x = Math.PI / 2;
  sash.position.y = 0.86;
  bodyGroup.add(sash);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.1, 14), goldMat);
  collar.position.y = 1.4;
  bodyGroup.add(collar);

  // Shoulders & articulated arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.34, 1.35, 0);
  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.48, 8), npc.id === 'ma_knight' ? metalMat : robeMat);
  lUpper.position.y = -0.22;
  lUpper.rotation.z = 0.16;
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), skinMat);
  lHand.position.set(-0.05, -0.46, 0.08);
  leftArm.add(lUpper, lHand);
  leftArm.rotation.x = -0.35;
  bodyGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.34, 1.35, 0);
  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.48, 8), npc.id === 'ma_knight' ? metalMat : robeMat);
  rUpper.position.y = -0.22;
  rUpper.rotation.z = -0.16;
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), skinMat);
  rHand.position.set(0.05, -0.46, 0.12);
  rightArm.add(rUpper, rHand);
  rightArm.rotation.x = -0.5;
  bodyGroup.add(rightArm);

  // Period-specific held props
  const accentMeshes: THREE.Mesh[] = [torso, collar];
  if (npc.id === 'egypt_priest') {
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.8, 8), goldMat);
    staff.position.set(0.08, -0.15, 0.16);
    const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), goldMat);
    sunOrb.position.set(0.08, 0.78, 0.16);
    rightArm.add(staff, sunOrb);
    accentMeshes.push(sunOrb);
  } else if (npc.id === 'egypt_scribe' || npc.id === 'ma_monk') {
    const scrollMat = new THREE.MeshStandardMaterial({ color: '#e6d3a3', roughness: 0.9 });
    const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.36, 10), scrollMat);
    scroll.rotation.z = Math.PI / 2;
    scroll.position.set(0.04, -0.42, 0.18);
    rightArm.add(scroll);
  } else if (npc.id === 'ma_knight') {
    const shieldMat = new THREE.MeshStandardMaterial({ color: '#8f2924', roughness: 0.45, metalness: 0.35 });
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.06), shieldMat);
    shield.position.set(-0.14, -0.35, 0.2);
    const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.075), goldMat);
    emblem.position.copy(shield.position);
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.075), goldMat);
    hBar.position.set(-0.14, -0.28, 0.2);
    leftArm.add(shield, emblem, hBar);
    const swordBlade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 0.02), metalMat);
    swordBlade.position.set(0.06, -0.1, 0.25);
    swordBlade.rotation.x = -0.3;
    rightArm.add(swordBlade);
  } else if (npc.id === 'ren_master') {
    const brush = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.42, 6), woodMat);
    brush.rotation.x = 0.6;
    brush.position.set(0.05, -0.36, 0.22);
    const palette = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 12), woodMat);
    palette.position.set(-0.08, -0.42, 0.18);
    rightArm.add(brush);
    leftArm.add(palette);
  } else if (npc.id === 'rome_senator' || npc.id === 'china_scholar' || npc.id === 'islamic_scholar') {
    const scrollMat = new THREE.MeshStandardMaterial({ color: '#efe2c0', roughness: 0.9 });
    const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.38, 10), scrollMat);
    scroll.rotation.z = Math.PI / 2;
    scroll.position.set(0.04, -0.42, 0.18);
    rightArm.add(scroll);
  } else if (npc.id === 'islamic_astronomer' || npc.id === 'china_astrologer') {
    const astrolabeDisc = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 18), goldMat);
    astrolabeDisc.position.set(0.06, -0.34, 0.18);
    rightArm.add(astrolabeDisc);
    accentMeshes.push(astrolabeDisc);
  } else if (npc.id === 'japan_samurai') {
    const katana = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.96, 0.025), metalMat);
    katana.position.set(0.08, -0.08, 0.22);
    katana.rotation.x = -0.35;
    const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.02, 10), goldMat);
    tsuba.position.set(0.08, -0.38, 0.12);
    rightArm.add(katana, tsuba);
  } else if (npc.id === 'japan_priestess') {
    const fan = new THREE.Mesh(
      new THREE.CircleGeometry(0.2, 8, 0, Math.PI),
      new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.7, side: THREE.DoubleSide }),
    );
    fan.position.set(0.06, -0.36, 0.2);
    rightArm.add(fan);
  } else if (npc.id === 'ind_engineer') {
    const wrench = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.44, 0.04), metalMat);
    wrench.position.set(0.06, -0.3, 0.2);
    const cog = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 6, 12), goldMat);
    cog.position.set(-0.08, -0.38, 0.18);
    rightArm.add(wrench);
    leftArm.add(cog);
  } else if (npc.id === 'ft_asaph') {
    // Golden Levite lyre held by Asaph
    const lyre = new THREE.Group();
    lyre.position.set(0.06, -0.34, 0.24);
    const lBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.07), woodMat);
    lBox.position.y = -0.1;
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.36, 6), goldMat);
    armL.position.set(-0.12, 0.12, 0);
    armL.rotation.z = 0.18;
    const armR = armL.clone();
    armR.position.x = 0.12;
    armR.rotation.z = -0.18;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 6), goldMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.y = 0.29;
    lyre.add(lBox, armL, armR, bar);
    rightArm.add(lyre);
    accentMeshes.push(bar);
  } else if (npc.id === 'st_priest') {
    // Golden Temple oil lamp & silver trumpet
    const trumpet = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.62, 10), goldMat);
    trumpet.rotation.x = Math.PI / 2 + 0.35;
    trumpet.position.set(0.06, -0.28, 0.3);
    rightArm.add(trumpet);
    accentMeshes.push(trumpet);
  } else if (npc.id === 'ft_scribe' || npc.id === 'st_pilgrim') {
    // Ancient Jerusalem parchment scroll
    const scrollMat = new THREE.MeshStandardMaterial({ color: '#f3e5c3', roughness: 0.88 });
    const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.4, 10), scrollMat);
    scroll.rotation.z = Math.PI / 2;
    scroll.position.set(0.04, -0.4, 0.2);
    const rollerL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.48, 8), goldMat);
    rollerL.rotation.z = Math.PI / 2;
    rollerL.position.set(0.04, -0.4, 0.2);
    rightArm.add(scroll, rollerL);
  } else {
    // Greece / Rome engineer / Temple architect / Telegraph: scroll or brass measuring rod
    const ruler = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.48, 0.025), goldMat);
    ruler.position.set(0.06, -0.25, 0.2);
    rightArm.add(ruler);
  }

  // Head group (pivots at neck so NPC turns toward player)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.5, 0);
  bodyGroup.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.14, 10), skinMat);
  neck.position.y = 0.03;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), skinMat);
  head.position.y = 0.22;
  head.castShadow = true;
  headGroup.add(head);

  // Facial features
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#1b1410' });
  const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), eyeMat);
  lEye.position.set(-0.065, 0.25, 0.175);
  const rEye = lEye.clone();
  rEye.position.x = 0.065;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.07, 6), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.21, 0.205);
  headGroup.add(lEye, rEye, nose);

  // Beards & Period Headgear (kept clear of eyes and nose!)
  if (npc.id === 'egypt_priest' || npc.id === 'egypt_scribe') {
    const nemesMat = new THREE.MeshStandardMaterial({
      color: npc.id === 'egypt_priest' ? '#1f4e63' : '#263f4c',
      roughness: 0.65,
      metalness: 0.12,
    });
    // Raised crown above the brow
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.22, 0.18, 12), nemesMat);
    crown.position.set(0, 0.37, -0.02);
    // Side nemes lappets flanking cheeks behind the face plane
    const lappetL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.16), nemesMat);
    lappetL.position.set(-0.2, 0.16, -0.05);
    lappetL.rotation.z = 0.12;
    const lappetR = lappetL.clone();
    lappetR.position.x = 0.2;
    lappetR.rotation.z = -0.12;
    const backDrape = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.12), nemesMat);
    backDrape.position.set(0, 0.2, -0.16);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.212, 0.024, 6, 16), goldMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 0.31, -0.01);
    const uraeus = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), goldMat);
    uraeus.position.set(0, 0.36, 0.2);
    headGroup.add(crown, lappetL, lappetR, backDrape, band, uraeus);
  } else if (npc.id === 'greece_philosopher' || npc.id === 'greece_architect') {
    const hairMat = new THREE.MeshStandardMaterial({ color: npc.id === 'greece_philosopher' ? '#c9c4bc' : '#4a3525', roughness: 0.9 });
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.18, 8), hairMat);
    beard.rotation.x = Math.PI;
    beard.position.set(0, 0.08, 0.12);
    const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.022, 6, 16), goldMat);
    wreath.rotation.x = Math.PI / 2 - 0.12;
    wreath.position.set(0, 0.32, 0);
    headGroup.add(beard, wreath);
  } else if (npc.id === 'ma_knight') {
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.215, 0.22, 12), metalMat);
    helm.position.set(0, 0.36, -0.01);
    const plumeMat = new THREE.MeshStandardMaterial({ color: '#a82c26', roughness: 0.85 });
    const plume = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.34), plumeMat);
    plume.position.set(0, 0.49, -0.04);
    headGroup.add(helm, plume);
  } else if (npc.id === 'ma_monk') {
    const cowl = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.36, 10), trimMat);
    cowl.position.set(0, 0.35, -0.04);
    headGroup.add(cowl);
  } else if (npc.id === 'ren_master') {
    const beretMat = new THREE.MeshStandardMaterial({ color: '#7a2824', roughness: 0.82 });
    const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.11, 14), beretMat);
    beret.position.set(0, 0.39, -0.02);
    beret.rotation.z = 0.12;
    const beardMat = new THREE.MeshStandardMaterial({ color: '#8f8478', roughness: 0.9 });
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 8), beardMat);
    beard.rotation.x = Math.PI;
    beard.position.set(0, 0.06, 0.12);
    headGroup.add(beret, beard);
  } else if (npc.id === 'ren_curator') {
    const hairMat = new THREE.MeshStandardMaterial({ color: '#47281a', roughness: 0.86 });
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), hairMat);
    bun.position.set(0, 0.28, -0.17);
    const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.02, 6, 16), goldMat);
    circlet.rotation.x = Math.PI / 2 - 0.14;
    circlet.position.set(0, 0.33, 0);
    const veil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.25, 0.28, 10, 1, true, Math.PI * 0.55, Math.PI * 0.9),
      new THREE.MeshStandardMaterial({ color: '#e6d8c0', roughness: 0.9, side: THREE.DoubleSide }),
    );
    veil.position.set(0, 0.22, -0.03);
    headGroup.add(bun, circlet, veil);
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.06, 0.16, 10),
      new THREE.MeshStandardMaterial({ color: '#b55635', roughness: 0.65 }),
    );
    jar.position.set(0.05, -0.4, 0.16);
    rightArm.add(jar);
  } else if (npc.id === 'rome_senator' || npc.id === 'rome_engineer') {
    const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.026, 6, 16), goldMat);
    wreath.rotation.x = Math.PI / 2 - 0.1;
    wreath.position.set(0, 0.32, 0);
    headGroup.add(wreath);
    if (npc.id === 'rome_engineer') {
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.21, 0.11, 12),
        new THREE.MeshStandardMaterial({ color: '#6b4528', roughness: 0.85 }),
      );
      cap.position.set(0, 0.37, -0.01);
      headGroup.add(cap);
    }
  } else if (npc.id === 'islamic_astronomer' || npc.id === 'islamic_scholar') {
    const turbanMat = new THREE.MeshStandardMaterial({
      color: npc.id === 'islamic_scholar' ? '#f1f5f9' : '#e0f2fe',
      roughness: 0.82,
    });
    const turban = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.09, 10, 18), turbanMat);
    turban.rotation.x = Math.PI / 2;
    turban.position.set(0, 0.34, -0.01);
    const topDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 8),
      new THREE.MeshStandardMaterial({ color: npc.accentColor, roughness: 0.6 }),
    );
    topDome.position.set(0, 0.39, -0.01);
    headGroup.add(turban, topDome);
  } else if (npc.id === 'japan_samurai') {
    const kabuto = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.26, 0.16, 12), metalMat);
    kabuto.position.set(0, 0.36, -0.01);
    const crestL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.04), goldMat);
    crestL.position.set(-0.08, 0.49, 0.14);
    crestL.rotation.z = 0.45;
    const crestR = crestL.clone();
    crestR.position.x = 0.08;
    crestR.rotation.z = -0.45;
    headGroup.add(kabuto, crestL, crestR);
  } else if (npc.id === 'japan_priestess') {
    const hairMat = new THREE.MeshStandardMaterial({ color: '#1b1414', roughness: 0.78 });
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.212, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat,
    );
    hairCap.position.set(0, 0.23, -0.015);
    hairCap.rotation.x = -0.22;
    const bangL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.14), hairMat);
    bangL.position.set(-0.18, 0.16, 0.04);
    const bangR = bangL.clone();
    bangR.position.x = 0.18;
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), hairMat);
    hair.position.set(0, 0.28, -0.17);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 6), goldMat);
    pin.rotation.z = Math.PI / 2.2;
    pin.position.set(0, 0.3, -0.16);
    headGroup.add(hairCap, bangL, bangR, hair, pin);
  } else if (npc.id === 'china_scholar' || npc.id === 'china_astrologer') {
    const hatMat = new THREE.MeshStandardMaterial({
      color: npc.id === 'china_scholar' ? '#7f1d1d' : '#1e293b',
      roughness: 0.68,
    });
    const baseCap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.14, 12), hatMat);
    baseCap.position.set(0, 0.37, -0.01);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.1), hatMat);
    wingL.position.set(-0.26, 0.36, -0.04);
    const wingR = wingL.clone();
    wingR.position.x = 0.26;
    headGroup.add(baseCap, wingL, wingR);
  } else if (npc.id === 'ind_engineer' || npc.id === 'ind_telegraph') {
    const hatMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.72 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.03, 14), hatMat);
    brim.position.set(0, 0.34, 0);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.24, 12), hatMat);
    top.position.set(0, 0.47, 0);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.018, 6, 16), goldMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 0.38, 0);
    headGroup.add(brim, top, band);
  } else if (npc.id === 'maya_astronomer' || npc.id === 'maya_architect') {
    const jadeFeatherMat = new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.55 });
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.04, 6, 14), goldMat);
    crown.rotation.x = Math.PI / 2;
    crown.position.set(0, 0.34, 0);
    headGroup.add(crown);
    for (let f = -2; f <= 2; f++) {
      const feather = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.03), jadeFeatherMat);
      feather.position.set(f * 0.085, 0.5, -0.06);
      feather.rotation.z = -f * 0.16;
      headGroup.add(feather);
    }
  } else if (npc.id === 'viking_navigator' || npc.id === 'viking_runesmith') {
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.225, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      metalMat,
    );
    helm.position.set(0, 0.25, 0);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.024, 6, 16), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 0.26, 0);
    const wingL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.26, 6), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.6 }));
    wingL.position.set(-0.24, 0.36, 0);
    wingL.rotation.z = 0.72;
    const wingR = wingL.clone();
    wingR.position.x = 0.24;
    wingR.rotation.z = -0.72;
    headGroup.add(helm, rim, wingL, wingR);
  } else if (npc.id === 'space_flight_director' || npc.id === 'space_astronaut') {
    // Reflective Apollo EVA helmet with golden sun visor & life-support backpack
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.255, 14, 12),
      new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.3, metalness: 0.18 }),
    );
    helmet.position.set(0, 0.22, 0);
    const visor = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 10, -Math.PI * 0.35, Math.PI * 0.7, Math.PI * 0.25, Math.PI * 0.45),
      goldMat,
    );
    visor.position.set(0, 0.22, 0.05);
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.56, 0.22),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.45, metalness: 0.25 }),
    );
    pack.position.set(0, 1.08, -0.24);
    bodyGroup.add(pack);
    headGroup.add(helmet, visor);
  } else if (
    npc.id === 'ft_hiram' ||
    npc.id === 'ft_asaph' ||
    npc.id === 'ft_scribe' ||
    npc.id === 'st_architect' ||
    npc.id === 'st_priest'
  ) {
    // Traditional Jerusalem priestly/Levite white-linen turban (מצנפת) with gold band & beard
    const turbanMat = new THREE.MeshStandardMaterial({ color: '#f7f2e4', roughness: 0.84 });
    const turban = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.082, 10, 18), turbanMat);
    turban.rotation.x = Math.PI / 2;
    turban.position.set(0, 0.34, -0.01);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), turbanMat);
    dome.position.set(0, 0.39, -0.01);
    const goldBand = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.022, 6, 16), goldMat);
    goldBand.rotation.x = Math.PI / 2;
    goldBand.position.set(0, 0.31, 0);
    const beard = new THREE.Mesh(
      new THREE.ConeGeometry(0.105, 0.19, 8),
      new THREE.MeshStandardMaterial({
        color: npc.id === 'st_priest' ? '#9e978e' : '#4a3525',
        roughness: 0.9,
      }),
    );
    beard.rotation.x = Math.PI;
    beard.position.set(0, 0.07, 0.12);
    headGroup.add(turban, dome, goldBand, beard);
  } else if (npc.id === 'st_pilgrim') {
    // Festive Jerusalem headscarf & golden headband
    const scarfMat = new THREE.MeshStandardMaterial({ color: '#dbeafe', roughness: 0.86, side: THREE.DoubleSide });
    const hairMat = new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.88 });
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), hairMat);
    bun.position.set(0, 0.27, -0.17);
    const veil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.25, 0.3, 10, 1, true, Math.PI * 0.5, Math.PI),
      scarfMat,
    );
    veil.position.set(0, 0.23, -0.02);
    const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.022, 6, 16), goldMat);
    circlet.rotation.x = Math.PI / 2 - 0.12;
    circlet.position.set(0, 0.33, 0);
    headGroup.add(bun, veil, circlet);
  }

  // Invisible generous raycast hit box
  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.85, 0.85, 2.35, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 1.15;
  root.add(hitMesh);

  return { group: root, headGroup, bodyGroup, hitMesh, glowRing, accentMeshes };
}

function buildPuzzleArtifact(
  puzzle: PuzzleDefinition,
  eraId: EraId,
  shadowTex: THREE.Texture,
  stoneMat: THREE.Material,
  goldMat: THREE.Material,
  woodMat: THREE.Material,
  metalMat: THREE.Material,
  paintingTex: THREE.Texture,
): { group: THREE.Group; hitMesh: THREE.Mesh; glowRing: THREE.Mesh; accentMeshes: THREE.Mesh[]; spinner?: THREE.Object3D } {
  const root = new THREE.Group();
  root.position.set(puzzle.position.x, puzzle.position.y, puzzle.position.z);

  addShadowDisc(root, shadowTex, 1.35, 0.02);
  const glowRing = buildGlowRing('#f0c05e', 1.35);
  root.add(glowRing);

  // Carved stone plinth base
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.26, 1.4), stoneMat);
  base.position.y = 0.13;
  base.castShadow = true;
  base.receiveShadow = true;
  root.add(base);

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.68, 0.84, 8), stoneMat);
  ped.position.y = 0.68;
  ped.castShadow = true;
  ped.receiveShadow = true;
  root.add(ped);

  const accentMeshes: THREE.Mesh[] = [];
  let spinner: THREE.Object3D | undefined;

  if (puzzle.id === 'egypt_hieroglyphs_puzzle') {
    const chest = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.62, 0.8), stoneMat);
    chest.position.y = 1.35;
    chest.castShadow = true;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.14, 0.88), goldMat);
    lid.position.y = 1.71;
    const seal = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 8, 16), goldMat);
    seal.position.set(0, 1.36, 0.43);
    root.add(chest, lid, seal);
    accentMeshes.push(lid, seal);
  } else if (puzzle.id === 'egypt_mirrors_puzzle' || puzzle.id === 'greece_gears_puzzle') {
    const orbGroup = new THREE.Group();
    orbGroup.position.y = 1.78;
    const outer = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.055, 10, 24), goldMat);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 10, 20), metalMat);
    inner.rotation.y = Math.PI / 3;
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshStandardMaterial({
        color: eraId === 'egypt' ? '#5ae6f2' : '#ffd166',
        emissive: eraId === 'egypt' ? '#1bb2bd' : '#c98a1c',
        emissiveIntensity: 0.75,
        roughness: 0.18,
        metalness: 0.35,
      }),
    );
    orbGroup.add(outer, inner, core);
    root.add(orbGroup);
    spinner = orbGroup;
    accentMeshes.push(outer, core);
  } else if (puzzle.id === 'greece_philosophy_puzzle') {
    const tablet = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.92, 0.14), stoneMat);
    tablet.position.y = 1.54;
    tablet.rotation.x = -0.22;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.12, 0.22), goldMat);
    frame.position.set(0, 2.0, -0.1);
    const laurel = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 16), goldMat);
    laurel.position.set(0, 1.56, 0.09);
    root.add(tablet, frame, laurel);
    accentMeshes.push(frame, laurel);
  } else if (puzzle.id === 'ma_heraldry_puzzle') {
    const rack = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 0.14), woodMat);
    rack.position.y = 1.55;
    const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.65, 0.08), new THREE.MeshStandardMaterial({ color: '#9c2c28', roughness: 0.48, metalness: 0.3 }));
    s1.position.set(-0.34, 1.58, 0.12);
    const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.65, 0.08), new THREE.MeshStandardMaterial({ color: '#2b4f85', roughness: 0.48, metalness: 0.3 }));
    s2.position.set(0.34, 1.58, 0.12);
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), goldMat);
    crest.position.set(0, 2.18, 0);
    root.add(rack, s1, s2, crest);
    accentMeshes.push(s1, s2, crest);
  } else if (puzzle.id === 'ma_manuscript_puzzle') {
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.14, 0.92), woodMat);
    desk.position.y = 1.18;
    desk.rotation.x = 0.32;
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.1, 0.66),
      new THREE.MeshStandardMaterial({ color: '#e6d3a3', roughness: 0.9 }),
    );
    book.position.set(0, 1.28, 0.02);
    book.rotation.x = 0.32;
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.18), goldMat);
    clasp.position.set(0, 1.38, 0.14);
    root.add(desk, book, clasp);
    accentMeshes.push(clasp);
  } else if (puzzle.id === 'ren_invention_puzzle') {
    const table = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.12, 1.05), woodMat);
    table.position.y = 1.12;
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, 0.36), new THREE.MeshStandardMaterial({ color: '#e8d7b7', roughness: 0.85 }));
    wingL.position.set(-0.42, 1.55, 0);
    wingL.rotation.z = 0.35;
    const wingR = wingL.clone();
    wingR.position.x = 0.42;
    wingR.rotation.z = -0.35;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.46, 10), metalMat);
    hub.position.y = 1.4;
    const wingGroup = new THREE.Group();
    wingGroup.add(wingL, wingR, hub);
    root.add(table, wingGroup);
    spinner = wingGroup;
    accentMeshes.push(hub);
  } else if (puzzle.id === 'ren_perspective_puzzle') {
    // Wooden easel + canvas with perspective painting
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.24, 0.1), woodMat);
    frame.position.set(0, 1.68, 0);
    frame.rotation.x = -0.14;
    const canvas = new THREE.Mesh(
      new THREE.PlaneGeometry(1.26, 1.04),
      new THREE.MeshStandardMaterial({ map: paintingTex, color: 0xffffff, roughness: 0.55 }),
    );
    canvas.position.set(0, 1.68, 0.06);
    canvas.rotation.x = -0.14;
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.3, 6), woodMat);
    legL.position.set(-0.55, 1.12, -0.08);
    legL.rotation.z = -0.12;
    const legR = legL.clone();
    legR.position.x = 0.55;
    legR.rotation.z = 0.12;
    root.add(frame, canvas, legL, legR);
    accentMeshes.push(frame);
  } else if (
    puzzle.id === 'islamic_astrolabe_puzzle' ||
    puzzle.id === 'china_compass_puzzle'
  ) {
    const armGroup = new THREE.Group();
    armGroup.position.y = 1.78;
    const outer = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.05, 10, 24), goldMat);
    const mid = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.04, 10, 20), metalMat);
    mid.rotation.x = Math.PI / 3;
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.17, 0),
      new THREE.MeshStandardMaterial({
        color: eraId === 'imperial_china' ? '#10b981' : '#38bdf8',
        emissive: eraId === 'imperial_china' ? '#059669' : '#0284c7',
        emissiveIntensity: 0.72,
        roughness: 0.22,
        metalness: 0.45,
      }),
    );
    armGroup.add(outer, mid, core);
    root.add(armGroup);
    spinner = armGroup;
    accentMeshes.push(outer, core);
  } else if (puzzle.id === 'rome_symbols_puzzle' || puzzle.id === 'china_inventions_puzzle') {
    const chest = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 0.68, 0.78),
      eraId === 'imperial_china'
        ? new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.42 })
        : stoneMat,
    );
    chest.position.y = 1.38;
    chest.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 0.86), goldMat);
    cap.position.y = 1.76;
    const crest = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.038, 8, 16), goldMat);
    crest.position.set(0, 1.39, 0.42);
    root.add(chest, cap, crest);
    accentMeshes.push(cap, crest);
  } else if (puzzle.id === 'rome_code_puzzle' || puzzle.id === 'ind_code_puzzle') {
    const tablet = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.94, 0.16), eraId === 'industrial_revolution' ? metalMat : stoneMat);
    tablet.position.y = 1.54;
    tablet.rotation.x = -0.2;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.12, 0.22), goldMat);
    bar.position.set(0, 2.02, -0.08);
    const dial = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 16), goldMat);
    dial.position.set(0, 1.54, 0.11);
    root.add(tablet, bar, dial);
    accentMeshes.push(bar, dial);
  } else if (puzzle.id === 'japan_haiku_puzzle' || puzzle.id === 'japan_quiz_puzzle') {
    const altar = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.16, 0.88), woodMat);
    altar.position.y = 1.22;
    const scroll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.86, 12),
      new THREE.MeshStandardMaterial({ color: '#fce7f3', roughness: 0.82 }),
    );
    scroll.rotation.z = Math.PI / 2;
    scroll.position.set(0, 1.46, 0);
    const seal = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 8, 16), new THREE.MeshStandardMaterial({ color: '#db2777', roughness: 0.45 }));
    seal.position.set(0, 1.72, 0);
    root.add(altar, scroll, seal);
    accentMeshes.push(seal);
  } else if (puzzle.id === 'islamic_quiz_puzzle') {
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.14, 0.9), woodMat);
    desk.position.y = 1.22;
    desk.rotation.x = 0.26;
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.12, 0.66),
      new THREE.MeshStandardMaterial({ color: '#0e4f73', roughness: 0.65 }),
    );
    book.position.set(0, 1.32, 0.02);
    book.rotation.x = 0.26;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), goldMat);
    star.position.set(0, 1.62, 0.06);
    root.add(desk, book, star);
    accentMeshes.push(star);
  } else if (puzzle.id === 'ind_steam_puzzle') {
    const machine = new THREE.Group();
    machine.position.y = 1.42;
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.95, 14), metalMat);
    boiler.rotation.z = Math.PI / 2;
    const flywheel = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.065, 8, 22), goldMat);
    flywheel.position.set(0.56, 0.08, 0);
    flywheel.rotation.y = Math.PI / 2;
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.6, 8), goldMat);
    pipe.position.set(-0.24, 0.48, 0);
    machine.add(boiler, flywheel, pipe);
    root.add(machine);
    spinner = flywheel;
    accentMeshes.push(flywheel, pipe);
  } else if (
    puzzle.id === 'first_temple_symbols_match' ||
    puzzle.id === 'second_temple_vessels_match'
  ) {
    // Jerusalem limestone & gilded relief tablet with miniature golden Menorah emblem
    const tablet = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.96, 0.16), stoneMat);
    tablet.position.y = 1.54;
    tablet.rotation.x = -0.18;
    tablet.castShadow = true;
    const crownBar = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.14, 0.22), goldMat);
    crownBar.position.set(0, 2.04, -0.08);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.038, 0.52, 8), goldMat);
    stem.position.set(0, 1.56, 0.12);
    const arc1 = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.026, 8, 16, Math.PI), goldMat);
    arc1.rotation.z = Math.PI;
    arc1.position.set(0, 1.62, 0.12);
    const arc2 = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 8, 14, Math.PI), goldMat);
    arc2.rotation.z = Math.PI;
    arc2.position.set(0, 1.69, 0.12);
    root.add(tablet, crownBar, stem, arc1, arc2);
    accentMeshes.push(crownBar, stem, arc1);
  } else if (
    puzzle.id === 'first_temple_build_sequence' ||
    puzzle.id === 'second_temple_calendar_dials'
  ) {
    // Spinning golden lunar-solar astrolabe / Temple architectural model
    const modelGrp = new THREE.Group();
    modelGrp.position.y = 1.72;
    const outer = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.05, 10, 24), goldMat);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.04, 10, 20), metalMat);
    inner.rotation.x = Math.PI / 3;
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.17, 0),
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#d97706',
        emissiveIntensity: 0.72,
        roughness: 0.22,
        metalness: 0.55,
      }),
    );
    modelGrp.add(outer, inner, core);
    root.add(modelGrp);
    spinner = modelGrp;
    accentMeshes.push(outer, core);
  } else if (
    puzzle.id === 'first_temple_wisdom_quiz' ||
    puzzle.id === 'second_temple_steps_code'
  ) {
    // Carved Jerusalem scroll lectern with parchment roll & golden staves
    const lectern = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 0.88), woodMat);
    lectern.position.y = 1.24;
    lectern.rotation.x = 0.26;
    const parchment = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.09, 0.62),
      new THREE.MeshStandardMaterial({ color: '#f3e5c3', roughness: 0.86 }),
    );
    parchment.position.set(0, 1.33, 0.02);
    parchment.rotation.x = 0.26;
    const staveL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.74, 10), goldMat);
    staveL.rotation.x = Math.PI / 2 + 0.26;
    staveL.position.set(-0.48, 1.35, 0.02);
    const staveR = staveL.clone();
    staveR.position.x = 0.48;
    root.add(lectern, parchment, staveL, staveR);
    accentMeshes.push(staveL, staveR);
  }

  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.15, 2.45, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 1.2;
  root.add(hitMesh);

  return { group: root, hitMesh, glowRing, accentMeshes, spinner };
}

function buildTimePortal(
  era: EraDefinition,
  stoneMat: THREE.Material,
  goldMat: THREE.Material,
  shadowTex: THREE.Texture,
): { portal: PortalHandle; hitMesh: THREE.Mesh; glowRing: THREE.Mesh } {
  const g = new THREE.Group();
  g.position.set(era.portalPosition.x, era.portalPosition.y, era.portalPosition.z);
  addShadowDisc(g, shadowTex, 3.8, 0.02);

  // Raised circular dais (steps)
  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.8, 0.24, 24), stoneMat);
  step1.position.y = 0.12;
  step1.receiveShadow = true;
  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.05, 0.22, 24), stoneMat);
  step2.position.y = 0.35;
  step2.receiveShadow = true;
  g.add(step1, step2);

  // Flanking jamb pillars
  const pillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 4.6, 12), stoneMat);
  pillarL.position.set(-2.5, 2.7, 0);
  pillarL.castShadow = true;
  const pillarR = pillarL.clone();
  pillarR.position.x = 2.5;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.55, 1.1), stoneMat);
  lintel.position.set(0, 5.15, 0);
  lintel.castShadow = true;
  const crown = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.32, 0.85), goldMat);
  crown.position.set(0, 5.55, 0);
  g.add(pillarL, pillarR, lintel, crown);

  // Outer carved stone ring & rotating inner brass ring
  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.18, 12, 32), goldMat);
  ringOuter.position.y = 2.7;
  const ringInner = new THREE.Mesh(
    new THREE.TorusGeometry(1.78, 0.09, 10, 28),
    new THREE.MeshStandardMaterial({
      color: '#4f5d6b',
      metalness: 0.88,
      roughness: 0.25,
      emissive: new THREE.Color(era.theme.portalColor),
      emissiveIntensity: 0.15,
    }),
  );
  ringInner.position.y = 2.7;

  const energyDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.72, 28),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(era.theme.portalColor),
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  energyDisc.position.y = 2.7;

  const glowLight = new THREE.PointLight(new THREE.Color(era.theme.portalColor), 1.5, 14, 1.8);
  glowLight.position.set(0, 2.7, 1.4);

  g.add(ringOuter, ringInner, energyDisc, glowLight);

  const glowRing = buildGlowRing(era.theme.portalColor, 2.65);
  glowRing.position.y = 0.48;
  g.add(glowRing);

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 4.8, 1.4),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 2.6;
  g.add(hitMesh);

  return {
    portal: { group: g, ringOuter, ringInner, energyDisc, glowLight, unlocked: false },
    hitMesh,
    glowRing,
  };
}

function createAmbientParticles(
  count: number,
  colorHex: string,
  spread: number,
  height: number,
  spriteTex: THREE.Texture,
): {
  points: THREE.Points;
  velocities: Float32Array;
} {
  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * spread;
    positions[i * 3 + 1] = 0.5 + Math.random() * height;
    positions[i * 3 + 2] = (Math.random() - 0.5) * spread;
    velocities[i] = 0.18 + Math.random() * 0.35;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: new THREE.Color(colorHex),
    map: spriteTex,
    size: 0.24,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  return { points, velocities };
}

function buildEgyptColumn(
  x: number,
  z: number,
  height: number,
  sandMat: THREE.Material,
  bandMat: THREE.Material,
  shadowTex: THREE.Texture,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  addShadowDisc(g, shadowTex, 1.55, 0.02);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.45, 2.0), sandMat);
  plinth.position.y = 0.225;
  plinth.castShadow = true;
  plinth.receiveShadow = true;

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.82, height, 14), sandMat);
  shaft.position.y = 0.45 + height * 0.5;
  shaft.castShadow = true;
  shaft.receiveShadow = true;

  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.78, 1.35, 14), bandMat);
  band.position.y = height * 0.48;

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 0.68, 0.9, 14), sandMat);
  cap.position.y = 0.45 + height + 0.45;
  cap.castShadow = true;

  const abacus = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.35, 1.9), sandMat);
  abacus.position.y = 0.45 + height + 1.07;

  g.add(plinth, shaft, band, cap, abacus);
  return g;
}

function buildGreekColumn(
  x: number,
  z: number,
  height: number,
  marbleMat: THREE.Material,
  shadowTex: THREE.Texture,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  addShadowDisc(g, shadowTex, 1.3, 0.02);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.86, 0.3, 14), marbleMat);
  base.position.y = 0.15;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.64, height, 12), marbleMat);
  shaft.position.y = 0.3 + height * 0.5;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  const echinus = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.52, 0.38, 14), marbleMat);
  echinus.position.y = 0.3 + height + 0.19;
  const abacus = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.28, 1.55), marbleMat);
  abacus.position.y = 0.3 + height + 0.52;

  g.add(base, shaft, echinus, abacus);
  return g;
}

function buildOliveTree(x: number, z: number, woodMat: THREE.Material, shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  addShadowDisc(g, shadowTex, 1.75, 0.02);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 2.2, 8), woodMat);
  trunk.position.y = 1.1;
  trunk.rotation.z = 0.08;
  trunk.castShadow = true;
  g.add(trunk);

  const foliageMat = new THREE.MeshStandardMaterial({ color: '#5c7246', roughness: 0.88 });
  const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 0), foliageMat);
  c1.position.set(0.1, 2.8, 0);
  c1.scale.set(1.25, 0.72, 1.1);
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 0), new THREE.MeshStandardMaterial({ color: '#6d8553', roughness: 0.88 }));
  c2.position.set(-0.7, 2.5, 0.3);
  c2.scale.set(1.1, 0.65, 1.0);
  const c3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 0), new THREE.MeshStandardMaterial({ color: '#4d613b', roughness: 0.9 }));
  c3.position.set(0.75, 2.45, -0.2);
  c3.scale.set(1.0, 0.62, 1.0);
  g.add(c1, c2, c3);
  return g;
}

function buildPalmTree(x: number, z: number, woodMat: THREE.Material, shadowTex: THREE.Texture, scale = 1): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  addShadowDisc(g, shadowTex, 1.85, 0.02);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 4.6, 8), woodMat);
  trunk.position.set(0.18, 2.3, 0);
  trunk.rotation.z = -0.07;
  trunk.castShadow = true;
  g.add(trunk);

  const frondMat = new THREE.MeshStandardMaterial({ color: '#58783a', roughness: 0.86, side: THREE.DoubleSide });
  const top = new THREE.Group();
  top.position.set(0.35, 4.55, 0);
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    const frondPivot = new THREE.Group();
    frondPivot.rotation.y = angle;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.36, 2.6, 4), frondMat);
    frond.scale.set(1, 1, 0.16);
    frond.position.set(0, 0.25, 1.2);
    frond.rotation.x = Math.PI * 0.56;
    frondPivot.add(frond);
    top.add(frondPivot);
  }
  g.add(top);
  return g;
}

function buildCypressTree(x: number, z: number, woodMat: THREE.Material, shadowTex: THREE.Texture, height = 5.4): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  addShadowDisc(g, shadowTex, 0.95, 0.02);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.1, 7), woodMat);
  trunk.position.y = 0.55;
  const foliage = new THREE.Mesh(
    new THREE.ConeGeometry(0.75, height, 8),
    new THREE.MeshStandardMaterial({ color: '#395735', roughness: 0.9 }),
  );
  foliage.position.y = 1.0 + height * 0.48;
  foliage.castShadow = true;
  g.add(trunk, foliage);
  return g;
}

function buildAmphoraCluster(x: number, z: number, colorHex: string, shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  addShadowDisc(g, shadowTex, 0.85, 0.02);
  const clayMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.82, metalness: 0.04 });
  const profile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.12, 0.0),
    new THREE.Vector2(0.24, 0.28),
    new THREE.Vector2(0.22, 0.52),
    new THREE.Vector2(0.11, 0.68),
    new THREE.Vector2(0.14, 0.78),
  ];
  const jarGeo = new THREE.LatheGeometry(profile, 10);
  const jar1 = new THREE.Mesh(jarGeo, clayMat);
  jar1.position.set(0, 0, 0);
  jar1.castShadow = true;
  const jar2 = new THREE.Mesh(jarGeo, clayMat);
  jar2.scale.setScalar(0.74);
  jar2.position.set(0.36, 0, 0.18);
  const jar3 = new THREE.Mesh(jarGeo, clayMat);
  jar3.scale.setScalar(0.62);
  jar3.position.set(-0.28, 0, 0.26);
  g.add(jar1, jar2, jar3);
  return g;
}

function buildBird(colorHex: string, centerX: number, centerZ: number, radius: number, altitude: number, speed: number, phase: number): WildlifeBird {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.75, side: THREE.DoubleSide });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.6, 5), mat);
  body.rotation.x = Math.PI / 2;
  group.add(body);

  const leftWing = new THREE.Group();
  const lwMesh = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.03, 0.26), mat);
  lwMesh.position.x = -0.42;
  leftWing.add(lwMesh);

  const rightWing = new THREE.Group();
  const rwMesh = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.03, 0.26), mat);
  rwMesh.position.x = 0.42;
  rightWing.add(rwMesh);

  group.add(leftWing, rightWing);
  return { group, leftWing, rightWing, centerX, centerZ, radius, altitude, speed, phase };
}

function buildSailboat(x: number, y: number, z: number, scale = 1, phase = 0): BobbingBoat {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.scale.setScalar(scale);

  const hullMat = new THREE.MeshStandardMaterial({ color: '#6e472c', roughness: 0.85 });
  const sailMat = new THREE.MeshStandardMaterial({ color: '#f7f2e6', roughness: 0.9, side: THREE.DoubleSide });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 3.2), hullMat);
  hull.position.y = 0.15;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.8, 6), hullMat);
  mast.position.y = 1.55;
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.lineTo(1.5, 0.2);
  sailShape.lineTo(0, 2.3);
  sailShape.closePath();
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape), sailMat);
  sail.position.set(0.04, 0.55, 0);
  sail.rotation.y = Math.PI / 2;

  group.add(hull, mast, sail);
  return { group, baseY: y, baseRotZ: 0, phase };
}

function buildRelicArtifact(
  relic: RelicDefinition,
  shadowTex: THREE.Texture,
  goldMat: THREE.Material,
): { group: THREE.Group; hitMesh: THREE.Mesh; glowRing: THREE.Mesh; floatMesh: THREE.Group; accentMeshes: THREE.Mesh[] } {
  const root = new THREE.Group();
  root.position.set(relic.position.x, relic.position.y, relic.position.z);

  addShadowDisc(root, shadowTex, 0.65, 0.02);
  const glowRing = buildGlowRing(relic.color, 0.72);
  root.add(glowRing);

  const floatMesh = new THREE.Group();
  floatMesh.position.y = 1.05;
  root.add(floatMesh);

  const mainMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(relic.color),
    emissive: new THREE.Color(relic.color),
    emissiveIntensity: 0.45,
    roughness: 0.26,
    metalness: 0.55,
  });
  const accentMeshes: THREE.Mesh[] = [];

  if (relic.shape === 'scarab') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mainMat);
    body.scale.set(0.85, 0.58, 1.25);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.032, 8, 20), goldMat);
    halo.rotation.x = Math.PI / 2;
    floatMesh.add(body, halo);
    accentMeshes.push(body, halo);
  } else if (relic.shape === 'vase') {
    const pts = [
      new THREE.Vector2(0.0, -0.32),
      new THREE.Vector2(0.14, -0.32),
      new THREE.Vector2(0.28, -0.02),
      new THREE.Vector2(0.22, 0.2),
      new THREE.Vector2(0.12, 0.3),
      new THREE.Vector2(0.18, 0.38),
    ];
    const vase = new THREE.Mesh(new THREE.LatheGeometry(pts, 12), mainMat);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.026, 8, 16), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.38;
    floatMesh.add(vase, rim);
    accentMeshes.push(vase);
  } else if (relic.shape === 'scroll') {
    const paper = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.56, 12), mainMat);
    paper.rotation.z = Math.PI / 3;
    const cap1 = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), goldMat);
    cap1.position.set(-0.26, -0.15, 0);
    const cap2 = cap1.clone();
    cap2.position.set(0.26, 0.15, 0);
    floatMesh.add(paper, cap1, cap2);
    accentMeshes.push(paper);
  } else if (relic.shape === 'crown') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 8, 20), mainMat);
    band.rotation.x = Math.PI / 2;
    floatMesh.add(band);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 5), goldMat);
      spire.position.set(Math.cos(a) * 0.28, 0.13, Math.sin(a) * 0.28);
      floatMesh.add(spire);
    }
    accentMeshes.push(band);
  } else if (relic.shape === 'compass') {
    const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 18), goldMat);
    casing.rotation.x = Math.PI / 2.4;
    const needle = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 4), mainMat);
    needle.rotation.x = -0.3;
    floatMesh.add(casing, needle);
    accentMeshes.push(needle);
  } else {
    // gem
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), mainMat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.028, 8, 18), goldMat);
    ring.rotation.x = Math.PI / 3;
    floatMesh.add(gem, ring);
    accentMeshes.push(gem);
  }

  // Subtle local beacon halo so relics reward close exploration rather than glowing across the map
  const haloDisc = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.4, 20),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(relic.color),
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  haloDisc.rotation.x = -Math.PI / 2;
  haloDisc.position.y = 0.08;
  root.add(haloDisc);

  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.75, 1.9, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 1.0;
  root.add(hitMesh);

  return { group: root, hitMesh, glowRing, floatMesh, accentMeshes };
}

const _leafDummy = new THREE.Object3D();

function createWeatherSystem(
  era: EraDefinition,
  group: THREE.Group,
  softParticleTex: THREE.Texture,
): {
  updateWeather: (
    dt: number,
    elapsed: number,
    intensity: WeatherIntensity,
    fog: THREE.FogExp2 | null,
    onThunder?: () => void,
  ) => void;
} {
  const baseFogDensity = era.theme.fogDensity;

  if (
    era.weather === 'cherry_blossoms' ||
    era.weather === 'steam_fog' ||
    era.weather === 'golden_lanterns'
  ) {
    return createExtendedWeatherSystem(era, group, softParticleTex);
  }

  if (era.weather === 'sandstorm') {
    const count = 240;
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 86;
      positions[i * 3 + 1] = 0.3 + Math.random() * 10.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 84;
      speeds[i] = 6.2 + Math.random() * 7.2;
    }
    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    geo.setAttribute('position', posAttr);
    const mat = new THREE.PointsMaterial({
      color: '#f0cf8b',
      map: softParticleTex,
      size: 0.45,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const points = new THREE.Points(geo, mat);
    group.add(points);

    // Sweeping sand gust curtains across the wider courtyard
    const gustMat = new THREE.MeshBasicMaterial({
      color: '#e6bd77',
      map: softParticleTex,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const gusts: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(18, 5.2), gustMat);
      plane.position.set(-40 + i * 16, 2.0 + (i % 2) * 1.1, -24 + i * 9.5);
      plane.rotation.y = 0.18;
      gusts.push(plane);
      group.add(plane);
    }

    return {
      updateWeather: (dt, elapsed, intensity, fog) => {
        if (intensity === 'off') {
          points.visible = false;
          for (const g of gusts) g.visible = false;
          if (fog) fog.density = baseFogDensity;
          return;
        }
        const factor = intensity === 'subtle' ? 0.42 : 1.0;
        points.visible = true;
        mat.opacity = 0.55 * factor;
        gustMat.opacity = 0.14 * factor;
        const speedMul = intensity === 'subtle' ? 0.55 : 1.0;

        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < count; i++) {
          let x = arr[i * 3] + speeds[i] * speedMul * dt;
          if (x > 43) x = -43;
          arr[i * 3] = x;
          arr[i * 3 + 1] += Math.sin(elapsed * 2.2 + i * 0.7) * dt * 0.4;
          if (arr[i * 3 + 1] > 10.8) arr[i * 3 + 1] = 0.4;
          if (arr[i * 3 + 1] < 0.25) arr[i * 3 + 1] = 9.8;
        }
        posAttr.needsUpdate = true;

        for (let i = 0; i < gusts.length; i++) {
          gusts[i].visible = true;
          gusts[i].position.x += (5.4 + i * 0.6) * speedMul * dt;
          if (gusts[i].position.x > 46) gusts[i].position.x = -46;
        }

        if (fog) {
          fog.density =
            baseFogDensity * (1 + (intensity === 'full' ? 0.28 + Math.sin(elapsed * 0.45) * 0.12 : 0.08));
        }
      },
    };
  }

  if (era.weather === 'breeze') {
    const count = 140;
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 84;
      positions[i * 3 + 1] = 0.5 + Math.random() * 10.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 84;
      speeds[i] = 1.4 + Math.random() * 1.5;
    }
    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    geo.setAttribute('position', posAttr);
    const mat = new THREE.PointsMaterial({
      color: '#fff6d1',
      map: softParticleTex,
      size: 0.28,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geo, mat);
    group.add(points);

    return {
      updateWeather: (dt, elapsed, intensity, fog) => {
        if (fog) fog.density = baseFogDensity;
        if (intensity === 'off') {
          points.visible = false;
          return;
        }
        const factor = intensity === 'subtle' ? 0.45 : 1.0;
        points.visible = true;
        mat.opacity = 0.65 * factor;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < count; i++) {
          let x = arr[i * 3] + speeds[i] * factor * dt;
          if (x > 42) x = -42;
          arr[i * 3] = x;
          let y = arr[i * 3 + 1] + Math.sin(elapsed * 1.3 + i) * 0.35 * dt - 0.14 * dt;
          if (y < 0.4) y = 10.6;
          arr[i * 3 + 1] = y;
        }
        posAttr.needsUpdate = true;
      },
    };
  }

  if (era.weather === 'rain') {
    const count = 360;
    const positions = new Float32Array(count * 6);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const rx = (Math.random() - 0.5) * 74;
      const ry = Math.random() * 16;
      const rz = (Math.random() - 0.5) * 74;
      const len = 0.9 + Math.random() * 0.55;
      positions[i * 6] = rx;
      positions[i * 6 + 1] = ry;
      positions[i * 6 + 2] = rz;
      positions[i * 6 + 3] = rx - 0.16;
      positions[i * 6 + 4] = ry - len;
      positions[i * 6 + 5] = rz;
      speeds[i] = 14 + Math.random() * 7;
    }
    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    geo.setAttribute('position', posAttr);
    const mat = new THREE.LineBasicMaterial({
      color: '#9db8eb',
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const rainLines = new THREE.LineSegments(geo, mat);
    group.add(rainLines);

    // Distant lightning flash light behind the rose window
    const lightningLight = new THREE.PointLight('#b8ceff', 0, 68, 1.4);
    lightningLight.position.set(0, 11.2, -35.0);
    group.add(lightningLight);
    let nextFlashAt = 8.5;
    let flashTimer = 0;

    return {
      updateWeather: (dt, elapsed, intensity, fog, onThunder) => {
        if (fog) fog.density = baseFogDensity;
        if (intensity === 'off') {
          rainLines.visible = false;
          lightningLight.intensity = 0;
          return;
        }
        const factor = intensity === 'subtle' ? 0.42 : 1.0;
        rainLines.visible = true;
        mat.opacity = 0.42 * factor;
        const speedMul = intensity === 'subtle' ? 0.72 : 1.0;

        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < count; i++) {
          const drop = speeds[i] * speedMul * dt;
          let y1 = arr[i * 6 + 1] - drop;
          let x1 = arr[i * 6] - drop * 0.12;
          if (y1 < 0) {
            y1 = 14.5 + Math.random() * 2;
            x1 = (Math.random() - 0.5) * 74;
          }
          const len = 0.95;
          arr[i * 6] = x1;
          arr[i * 6 + 1] = y1;
          arr[i * 6 + 3] = x1 - 0.14;
          arr[i * 6 + 4] = y1 - len;
          arr[i * 6 + 5] = arr[i * 6 + 2];
        }
        posAttr.needsUpdate = true;

        if (elapsed >= nextFlashAt) {
          nextFlashAt = elapsed + 9.5 + Math.random() * 6.5;
          flashTimer = 0.28;
          onThunder?.();
        }
        if (flashTimer > 0) {
          flashTimer = Math.max(0, flashTimer - dt);
          const pulse = flashTimer > 0.14 ? 1 : flashTimer / 0.14;
          lightningLight.intensity = 28 * pulse * factor;
        } else {
          lightningLight.intensity = 0;
        }
      },
    };
  }

  if (era.weather === 'snowfall' || era.weather === 'tropical_mist' || era.weather === 'meteor_shower') {
    const isSnow = era.weather === 'snowfall';
    const isMeteor = era.weather === 'meteor_shower';
    const count = isSnow ? 360 : isMeteor ? 190 : 220;
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 86;
      positions[i * 3 + 1] = isMeteor ? 1.5 + Math.random() * 26 : 0.4 + Math.random() * 16;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 84 - 4;
      speeds[i] = isSnow ? 1.2 + Math.random() * 1.1 : isMeteor ? 8.5 + Math.random() * 9.0 : 0.55 + Math.random() * 0.55;
      phases[i] = Math.random() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    geo.setAttribute('position', posAttr);
    const mat = new THREE.PointsMaterial({
      color: isSnow ? '#f1f7ff' : isMeteor ? '#bae6fd' : '#d1fae5',
      map: softParticleTex,
      size: isSnow ? 0.36 : isMeteor ? 0.44 : 1.05,
      transparent: true,
      opacity: isSnow ? 0.85 : isMeteor ? 0.78 : 0.32,
      depthWrite: false,
      blending: isMeteor ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const pts = new THREE.Points(geo, mat);
    group.add(pts);

    return {
      updateWeather: (dt, elapsed, intensity, fog) => {
        if (fog) fog.density = baseFogDensity;
        if (intensity === 'off') {
          pts.visible = false;
          return;
        }
        pts.visible = true;
        const factor = intensity === 'subtle' ? 0.45 : 1.0;
        mat.opacity = (isSnow ? 0.85 : isMeteor ? 0.78 : 0.32) * factor;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < count; i++) {
          if (isSnow) {
            let y = arr[i * 3 + 1] - speeds[i] * dt * (intensity === 'subtle' ? 0.7 : 1.0);
            let x = arr[i * 3] + Math.sin(elapsed * 1.1 + phases[i]) * 0.85 * dt;
            if (y < 0.05) {
              y = 15.5 + Math.random() * 2;
              x = (Math.random() - 0.5) * 86;
            }
            arr[i * 3] = x;
            arr[i * 3 + 1] = y;
          } else if (isMeteor) {
            let x = arr[i * 3] + speeds[i] * dt * 0.7;
            let y = arr[i * 3 + 1] - speeds[i] * dt * 0.35;
            if (y < 1.2 || x > 48) {
              x = -46 + Math.random() * 35;
              y = 14 + Math.random() * 18;
            }
            arr[i * 3] = x;
            arr[i * 3 + 1] = y;
          } else {
            // tropical_mist drifts gently upward through jungle canopy
            let y = arr[i * 3 + 1] + speeds[i] * dt * 0.45;
            let x = arr[i * 3] + Math.cos(elapsed * 0.6 + phases[i]) * 0.5 * dt;
            if (y > 12.5) y = 0.4;
            arr[i * 3] = x;
            arr[i * 3 + 1] = y;
          }
        }
        posAttr.needsUpdate = true;
      },
    };
  }

  // autumn_leaves (Renaissance) — InstancedMesh tumbling tapered amber/crimson leaves
  const count = 136;
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, -0.14);
  leafShape.quadraticCurveTo(0.11, -0.02, 0.06, 0.09);
  leafShape.lineTo(0, 0.16);
  leafShape.lineTo(-0.06, 0.09);
  leafShape.quadraticCurveTo(-0.11, -0.02, 0, -0.14);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 5);
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const instanced = new THREE.InstancedMesh(leafGeo, leafMat, count);
  const leafPalette = ['#d96226', '#e69c35', '#b33524', '#cfa83e'];
  const lPos = new Float32Array(count * 3);
  const lSpeed = new Float32Array(count);
  const lPhase = new Float32Array(count);
  const colorTmp = new THREE.Color();

  for (let i = 0; i < count; i++) {
    let lx = (Math.random() - 0.5) * 72;
    let lz = (Math.random() - 0.5) * 70 - 2;
    if (Math.hypot(lx, lz - 22.0) < 4.0) lz -= 6.0;
    lPos[i * 3] = lx;
    lPos[i * 3 + 1] = 0.6 + Math.random() * 10.5;
    lPos[i * 3 + 2] = lz;
    lSpeed[i] = 0.75 + Math.random() * 0.8;
    lPhase[i] = Math.random() * Math.PI * 2;
    colorTmp.set(leafPalette[i % leafPalette.length]);
    instanced.setColorAt(i, colorTmp);
  }
  if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
  group.add(instanced);

  return {
    updateWeather: (dt, elapsed, intensity, fog) => {
      if (fog) fog.density = baseFogDensity;
      if (intensity === 'off') {
        instanced.visible = false;
        return;
      }
      instanced.visible = true;
      const activeCount = intensity === 'subtle' ? Math.floor(count * 0.42) : count;
      instanced.count = activeCount;
      const speedMul = intensity === 'subtle' ? 0.65 : 1.0;

      for (let i = 0; i < activeCount; i++) {
        let y = lPos[i * 3 + 1] - lSpeed[i] * speedMul * dt;
        let x = lPos[i * 3] + Math.sin(elapsed * 1.4 + lPhase[i]) * 0.85 * dt;
        let z = lPos[i * 3 + 2] + Math.cos(elapsed * 1.1 + lPhase[i]) * 0.45 * dt;
        if (y < 0.08) {
          y = 10.6 + Math.random() * 1.4;
          x = (Math.random() - 0.5) * 72;
          z = (Math.random() - 0.5) * 70 - 2;
          if (Math.hypot(x, z - 22.0) < 4.0) z -= 6.0;
        }
        lPos[i * 3] = x;
        lPos[i * 3 + 1] = y;
        lPos[i * 3 + 2] = z;

        _leafDummy.position.set(x, y, z);
        _leafDummy.rotation.set(
          elapsed * 1.8 + lPhase[i],
          elapsed * 1.2 + lPhase[i] * 0.7,
          elapsed * 2.1 + lPhase[i],
        );
        _leafDummy.scale.setScalar(0.85 + (i % 3) * 0.16);
        _leafDummy.updateMatrix();
        instanced.setMatrixAt(i, _leafDummy.matrix);
      }
      instanced.instanceMatrix.needsUpdate = true;
    },
  };
}

export function buildEraScene(
  era: EraDefinition,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): BuiltEraScene {
  const texLib = new ProceduralTextureLibrary(maxAnisotropy);
  const group = new THREE.Group();
  const interactables: InteractableHandle[] = [];
  const colliders: WorldCollider[] = [];
  const flickerLights: FlickerLightHandle[] = [];
  const rotatingProps: { mesh: THREE.Object3D; speed: number; axis: 'x' | 'y' | 'z' }[] = [];
  const wildlifeBirds: WildlifeBird[] = [];
  const bobbingBoats: BobbingBoat[] = [];
  const ambientWalkers: AmbientWalker[] = [];
  const lanternSways: LanternSway[] = [];
  const steamPuffs: SteamPuff[] = [];
  const relicGroups = new Map<string, THREE.Group>();

  const shadowTex = texLib.createContactShadowTexture();
  const skyTex = texLib.createSkyDomeTexture(era.theme.skyTop, era.theme.skyHorizon, era.theme.skyBottom);
  const paintingTex = texLib.createRenaissancePaintingTexture();

  // Procedural sky dome sized for expanded vistas
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(185, 24, 16), skyMat);
  group.add(skyDome);

  // Common metallic & wood PBR sets
  const goldSet = texLib.createMetalSet('#d8a641', '#f7df99', 101, 70);
  const bronzeSet = texLib.createMetalSet('#8a6840', '#c49b66', 202, 105);
  const woodSet = texLib.createWoodSet({ baseColor: '#6b472a', grainColor: '#3f2715', planks: 5, repeatX: 2, repeatY: 2, seed: 303 });

  const goldMat = new THREE.MeshStandardMaterial({
    map: goldSet.map,
    bumpMap: goldSet.bumpMap,
    bumpScale: 0.015,
    roughnessMap: goldSet.roughnessMap,
    color: 0xffffff,
    metalness: 0.88,
    roughness: 0.28,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    map: bronzeSet.map,
    bumpMap: bronzeSet.bumpMap,
    bumpScale: 0.02,
    roughnessMap: bronzeSet.roughnessMap,
    color: 0xffffff,
    metalness: 0.82,
    roughness: 0.36,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodSet.map,
    bumpMap: woodSet.bumpMap,
    bumpScale: 0.03,
    roughnessMap: woodSet.roughnessMap,
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.04,
  });

  // Lighting rig (warm directional key + cool hemisphere fill)
  const hemi = new THREE.HemisphereLight(
    new THREE.Color(era.theme.hemiSky),
    new THREE.Color(era.theme.hemiGround),
    era.theme.hemiIntensity,
  );
  group.add(hemi);

  const sun = new THREE.DirectionalLight(new THREE.Color(era.theme.sunColor), era.theme.sunIntensity);
  sun.position.set(era.theme.sunPosition.x, era.theme.sunPosition.y, era.theme.sunPosition.z);
  if (!isSoftwareGl) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 120;
    const d = 46;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
  }
  group.add(sun);

  let primaryStoneMat: THREE.Material;

  // ========== ERA-SPECIFIC ARCHITECTURE ==========
  if (era.id === 'egypt') {
    const sandSet = texLib.createStoneSet({ baseColor: '#cfa568', altColor: '#ba8d50', mortarColor: '#8d6836', rows: 6, cols: 4, repeatX: 11, repeatY: 11, seed: 11, roughBase: 210 });
    const floorMat = new THREE.MeshStandardMaterial({
      map: sandSet.map,
      bumpMap: sandSet.bumpMap,
      bumpScale: 0.045,
      roughnessMap: sandSet.roughnessMap,
      color: 0xffffff,
      roughness: 0.88,
    });
    const wallSet = texLib.createStoneSet({ baseColor: '#d4ab6f', altColor: '#c09356', mortarColor: '#8c6637', rows: 5, cols: 3, repeatX: 2, repeatY: 2, seed: 12, roughBase: 205 });
    primaryStoneMat = new THREE.MeshStandardMaterial({
      map: wallSet.map,
      bumpMap: wallSet.bumpMap,
      bumpScale: 0.04,
      roughnessMap: wallSet.roughnessMap,
      color: 0xffffff,
      roughness: 0.85,
    });
    const bandTex = texLib.createHieroglyphBandTexture();
    const bandMat = new THREE.MeshStandardMaterial({ map: bandTex, color: 0xffffff, roughness: 0.72 });

    // Extended desert terrain beyond courtyard (natural outdoor horizon)
    const desertFloor = new THREE.Mesh(
      new THREE.CircleGeometry(165, 36),
      new THREE.MeshStandardMaterial({ color: '#d6ac70', roughness: 0.96 }),
    );
    desertFloor.rotation.x = -Math.PI / 2;
    desertFloor.position.y = -0.15;
    desertFloor.receiveShadow = true;
    group.add(desertFloor);

    // Grand expanded sandstone temple courtyard paving
    const courtyard = new THREE.Mesh(new THREE.CylinderGeometry(43.5, 44.5, 0.16, 40), floorMat);
    courtyard.position.y = -0.08;
    courtyard.receiveShadow = true;
    group.add(courtyard);

    // Central ceremonial stone avenue leading from spawn to portal
    const runnerTex = texLib.createCeremonialRunnerTexture();
    const runnerMat = new THREE.MeshStandardMaterial({ map: runnerTex, color: 0xffffff, roughness: 0.8 });
    const path = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.04, 52), runnerMat);
    path.position.set(0, 0.015, -0.5);
    path.receiveShadow = true;
    group.add(path);

    // Massive carved colonnade columns lining the central temple avenue
    const colPositions = [
      [-16.5, 16.5], [-16.5, 5.5], [-16.5, -5.5], [-16.5, -16.5],
      [16.5, 16.5], [16.5, 5.5], [16.5, -5.5], [16.5, -16.5],
    ];
    colPositions.forEach(([cx, cz]) => {
      group.add(buildEgyptColumn(cx, cz, 8.4, primaryStoneMat, bandMat, shadowTex));
      colliders.push({ x: cx, z: cz, radius: 1.15 });
    });

    // Overhead architrave beams linking columns
    [-16.5, 16.5].forEach((bx) => {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.05, 36.2), primaryStoneMat);
      beam.position.set(bx, 10.55, 0);
      beam.castShadow = true;
      group.add(beam);
    });

    // Towering obelisks framing the portal vista
    [-12.5, 12.5].forEach((ox) => {
      const obelisk = new THREE.Group();
      obelisk.position.set(ox, 0, -24.5);
      addShadowDisc(obelisk, shadowTex, 2.0, 0.02);
      const obBase = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.2, 2.3), primaryStoneMat);
      obBase.position.y = 0.6;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.92, 12.8, 4), primaryStoneMat);
      shaft.rotation.y = Math.PI / 4;
      shaft.position.y = 7.6;
      shaft.castShadow = true;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.55, 4), goldMat);
      tip.rotation.y = Math.PI / 4;
      tip.position.y = 14.75;
      obelisk.add(obBase, shaft, tip);
      group.add(obelisk);
      colliders.push({ x: ox, z: -24.5, radius: 1.35 });
    });

    // Outer exploration sanctuaries / sandstone shrine alcoves shielding the 3 hidden relics
    // Relics are at (-32.0, 10.5), (31.8, -11.5), (11.5, -33.5) — screens sit ~5.2m inward!
    const egyptScreens: [number, number, number][] = [
      [-26.6, 10.8, Math.PI / 2],
      [26.5, -10.8, Math.PI / 2],
      [11.2, -28.6, 0],
    ];
    egyptScreens.forEach(([sx, sz, rotY]) => {
      const alcove = new THREE.Group();
      alcove.position.set(sx, 0, sz);
      alcove.rotation.y = rotY;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.6, 0.85), primaryStoneMat);
      wall.position.y = 1.8;
      wall.castShadow = true;
      wall.receiveShadow = true;
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.38, 1.15), bandMat);
      cornice.position.y = 3.75;
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 4.1, 1.05), primaryStoneMat);
      pL.position.set(-3.3, 2.05, 0);
      const pR = pL.clone();
      pR.position.x = 3.3;
      alcove.add(wall, cornice, pL, pR);
      group.add(alcove);
      colliders.push({ x: sx, z: sz, radius: 1.65 });
    });

    // Distant Great Pyramids on the desert horizon
    const pyrMat = new THREE.MeshStandardMaterial({ color: '#c4965b', roughness: 0.94 });
    [
      { x: -52, z: -92, s: 24 },
      { x: 38, z: -102, s: 30 },
      { x: 78, z: -68, s: 18 },
    ].forEach((p) => {
      const pyr = new THREE.Mesh(new THREE.ConeGeometry(p.s, p.s * 0.85, 4), pyrMat);
      pyr.rotation.y = Math.PI / 4;
      pyr.position.set(p.x, p.s * 0.42 - 0.15, p.z);
      group.add(pyr);
    });

    // Flickering braziers along the grand avenue
    [
      [-4.2, -19.5, true],
      [4.2, -19.5, true],
      [-4.4, 15.5, false],
      [4.4, 15.5, false],
      [-4.4, 0.0, false],
      [4.4, 0.0, false],
    ].forEach(([bx, bz, hasLight], i) => {
      const { group: b, flicker } = buildBrazier(bx as number, bz as number, metalMat, primaryStoneMat, '#ff9d2e', shadowTex, hasLight as boolean, i * 1.4);
      group.add(b);
      colliders.push({ x: bx as number, z: bz as number, radius: 0.65 });
      if (flicker) flickerLights.push(flicker);
    });

    // Outer oasis date palms framing the outer exploration rings
    [
      [-28.5, 22.0, 1.15],
      [28.5, 21.0, 1.05],
      [-34.5, -6.5, 1.18],
      [34.5, 6.0, 1.08],
      [-26.5, -26.5, 1.02],
      [26.5, -26.0, 1.1],
      [-36.5, 17.5, 0.96],
      [36.5, -18.5, 1.04],
      [2.5, -36.5, 1.06],
    ].forEach(([px, pz, sc]) => {
      group.add(buildPalmTree(px, pz, woodMat, shadowTex, sc));
      colliders.push({ x: px, z: pz, radius: 0.72 });
    });

    // Carved guardian jackal/sphinx pedestals flanking the portal
    [-5.2, 5.2].forEach((sx) => {
      const sp = new THREE.Group();
      sp.position.set(sx, 0, -21.2);
      addShadowDisc(sp, shadowTex, 1.2, 0.02);
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.75, 2.1), primaryStoneMat);
      base.position.y = 0.375;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 1.3), primaryStoneMat);
      body.position.set(0, 1.05, 0);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), primaryStoneMat);
      head.position.set(0, 1.5, 0.4);
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.15, 0.58), goldMat);
      collar.position.set(0, 1.28, 0.4);
      sp.add(base, body, head, collar);
      group.add(sp);
      colliders.push({ x: sx, z: -21.2, radius: 1.0 });
    });

    // Low sandstone courtyard border walls around outer edge
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2 + 0.19;
      if (Math.abs(Math.sin(angle)) < 0.22 && Math.cos(angle) > 0) continue;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.05, 0.75), primaryStoneMat);
      seg.position.set(Math.sin(angle) * 43.0, 0.52, Math.cos(angle) * 43.0);
      seg.rotation.y = angle;
      group.add(seg);
    }

    // Clay amphora clusters beside columns & outer sanctuaries
    group.add(buildAmphoraCluster(-14.2, 8.2, '#b97b4c', shadowTex));
    group.add(buildAmphoraCluster(14.2, -8.2, '#a86c42', shadowTex));
    group.add(buildAmphoraCluster(-28.8, 13.5, '#c48352', shadowTex));
    group.add(buildAmphoraCluster(28.8, -14.2, '#b37446', shadowTex));

    // Distant Nile shimmer strip on the eastern desert horizon
    const nile = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 240),
      new THREE.MeshStandardMaterial({ color: '#3b83a8', roughness: 0.25, metalness: 0.35 }),
    );
    nile.rotation.x = -Math.PI / 2;
    nile.position.set(92, -0.05, -25);
    group.add(nile);

    // Circling desert falcons overhead
    wildlifeBirds.push(
      buildBird('#4a3520', -6, -8, 22.0, 14.5, 0.34, 0.0),
      buildBird('#593f24', 6, -12, 26.0, 16.2, 0.29, 1.9),
      buildBird('#3d2b18', 0, -2, 30.0, 17.5, 0.25, 4.1),
    );
    wildlifeBirds.forEach((b) => group.add(b.group));

    // Strolling temple acolytes across the grand courtyard
    ambientWalkers.push(
      buildAmbientWalker('#eee2ca', '#d97706', '#b87f52', '#1f4e63', 0, -2, 21.5, 0.09, 0.5),
      buildAmbientWalker('#e5d4b3', '#0e7490', '#ad7449', '#263f4c', 0, -2, 23.0, -0.08, 3.7),
    );
    ambientWalkers.forEach((w) => group.add(w.group));
  } else if (era.id === 'greece') {
    const marbleSet = texLib.createStoneSet({ baseColor: '#ebe6dc', altColor: '#dbd4c6', mortarColor: '#b3aa9a', rows: 6, cols: 4, repeatX: 11, repeatY: 11, seed: 21, roughBase: 145 });
    const floorMat = new THREE.MeshStandardMaterial({
      map: marbleSet.map,
      bumpMap: marbleSet.bumpMap,
      bumpScale: 0.025,
      roughnessMap: marbleSet.roughnessMap,
      color: 0xffffff,
      roughness: 0.62,
    });
    primaryStoneMat = new THREE.MeshStandardMaterial({
      map: marbleSet.map,
      bumpMap: marbleSet.bumpMap,
      bumpScale: 0.02,
      roughnessMap: marbleSet.roughnessMap,
      color: 0xffffff,
      roughness: 0.52,
    });

    // Mediterranean hillside terrain & distant sea plane
    const hill = new THREE.Mesh(
      new THREE.CircleGeometry(165, 36),
      new THREE.MeshStandardMaterial({ color: '#a8a082', roughness: 0.94 }),
    );
    hill.rotation.x = -Math.PI / 2;
    hill.position.y = -0.35;
    group.add(hill);

    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(43.5, 44.5, 0.25, 40), floorMat);
    plaza.position.y = -0.125;
    plaza.receiveShadow = true;
    group.add(plaza);

    // Concentric Agora marble inlay rings
    const inlay = new THREE.Mesh(
      new THREE.RingGeometry(6.8, 7.8, 36),
      new THREE.MeshStandardMaterial({ color: '#396f99', roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -1 }),
    );
    inlay.rotation.x = -Math.PI / 2;
    inlay.position.y = 0.02;
    group.add(inlay);

    // Grand Doric Parthenon colonnade & pediment behind the portal (leaves rear sanctuary open behind z=-30.5 for relic at -33.2)
    for (let i = -4; i <= 4; i++) {
      if (i === 0) continue;
      group.add(buildGreekColumn(i * 3.4, -30.5, 7.2, primaryStoneMat, shadowTex));
      colliders.push({ x: i * 3.4, z: -30.5, radius: 0.92 });
    }
    const entablature = new THREE.Mesh(new THREE.BoxGeometry(30.5, 1.0, 2.4), primaryStoneMat);
    entablature.position.set(0, 8.6, -30.5);
    group.add(entablature);

    const pedShape = new THREE.Shape();
    pedShape.moveTo(-15.4, 0);
    pedShape.lineTo(15.4, 0);
    pedShape.lineTo(0, 3.6);
    pedShape.closePath();
    const pediment = new THREE.Mesh(new THREE.ExtrudeGeometry(pedShape, { depth: 2.2, bevelEnabled: false }), primaryStoneMat);
    pediment.position.set(0, 9.05, -31.6);
    group.add(pediment);

    // Side stoa colonnades along the expanded Agora
    [-17.2, 17.2].forEach((cx) => {
      [-15.5, -5.0, 5.5, 16.0].forEach((cz) => {
        group.add(buildGreekColumn(cx, cz, 6.4, primaryStoneMat, shadowTex));
        colliders.push({ x: cx, z: cz, radius: 0.9 });
      });
    });

    // Outer marble sanctuary screen walls concealing the side relics at (-31.5, 9.5) and (32.0, -7.5)
    [
      [-26.2, 9.6, Math.PI / 2],
      [26.6, -7.4, Math.PI / 2],
    ].forEach(([sx, sz, rotY]) => {
      const stoaWall = new THREE.Group();
      stoaWall.position.set(sx, 0, sz);
      stoaWall.rotation.y = rotY;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.4, 0.72), primaryStoneMat);
      wall.position.y = 1.7;
      wall.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.35, 0.98), primaryStoneMat);
      cap.position.y = 3.55;
      stoaWall.add(wall, cap);
      group.add(stoaWall);
      colliders.push({ x: sx, z: sz, radius: 1.55 });
    });

    // Olive groves around the outer Agora exploration wings
    [
      [-28.5, -10.0],
      [28.5, 12.0],
      [-24.5, 22.0],
      [25.5, -21.0],
      [-35.0, 2.5],
      [35.5, -1.5],
      [-22.0, -28.0],
      [22.0, -28.0],
    ].forEach(([tx, tz]) => {
      group.add(buildOliveTree(tx, tz, woodMat, shadowTex));
      colliders.push({ x: tx, z: tz, radius: 0.95 });
    });

    // Bronze oil lamps
    [
      [-4.2, -19.5, true],
      [4.2, -19.5, true],
      [-4.2, 15.0, false],
      [4.2, 15.0, false],
    ].forEach(([bx, bz, hasLight], i) => {
      const { group: b, flicker } = buildBrazier(bx as number, bz as number, metalMat, primaryStoneMat, '#ffbe55', shadowTex, hasLight as boolean, i * 2.1);
      group.add(b);
      if (flicker) flickerLights.push(flicker);
    });

    // Mediterranean sea & bobbing sailboats beyond the acropolis hill
    const sea = new THREE.Mesh(
      new THREE.RingGeometry(64, 165, 40),
      new THREE.MeshStandardMaterial({ color: '#296e9c', roughness: 0.3, metalness: 0.2 }),
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -0.3;
    group.add(sea);

    const boat1 = buildSailboat(-82, -0.25, -36, 2.0, 0.0);
    const boat2 = buildSailboat(84, -0.25, -28, 1.8, 2.1);
    const boat3 = buildSailboat(26, -0.25, -88, 2.2, 4.0);
    bobbingBoats.push(boat1, boat2, boat3);
    bobbingBoats.forEach((b) => group.add(b.group));

    // Curved marble amphitheater seating arcs along both outer flanks
    [-1, 1].forEach((side) => {
      for (let tier = 0; tier < 3; tier++) {
        const arc = new THREE.Mesh(
          new THREE.CylinderGeometry(39.8 + tier * 1.45, 39.8 + tier * 1.45, 0.55, 20, 1, true, side > 0 ? 0.85 : -2.25, 1.4),
          primaryStoneMat,
        );
        arc.position.y = 0.28 + tier * 0.55;
        group.add(arc);
      }
    });

    // Tall Mediterranean cypress trees framing outer sanctuaries
    [
      [-34.5, -18.5, 7.0],
      [34.5, -18.2, 6.6],
      [-36.5, 15.2, 7.2],
      [36.5, 14.8, 6.4],
      [-28.0, 6.2, 5.8],
      [28.0, -10.8, 5.8],
    ].forEach(([cx, cz, h]) => {
      group.add(buildCypressTree(cx, cz, woodMat, shadowTex, h));
    });

    // Decorated Greek amphorae clusters
    group.add(buildAmphoraCluster(-14.6, 5.2, '#b8623d', shadowTex));
    group.add(buildAmphoraCluster(14.6, -5.4, '#c46c45', shadowTex));
    group.add(buildAmphoraCluster(-29.2, 12.2, '#b8623d', shadowTex));
    group.add(buildAmphoraCluster(29.2, -5.0, '#c46c45', shadowTex));

    // Circling white seagulls overhead
    wildlifeBirds.push(
      buildBird('#f2f4f7', -4, -6, 22.5, 13.8, 0.36, 0.4),
      buildBird('#e6ebf0', 6, -12, 26.2, 15.2, 0.31, 2.5),
      buildBird('#f7f9fc', 0, -2, 31.0, 12.8, 0.39, 4.7),
    );
    wildlifeBirds.forEach((b) => group.add(b.group));

    // Strolling Athenian philosophers & citizens
    ambientWalkers.push(
      buildAmbientWalker('#f4efe4', '#2563eb', '#d4a37d', '#d8a641', 0, -2, 22.0, 0.09, 0.9),
      buildAmbientWalker('#ebe5d8', '#0284c7', '#cca07a', '#6b472a', 0, -2, 23.5, -0.08, 4.0),
    );
    ambientWalkers.forEach((w) => group.add(w.group));
  } else if (era.id === 'middle_ages') {
    const castleSet = texLib.createStoneSet({ baseColor: '#575866', altColor: '#454654', mortarColor: '#262730', rows: 6, cols: 4, repeatX: 11, repeatY: 11, seed: 31, roughBase: 215 });
    primaryStoneMat = new THREE.MeshStandardMaterial({
      map: castleSet.map,
      bumpMap: castleSet.bumpMap,
      bumpScale: 0.055,
      roughnessMap: castleSet.roughnessMap,
      color: 0xffffff,
      roughness: 0.88,
    });
    const glassTex = texLib.createStainedGlassTexture();

    // Expanded Gothic flagstone cathedral & cloister floor
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(39.5, 39.5, 0.2, 36), primaryStoneMat);
    floor.position.y = -0.1;
    floor.receiveShadow = true;
    group.add(floor);

    // Royal crimson wool runner rug leading from spawn to Time Portal
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.03, 46),
      new THREE.MeshStandardMaterial({ color: '#6b1d24', roughness: 0.95 }),
    );
    rug.position.set(0, 0.015, -0.5);
    rug.receiveShadow = true;
    group.add(rug);

    // Grand Gothic hall stone perimeter walls
    const wallRing = new THREE.Mesh(
      new THREE.CylinderGeometry(38.5, 38.5, 16.5, 24, 1, true),
      new THREE.MeshStandardMaterial({
        map: castleSet.map,
        bumpMap: castleSet.bumpMap,
        bumpScale: 0.05,
        color: 0xffffff,
        roughness: 0.92,
        side: THREE.BackSide,
      }),
    );
    wallRing.position.y = 8.1;
    group.add(wallRing);

    // Towering stained-glass rose window glowing high behind the portal
    const roseWin = new THREE.Mesh(
      new THREE.CircleGeometry(4.8, 28),
      new THREE.MeshBasicMaterial({ map: glassTex }),
    );
    roseWin.position.set(0, 11.4, -36.8);
    group.add(roseWin);

    // Soft colored light shaft from stained glass
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#6b85ff',
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const lightShaft = new THREE.Mesh(new THREE.ConeGeometry(6.2, 22, 14, 1, true), beamMat);
    lightShaft.position.set(0, 5.6, -26.5);
    lightShaft.rotation.x = 0.62;
    group.add(lightShaft);

    // Gothic nave columns & crimson/gold banners
    const bannerMatRed = new THREE.MeshStandardMaterial({ color: '#8f2525', roughness: 0.88, side: THREE.DoubleSide });
    const bannerMatBlue = new THREE.MeshStandardMaterial({ color: '#274375', roughness: 0.88, side: THREE.DoubleSide });
    [-15.2, 15.2].forEach((cx, sideIdx) => {
      [-16.0, -5.2, 5.6, 16.2].forEach((cz, idx) => {
        const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 14.5, 10), primaryStoneMat);
        pil.position.set(cx, 7.25, cz);
        pil.castShadow = true;
        group.add(pil);
        colliders.push({ x: cx, z: cz, radius: 1.0 });

        const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 3.8), (idx + sideIdx) % 2 === 0 ? bannerMatRed : bannerMatBlue);
        banner.position.set(cx + (cx < 0 ? 0.88 : -0.88), 6.5, cz);
        banner.rotation.y = cx < 0 ? Math.PI / 2 : -Math.PI / 2;
        group.add(banner);
      });
    });

    // Side chapel stone partition walls creating hidden monastery alcoves for the 3 relics
    // Relics at (-28.5, 8.5), (28.2, -12.0), (-9.5, -30.5)
    [
      [-23.2, 8.6, Math.PI / 2],
      [23.0, -11.4, Math.PI / 2],
      [-9.4, -25.8, 0],
    ].forEach(([sx, sz, rotY]) => {
      const partition = new THREE.Group();
      partition.position.set(sx, 0, sz);
      partition.rotation.y = rotY;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(6.4, 4.0, 0.85), primaryStoneMat);
      wall.position.y = 2.0;
      wall.castShadow = true;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.35, 1.05), primaryStoneMat);
      trim.position.y = 4.15;
      partition.add(wall, trim);
      group.add(partition);
      colliders.push({ x: sx, z: sz, radius: 1.65 });
    });

    // Warm wooden scriptorium tables in the outer wings
    [-19.5, 19.5].forEach((tx) => {
      const table = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 5.2), woodMat);
      table.position.set(tx, 1.0, -3.5);
      const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.0, 0.2), woodMat);
      leg1.position.set(tx, 0.5, -5.6);
      const leg2 = leg1.clone();
      leg2.position.z = -1.4;
      group.add(table, leg1, leg2);
      colliders.push({ x: tx, z: -3.5, radius: 1.1 });
    });

    // Crackling torches in iron braziers (warm/cool contrast vs moonlight)
    [
      [-4.2, -18.0, true],
      [4.2, -18.0, true],
      [-9.5, 12.0, true],
      [9.5, 12.0, true],
      [-21.5, -6.0, false],
      [21.5, 6.0, false],
    ].forEach(([bx, bz, hasLight], i) => {
      const { group: b, flicker } = buildBrazier(bx as number, bz as number, metalMat, primaryStoneMat, '#ff8e2b', shadowTex, hasLight as boolean, i * 1.7);
      group.add(b);
      if (flicker) flickerLights.push(flicker);
    });

    // Overhead Gothic vault ribs spanning the expanded nave
    [-16.0, -5.2, 5.6, 16.2].forEach((az) => {
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(15.2, 0.45, 8, 28, Math.PI),
        primaryStoneMat,
      );
      arch.position.set(0, 8.8, az);
      group.add(arch);
    });

    // Three wrought-iron hanging chandeliers down the grand hall
    [-9.5, 2.0, 13.0].forEach((cz, idx) => {
      const chan = new THREE.Group();
      chan.position.set(0, 8.6, cz);
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 5.5, 6), metalMat);
      chain.position.y = 2.75;
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.09, 8, 22), metalMat);
      wheel.rotation.x = Math.PI / 2;
      chan.add(chain, wheel);
      for (let c = 0; c < 6; c++) {
        const a = (c / 6) * Math.PI * 2;
        const candle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.055, 0.3, 6),
          new THREE.MeshStandardMaterial({ color: '#f0e2c2', roughness: 0.7 }),
        );
        candle.position.set(Math.cos(a) * 1.75, 0.15, Math.sin(a) * 1.75);
        const flame = new THREE.Mesh(
          new THREE.ConeGeometry(0.06, 0.2, 6),
          new THREE.MeshBasicMaterial({ color: '#ffbb4a' }),
        );
        flame.position.set(Math.cos(a) * 1.75, 0.38, Math.sin(a) * 1.75);
        chan.add(candle, flame);
      }
      const cLight = new THREE.PointLight('#ff9d3b', 5.2, 22, 1.5);
      cLight.position.y = 0.2;
      chan.add(cLight);
      group.add(chan);
      flickerLights.push({
        light: cLight,
        flameMesh: wheel,
        baseIntensity: 5.2,
        baseScale: 1,
        phase: idx * 2.2,
      });
    });

    // Side stone hearth fireplace with glowing embers in the west wing
    const hearth = new THREE.Group();
    hearth.position.set(-34.2, 0, 2.0);
    hearth.rotation.y = Math.PI / 2;
    const hFrame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.6, 1.3), primaryStoneMat);
    hFrame.position.y = 1.8;
    const hOpening = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.6, 0.75),
      new THREE.MeshStandardMaterial({ color: '#1a110e', emissive: '#a83c18', emissiveIntensity: 0.85, roughness: 0.9 }),
    );
    hOpening.position.set(0, 0.85, 0.42);
    hearth.add(hFrame, hOpening);
    group.add(hearth);

    // Stacked leather-bound books on scriptorium tables
    const bookColorsMa = ['#6e1f1c', '#253b59', '#3f5732', '#593e24'];
    [-19.5, 19.5].forEach((tx, side) => {
      for (let b = 0; b < 5; b++) {
        const bk = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, 0.14, 0.32),
          new THREE.MeshStandardMaterial({ color: bookColorsMa[(b + side) % 4], roughness: 0.8 }),
        );
        bk.position.set(tx + (b % 2 === 0 ? -0.15 : 0.15), 1.14 + Math.floor(b / 2) * 0.14, -3.5 + (b - 2) * 0.75);
        bk.rotation.y = (b - 2) * 0.18;
        group.add(bk);
      }
    });

    // Iron weapon rack near the knight's wing
    const wRack = new THREE.Group();
    wRack.position.set(-19.6, 0, 14.5);
    wRack.rotation.y = 0.8;
    const wrBase = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.25, 0.48), woodMat);
    wrBase.position.y = 0.125;
    wRack.add(wrBase);
    [-0.55, 0, 0.55].forEach((sx) => {
      const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.8, 6), woodMat);
      spear.position.set(sx, 1.5, 0);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 5), metalMat);
      tip.position.set(sx, 3.0, 0);
      wRack.add(spear, tip);
    });
    group.add(wRack);

    // Distant castle battlements silhouette behind the rose window
    const battlementMat = new THREE.MeshStandardMaterial({ color: '#212233', roughness: 0.95 });
    for (let i = -4; i <= 4; i++) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(5.5, 8 + (Math.abs(i) % 2) * 4.5, 2.4), battlementMat);
      tower.position.set(i * 8.5, 4.0, -48.5);
      group.add(tower);
    }

    // Patrolling castle guards & wandering monks
    ambientWalkers.push(
      buildAmbientWalker('#475569', '#991b1b', '#dfb697', '#334155', 0, -1, 19.5, 0.09, 0.4),
      buildAmbientWalker('#3f2e22', '#b45309', '#d9ad8e', '#291d14', 0, -1, 21.0, -0.075, 3.5),
    );
    ambientWalkers.forEach((w) => group.add(w.group));
  } else if (
    era.id === 'rome' ||
    era.id === 'islamic_golden_age' ||
    era.id === 'feudal_japan' ||
    era.id === 'imperial_china' ||
    era.id === 'industrial_revolution'
  ) {
    primaryStoneMat = buildNewEraScene(
      era,
      texLib,
      group,
      colliders,
      flickerLights,
      rotatingProps,
      wildlifeBirds,
      ambientWalkers,
      lanternSways,
      steamPuffs,
      goldMat,
      metalMat,
      woodMat,
      shadowTex,
      buildBrazier,
      buildBird,
      buildCypressTree,
    );
  } else if (era.id === 'renaissance') {
    // ========== RENAISSANCE WORKSHOP & VILLA COURTYARD (FLORENCE) ==========
    const terraSet = texLib.createStoneSet({ baseColor: '#a86042', altColor: '#915035', mortarColor: '#693c2a', rows: 6, cols: 6, repeatX: 11, repeatY: 11, seed: 41, roughBase: 175 });
    const plasterSet = texLib.createStoneSet({ baseColor: '#e6d7be', altColor: '#d9c6a7', mortarColor: '#bfa989', rows: 4, cols: 3, repeatX: 9, repeatY: 2, seed: 42, roughBase: 220 });
    primaryStoneMat = new THREE.MeshStandardMaterial({
      map: plasterSet.map,
      bumpMap: plasterSet.bumpMap,
      bumpScale: 0.025,
      roughnessMap: plasterSet.roughnessMap,
      color: 0xffffff,
      roughness: 0.88,
    });

    // Expanded terracotta Florentine workshop & villa courtyard floor
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(39.5, 39.5, 0.2, 36),
      new THREE.MeshStandardMaterial({
        map: terraSet.map,
        bumpMap: terraSet.bumpMap,
        bumpScale: 0.03,
        roughnessMap: terraSet.roughnessMap,
        color: 0xffffff,
        roughness: 0.72,
      }),
    );
    floor.position.y = -0.1;
    floor.receiveShadow = true;
    group.add(floor);

    // Warm cream plastered Florentine half-height villa courtyard walls (open sunlit clerestory reveals Tuscan hills & sky)
    const wallRing = new THREE.Mesh(
      new THREE.CylinderGeometry(38.5, 38.5, 6.2, 24, 1, true),
      new THREE.MeshStandardMaterial({
        map: plasterSet.map,
        bumpMap: plasterSet.bumpMap,
        bumpScale: 0.025,
        color: 0xffffff,
        roughness: 0.88,
        side: THREE.BackSide,
      }),
    );
    wallRing.position.y = 3.1;
    group.add(wallRing);

    // Exposed Tuscan dark oak pergola beams over the central workshop hall
    for (let z = -16; z <= 16; z += 8) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(33, 0.72, 0.72), woodMat);
      beam.position.set(0, 10.6, z);
      group.add(beam);
    }

    // Plastered Florentine colonnade columns framing the central studio
    [-15.2, 15.2].forEach((cx) => {
      [-15.0, -5.0, 5.0, 15.0].forEach((cz) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 10.5, 10), primaryStoneMat);
        p.position.set(cx, 5.25, cz);
        group.add(p);
        colliders.push({ x: cx, z: cz, radius: 0.82 });
      });
    });

    // Outer villa studio partitions & garden loggia screens shielding the 3 hidden relics
    // Relics at (-28.0, 10.2), (28.4, -10.5), (10.2, -30.2)
    [
      [-22.8, 10.2, Math.PI / 2],
      [23.2, -10.0, Math.PI / 2],
      [9.8, -25.4, 0],
    ].forEach(([sx, sz, rotY]) => {
      const screen = new THREE.Group();
      screen.position.set(sx, 0, sz);
      screen.rotation.y = rotY;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(6.2, 3.6, 0.72), primaryStoneMat);
      wall.position.y = 1.8;
      wall.castShadow = true;
      const timber = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.36, 0.92), woodMat);
      timber.position.y = 3.72;
      screen.add(wall, timber);
      group.add(screen);
      colliders.push({ x: sx, z: sz, radius: 1.55 });
    });

    // Large spinning brass terrestrial/armillary globe positioned cleanly in the east workshop bay
    const globeStand = new THREE.Group();
    globeStand.position.set(11.8, 0, 3.6);
    addShadowDisc(globeStand, shadowTex, 1.5, 0.02);
    const gBase = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 0.95, 10), woodMat);
    gBase.position.y = 0.475;
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.82, 20, 16),
      new THREE.MeshStandardMaterial({ color: '#3b6d8f', roughness: 0.42, metalness: 0.25 }),
    );
    sphere.position.y = 1.8;
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.055, 8, 28), goldMat);
    ring1.position.y = 1.8;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.055, 8, 28), goldMat);
    ring2.position.y = 1.8;
    ring2.rotation.y = Math.PI / 2;
    globeStand.add(gBase, sphere, ring1, ring2);
    group.add(globeStand);
    colliders.push({ x: 11.8, z: 3.6, radius: 1.05 });
    rotatingProps.push({ mesh: sphere, speed: 0.28, axis: 'y' });
    rotatingProps.push({ mesh: ring1, speed: 0.22, axis: 'y' });

    // Workshop bookshelves in outer studio bays
    const bookColors = ['#8c2d25', '#2a5178', '#3c6e47', '#b37a32'];
    [-19.5, 19.5].forEach((bx) => {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.2, 4.6, 5.8), woodMat);
      shelf.position.set(bx, 2.3, -3.5);
      group.add(shelf);
      colliders.push({ x: bx, z: -3.5, radius: 1.15 });
      for (let i = 0; i < 8; i++) {
        const bk = new THREE.Mesh(
          new THREE.BoxGeometry(0.5, 0.62, 0.36),
          new THREE.MeshStandardMaterial({ color: bookColors[i % bookColors.length], roughness: 0.78 }),
        );
        bk.position.set(bx + (bx < 0 ? 0.56 : -0.56), 1.4 + Math.floor(i / 4) * 1.15, -5.2 + (i % 4) * 0.95);
        group.add(bk);
      }
    });

    // Warm workshop candelabra
    [
      [-4.2, -17.5, true],
      [4.2, -17.5, true],
      [-4.2, 14.0, false],
      [4.2, 14.0, false],
    ].forEach(([bx, bz, hasLight], i) => {
      const { group: b, flicker } = buildBrazier(bx as number, bz as number, goldMat, woodMat, '#ffbf5e', shadowTex, hasLight as boolean, i * 1.5);
      group.add(b);
      if (flicker) flickerLights.push(flicker);
    });

    // Enriched Renaissance scenery: Tuscan rolling hills, cypress garden alleys, drafting table, wooden crane, urns, astrolabe
    const hillMat = new THREE.MeshStandardMaterial({ color: '#5f7d47', roughness: 0.94 });
    [
      [-54, -62, 28],
      [54, -64, 30],
      [0, -86, 38],
      [-68, 28, 24],
      [68, 26, 24],
    ].forEach(([hx, hz, hs]) => {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(hs, 14, 10), hillMat);
      hill.scale.set(1.5, 0.42, 1.1);
      hill.position.set(hx, -0.5, hz);
      group.add(hill);
    });
    [
      [-32.5, -18, 6.8],
      [32.5, -18, 6.4],
      [-33.5, 20, 6.6],
      [33.5, 19, 6.2],
      [-21.5, -28, 6.2],
      [21.5, -28, 6.0],
    ].forEach(([cx, cz, h]) => {
      group.add(buildCypressTree(cx, cz, woodMat, shadowTex, h));
    });

    // Extra drafting table with blueprints
    const draftTable = new THREE.Group();
    draftTable.position.set(11.6, 0, -13.5);
    draftTable.rotation.y = -0.35;
    const dtTop = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 1.35), woodMat);
    dtTop.position.y = 1.05;
    const dtPaper = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 1.05),
      new THREE.MeshStandardMaterial({ color: '#dfd2b5', roughness: 0.9 }),
    );
    dtPaper.rotation.x = -Math.PI / 2;
    dtPaper.position.y = 1.13;
    const dtLegL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.0, 1.0), woodMat);
    dtLegL.position.set(-0.85, 0.5, 0);
    const dtLegR = dtLegL.clone();
    dtLegR.position.x = 0.85;
    draftTable.add(dtTop, dtPaper, dtLegL, dtLegR);
    group.add(draftTable);
    colliders.push({ x: 11.6, z: -13.5, radius: 1.15 });

    // Wooden pulley crane invention model
    const crane = new THREE.Group();
    crane.position.set(-11.6, 0, -13.5);
    const cBase = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.25, 1.35), woodMat);
    cBase.position.y = 0.125;
    const cMast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 3.4, 8), woodMat);
    cMast.position.y = 1.8;
    const cArm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.16), woodMat);
    cArm.position.set(0.7, 3.1, 0);
    cArm.rotation.z = 0.26;
    const cWheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 16), metalMat);
    cWheel.position.set(0.3, 2.1, 0.2);
    crane.add(cBase, cMast, cArm, cWheel);
    group.add(crane);
    colliders.push({ x: -11.6, z: -13.5, radius: 0.9 });
    rotatingProps.push({ mesh: cWheel, speed: 0.45, axis: 'z' });

    // Terracotta urn clusters near columns & garden nooks
    group.add(buildAmphoraCluster(-13.4, 5.2, '#b85c38', shadowTex));
    group.add(buildAmphoraCluster(13.6, -5.0, '#c46c45', shadowTex));
    group.add(buildAmphoraCluster(-25.4, 13.0, '#b85c38', shadowTex));
    group.add(buildAmphoraCluster(25.6, -13.0, '#c46c45', shadowTex));

    // Hanging brass astrolabe spinning overhead
    const astrolabe = new THREE.Group();
    astrolabe.position.set(0, 7.6, -6.5);
    const aChain = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 3.4, 6), goldMat);
    aChain.position.y = 1.7;
    const aRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.055, 8, 24), goldMat);
    const aRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.045, 8, 20), metalMat);
    aRing2.rotation.x = Math.PI / 3;
    astrolabe.add(aChain, aRing1, aRing2);
    group.add(astrolabe);
    rotatingProps.push({ mesh: aRing1, speed: 0.24, axis: 'y' });
    rotatingProps.push({ mesh: aRing2, speed: -0.35, axis: 'x' });

    // Strolling Florentine apprentices
    ambientWalkers.push(
      buildAmbientWalker('#7f1d1d', '#d97706', '#dfb697', '#451a03', 0, -1, 19.5, 0.09, 1.1),
      buildAmbientWalker('#1e3a5f', '#eab308', '#d9ad8e', '#78350f', 0, -1, 20.8, -0.08, 4.2),
    );
    ambientWalkers.forEach((w) => group.add(w.group));
  } else if (era.id === 'first_temple' || era.id === 'second_temple') {
    primaryStoneMat = buildTempleEraArchitecture({
      era,
      group,
      texLib,
      shadowTex,
      goldMat,
      metalMat,
      woodMat,
      colliders,
      flickerLights,
      rotatingProps,
      ambientWalkers,
      isSoftwareGl,
    });
  } else {
    primaryStoneMat = buildExtraEraArchitecture({
      era,
      group,
      texLib,
      shadowTex,
      goldMat,
      metalMat,
      woodMat,
      colliders,
      flickerLights,
      rotatingProps,
      bobbingBoats,
      isSoftwareGl,
    });
  }

  // ========== TIME PORTAL ==========
  const { portal, hitMesh: portalHit, glowRing: portalGlow } = buildTimePortal(era, primaryStoneMat, goldMat, shadowTex);
  group.add(portal.group);
  colliders.push({ x: era.portalPosition.x, z: era.portalPosition.z, radius: 1.9 });
  interactables.push({
    id: 'portal',
    kind: 'portal',
    label: 'שער הזמן (נעול — פתרו את כל החידות)',
    hitMesh: portalHit,
    group: portal.group,
    position: new THREE.Vector3(era.portalPosition.x, 2.6, era.portalPosition.z),
    glowRing: portalGlow,
    baseEmissiveMeshes: [portal.ringInner],
  });

  // ========== NPCs ==========
  for (const npc of era.npcs) {
    const built = buildArticulatedNpc(npc, era.id, shadowTex, goldMat, woodMat, metalMat);
    group.add(built.group);
    colliders.push({ x: npc.position.x, z: npc.position.z, radius: 0.78 });
    interactables.push({
      id: npc.id,
      kind: 'npc',
      label: npc.prompt,
      hitMesh: built.hitMesh,
      group: built.group,
      position: new THREE.Vector3(npc.position.x, 1.35, npc.position.z),
      glowRing: built.glowRing,
      baseEmissiveMeshes: built.accentMeshes,
      npcHead: built.headGroup,
      npcBody: built.bodyGroup,
      baseYaw: npc.rotationY,
    });
  }

  // ========== PUZZLE ARTIFACTS ==========
  for (const puzzle of era.puzzles) {
    const built = buildPuzzleArtifact(puzzle, era.id, shadowTex, primaryStoneMat, goldMat, woodMat, metalMat, paintingTex);
    group.add(built.group);
    colliders.push({ x: puzzle.position.x, z: puzzle.position.z, radius: 1.05 });
    if (built.spinner) {
      rotatingProps.push({ mesh: built.spinner, speed: 0.5, axis: 'y' });
    }
    interactables.push({
      id: puzzle.id,
      kind: 'puzzle',
      label: puzzle.prompt,
      hitMesh: built.hitMesh,
      group: built.group,
      position: new THREE.Vector3(puzzle.position.x, 1.45, puzzle.position.z),
      glowRing: built.glowRing,
      baseEmissiveMeshes: built.accentMeshes,
    });
  }

  // ========== COLLECTIBLE HIDDEN RELICS ==========
  for (const relic of era.relics) {
    const built = buildRelicArtifact(relic, shadowTex, goldMat);
    group.add(built.group);
    relicGroups.set(relic.id, built.group);
    interactables.push({
      id: relic.id,
      kind: 'relic',
      label: `אסוף שריד נסתר: ${relic.name}`,
      hitMesh: built.hitMesh,
      group: built.group,
      position: new THREE.Vector3(relic.position.x, 1.1, relic.position.z),
      glowRing: built.glowRing,
      baseEmissiveMeshes: built.accentMeshes,
      floatMesh: built.floatMesh,
    });
  }

  // ========== ARCHAEOLOGICAL PLAQUES, SECRET LEVER & TREASURE CHEST ==========
  const worldProps = ERA_WORLD_PROPS[era.id];
  for (const plaque of worldProps.plaques) {
    const built = buildArchaeologicalPlaque(
      plaque,
      shadowTex,
      primaryStoneMat,
      woodMat,
      era.theme.accentHex,
    );
    group.add(built.group);
    interactables.push(built.handle);
  }
  const builtLever = buildSecretLever(
    worldProps.lever,
    shadowTex,
    primaryStoneMat,
    metalMat,
    goldMat,
  );
  group.add(builtLever.group);
  interactables.push(builtLever.handle);

  const builtChest = buildSecretChest(worldProps.chest, shadowTex);
  group.add(builtChest.group);
  interactables.push(builtChest.handle);

  addWorldPropColliders(colliders, worldProps.plaques, worldProps.lever, worldProps.chest);

  // ========== ADDITIONAL ERA-SPECIFIC ARTICULATED WILDLIFE ==========
  const extraAnimals = buildEraWildlife(era.id, group, shadowTex);

  // ========== AMBIENT DUST / EMBER PARTICLES ==========
  const dustColor =
    era.id === 'egypt'
      ? '#ffe09c'
      : era.id === 'first_temple'
        ? '#fde68a'
        : era.id === 'second_temple'
          ? '#fef3c7'
          : era.id === 'greece'
            ? '#fff7d6'
            : era.id === 'rome'
              ? '#ffdcb0'
              : era.id === 'islamic_golden_age'
                ? '#7dd3fc'
                : era.id === 'middle_ages'
                  ? '#ff9f4a'
                  : era.id === 'feudal_japan'
                    ? '#fbcfe8'
                    : era.id === 'imperial_china'
                      ? '#fde047'
                      : era.id === 'industrial_revolution'
                        ? '#cbd5e1'
                        : era.id === 'maya_empire'
                          ? '#a7f3d0'
                          : era.id === 'viking_age'
                            ? '#e0f2fe'
                            : era.id === 'space_age'
                              ? '#93c5fd'
                              : '#ffdf9e';
  const softParticleTex = texLib.createSoftParticleTexture();
  const { points: dustPoints, velocities: dustVelocities } = createAmbientParticles(135, dustColor, 76, 11, softParticleTex);
  group.add(dustPoints);

  // ========== STARRY NIGHT SKY, MOON & NOCTURNAL FIREFLIES ==========
  const nightSky = createNightSkyAndFireflies(softParticleTex, era.arenaRadius);
  group.add(nightSky.group);

  // ========== DYNAMIC ERA WEATHER SYSTEM ==========
  const { updateWeather } = createWeatherSystem(era, group, softParticleTex);

  // ========== DYNAMIC TIME OF DAY (dawn / noon / dusk / night / auto) ==========
  const baseSunColor = new THREE.Color(era.theme.sunColor);
  const baseHemiSky = new THREE.Color(era.theme.hemiSky);
  const baseHemiGround = new THREE.Color(era.theme.hemiGround);
  const baseFogColor = new THREE.Color(era.theme.fogColor);
  const targetSunPos = new THREE.Vector3();
  const targetSunCol = new THREE.Color();
  const targetHemiSky = new THREE.Color();
  const targetHemiGround = new THREE.Color();
  const targetFogCol = new THREE.Color();
  const targetSkyTint = new THREE.Color();

  const whiteCol = new THREE.Color('#ffffff');
  const twilightSunCol = new THREE.Color('#ff9a52');
  const twilightFogCol = new THREE.Color('#c97c5d');
  const twilightHemiSky = new THREE.Color('#e8a382');
  const twilightTint = new THREE.Color('#ffaa75');

  const nightSunCol = new THREE.Color('#6f9eff');
  const nightFogCol = new THREE.Color('#0b1633');
  const nightHemiSky = new THREE.Color('#233a72');
  const nightHemiGround = new THREE.Color('#0f162a');
  const nightSkyTint = new THREE.Color('#0f275c');

  let solarPhase = 0.5;
  let timeInitialized = false;
  let duskLightBoost = 1.0;
  let smoothedNightFactor = 0;
  let smoothedTwilightFactor = 0;
  let nextCricketTime = 4.0;

  const applyTimeOfDay = (
    timeOfDay: TimeOfDay,
    dt: number,
    elapsed: number,
    fog: THREE.FogExp2 | null,
    onNightCricket?: () => void,
  ): { nightFactor: number; twilightFactor: number } => {
    const isFirstFrame = !timeInitialized;
    if (isFirstFrame) {
      timeInitialized = true;
      solarPhase = timeOfDay === 'auto' ? 0.35 : getFixedSolarPhase(timeOfDay);
    } else if (timeOfDay === 'auto') {
      // Smooth ~90-second full solar day-night cycle
      solarPhase = (solarPhase + dt / 90) % 1;
    } else {
      const targetPhase = getFixedSolarPhase(timeOfDay);
      let delta = targetPhase - solarPhase;
      if (delta > 0.5) delta -= 1;
      if (delta < -0.5) delta += 1;
      // Crisp convergence without sluggish double-damping
      if (Math.abs(delta) < 0.004) {
        solarPhase = targetPhase;
      } else {
        solarPhase = (solarPhase + delta * Math.min(1, 1 - Math.exp(-14 * dt)) + 1) % 1;
      }
    }

    const info = computeSolarPhaseInfo(solarPhase);
    const orbitAngle = (solarPhase - 0.25) * Math.PI * 2;
    const sunX = Math.cos(orbitAngle) * 30;
    const sunY = Math.max(8.5, Math.abs(Math.sin(orbitAngle)) * 28 + (info.nightFactor > 0.5 ? 12 : 4));
    const sunZ = info.nightFactor > 0.5 ? -16 : 12;
    targetSunPos.set(sunX, sunY, sunZ);

    // Blend base noon colors -> warm twilight -> crisp moonlit starry night
    targetSunCol
      .copy(baseSunColor)
      .lerp(twilightSunCol, info.twilightFactor * 0.72)
      .lerp(nightSunCol, info.nightFactor * 0.92);
    targetHemiSky
      .copy(baseHemiSky)
      .lerp(twilightHemiSky, info.twilightFactor * 0.55)
      .lerp(nightHemiSky, info.nightFactor * 0.9);
    targetHemiGround
      .copy(baseHemiGround)
      .lerp(nightHemiGround, Math.max(info.nightFactor * 0.9, info.twilightFactor * 0.35));
    targetFogCol
      .copy(baseFogColor)
      .lerp(twilightFogCol, info.twilightFactor * 0.52)
      .lerp(nightFogCol, info.nightFactor * 0.94);
    targetSkyTint
      .copy(whiteCol)
      .lerp(twilightTint, info.twilightFactor * 0.42)
      .lerp(nightSkyTint, info.nightFactor * 0.94);

    // Calibrated night lighting keeps architecture, NPCs, and hiding nooks readable while letting firelight pop
    const targetSunInt = era.theme.sunIntensity * (1 - info.nightFactor * 0.72 - info.twilightFactor * 0.16);
    const targetHemiInt = era.theme.hemiIntensity * (1 - info.nightFactor * 0.54 - info.twilightFactor * 0.12);

    const k = isFirstFrame ? 1 : 1 - Math.exp(-11 * dt);
    sun.position.lerp(targetSunPos, k);
    sun.color.lerp(targetSunCol, k);
    sun.intensity = THREE.MathUtils.lerp(sun.intensity, targetSunInt, k);
    hemi.color.lerp(targetHemiSky, k);
    hemi.groundColor.lerp(targetHemiGround, k);
    hemi.intensity = THREE.MathUtils.lerp(hemi.intensity, targetHemiInt, k);
    skyMat.color.lerp(targetSkyTint, k);
    if (fog) fog.color.lerp(targetFogCol, k);

    smoothedNightFactor = THREE.MathUtils.lerp(smoothedNightFactor, info.nightFactor, k);
    smoothedTwilightFactor = THREE.MathUtils.lerp(smoothedTwilightFactor, info.twilightFactor, k);

    duskLightBoost = THREE.MathUtils.lerp(duskLightBoost, info.lanternBoost, k);
    for (const fl of flickerLights) {
      if (fl.light.userData.origBase === undefined) {
        fl.light.userData.origBase = fl.baseIntensity;
      }
      fl.baseIntensity = (fl.light.userData.origBase as number) * duskLightBoost;
    }

    const effectiveStarOpacity =
      era.id === 'space_age' ? Math.max(0.88, info.starOpacity) : info.starOpacity;
    const effectiveFireflyOpacity = era.id === 'space_age' ? 0 : info.fireflyOpacity;
    nightSky.update(
      dt,
      elapsed,
      solarPhase,
      effectiveStarOpacity,
      effectiveFireflyOpacity,
      era.id === 'space_age' ? 0 : info.nightFactor,
      isFirstFrame,
    );

    if (info.nightFactor > 0.62 && onNightCricket && elapsed >= nextCricketTime) {
      onNightCricket();
      nextCricketTime = elapsed + 3.2 + Math.random() * 4.5;
    }

    return {
      nightFactor: smoothedNightFactor,
      twilightFactor: smoothedTwilightFactor,
    };
  };

  const updateWildlife = (dt: number, elapsed: number) => {
    for (const b of wildlifeBirds) {
      const angle = elapsed * b.speed + b.phase;
      const nx = b.centerX + Math.cos(angle) * b.radius;
      const nz = b.centerZ + Math.sin(angle) * b.radius;
      b.group.position.set(nx, b.altitude + Math.sin(elapsed * 1.4 + b.phase) * 0.45, nz);
      b.group.rotation.y = -angle;
      const flap = Math.sin(elapsed * 6.5 + b.phase * 2) * 0.42;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }
    for (const boat of bobbingBoats) {
      boat.group.position.y = boat.baseY + Math.sin(elapsed * 1.1 + boat.phase) * 0.14;
      boat.group.rotation.z = boat.baseRotZ + Math.sin(elapsed * 0.8 + boat.phase) * 0.045;
    }
    if (ambientWalkers.length > 0) {
      updateAmbientWalkers(ambientWalkers, elapsed);
    }
    if (extraAnimals.length > 0) {
      updateEraAnimals(extraAnimals, elapsed);
    }
    for (const l of lanternSways) {
      l.mesh.rotation.z = Math.sin(elapsed * 1.4 + l.phase) * l.amp;
      l.mesh.rotation.x = Math.cos(elapsed * 1.1 + l.phase) * (l.amp * 0.5);
    }
    for (const p of steamPuffs) {
      const cycle = ((elapsed * p.speed + p.phase) % 5.6) / 5.6;
      p.mesh.position.set(
        p.baseX + Math.sin(elapsed * 0.9 + p.phase) * 0.65 * cycle + cycle * 1.6,
        p.baseY + cycle * 7.2,
        p.baseZ + Math.cos(elapsed * 0.7 + p.phase) * 0.4 * cycle,
      );
      p.mesh.scale.setScalar(0.85 + cycle * 1.45);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - cycle) * 0.36;
    }

    // Smoothly damp lever handle & treasure chest lid animation
    const targetLeverAngle = builtLever.visual.activated ? 0.62 : -0.6;
    builtLever.visual.currentAngle = THREE.MathUtils.damp(
      builtLever.visual.currentAngle,
      targetLeverAngle,
      7.5,
      dt,
    );
    builtLever.visual.pivot.rotation.x = builtLever.visual.currentAngle;

    const targetLidAngle = builtChest.visual.opened ? -1.16 : 0;
    builtChest.visual.currentLidAngle = THREE.MathUtils.damp(
      builtChest.visual.currentLidAngle,
      targetLidAngle,
      6.5,
      dt,
    );
    builtChest.visual.lidPivot.rotation.x = builtChest.visual.currentLidAngle;
  };

  const syncWorldPropsState = (activatedLevers: string[], openedChests: string[]) => {
    const leverActive = activatedLevers.includes(worldProps.lever.id);
    const chestOpened = openedChests.includes(worldProps.chest.id);

    builtLever.visual.activated = leverActive;
    builtLever.visual.indicatorMat.color.set(leverActive ? '#34d399' : '#f59e0b');
    builtLever.visual.indicatorMat.emissive.set(leverActive ? '#10b981' : '#d97706');
    builtLever.visual.indicatorMat.emissiveIntensity = leverActive ? 1.25 : 0.7;
    builtLever.handle.label = leverActive
      ? `${worldProps.lever.title} (הופעל)`
      : worldProps.lever.prompt;

    builtChest.visual.unlocked = leverActive;
    builtChest.visual.opened = chestOpened;
    builtChest.visual.treasureGlow.visible = chestOpened;
    builtChest.visual.lockMat.color.set(leverActive ? '#f5c542' : '#6b7280');
    builtChest.visual.lockMat.emissive.set(leverActive ? '#d97706' : '#374151');
    builtChest.visual.lockMat.emissiveIntensity = leverActive ? 0.9 : 0.2;
    builtChest.handle.label = chestOpened
      ? `בחן אוצר שנפתח: ${worldProps.chest.title}`
      : leverActive
        ? `פתח תיבה סודית: ${worldProps.chest.title}`
        : `תיבה סודית נעולה: ${worldProps.chest.title}`;
  };

  const setCollectedRelics = (collectedIds: string[]) => {
    const set = new Set(collectedIds);
    relicGroups.forEach((grp, id) => {
      grp.visible = !set.has(id);
    });
  };

  const hideRelic = (relicId: string) => {
    const grp = relicGroups.get(relicId);
    if (grp) grp.visible = false;
  };

  const updatePortalState = (unlocked: boolean) => {
    portal.unlocked = unlocked;
    const discMat = portal.energyDisc.material as THREE.MeshBasicMaterial;
    const ringMat = portal.ringInner.material as THREE.MeshStandardMaterial;
    discMat.opacity = unlocked ? 0.62 : 0.12;
    ringMat.emissiveIntensity = unlocked ? 1.4 : 0.15;
    portal.glowLight.intensity = unlocked ? 12 : 1.5;

    const handle = interactables.find((h) => h.kind === 'portal');
    if (handle) {
      handle.label = unlocked
        ? era.id === 'space_age'
          ? 'לחץ כדי להשלים את המסע בזמן'
          : 'לחץ כדי להיכנס לשער הזמן לתקופה הבאה'
        : `שער הזמן נעול — פתרו את כל ${era.puzzles.length} החידות בתקופה זו`;
    }
  };

  const dispose = () => {
    group.traverse((obj) => {
      if (
        obj instanceof THREE.Mesh ||
        obj instanceof THREE.Points ||
        obj instanceof THREE.LineSegments ||
        obj instanceof THREE.InstancedMesh ||
        obj instanceof THREE.Sprite
      ) {
        if ('geometry' in obj && obj.geometry) {
          obj.geometry.dispose();
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          const maybeMap = (m as THREE.MeshStandardMaterial).map;
          if (maybeMap && maybeMap.userData?.disposable) {
            maybeMap.dispose();
          }
          m.dispose();
        });
      }
    });
    texLib.dispose();
  };

  return {
    group,
    interactables,
    colliders,
    flickerLights,
    portal,
    dustPoints,
    dustVelocities,
    rotatingProps,
    relicGroups,
    updatePortalState,
    updateWeather,
    updateWildlife,
    applyTimeOfDay,
    setCollectedRelics,
    syncWorldPropsState,
    hideRelic,
    dispose,
  };
}
