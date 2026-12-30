import * as THREE from 'three';
import type { EraDefinition, WorldCollider } from '../types/game';
import type { ProceduralTextureLibrary } from './textures';
import type { FlickerLightHandle } from './eraBuilders';
import { buildAmbientWalker, type AmbientWalker } from './newEraScenes';

export interface TempleEraSceneContext {
  era: EraDefinition;
  group: THREE.Group;
  texLib: ProceduralTextureLibrary;
  shadowTex: THREE.Texture;
  goldMat: THREE.MeshStandardMaterial;
  metalMat: THREE.MeshStandardMaterial;
  woodMat: THREE.MeshStandardMaterial;
  colliders: WorldCollider[];
  flickerLights: FlickerLightHandle[];
  rotatingProps: { mesh: THREE.Object3D; speed: number; axis: 'x' | 'y' | 'z' }[];
  ambientWalkers: AmbientWalker[];
  isSoftwareGl: boolean;
}

function addLocalShadow(
  parent: THREE.Object3D,
  shadowTex: THREE.Texture,
  radius: number,
  y = 0.02,
): void {
  const disc = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.44,
    }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = y;
  parent.add(disc);
}

function addTempleBrazier(
  group: THREE.Group,
  x: number,
  z: number,
  stoneMat: THREE.Material,
  bronzeMat: THREE.Material,
  shadowTex: THREE.Texture,
  flickerLights: FlickerLightHandle[],
  phase: number,
  withLight: boolean,
  isSoftwareGl: boolean,
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  addLocalShadow(g, shadowTex, 0.95);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.5, 0.52, 8), stoneMat);
  plinth.position.y = 0.26;
  plinth.castShadow = true;
  plinth.receiveShadow = true;

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.62, 10), bronzeMat);
  stem.position.y = 0.82;
  stem.castShadow = true;

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.26, 0.34, 12), bronzeMat);
  bowl.position.y = 1.28;
  bowl.castShadow = true;

  const coals = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.3, 0.12, 10),
    new THREE.MeshStandardMaterial({
      color: '#5c1d0c',
      emissive: '#d9480f',
      emissiveIntensity: 0.95,
      roughness: 0.85,
    }),
  );
  coals.position.y = 1.44;

  // Multi-layered organic teardrop flame
  const outerPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.18, 0.08),
    new THREE.Vector2(0.22, 0.22),
    new THREE.Vector2(0.14, 0.44),
    new THREE.Vector2(0.05, 0.6),
    new THREE.Vector2(0.0, 0.7),
  ];
  const flame = new THREE.Mesh(
    new THREE.LatheGeometry(outerPts, 10),
    new THREE.MeshBasicMaterial({ color: '#ff8c24', transparent: true, opacity: 0.88 }),
  );
  flame.position.y = 1.46;

  const corePts = outerPts.map((p) => new THREE.Vector2(p.x * 0.54, p.y * 0.68));
  const innerFlame = new THREE.Mesh(
    new THREE.LatheGeometry(corePts, 8),
    new THREE.MeshBasicMaterial({ color: '#fff2b2', transparent: true, opacity: 0.96 }),
  );
  innerFlame.position.y = 0.03;
  flame.add(innerFlame);

  g.add(plinth, stem, bowl, coals, flame);
  group.add(g);

  if (withLight) {
    const light = new THREE.PointLight('#ffb347', isSoftwareGl ? 6.0 : 8.2, 18, 1.55);
    light.position.set(x, 2.05, z);
    group.add(light);
    flickerLights.push({
      light,
      flameMesh: flame,
      baseIntensity: isSoftwareGl ? 6.0 : 8.2,
      baseScale: 1.0,
      phase,
    });
  }
}

function buildCedarTree(
  x: number,
  z: number,
  height: number,
  woodMat: THREE.Material,
  shadowTex: THREE.Texture,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  addLocalShadow(g, shadowTex, 2.3);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.42, height * 0.56, 8),
    woodMat,
  );
  trunk.position.y = height * 0.28;
  trunk.castShadow = true;
  g.add(trunk);

  const darkNeedle = new THREE.MeshStandardMaterial({ color: '#2b4d32', roughness: 0.9 });
  const lightNeedle = new THREE.MeshStandardMaterial({ color: '#3b6441', roughness: 0.88 });

  // Broad horizontal Lebanon-cedar foliage tiers
  const tiers: [number, number, number][] = [
    [height * 0.48, 2.55, 0.72],
    [height * 0.68, 2.05, 0.66],
    [height * 0.86, 1.42, 0.58],
    [height * 0.99, 0.86, 0.48],
  ];
  tiers.forEach(([ty, rad, th], idx) => {
    const layer = new THREE.Mesh(
      new THREE.CylinderGeometry(rad * 0.62, rad, th, 9),
      idx % 2 === 0 ? darkNeedle : lightNeedle,
    );
    layer.position.y = ty;
    layer.castShadow = true;
    layer.receiveShadow = true;
    g.add(layer);
  });

  return g;
}

function buildJerusalemOliveTree(
  x: number,
  z: number,
  woodMat: THREE.Material,
  shadowTex: THREE.Texture,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  addLocalShadow(g, shadowTex, 1.85);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.36, 2.3, 8), woodMat);
  trunk.position.y = 1.15;
  trunk.rotation.z = 0.08;
  trunk.castShadow = true;
  g.add(trunk);

  const silverGreen = new THREE.MeshStandardMaterial({ color: '#5f774d', roughness: 0.88 });
  const warmOlive = new THREE.MeshStandardMaterial({ color: '#718a5b', roughness: 0.86 });
  const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 0), silverGreen);
  c1.position.set(0.1, 2.85, 0);
  c1.scale.set(1.3, 0.74, 1.15);
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.92, 0), warmOlive);
  c2.position.set(-0.78, 2.55, 0.25);
  c2.scale.set(1.1, 0.65, 1.0);
  const c3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.84, 0), silverGreen);
  c3.position.set(0.82, 2.48, -0.22);
  c3.scale.set(1.05, 0.64, 1.0);
  g.add(c1, c2, c3);
  return g;
}

/**
 * Builds a monumental Seven-Branched Golden Menorah (מנורת שבעת הקנים)
 * with stepped hexagonal base, central shaft with decorative calyx knobs,
 * 3 concentric semicircular golden branch pairs (6 side branches + 1 center = 7),
 * oil cups, and 7 softly glowing flame tips.
 */
function buildGoldenMenorah(
  x: number,
  z: number,
  rotY: number,
  scale: number,
  stoneMat: THREE.Material,
  goldMat: THREE.Material,
  shadowTex: THREE.Texture,
  flickerLights: FlickerLightHandle[],
  withLight: boolean,
  isSoftwareGl: boolean,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  g.scale.setScalar(scale);
  addLocalShadow(g, shadowTex, 1.85);

  // Carved Jerusalem limestone plinth under the Menorah
  const plinth1 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.34, 2.2), stoneMat);
  plinth1.position.y = 0.17;
  plinth1.castShadow = true;
  plinth1.receiveShadow = true;
  const plinth2 = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.28, 1.7), stoneMat);
  plinth2.position.y = 0.48;
  plinth2.castShadow = true;
  plinth2.receiveShadow = true;
  g.add(plinth1, plinth2);

  // Stepped hexagonal golden Menorah base
  const mBase1 = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.84, 0.22, 6), goldMat);
  mBase1.position.y = 0.73;
  mBase1.castShadow = true;
  const mBase2 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 0.24, 6), goldMat);
  mBase2.position.y = 0.96;
  mBase2.castShadow = true;
  g.add(mBase1, mBase2);

  // Central golden stem & decorative calyx spheres
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.12, 2.58, 12), goldMat);
  stem.position.y = 2.34;
  stem.castShadow = true;
  g.add(stem);

  [1.42, 1.98, 2.54, 3.12].forEach((ky) => {
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), goldMat);
    knob.scale.set(1.1, 0.78, 1.1);
    knob.position.y = ky;
    g.add(knob);
  });

  // 3 concentric U-shaped semicircular branch arcs (giving 6 side arms + 1 center = 7 lamps)
  const branchSpecs = [
    { radius: 0.44, centerY: 3.16 },
    { radius: 0.82, centerY: 2.78 },
    { radius: 1.2, centerY: 2.4 },
  ];
  const flameTopY = 3.68;
  const lampXs: number[] = [0];

  branchSpecs.forEach(({ radius, centerY }) => {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.062, 10, 26, Math.PI),
      goldMat,
    );
    arc.rotation.z = Math.PI;
    arc.position.y = centerY;
    arc.castShadow = true;
    g.add(arc);

    // Vertical risers from arc ends up to unified flame plane
    const riserH = Math.max(0.12, flameTopY - 0.12 - centerY);
    for (const dir of [-1, 1]) {
      const rx = dir * radius;
      lampXs.push(rx);
      if (riserH > 0.08) {
        const riser = new THREE.Mesh(
          new THREE.CylinderGeometry(0.058, 0.062, riserH, 10),
          goldMat,
        );
        riser.position.set(rx, centerY + riserH * 0.5, 0);
        riser.castShadow = true;
        g.add(riser);
      }
      // Calyx ring midway up each branch
      const calyx = new THREE.Mesh(new THREE.SphereGeometry(0.092, 8, 8), goldMat);
      calyx.position.set(rx, centerY + riserH * 0.45, 0);
      g.add(calyx);
    }
  });

  // 7 oil cups + 7 glowing golden flames
  const outerFlameMat = new THREE.MeshBasicMaterial({ color: '#ffbd45' });
  const coreFlameMat = new THREE.MeshBasicMaterial({ color: '#fff8d6' });
  let centerFlame: THREE.Mesh | null = null;

  lampXs.forEach((lx) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.065, 0.16, 10), goldMat);
    cup.position.set(lx, flameTopY - 0.04, 0);
    g.add(cup);

    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.24, 8), outerFlameMat);
    fl.position.set(lx, flameTopY + 0.15, 0);
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.14, 6), coreFlameMat);
    core.position.y = -0.02;
    fl.add(core);
    g.add(fl);
    if (lx === 0) centerFlame = fl;
  });

  if (withLight && centerFlame) {
    const light = new THREE.PointLight('#ffd270', isSoftwareGl ? 7.5 : 10.5, 22, 1.45);
    light.position.set(0, flameTopY + 0.55, 0.45);
    g.add(light);
    flickerLights.push({
      light,
      flameMesh: centerFlame,
      baseIntensity: isSoftwareGl ? 7.5 : 10.5,
      baseScale: 1.0,
      phase: 0.7,
    });
  }

  return g;
}

/**
 * Builds the Stone Altar of Burnt Offering (מזבח העולה) with four corner horns,
 * stepped Jerusalem limestone body, ascending stone ramp (כבש), and eternal fire.
 */
function buildTempleAltar(
  x: number,
  z: number,
  stoneMat: THREE.Material,
  darkStoneMat: THREE.Material,
  shadowTex: THREE.Texture,
  flickerLights: FlickerLightHandle[],
  isSoftwareGl: boolean,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  addLocalShadow(g, shadowTex, 4.2);

  // Lower base terrace (יסוד)
  const base = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.6, 5.6), darkStoneMat);
  base.position.y = 0.3;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Main altar body (סובב ומערכה)
  const body = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.0, 4.6), stoneMat);
  body.position.y = 1.6;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Decorative recessed red-ochre middle line (חוט הסיקרא)
  const midLine = new THREE.Mesh(
    new THREE.BoxGeometry(4.68, 0.14, 4.68),
    new THREE.MeshStandardMaterial({ color: '#9c362c', roughness: 0.8 }),
  );
  midLine.position.y = 1.62;
  g.add(midLine);

  // Four corner horns (קרנות המזבח)
  [
    [-1.95, -1.95],
    [1.95, -1.95],
    [-1.95, 1.95],
    [1.95, 1.95],
  ].forEach(([hx, hz]) => {
    const horn = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.66, 0.66), stoneMat);
    horn.position.set(hx, 2.93, hz);
    horn.castShadow = true;
    g.add(horn);
  });

  // Ascending stone ramp (כבש) on the south face (+z)
  const rampSteps = 7;
  for (let i = 0; i < rampSteps; i++) {
    const frac = (i + 1) / rampSteps;
    const h = frac * 2.35;
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.1, h, 0.56), stoneMat);
    step.position.set(0, h * 0.5, 2.6 + (rampSteps - 1 - i) * 0.52);
    step.castShadow = true;
    step.receiveShadow = true;
    g.add(step);
  }

  // Timber logs & glowing eternal altar fire on top
  const emberMat = new THREE.MeshStandardMaterial({
    color: '#7c2d12',
    emissive: '#ea580c',
    emissiveIntensity: 0.9,
    roughness: 0.78,
  });
  const hearth = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.62, 0.24, 12), emberMat);
  hearth.position.y = 2.72;
  g.add(hearth);

  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.74, 1.65, 9),
    new THREE.MeshBasicMaterial({ color: '#ff922e' }),
  );
  flame.position.y = 3.58;
  const innerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 1.05, 8),
    new THREE.MeshBasicMaterial({ color: '#fff1b8' }),
  );
  innerFlame.position.y = -0.15;
  flame.add(innerFlame);
  g.add(flame);

  const fireLight = new THREE.PointLight('#ff9d3b', isSoftwareGl ? 8.5 : 11.5, 24, 1.45);
  fireLight.position.set(0, 4.35, 0);
  g.add(fireLight);
  flickerLights.push({
    light: fireLight,
    flameMesh: flame,
    baseIntensity: isSoftwareGl ? 8.5 : 11.5,
    baseScale: 1.0,
    phase: 2.1,
  });

  return g;
}

/**
 * Builds the Molten Sea (ים הנחושת) for the First Temple (with 12 bronze oxen supports)
 * or the Copper Laver (כיור הנחושת) for the Second Temple (tiered ornamental washing basin).
 */
function buildBronzeLaver(
  x: number,
  z: number,
  isMoltenSea: boolean,
  stoneMat: THREE.Material,
  bronzeMat: THREE.Material,
  goldMat: THREE.Material,
  shadowTex: THREE.Texture,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  addLocalShadow(g, shadowTex, isMoltenSea ? 4.0 : 3.1);

  const plinthR = isMoltenSea ? 3.5 : 2.6;
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(plinthR - 0.15, plinthR + 0.15, 0.36, 20),
    stoneMat,
  );
  plinth.position.y = 0.18;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  const waterMat = new THREE.MeshStandardMaterial({
    color: '#2296a8',
    emissive: '#0e4f5c',
    emissiveIntensity: 0.25,
    roughness: 0.14,
    metalness: 0.38,
  });

  if (isMoltenSea) {
    // 12 sculpted bronze oxen facing the 4 cardinal directions (3 per quadrant)
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const ox = new THREE.Group();
      ox.position.set(Math.cos(ang) * 2.15, 0.36, Math.sin(ang) * 2.15);
      ox.rotation.y = -ang + Math.PI / 2;

      const oxBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.92), bronzeMat);
      oxBody.position.y = 0.48;
      oxBody.castShadow = true;
      const oxHead = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.36), bronzeMat);
      oxHead.position.set(0, 0.58, 0.56);
      const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.24, 5), goldMat);
      hornL.position.set(-0.18, 0.78, 0.6);
      hornL.rotation.z = 0.42;
      const hornR = hornL.clone();
      hornR.position.x = 0.18;
      hornR.rotation.z = -0.42;
      ox.add(oxBody, oxHead, hornL, hornR);
      g.add(ox);
    }

    // Monumental circular hammered bronze basin
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.15, 1.55, 24), bronzeMat);
    basin.position.y = 1.92;
    basin.castShadow = true;
    basin.receiveShadow = true;
    g.add(basin);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.84, 0.16, 10, 28), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 2.68;
    g.add(rim);

    const water = new THREE.Mesh(new THREE.CircleGeometry(2.68, 24), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = 2.62;
    g.add(water);
  } else {
    // Second Temple ornate Copper Laver (כיור הנחושת) with 12 water spouts
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.25, 1.15, 14), bronzeMat);
    pedestal.position.y = 0.92;
    pedestal.castShadow = true;
    g.add(pedestal);

    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 1.18, 1.18, 20), bronzeMat);
    bowl.position.y = 1.96;
    bowl.castShadow = true;
    g.add(bowl);

    const goldRim = new THREE.Mesh(new THREE.TorusGeometry(2.14, 0.11, 10, 24), goldMat);
    goldRim.rotation.x = Math.PI / 2;
    goldRim.position.y = 2.54;
    g.add(goldRim);

    const water = new THREE.Mesh(new THREE.CircleGeometry(2.02, 20), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = 2.48;
    g.add(water);

    // Subtle bronze spouts around the basin
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.44, 6), goldMat);
      spout.rotation.z = Math.PI / 2;
      spout.rotation.y = -ang;
      spout.position.set(Math.cos(ang) * 1.95, 1.62, Math.sin(ang) * 1.95);
      g.add(spout);
    }
  }

  return g;
}

/**
 * Builds an articulated Levite musician holding a golden harp or lyre on a raised platform.
 */
function buildLeviteMusician(
  x: number,
  y: number,
  z: number,
  rotY: number,
  instrument: 'harp' | 'lyre',
  goldMat: THREE.Material,
  woodMat: THREE.Material,
  shadowTex: THREE.Texture,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  addLocalShadow(g, shadowTex, 0.72, 0.02);

  const linenMat = new THREE.MeshStandardMaterial({ color: '#f5efe2', roughness: 0.84 });
  const tekheletMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.72 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#cf9b74', roughness: 0.68 });
  const beardMat = new THREE.MeshStandardMaterial({ color: '#453022', roughness: 0.9 });

  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 1.28, 12), linenMat);
  robe.position.y = 0.64;
  robe.castShadow = true;
  g.add(robe);

  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.27, 0.16, 12), tekheletMat);
  sash.position.y = 0.94;
  g.add(sash);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), skinMat);
  head.position.y = 1.48;
  head.castShadow = true;
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 7), beardMat);
  beard.rotation.x = Math.PI;
  beard.position.set(0, 1.36, 0.11);
  const turban = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.065, 8, 14), linenMat);
  turban.rotation.x = Math.PI / 2;
  turban.position.y = 1.6;
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.02, 6, 14), goldMat);
  band.rotation.x = Math.PI / 2;
  band.position.y = 1.56;
  g.add(head, beard, turban, band);

  // Arms holding the harp/lyre
  for (const sx of [-0.26, 0.26]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.48, 7), linenMat);
    arm.position.set(sx, 1.06, 0.18);
    arm.rotation.x = -0.92;
    g.add(arm);
  }

  // Instrument (golden harp or cedar-and-gold lyre)
  const inst = new THREE.Group();
  inst.position.set(0, 1.05, 0.42);
  if (instrument === 'harp') {
    const frameL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.88, 7), goldMat);
    frameL.position.set(-0.22, 0.05, 0);
    frameL.rotation.z = 0.14;
    const frameR = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.72, 7), woodMat);
    frameR.position.set(0.2, -0.02, 0);
    frameR.rotation.z = -0.2;
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.055, 0.045), goldMat);
    topBar.position.set(0, 0.42, 0);
    topBar.rotation.z = -0.22;
    const baseBar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.07), woodMat);
    baseBar.position.set(0, -0.36, 0);
    inst.add(frameL, frameR, topBar, baseBar);
    for (let s = -2; s <= 2; s++) {
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.68, 4), goldMat);
      str.position.set(s * 0.075, 0.02, 0);
      inst.add(str);
    }
  } else {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.1), woodMat);
    box.position.y = -0.18;
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.56, 7), goldMat);
    armL.position.set(-0.18, 0.14, 0);
    armL.rotation.z = 0.18;
    const armR = armL.clone();
    armR.position.x = 0.18;
    armR.rotation.z = -0.18;
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.54, 7), goldMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.y = 0.4;
    inst.add(box, armL, armR, crossbar);
    for (let s = -1.5; s <= 1.5; s += 0.75) {
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.5, 4), goldMat);
      str.position.set(s * 0.08, 0.14, 0);
      inst.add(str);
    }
  }
  g.add(inst);

  return g;
}

function buildRelicAlcoveScreen(
  x: number,
  z: number,
  rotY: number,
  stoneMat: THREE.Material,
  trimMat: THREE.Material,
  shadowTex: THREE.Texture,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  addLocalShadow(g, shadowTex, 2.8);

  const wall = new THREE.Mesh(new THREE.BoxGeometry(5.0, 3.0, 0.58), stoneMat);
  wall.position.y = 1.5;
  wall.castShadow = true;
  wall.receiveShadow = true;
  g.add(wall);

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(5.35, 0.28, 0.76), trimMat);
  cornice.position.y = 3.12;
  cornice.castShadow = true;
  g.add(cornice);

  for (const px of [-2.45, 2.45]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.54, 3.2, 0.72), stoneMat);
    pil.position.set(px, 1.6, 0);
    pil.castShadow = true;
    g.add(pil);
  }

  return g;
}

function buildJudeanHills(group: THREE.Group, isSecondTemple: boolean): void {
  const hillMat = new THREE.MeshStandardMaterial({
    color: isSecondTemple ? '#968462' : '#9c865b',
    roughness: 0.94,
  });
  const oliveSlopeMat = new THREE.MeshStandardMaterial({
    color: '#6b774a',
    roughness: 0.92,
  });

  const hills: [number, number, number, number][] = [
    [-76, -86, 46, 0.38],
    [76, -88, 48, 0.4],
    [0, -112, 58, 0.36],
    [-92, -8, 38, 0.34],
    [92, -4, 40, 0.35],
    [-68, 78, 38, 0.33],
    [68, 80, 38, 0.34],
  ];
  hills.forEach(([hx, hz, rad, sy], i) => {
    const hill = new THREE.Mesh(
      new THREE.SphereGeometry(rad, 16, 10),
      i % 2 === 0 ? hillMat : oliveSlopeMat,
    );
    hill.scale.set(1.55, sy, 1.15);
    hill.position.set(hx, -1.5, hz);
    group.add(hill);
  });
}

export function buildTempleEraArchitecture(ctx: TempleEraSceneContext): THREE.MeshStandardMaterial {
  const {
    era,
    group,
    texLib,
    shadowTex,
    goldMat,
    woodMat,
    colliders,
    flickerLights,
    ambientWalkers,
    isSoftwareGl,
  } = ctx;

  const isFirst = era.id === 'first_temple';

  // Procedural Jerusalem limestone PBR textures
  const limestoneSet = texLib.createStoneSet({
    baseColor: isFirst ? '#e7d7b6' : '#f1e7d2',
    altColor: isFirst ? '#d4be93' : '#dfd1b4',
    mortarColor: isFirst ? '#9e8863' : '#aba08a',
    rows: 6,
    cols: 5,
    repeatX: 3,
    repeatY: 3,
    seed: isFirst ? 951 : 1970,
    roughBase: 196,
  });
  const jerusalemStoneMat = new THREE.MeshStandardMaterial({
    map: limestoneSet.map,
    bumpMap: limestoneSet.bumpMap,
    bumpScale: 0.055,
    roughnessMap: limestoneSet.roughnessMap,
    roughness: 0.82,
    metalness: 0.04,
  });

  const floorSet = texLib.createStoneSet({
    baseColor: isFirst ? '#d9c59d' : '#e5d8bd',
    altColor: isFirst ? '#c8b082' : '#d5c4a1',
    mortarColor: isFirst ? '#8f7956' : '#9c8c71',
    rows: 8,
    cols: 8,
    repeatX: 18,
    repeatY: 18,
    seed: isFirst ? 952 : 1971,
    roughBase: 205,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorSet.map,
    bumpMap: floorSet.bumpMap,
    bumpScale: 0.035,
    roughnessMap: floorSet.roughnessMap,
    roughness: 0.88,
    metalness: 0.02,
  });

  const darkLimestoneMat = new THREE.MeshStandardMaterial({
    color: isFirst ? '#bfa67a' : '#cbb997',
    roughness: 0.88,
    metalness: 0.04,
  });
  const cedarMat = new THREE.MeshStandardMaterial({
    color: '#6e3f22',
    roughness: 0.78,
    metalness: 0.06,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: '#b87638',
    roughness: 0.36,
    metalness: 0.78,
  });
  const tekheletMat = new THREE.MeshStandardMaterial({
    color: '#1e4ea8',
    roughness: 0.72,
    metalness: 0.08,
  });

  // Ground courtyard & surrounding Judean Mount terrain
  const outerGround = new THREE.Mesh(
    new THREE.CircleGeometry(148, 48),
    new THREE.MeshStandardMaterial({
      color: isFirst ? '#b39869' : '#bda77e',
      roughness: 0.96,
    }),
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.06;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  const plaza = new THREE.Mesh(new THREE.BoxGeometry(84, 0.24, 86), floorMat);
  plaza.position.set(0, -0.12, -2);
  plaza.receiveShadow = true;
  group.add(plaza);

  // Ceremonial central avenue with textured Jerusalem stone blocks & inlaid medallions
  const avenueSet = texLib.createStoneSet({
    baseColor: isFirst ? '#cfb382' : '#d8c5a0',
    altColor: isFirst ? '#bc9e6c' : '#c6b089',
    mortarColor: isFirst ? '#8a724d' : '#948368',
    rows: 10,
    cols: 4,
    repeatX: 2,
    repeatY: 14,
    seed: isFirst ? 953 : 1972,
    roughBase: 210,
  });
  const avenueMat = new THREE.MeshStandardMaterial({
    map: avenueSet.map,
    bumpMap: avenueSet.bumpMap,
    bumpScale: 0.04,
    roughnessMap: avenueSet.roughnessMap,
    roughness: 0.86,
    metalness: 0.03,
  });
  const avenue = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.045, 58), avenueMat);
  avenue.position.set(0, 0.015, -1.5);
  avenue.receiveShadow = true;
  group.add(avenue);

  // Decorative recessed golden / cedar diamond inlays along the ceremonial approach
  for (const mz of [18, 9, 0, -9, -18]) {
    const medallion = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.05, 0.02, 8),
      isFirst ? cedarMat : darkLimestoneMat,
    );
    medallion.position.set(0, 0.04, mz);
    const medRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 6, 16), goldMat);
    medRing.rotation.x = Math.PI / 2;
    medRing.position.set(0, 0.052, mz);
    group.add(medallion, medRing);
  }

  for (const sx of [-3.65, 3.65]) {
    const border = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.065, 58),
      isFirst ? cedarMat : goldMat,
    );
    border.position.set(sx, 0.025, -1.5);
    group.add(border);
  }

  // Rolling Judean hills around horizon
  buildJudeanHills(group, !isFirst);

  if (isFirst) {
    // =========================================================================
    // FIRST TEMPLE — KING SOLOMON'S TEMPLE ON MOUNT MORIAH (950–586 BCE)
    // =========================================================================

    // Monumental Sanctuary (היכל בית ראשון) facing south toward the player
    const sanctuary = new THREE.Group();
    sanctuary.position.set(0, 0, -56);

    // 3-step Jerusalem stone podium
    for (let s = 0; s < 3; s++) {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(30 - s * 1.4, 0.55, 22 - s * 1.1),
        jerusalemStoneMat,
      );
      step.position.y = 0.275 + s * 0.55;
      step.castShadow = true;
      step.receiveShadow = true;
      sanctuary.add(step);
    }

    // Main Sanctuary limestone hall with cedar-and-gold horizontal friezes
    const hall = new THREE.Mesh(new THREE.BoxGeometry(22.5, 14.5, 16.5), jerusalemStoneMat);
    hall.position.set(0, 8.9, -1.5);
    hall.castShadow = true;
    hall.receiveShadow = true;
    sanctuary.add(hall);

    // Side chambers (יציעים) along the flanks of the Sanctuary
    for (const sx of [-13.0, 13.0]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(4.2, 8.8, 15.2), darkLimestoneMat);
      wing.position.set(sx, 6.0, -1.5);
      wing.castShadow = true;
      wing.receiveShadow = true;
      sanctuary.add(wing);

      const wingCedar = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.45, 15.5), cedarMat);
      wingCedar.position.set(sx, 10.55, -1.5);
      sanctuary.add(wingCedar);
    }

    // Cedar of Lebanon & Gold roof cornice
    const cedarBand = new THREE.Mesh(new THREE.BoxGeometry(23.2, 0.82, 17.2), cedarMat);
    cedarBand.position.set(0, 15.8, -1.5);
    const goldCrown = new THREE.Mesh(new THREE.BoxGeometry(23.6, 0.56, 17.6), goldMat);
    goldCrown.position.set(0, 16.52, -1.5);
    sanctuary.add(cedarBand, goldCrown);

    // Recessed Ulam (אולם) entrance portal framed in cedar & gold
    const portalFrame = new THREE.Mesh(new THREE.BoxGeometry(8.8, 10.8, 1.4), goldMat);
    portalFrame.position.set(0, 7.05, 6.6);
    const portalDoor = new THREE.Mesh(new THREE.BoxGeometry(6.4, 9.2, 0.8), cedarMat);
    portalDoor.position.set(0, 6.25, 7.05);
    const doorGoldCenter = new THREE.Mesh(new THREE.BoxGeometry(0.42, 8.8, 0.9), goldMat);
    doorGoldCenter.position.set(0, 6.25, 7.12);
    const upperWindowBand = new THREE.Mesh(new THREE.BoxGeometry(16.0, 1.1, 0.4), goldMat);
    upperWindowBand.position.set(0, 13.6, 6.85);
    sanctuary.add(portalFrame, portalDoor, doorGoldCenter, upperWindowBand);

    // Twin Monumental Bronze Pillars: Yachin & Boaz (עמודי יכין ובועז)
    for (const px of [-6.4, 6.4]) {
      const pGrp = new THREE.Group();
      pGrp.position.set(px, 1.65, 9.2);

      const pPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.72, 2.3), jerusalemStoneMat);
      pPlinth.position.y = 0.36;
      pPlinth.castShadow = true;

      const pShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.88, 11.4, 16), bronzeMat);
      pShaft.position.y = 6.4;
      pShaft.castShadow = true;

      // Decorative braided gold rings & lily/pomegranate capital
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.12, 8, 18), goldMat);
      ring1.rotation.x = Math.PI / 2;
      ring1.position.y = 11.8;

      const capital = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 0.82, 1.95, 16), bronzeMat);
      capital.position.y = 12.95;
      capital.castShadow = true;

      const crownLotus = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.16, 8, 18), goldMat);
      crownLotus.rotation.x = Math.PI / 2;
      crownLotus.position.y = 13.85;

      // Ring of golden pomegranates around the capital
      for (let m = 0; m < 8; m++) {
        const a = (m / 8) * Math.PI * 2;
        const pom = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), goldMat);
        pom.position.set(Math.cos(a) * 1.18, 12.6, Math.sin(a) * 1.18);
        pGrp.add(pom);
      }

      pGrp.add(pPlinth, pShaft, ring1, capital, crownLotus);
      sanctuary.add(pGrp);
    }

    group.add(sanctuary);

    // Courtyard perimeter ashlar walls with cedar-beam coping & flanking colonnade porches
    const wallSegments: [number, number, number, number][] = [
      [-37.5, -2, 1.6, 76],
      [37.5, -2, 1.6, 76],
      [-23.5, 36.2, 28, 1.6],
      [23.5, 36.2, 28, 1.6],
    ];
    wallSegments.forEach(([wx, wz, ww, wd]) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(ww, 4.4, wd), jerusalemStoneMat);
      wall.position.set(wx, 2.2, wz);
      wall.castShadow = true;
      wall.receiveShadow = true;
      group.add(wall);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.2, 0.36, wd + 0.2), cedarMat);
      cap.position.set(wx, 4.55, wz);
      group.add(cap);
    });

    // Flanking stone & cedar pillars lining the First Temple courtyard
    for (const side of [-1, 1]) {
      for (const cz of [-28, -16, -4, 8, 20]) {
        const cx = side * 34.0;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 6.2, 12), jerusalemStoneMat);
        col.position.set(cx, 3.1, cz);
        col.castShadow = true;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.34, 1.4), cedarMat);
        cap.position.set(cx, 6.32, cz);
        group.add(col, cap);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.52, 52), cedarMat);
      beam.position.set(side * 34.0, 6.72, -4);
      beam.castShadow = true;
      group.add(beam);
    }

    // Molten Sea (ים הנחושת) on 12 bronze oxen on western courtyard flank
    const moltenSea = buildBronzeLaver(
      -21.5,
      2.5,
      true,
      jerusalemStoneMat,
      bronzeMat,
      goldMat,
      shadowTex,
    );
    group.add(moltenSea);
    colliders.push({ x: -21.5, z: 2.5, radius: 3.7 });

    // Stone Altar of Burnt Offering (מזבח העולה) on eastern courtyard flank
    const altar = buildTempleAltar(
      21.5,
      2.5,
      jerusalemStoneMat,
      darkLimestoneMat,
      shadowTex,
      flickerLights,
      isSoftwareGl,
    );
    group.add(altar);
    colliders.push({ x: 21.5, z: 2.5, radius: 3.4 });
    colliders.push({ x: 21.5, z: 6.4, radius: 1.8 });

    // Golden Seven-Branched Menorah display near the northeastern ceremonial approach
    const menorah = buildGoldenMenorah(
      8.8,
      -14.6,
      -0.38,
      1.05,
      jerusalemStoneMat,
      goldMat,
      shadowTex,
      flickerLights,
      true,
      isSoftwareGl,
    );
    group.add(menorah);
    colliders.push({ x: 8.8, z: -14.6, radius: 1.55 });

    // Raised Levite Orchestra Terrace with 3 harp & lyre musicians
    const leviteStage = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.45, 3.0), jerusalemStoneMat);
    leviteStage.position.set(17.2, 0.225, -14.5);
    leviteStage.castShadow = true;
    leviteStage.receiveShadow = true;
    group.add(leviteStage);
    colliders.push({ x: 17.2, z: -14.5, radius: 2.4 });

    group.add(
      buildLeviteMusician(15.3, 0.45, -14.4, -0.45, 'harp', goldMat, cedarMat, shadowTex),
      buildLeviteMusician(17.2, 0.45, -14.7, -0.52, 'lyre', goldMat, cedarMat, shadowTex),
      buildLeviteMusician(19.0, 0.45, -14.3, -0.62, 'harp', goldMat, cedarMat, shadowTex),
    );

    // 3 Jerusalem stone & cedar alcove screens hiding the 3 collectibles
    [
      [-26.2, 11.2, Math.PI / 2],
      [26.2, -10.8, Math.PI / 2],
      [-11.4, -27.8, 0],
    ].forEach(([ax, az, ry]) => {
      group.add(buildRelicAlcoveScreen(ax, az, ry, jerusalemStoneMat, cedarMat, shadowTex));
      colliders.push({ x: ax, z: az, radius: 2.0 });
    });

    // Lebanon cedars & olive trees framing the Mount outside the courtyard walls
    [
      [-44, -24, 9.2],
      [44, -22, 9.6],
      [-45, 16, 8.8],
      [45, 18, 9.0],
      [-28, -46, 10.2],
      [28, -46, 9.8],
    ].forEach(([cx, cz, ch]) => {
      group.add(buildCedarTree(cx, cz, ch, woodMat, shadowTex));
    });
    [
      [-42, -4],
      [42, -2],
      [-32, 41],
      [32, 41],
    ].forEach(([ox, oz]) => {
      group.add(buildJerusalemOliveTree(ox, oz, woodMat, shadowTex));
    });
  } else {
    // =========================================================================
    // SECOND TEMPLE — KING HEROD'S TEMPLE MOUNT (19 BCE – 70 CE)
    // =========================================================================

    // Monumental Herodian Second Temple Sanctuary (היכל הורדוס) in gleaming pale limestone & gold
    const sanctuary = new THREE.Group();
    sanctuary.position.set(0, 0, -60);

    // Grand multi-tiered stone platform extending solidly beneath the wide Herodian facade
    for (let s = 0; s < 4; s++) {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(36 - s * 1.6, 0.58, 28 - s * 1.1),
        s === 0 ? darkLimestoneMat : jerusalemStoneMat,
      );
      step.position.set(0, 0.29 + s * 0.58, 1.8);
      step.castShadow = true;
      step.receiveShadow = true;
      sanctuary.add(step);
    }

    // Iconic wide T-shaped Herodian facade (100 cubits wide x 100 cubits high aesthetic)
    const facade = new THREE.Mesh(new THREE.BoxGeometry(28.5, 19.2, 5.4), jerusalemStoneMat);
    facade.position.set(0, 11.4, 5.5);
    facade.castShadow = true;
    facade.receiveShadow = true;
    sanctuary.add(facade);

    // Warm dark-limestone base dado grounding the Sanctuary facade cleanly to the platform
    const facadeDado = new THREE.Mesh(new THREE.BoxGeometry(29.0, 1.5, 5.8), darkLimestoneMat);
    facadeDado.position.set(0, 2.55, 5.5);
    sanctuary.add(facadeDado);

    // Deeper Holy Sanctuary body behind the wide facade
    const innerHall = new THREE.Mesh(new THREE.BoxGeometry(19.5, 17.2, 16.0), jerusalemStoneMat);
    innerHall.position.set(0, 10.6, -4.5);
    innerHall.castShadow = true;
    innerHall.receiveShadow = true;
    sanctuary.add(innerHall);

    // Four tall fluted Corinthian pilasters across the Herodian facade
    for (const px of [-11.4, -6.2, 6.2, 11.4]) {
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 16.8, 12), jerusalemStoneMat);
      pil.position.set(px, 10.6, 8.25);
      pil.castShadow = true;
      const pilCap = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 0.72, 1.1, 12), goldMat);
      pilCap.position.set(px, 19.1, 8.25);
      sanctuary.add(pil, pilCap);
    }

    // Gleaming gold-leaf cornice, decorative golden vine arch, and parapet spikes
    const goldCornice = new THREE.Mesh(new THREE.BoxGeometry(29.8, 0.95, 6.1), goldMat);
    goldCornice.position.set(0, 20.6, 5.5);
    sanctuary.add(goldCornice);

    const upperParapet = new THREE.Mesh(new THREE.BoxGeometry(28.8, 1.4, 5.4), jerusalemStoneMat);
    upperParapet.position.set(0, 21.75, 5.5);
    sanctuary.add(upperParapet);

    for (let gIdx = -6; gIdx <= 6; gIdx++) {
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.05, 6), goldMat);
      finial.position.set(gIdx * 2.2, 22.95, 7.9);
      sanctuary.add(finial);
    }

    // Towering golden Sanctuary entrance doors + tekhelet/crimson veil drapery hint
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(9.6, 13.4, 1.1), goldMat);
    doorFrame.position.set(0, 8.9, 8.1);
    const doorRecess = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 11.8, 0.75),
      new THREE.MeshStandardMaterial({ color: '#1b2b4a', roughness: 0.78 }),
    );
    doorRecess.position.set(0, 8.1, 8.38);
    const goldVineArch = new THREE.Mesh(
      new THREE.TorusGeometry(3.6, 0.28, 10, 24, Math.PI),
      goldMat,
    );
    goldVineArch.position.set(0, 12.2, 8.7);
    const doorPanels = new THREE.Mesh(new THREE.BoxGeometry(5.6, 9.8, 0.4), goldMat);
    doorPanels.position.set(0, 7.2, 8.62);
    const doorSeam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 9.8, 0.48), tekheletMat);
    doorSeam.position.set(0, 7.2, 8.68);
    sanctuary.add(doorFrame, doorRecess, goldVineArch, doorPanels, doorSeam);

    group.add(sanctuary);

    // =========================================================================
    // MASSIVE WESTERN WALL (הכותל המערבי) — Monumental Herodian Ashlar Courses
    // =========================================================================
    const westernWallGroup = new THREE.Group();
    const wWall = new THREE.Mesh(new THREE.BoxGeometry(2.8, 11.5, 80), jerusalemStoneMat);
    wWall.position.set(-39.2, 5.75, -2);
    wWall.castShadow = true;
    wWall.receiveShadow = true;
    westernWallGroup.add(wWall);

    // Individual oversized Herodian beveled ashlar relief courses along the Western Wall
    for (let row = 0; row < 6; row++) {
      const courseY = 0.95 + row * 1.82;
      for (let b = 0; b < 11; b++) {
        const bz = -36 + b * 6.8 + (row % 2 === 1 ? 3.2 : 0);
        if (Math.abs(bz) > 37) continue;
        const ashlar = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 1.56, 6.2),
          (row + b) % 3 === 0 ? darkLimestoneMat : jerusalemStoneMat,
        );
        ashlar.position.set(-37.7, courseY, bz);
        ashlar.receiveShadow = true;
        westernWallGroup.add(ashlar);
      }
    }

    // Green Jerusalem caper bushes perched organically in upper Western Wall crevices
    const caperMat = new THREE.MeshStandardMaterial({ color: '#4c733d', roughness: 0.9 });
    [
      [-37.5, 7.8, -18],
      [-37.5, 8.6, 2],
      [-37.5, 7.4, 21],
    ].forEach(([cx, cy, cz]) => {
      const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), caperMat);
      tuft.scale.set(0.65, 0.55, 1.1);
      tuft.position.set(cx, cy, cz);
      westernWallGroup.add(tuft);
    });
    group.add(westernWallGroup);

    // =========================================================================
    // ROYAL STOA (הסטיו המלכותי) — Grand Eastern & Southern Corinthian Colonnade
    // =========================================================================
    const stoaEastWall = new THREE.Mesh(new THREE.BoxGeometry(1.8, 9.2, 78), jerusalemStoneMat);
    stoaEastWall.position.set(39.2, 4.6, -2);
    stoaEastWall.castShadow = true;
    stoaEastWall.receiveShadow = true;
    group.add(stoaEastWall);

    // Double-row Corinthian columns of the Royal Stoa on the eastern promenade
    const stoaZs = [-30, -20, -10, 0, 10, 20, 30];
    for (const sz of stoaZs) {
      for (const sx of [33.8, 36.8]) {
        const cPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 1.5), darkLimestoneMat);
        cPlinth.position.set(sx, 0.225, sz);
        const cShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 7.6, 12), jerusalemStoneMat);
        cShaft.position.set(sx, 4.25, sz);
        cShaft.castShadow = true;
        cShaft.receiveShadow = true;
        const cCap = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.48, 0.62, 12), goldMat);
        cCap.position.set(sx, 8.32, sz);
        group.add(cPlinth, cShaft, cCap);
      }
    }
    const stoaEntablature = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.85, 68), jerusalemStoneMat);
    stoaEntablature.position.set(36.2, 9.0, 0);
    stoaEntablature.castShadow = true;
    const stoaRoof = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.55, 69),
      new THREE.MeshStandardMaterial({ color: '#b55635', roughness: 0.82 }),
    );
    stoaRoof.position.set(36.2, 9.68, 0);
    group.add(stoaEntablature, stoaRoof);

    // Southern Royal Stoa gateway columns framing the entrance plaza
    for (const sx of [-28, -21, -14, -7, 7, 14, 21, 28]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.58, 7.4, 12), jerusalemStoneMat);
      col.position.set(sx, 3.7, 36.2);
      col.castShadow = true;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.5, 0.56, 12), goldMat);
      cap.position.set(sx, 7.66, 36.2);
      group.add(col, cap);
    }
    const southBeamL = new THREE.Mesh(new THREE.BoxGeometry(25, 0.8, 2.2), jerusalemStoneMat);
    southBeamL.position.set(-18, 8.32, 36.2);
    const southBeamR = southBeamL.clone();
    southBeamR.position.x = 18;
    group.add(southBeamL, southBeamR);

    // =========================================================================
    // 15 SEMICIRCULAR STEPS (15 מעלות שיר המעלות) framing the Nicanor approach
    // =========================================================================
    const stepsGroup = new THREE.Group();
    stepsGroup.position.set(0, 0, -21.2);
    for (let i = 0; i < 15; i++) {
      const rOuter = 7.4 - i * 0.24;
      const rInner = Math.max(3.6, rOuter - 0.26);
      const stepRing = new THREE.Mesh(
        new THREE.RingGeometry(rInner, rOuter, 24, 1, 0, Math.PI),
        i % 2 === 0 ? jerusalemStoneMat : darkLimestoneMat,
      );
      stepRing.rotation.x = -Math.PI / 2;
      stepRing.position.y = 0.025 + i * 0.012;
      stepsGroup.add(stepRing);
    }
    // Flanking decorative curved stone balustrades marking the 15-step orchestra arc
    for (const dir of [-1, 1]) {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 1.4), jerusalemStoneMat);
      plinth.position.set(dir * 7.6, 0.425, 0.35);
      plinth.castShadow = true;
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), goldMat);
      finial.position.set(dir * 7.6, 1.05, 0.35);
      stepsGroup.add(plinth, finial);
    }
    group.add(stepsGroup);

    // =========================================================================
    // HERO SEVEN-BRANCHED GOLDEN MENORAH (מנורת שבעת הקנים)
    // =========================================================================
    const heroMenorah = buildGoldenMenorah(
      -8.2,
      -13.2,
      0.34,
      1.26,
      jerusalemStoneMat,
      goldMat,
      shadowTex,
      flickerLights,
      true,
      isSoftwareGl,
    );
    group.add(heroMenorah);
    colliders.push({ x: -8.2, z: -13.2, radius: 1.85 });

    // Copper Laver (כיור הנחושת) on western courtyard flank
    const kiyor = buildBronzeLaver(
      -21.5,
      2.5,
      false,
      jerusalemStoneMat,
      bronzeMat,
      goldMat,
      shadowTex,
    );
    group.add(kiyor);
    colliders.push({ x: -21.5, z: 2.5, radius: 2.85 });

    // Stone Altar of Burnt Offering (מזבח העולה) on eastern courtyard flank
    const altar = buildTempleAltar(
      21.5,
      2.5,
      jerusalemStoneMat,
      darkLimestoneMat,
      shadowTex,
      flickerLights,
      isSoftwareGl,
    );
    group.add(altar);
    colliders.push({ x: 21.5, z: 2.5, radius: 3.4 });
    colliders.push({ x: 21.5, z: 6.4, radius: 1.8 });

    // Levite musicians singing Shir HaMaalot with harps & lyres near the 15 steps
    const leviteDais = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.42, 2.8), jerusalemStoneMat);
    leviteDais.position.set(-17.4, 0.21, -14.8);
    leviteDais.castShadow = true;
    leviteDais.receiveShadow = true;
    group.add(leviteDais);
    colliders.push({ x: -17.4, z: -14.8, radius: 2.35 });

    group.add(
      buildLeviteMusician(-19.2, 0.42, -14.6, 0.56, 'harp', goldMat, cedarMat, shadowTex),
      buildLeviteMusician(-17.4, 0.42, -14.9, 0.46, 'lyre', goldMat, cedarMat, shadowTex),
      buildLeviteMusician(-15.5, 0.42, -14.5, 0.36, 'harp', goldMat, cedarMat, shadowTex),
    );

    // 3 Herodian limestone arch screens hiding the 3 collectibles
    [
      [-26.4, 10.8, Math.PI / 2],
      [26.2, -11.2, Math.PI / 2],
      [11.4, -28.0, 0],
    ].forEach(([ax, az, ry]) => {
      group.add(buildRelicAlcoveScreen(ax, az, ry, jerusalemStoneMat, goldMat, shadowTex));
      colliders.push({ x: ax, z: az, radius: 2.0 });
    });

    // Olive & cypress-cedar trees on Mount of Olives / outer hills
    [
      [-48, -28, 9.0],
      [48, -26, 9.4],
      [-48, 22, 8.6],
      [48, 22, 8.8],
    ].forEach(([cx, cz, ch]) => {
      group.add(buildCedarTree(cx, cz, ch, woodMat, shadowTex));
    });
    [
      [-46, 2],
      [46, 4],
      [-30, 42],
      [30, 42],
    ].forEach(([ox, oz]) => {
      group.add(buildJerusalemOliveTree(ox, oz, woodMat, shadowTex));
    });
  }

  // Ceremonial bronze fire braziers lining the central avenue in both Temple eras
  [
    [-4.8, 16.5, false],
    [4.8, 16.5, false],
    [-4.8, 3.0, true],
    [4.8, 3.0, true],
    [-4.8, -11.5, false],
    [4.8, -11.5, false],
  ].forEach(([bx, bz, hasLight], i) => {
    addTempleBrazier(
      group,
      bx as number,
      bz as number,
      jerusalemStoneMat,
      bronzeMat,
      shadowTex,
      flickerLights,
      i * 1.15,
      hasLight as boolean,
      isSoftwareGl,
    );
    colliders.push({ x: bx as number, z: bz as number, radius: 0.72 });
  });

  // Strolling Pilgrims (עולי רגל) in festive cream, gold, and tekhelet-blue tunics
  const pilgrims = [
    buildAmbientWalker('#f5f0e1', '#1d4ed8', '#d4a37d', '#4a3222', 0, 2, 16.5, 0.085, 0.4),
    buildAmbientWalker('#efe3c8', '#d97706', '#c68f67', '#2f2017', 0, 2, 18.2, -0.075, 2.5),
    buildAmbientWalker('#e6eef8', '#b45309', '#d9ad8c', '#3c291d', 0, -2, 27.0, 0.068, 4.1),
    buildAmbientWalker('#f7f2e7', '#2563eb', '#cca07a', '#523a29', 0, -2, 28.4, -0.062, 5.5),
  ];
  pilgrims.forEach((p) => {
    ambientWalkers.push(p);
    group.add(p.group);
  });

  return jerusalemStoneMat;
}
