import * as THREE from 'three';
import type { EraDefinition, WorldCollider } from '../types/game';
import type { ProceduralTextureLibrary } from './textures';
import type { BobbingBoat, FlickerLightHandle } from './eraBuilders';

export interface ExtraEraSceneContext {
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
  bobbingBoats: BobbingBoat[];
  isSoftwareGl: boolean;
}

function addLocalShadow(parent: THREE.Object3D, shadowTex: THREE.Texture, radius: number, y = 0.02): void {
  const disc = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.44 }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = y;
  parent.add(disc);
}

function addBrazier(
  group: THREE.Group,
  x: number,
  z: number,
  pedMat: THREE.Material,
  metalMat: THREE.Material,
  flameColor: string,
  lightColor: string,
  shadowTex: THREE.Texture,
  flickerLights: FlickerLightHandle[],
  phase: number,
  isSoftwareGl: boolean,
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  addLocalShadow(g, shadowTex, 0.9);

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 0.85, 8), pedMat);
  ped.position.y = 0.425;
  ped.castShadow = true;
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.28, 0.36, 10), metalMat);
  bowl.position.y = 1.02;
  const flameMat = new THREE.MeshBasicMaterial({ color: flameColor });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.72, 7), flameMat);
  flame.position.y = 1.48;
  g.add(ped, bowl, flame);
  group.add(g);

  const light = new THREE.PointLight(lightColor, isSoftwareGl ? 6.5 : 8.5, 18, 1.5);
  light.position.set(x, 1.85, z);
  group.add(light);
  flickerLights.push({
    light,
    flameMesh: flame,
    baseIntensity: isSoftwareGl ? 6.5 : 8.5,
    baseScale: 1.0,
    phase,
  });
}

function buildJunglePalm(x: number, z: number, height: number, shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  addLocalShadow(g, shadowTex, 1.9);

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4f35', roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#2b6e3f', roughness: 0.78, side: THREE.DoubleSide });
  const leafLightMat = new THREE.MeshStandardMaterial({ color: '#3b8c4e', roughness: 0.74, side: THREE.DoubleSide });

  const segs = 4;
  for (let i = 0; i < segs; i++) {
    const segH = height / segs;
    const rBot = 0.32 - i * 0.04;
    const rTop = 0.28 - i * 0.04;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH + 0.08, 7), trunkMat);
    seg.position.set(Math.sin(i * 0.35) * 0.22, segH * (i + 0.5), 0);
    seg.rotation.z = -0.05 * i;
    seg.castShadow = true;
    g.add(seg);
  }

  const crown = new THREE.Group();
  crown.position.set(Math.sin((segs - 1) * 0.35) * 0.22, height, 0);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const frond = new THREE.Mesh(
      new THREE.ConeGeometry(0.68, 3.1, 4),
      i % 2 === 0 ? leafMat : leafLightMat,
    );
    frond.scale.set(1.0, 1.0, 0.22);
    frond.rotation.z = -Math.PI / 2 - 0.36;
    frond.rotation.y = ang;
    frond.position.set(Math.cos(ang) * 1.45, -0.25, Math.sin(ang) * 1.45);
    crown.add(frond);
  }
  g.add(crown);
  return g;
}

function buildSnowSpruce(x: number, z: number, height: number, shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  addLocalShadow(g, shadowTex, 1.8);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.34, height * 0.28, 7),
    new THREE.MeshStandardMaterial({ color: '#4b3625', roughness: 0.92 }),
  );
  trunk.position.y = height * 0.14;
  trunk.castShadow = true;
  g.add(trunk);

  const pineMat = new THREE.MeshStandardMaterial({ color: '#1f453b', roughness: 0.88 });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#e6eff7', roughness: 0.72 });

  const tiers = 4;
  for (let i = 0; i < tiers; i++) {
    const frac = i / tiers;
    const r = (2.1 - frac * 1.25) * (height / 8.0);
    const h = height * 0.29;
    const y = height * (0.3 + frac * 0.18);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), pineMat);
    cone.position.y = y;
    cone.castShadow = true;
    const snowCap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.72, h * 0.44, 7), snowMat);
    snowCap.position.y = y + h * 0.31;
    g.add(cone, snowCap);
  }
  return g;
}

function createEarthriseTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  // Deep ocean blue
  const ocean = ctx.createLinearGradient(0, 0, 0, 128);
  ocean.addColorStop(0, '#1e4fa3');
  ocean.addColorStop(0.5, '#1d6ec2');
  ocean.addColorStop(1, '#16458f');
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, 256, 128);

  // Stylized continents (emerald & warm desert ochre)
  ctx.fillStyle = '#3c8d52';
  const blobs: [number, number, number, number][] = [
    [52, 48, 28, 18],
    [72, 76, 18, 20],
    [138, 42, 34, 22],
    [164, 72, 22, 16],
    [210, 56, 20, 14],
  ];
  for (const [bx, by, rx, ry] of blobs) {
    ctx.beginPath();
    ctx.ellipse(bx, by, rx, ry, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#c2a56b';
  ctx.beginPath();
  ctx.ellipse(144, 52, 16, 8, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // Polar ice caps
  ctx.fillStyle = '#e8f3ff';
  ctx.fillRect(0, 0, 256, 10);
  ctx.fillRect(0, 118, 256, 10);

  // Swirling white clouds
  ctx.fillStyle = 'rgba(248, 252, 255, 0.65)';
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    ctx.ellipse(
      (i * 37 + 15) % 256,
      20 + ((i * 23) % 86),
      18 + (i % 4) * 7,
      4.5 + (i % 3) * 2,
      (i % 2 === 0 ? 1 : -1) * 0.14,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData = { disposable: true };
  return tex;
}

export function buildExtraEraArchitecture(ctx: ExtraEraSceneContext): THREE.Material {
  const {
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
  } = ctx;

  // ==================== 1. MAYA EMPIRE (Chichen Itza Jungle Courtyard) ====================
  if (era.id === 'maya_empire') {
    const limeSet = texLib.createStoneSet({
      baseColor: '#b9ad8e',
      altColor: '#9c9274',
      mortarColor: '#5c614c',
      rows: 6,
      cols: 4,
      repeatX: 11,
      repeatY: 11,
      seed: 91,
      roughBase: 214,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      map: limeSet.map,
      bumpMap: limeSet.bumpMap,
      bumpScale: 0.045,
      roughnessMap: limeSet.roughnessMap,
      color: 0xffffff,
      roughness: 0.9,
    });
    const templeStoneSet = texLib.createStoneSet({
      baseColor: '#c3b695',
      altColor: '#a69a7c',
      mortarColor: '#696654',
      rows: 5,
      cols: 4,
      repeatX: 3,
      repeatY: 2,
      seed: 92,
      roughBase: 210,
    });
    const primaryStoneMat = new THREE.MeshStandardMaterial({
      map: templeStoneSet.map,
      bumpMap: templeStoneSet.bumpMap,
      bumpScale: 0.04,
      roughnessMap: templeStoneSet.roughnessMap,
      color: 0xffffff,
      roughness: 0.86,
    });
    const jadeMat = new THREE.MeshStandardMaterial({
      color: '#10b981',
      roughness: 0.34,
      metalness: 0.18,
    });

    // Extended tropical jungle earth beyond the plaza
    const jungleGround = new THREE.Mesh(
      new THREE.CircleGeometry(165, 36),
      new THREE.MeshStandardMaterial({ color: '#395732', roughness: 0.96 }),
    );
    jungleGround.rotation.x = -Math.PI / 2;
    jungleGround.position.y = -0.15;
    jungleGround.receiveShadow = true;
    group.add(jungleGround);

    // Grand limestone ceremonial courtyard
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(43.5, 44.5, 0.16, 40), floorMat);
    plaza.position.y = -0.08;
    plaza.receiveShadow = true;
    group.add(plaza);

    // Ceremonial sacbe ("white stone road") leading toward the Time Portal with jade medallions
    const sacbe = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 0.045, 52),
      new THREE.MeshStandardMaterial({
        map: limeSet.map,
        bumpMap: limeSet.bumpMap,
        bumpScale: 0.03,
        color: '#cec5ab',
        roughness: 0.9,
      }),
    );
    sacbe.position.set(0, 0.02, -0.5);
    sacbe.receiveShadow = true;
    group.add(sacbe);

    // Jade-inlaid border strips & carved medallions along the sacbe
    [-2.45, 2.45].forEach((bx) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 51), jadeMat);
      strip.position.set(bx, 0.03, -0.5);
      group.add(strip);
    });
    for (let mz = -18; mz <= 18; mz += 6) {
      const diamond = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.055, 1.15), jadeMat);
      diamond.rotation.y = Math.PI / 4;
      diamond.position.set(0, 0.032, mz);
      const innerGold = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.065, 0.48), goldMat);
      innerGold.rotation.y = Math.PI / 4;
      innerGold.position.set(0, 0.036, mz);
      group.add(diamond, innerGold);
    }

    // Monumental Stepped Pyramid of Kukulkan (El Castillo) towering behind the portal
    const pyramid = new THREE.Group();
    pyramid.position.set(0, 0, -64);
    const tiers = 7;
    for (let t = 0; t < tiers; t++) {
      const w = 40 - t * 4.4;
      const tierH = 2.7;
      const block = new THREE.Mesh(new THREE.BoxGeometry(w, tierH, w), primaryStoneMat);
      block.position.y = t * tierH + tierH * 0.5;
      block.castShadow = true;
      block.receiveShadow = true;
      pyramid.add(block);
    }
    // Top sanctuary temple
    const topShrine = new THREE.Mesh(new THREE.BoxGeometry(10.2, 4.6, 8.8), primaryStoneMat);
    topShrine.position.y = tiers * 2.7 + 2.3;
    const shrineDoor = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 2.9, 0.6),
      new THREE.MeshStandardMaterial({ color: '#1b1a16', roughness: 0.95 }),
    );
    shrineDoor.position.set(0, tiers * 2.7 + 1.5, 4.3);
    const roofCrest = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.7, 9.4), jadeMat);
    roofCrest.position.y = tiers * 2.7 + 4.9;
    pyramid.add(topShrine, shrineDoor, roofCrest);

    // Grand front staircase descending toward the player
    const stairRamp = new THREE.Mesh(new THREE.BoxGeometry(7.2, 23.5, 2.4), primaryStoneMat);
    stairRamp.position.set(0, 9.4, 13.8);
    stairRamp.rotation.x = -0.76;
    pyramid.add(stairRamp);
    // Feathered serpent stone heads at base of staircase
    [-4.1, 4.1].forEach((sx) => {
      const head = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.5, 2.4), primaryStoneMat);
      head.position.set(sx, 0.75, 22.0);
      const crest = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.35, 1.6), jadeMat);
      crest.position.set(sx, 1.65, 21.8);
      pyramid.add(head, crest);
    });
    group.add(pyramid);

    // Flanking secondary jungle temples on the horizon
    [-58, 58].forEach((tx) => {
      const subPyr = new THREE.Group();
      subPyr.position.set(tx, 0, -54);
      for (let t = 0; t < 4; t++) {
        const w = 18 - t * 3.2;
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.4, w), primaryStoneMat);
        m.position.y = t * 2.4 + 1.2;
        subPyr.add(m);
      }
      group.add(subPyr);
    });

    // Turquoise Cenote sacred water pool on the western terrace
    const cenote = new THREE.Group();
    cenote.position.set(-22.5, 0, 2.5);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.65, 8, 22), primaryStoneMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.25;
    const water = new THREE.Mesh(
      new THREE.CircleGeometry(4.1, 24),
      new THREE.MeshStandardMaterial({
        color: '#14b8a6',
        emissive: '#0d9488',
        emissiveIntensity: 0.22,
        roughness: 0.16,
        metalness: 0.2,
      }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.08;
    cenote.add(rim, water);
    group.add(cenote);
    colliders.push({ x: -22.5, z: 2.5, radius: 4.7 });

    // Carved Mayan limestone pillars & ceremonial serpent stelae lining the courtyard
    const pillarCoords: [number, number][] = [
      [-15.5, 16.5], [-15.5, -14.5],
      [15.5, 16.5], [15.5, -14.5],
    ];
    pillarCoords.forEach(([px, pz]) => {
      const col = new THREE.Group();
      col.position.set(px, 0, pz);
      addLocalShadow(col, shadowTex, 1.4);
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.7, 2.1), primaryStoneMat);
      base.position.y = 0.35;
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.35, 5.4, 1.35), primaryStoneMat);
      shaft.position.y = 3.4;
      shaft.castShadow = true;
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.45, 1.52), jadeMat);
      band.position.y = 5.4;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.6, 2.0), primaryStoneMat);
      cap.position.y = 6.35;
      col.add(base, shaft, band, cap);
      group.add(col);
      colliders.push({ x: px, z: pz, radius: 1.2 });
    });

    // Warm ceremonial fire braziers lining the sacbe avenue
    const brazierCoords: [number, number][] = [
      [-5.6, 15.0], [5.6, 15.0],
      [-5.6, -15.0], [5.6, -15.0],
    ];
    brazierCoords.forEach(([bx, bz], idx) => {
      addBrazier(group, bx, bz, primaryStoneMat, goldMat, '#ffbf47', '#ff9f43', shadowTex, flickerLights, idx * 1.4, isSoftwareGl);
      colliders.push({ x: bx, z: bz, radius: 0.75 });
    });

    // 3 Mayan stone sanctuary screens hiding the 3 relics
    // Relics: (-31.5, 11.0), (31.8, -10.5), (-11.2, -33.2)
    const screens: [number, number, number][] = [
      [-26.2, 11.0, Math.PI / 2],
      [26.5, -10.5, Math.PI / 2],
      [-11.2, -28.0, 0],
    ];
    screens.forEach(([sx, sz, rotY]) => {
      const alcove = new THREE.Group();
      alcove.position.set(sx, 0, sz);
      alcove.rotation.y = rotY;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(6.2, 3.5, 0.9), primaryStoneMat);
      wall.position.y = 1.75;
      wall.castShadow = true;
      const frieze = new THREE.Mesh(new THREE.BoxGeometry(6.7, 0.45, 1.15), jadeMat);
      frieze.position.y = 3.7;
      alcove.add(wall, frieze);
      group.add(alcove);
      colliders.push({ x: sx, z: sz, radius: 1.6 });
    });

    // Lush tropical jungle palm perimeter (natural outdoor frame)
    const palmCoords: [number, number, number][] = [
      [-37, 26, 7.6], [-42, 6, 8.8], [-39, -18, 8.2], [-30, -37, 7.8],
      [37, 25, 8.0], [42, 4, 9.0], [38, -20, 8.4], [29, -38, 7.5],
      [-24, 38, 7.2], [24, 37, 7.4], [-48, -32, 9.2], [48, -30, 9.4],
    ];
    palmCoords.forEach(([px, pz, ph]) => {
      group.add(buildJunglePalm(px, pz, ph, shadowTex));
    });

    return primaryStoneMat;
  }

  // ==================== 2. VIKING AGE (Scandinavian Fjord & Drakkar Longship) ====================
  if (era.id === 'viking_age') {
    const stoneSet = texLib.createStoneSet({
      baseColor: '#768391',
      altColor: '#5e6b78',
      mortarColor: '#c9d6e3',
      rows: 6,
      cols: 5,
      repeatX: 10,
      repeatY: 10,
      seed: 104,
      roughBase: 205,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      map: stoneSet.map,
      bumpMap: stoneSet.bumpMap,
      bumpScale: 0.04,
      roughnessMap: stoneSet.roughnessMap,
      color: 0xffffff,
      roughness: 0.86,
    });
    const primaryStoneMat = new THREE.MeshStandardMaterial({
      map: stoneSet.map,
      bumpMap: stoneSet.bumpMap,
      bumpScale: 0.045,
      color: '#9aa8b8',
      roughness: 0.84,
    });
    const darkOakMat = new THREE.MeshStandardMaterial({ color: '#4f3522', roughness: 0.82 });
    const snowGroundMat = new THREE.MeshStandardMaterial({ color: '#cfdce8', roughness: 0.9 });

    // Extended deep cold glacial fjord water horizon
    const fjordWater = new THREE.Mesh(
      new THREE.CircleGeometry(168, 36),
      new THREE.MeshStandardMaterial({
        color: '#183754',
        roughness: 0.22,
        metalness: 0.35,
      }),
    );
    fjordWater.rotation.x = -Math.PI / 2;
    fjordWater.position.y = -0.35;
    group.add(fjordWater);

    // Snow-covered rocky fjord island terrace
    const island = new THREE.Mesh(new THREE.CylinderGeometry(43.8, 46.5, 0.36, 40), floorMat);
    island.position.y = -0.18;
    island.receiveShadow = true;
    group.add(island);

    // Snowy shoreline patches around the rim
    const snowRing = new THREE.Mesh(new THREE.RingGeometry(36.5, 43.8, 40), snowGroundMat);
    snowRing.rotation.x = -Math.PI / 2;
    snowRing.position.y = 0.02;
    group.add(snowRing);

    // Weathered oak plank walkway from spawn to Time Portal
    const walkway = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.06, 52), woodMat);
    walkway.position.set(0, 0.03, -0.5);
    walkway.receiveShadow = true;
    group.add(walkway);

    // Grand Viking Longhouse on the western terrace
    const longhouse = new THREE.Group();
    longhouse.position.set(-22.5, 0, -2.0);
    longhouse.rotation.y = Math.PI / 2;
    const lhBody = new THREE.Mesh(new THREE.BoxGeometry(15.5, 3.8, 7.6), darkOakMat);
    lhBody.position.y = 1.9;
    lhBody.castShadow = true;
    // Pitched snowy timber roof
    const roof = new THREE.Mesh(new THREE.ConeGeometry(6.6, 4.4, 4), new THREE.MeshStandardMaterial({ color: '#3b2b20', roughness: 0.88 }));
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.75, 1.0, 0.96);
    roof.position.y = 5.9;
    const roofSnow = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.2, 4), snowGroundMat);
    roofSnow.rotation.y = Math.PI / 4;
    roofSnow.scale.set(1.75, 1.0, 0.96);
    roofSnow.position.y = 7.05;
    // Warm amber doorway glow
    const doorway = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 2.6, 0.3),
      new THREE.MeshBasicMaterial({ color: '#ffb347' }),
    );
    doorway.position.set(0, 1.3, 3.82);
    // Crossed dragon-head gable horns
    [-7.6, 7.6].forEach((gx) => {
      const hornA = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.1, 0.28), goldMat);
      hornA.position.set(gx, 7.9, 0);
      hornA.rotation.x = 0.55;
      const hornB = hornA.clone();
      hornB.rotation.x = -0.55;
      longhouse.add(hornA, hornB);
    });
    longhouse.add(lhBody, roof, roofSnow, doorway);
    group.add(longhouse);
    colliders.push({ x: -22.5, z: -2.0, radius: 5.5 });

    // Wooden pier extending out into the eastern fjord + Bobbing Drakkar Longship!
    const pier = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.32, 3.4), darkOakMat);
    pier.position.set(45.5, 0.08, -6.0);
    group.add(pier);

    const drakkar = new THREE.Group();
    drakkar.position.set(29.5, -0.05, -49.5);
    drakkar.rotation.y = -0.18;
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 1.7, 17.5, 8), darkOakMat);
    hull.rotation.z = Math.PI / 2;
    hull.scale.set(0.62, 1.0, 1.0);
    hull.position.y = 0.55;
    const prowNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 4.2, 7), darkOakMat);
    prowNeck.position.set(-9.4, 2.6, 0);
    prowNeck.rotation.z = 0.34;
    const dragonHead = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.75), goldMat);
    dragonHead.position.set(-10.2, 4.6, 0);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 11.5, 8), woodMat);
    mast.position.y = 6.0;
    const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 8.2, 8), woodMat);
    yard.rotation.x = Math.PI / 2;
    yard.position.y = 9.8;
    // Bold red-and-cream striped Viking sail
    const sailCanvas = document.createElement('canvas');
    sailCanvas.width = 128;
    sailCanvas.height = 128;
    const sctx = sailCanvas.getContext('2d')!;
    for (let s = 0; s < 8; s++) {
      sctx.fillStyle = s % 2 === 0 ? '#a82222' : '#f1e6d2';
      sctx.fillRect(s * 16, 0, 16, 128);
    }
    const sailTex = new THREE.CanvasTexture(sailCanvas);
    sailTex.colorSpace = THREE.SRGBColorSpace;
    sailTex.userData = { disposable: true };
    const sail = new THREE.Mesh(
      new THREE.PlaneGeometry(7.8, 6.8),
      new THREE.MeshStandardMaterial({ map: sailTex, roughness: 0.85, side: THREE.DoubleSide }),
    );
    sail.rotation.y = Math.PI / 2;
    sail.position.set(0.35, 6.6, 0);
    // Painted shields along gunwale
    for (let s = -5; s <= 5; s += 2) {
      const shield = new THREE.Mesh(
        new THREE.CylinderGeometry(0.52, 0.52, 0.1, 10),
        new THREE.MeshStandardMaterial({ color: s % 4 === 0 ? '#b91c1c' : '#eab308', roughness: 0.65 }),
      );
      shield.rotation.x = Math.PI / 2;
      shield.position.set(s, 1.35, 1.65);
      drakkar.add(shield);
    }
    drakkar.add(hull, prowNeck, dragonHead, mast, yard, sail);
    group.add(drakkar);
    bobbingBoats.push({ group: drakkar, baseY: -0.05, baseRotZ: 0.03, phase: 0.6 });

    // Towering Carved Standing Rune Stones flanking the portal avenue
    const runeStoneCoords: [number, number][] = [
      [-14.5, 15.5], [14.5, 15.5], [-13.5, -18.5], [13.5, -18.5],
    ];
    const runeGlowMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
    runeStoneCoords.forEach(([rx, rz]) => {
      const stone = new THREE.Group();
      stone.position.set(rx, 0, rz);
      addLocalShadow(stone, shadowTex, 1.4);
      const monolith = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.96, 4.4, 6), primaryStoneMat);
      monolith.position.y = 2.2;
      monolith.scale.set(1.0, 1.0, 0.55);
      monolith.castShadow = true;
      const runeLine = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, 0.08), runeGlowMat);
      runeLine.position.set(0, 2.1, 0.45);
      const runeDiag = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.08), runeGlowMat);
      runeDiag.position.set(0.15, 2.55, 0.46);
      runeDiag.rotation.z = 0.55;
      stone.add(monolith, runeLine, runeDiag);
      group.add(stone);
      colliders.push({ x: rx, z: rz, radius: 1.05 });
    });

    // Roaring Viking iron fire braziers along the timber walkway
    const hearthCoords: [number, number][] = [
      [-5.4, 15.0], [5.4, 15.0], [-5.4, -14.5], [5.4, -14.5],
    ];
    hearthCoords.forEach(([bx, bz], idx) => {
      addBrazier(group, bx, bz, darkOakMat, metalMat, '#ff9838', '#ff7b29', shadowTex, flickerLights, idx * 1.3, isSoftwareGl);
      colliders.push({ x: bx, z: bz, radius: 0.75 });
    });

    // 3 Timber-and-stone Viking shield walls hiding the 3 relics
    // Relics: (-31.8, 10.6), (31.5, -11.0), (11.4, -33.2)
    const screens: [number, number, number][] = [
      [-26.6, 10.6, Math.PI / 2],
      [26.2, -11.0, Math.PI / 2],
      [11.4, -28.0, 0],
    ];
    screens.forEach(([sx, sz, rotY]) => {
      const wallGrp = new THREE.Group();
      wallGrp.position.set(sx, 0, sz);
      wallGrp.rotation.y = rotY;
      const palisade = new THREE.Mesh(new THREE.BoxGeometry(6.0, 3.3, 0.8), darkOakMat);
      palisade.position.y = 1.65;
      palisade.castShadow = true;
      const snowTop = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.25, 0.9), snowGroundMat);
      snowTop.position.y = 3.4;
      wallGrp.add(palisade, snowTop);
      group.add(wallGrp);
      colliders.push({ x: sx, z: sz, radius: 1.55 });
    });

    // Dramatic snow-capped fjord mountain peaks on the horizon + snow spruces
    const mtnMat = new THREE.MeshStandardMaterial({ color: '#4c5f73', roughness: 0.92 });
    [
      [-64, -84, 34, 30], [-14, -98, 42, 36], [56, -86, 36, 32],
      [-86, -18, 28, 26], [88, 16, 26, 24],
    ].forEach(([mx, mz, mr, mh]) => {
      const mtn = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 6), mtnMat);
      mtn.position.set(mx, mh * 0.45, mz);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(mr * 0.46, mh * 0.42, 6), snowGroundMat);
      cap.position.set(mx, mh * 0.74, mz);
      group.add(mtn, cap);
    });

    const spruceCoords: [number, number, number][] = [
      [-37, 22, 8.2], [-39, -16, 8.8], [-32, -33, 7.6],
      [37, 20, 8.4], [39, -18, 8.2], [41, -31, 7.4], [-22, 36, 7.2], [22, 35, 7.6],
    ];
    spruceCoords.forEach(([sx, sz, sh]) => {
      group.add(buildSnowSpruce(sx, sz, sh, shadowTex));
    });

    return primaryStoneMat;
  }

  // ==================== 3. SPACE AGE (1969 Apollo 11 Lunar Tranquility Base) ====================
  const regolithSet = texLib.createStoneSet({
    baseColor: '#7a828f',
    altColor: '#636b78',
    mortarColor: '#4e5663',
    rows: 8,
    cols: 8,
    repeatX: 12,
    repeatY: 12,
    seed: 1969,
    roughBase: 230,
  });
  const lunarFloorMat = new THREE.MeshStandardMaterial({
    map: regolithSet.map,
    bumpMap: regolithSet.bumpMap,
    bumpScale: 0.05,
    roughnessMap: regolithSet.roughnessMap,
    color: '#aeb6c4',
    roughness: 0.94,
    metalness: 0.04,
  });
  const primaryStoneMat = new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    roughness: 0.55,
    metalness: 0.48,
  });
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.34,
    metalness: 0.78,
  });
  const kaptonGoldMat = new THREE.MeshStandardMaterial({
    color: '#f5b82e',
    roughness: 0.28,
    metalness: 0.92,
  });

  // Extended lunar surface extending to the dark horizon
  const moonHorizon = new THREE.Mesh(
    new THREE.CircleGeometry(170, 36),
    new THREE.MeshStandardMaterial({ color: '#616975', roughness: 0.97 }),
  );
  moonHorizon.rotation.x = -Math.PI / 2;
  moonHorizon.position.y = -0.18;
  moonHorizon.receiveShadow = true;
  group.add(moonHorizon);

  // Tranquility Base playable crater plain
  const craterPlain = new THREE.Mesh(new THREE.CylinderGeometry(43.5, 44.5, 0.16, 40), lunarFloorMat);
  craterPlain.position.y = -0.08;
  craterPlain.receiveShadow = true;
  group.add(craterPlain);

  // Illuminated lunar rover trackway leading straight to the Time Portal
  const trackway = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.03, 52),
    new THREE.MeshStandardMaterial({
      map: regolithSet.map,
      bumpMap: regolithSet.bumpMap,
      bumpScale: 0.03,
      color: '#4e5868',
      roughness: 0.85,
      metalness: 0.18,
    }),
  );
  trackway.position.set(0, 0.015, -0.5);
  trackway.receiveShadow = true;
  group.add(trackway);

  // Subtle cyan runway beacon strips & titanium tread plates guiding the player
  [-2.35, 2.35].forEach((bx) => {
    for (let z = -22; z <= 22; z += 5.5) {
      const marker = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.08, 0.55),
        new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
      );
      marker.position.set(bx, 0.04, z);
      group.add(marker);
    }
  });
  for (let z = -19.25; z <= 19.25; z += 5.5) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.04, 0.22), titaniumMat);
    rib.position.set(0, 0.025, z);
    group.add(rib);
  }

  // Sculpted lunar crater rings around the perimeter & distant lunar ridges
  const craterMat = new THREE.MeshStandardMaterial({ color: '#757e8c', roughness: 0.95 });
  [
    [-26, 24, 3.8], [28, 22, 4.4], [-34, -6, 4.8], [34, 4, 4.2], [-22, -32, 3.6],
  ].forEach(([cx, cz, cr]) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(cr, 0.42, 7, 18), craterMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(cx, 0.12, cz);
    group.add(rim);
  });
  [
    [-68, -88, 28, 16], [0, -104, 38, 20], [66, -82, 30, 17],
    [-86, 12, 24, 13], [86, -8, 26, 14],
  ].forEach(([mx, mz, mr, mh]) => {
    const ridge = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 7), craterMat);
    ridge.scale.set(1.6, 0.72, 1.1);
    ridge.position.set(mx, mh * 0.25, mz);
    group.add(ridge);
  });

  // Iconic Apollo Lunar Module ("Eagle") on the eastern flank!
  const lander = new THREE.Group();
  lander.position.set(16.8, 0, -14.8);
  lander.rotation.y = -0.58;
  addLocalShadow(lander, shadowTex, 4.2);

  // Descent stage wrapped in gold Kapton thermal foil
  const descentStage = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.55, 1.8, 8), kaptonGoldMat);
  descentStage.position.y = 2.05;
  descentStage.castShadow = true;
  lander.add(descentStage);

  // Descent engine nozzle underneath
  const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.05, 12, 1, true), metalMat);
  nozzle.position.y = 0.85;
  lander.add(nozzle);

  // 4 splayed landing legs with circular lunar footpads
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.1, 6), kaptonGoldMat);
    strut.position.set(Math.cos(ang) * 2.55, 1.25, Math.sin(ang) * 2.55);
    strut.rotation.z = Math.cos(ang) * -0.52;
    strut.rotation.x = Math.sin(ang) * 0.52;
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.14, 12), kaptonGoldMat);
    pad.position.set(Math.cos(ang) * 3.35, 0.07, Math.sin(ang) * 3.35);
    lander.add(strut, pad);
  }

  // Ascent crew cabin with angled metallic hull & dark triangular viewports
  const ascentCabin = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.9, 2.05, 6), titaniumMat);
  ascentCabin.position.y = 3.95;
  ascentCabin.castShadow = true;
  const winMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.12, metalness: 0.9 });
  [-0.55, 0.55].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.42, 0.12), winMat);
    win.position.set(wx, 4.15, 1.58);
    lander.add(win);
  });
  const topRadar = new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), titaniumMat);
  topRadar.rotation.x = Math.PI;
  topRadar.position.set(0, 5.45, 0.4);
  lander.add(ascentCabin, topRadar);
  group.add(lander);
  colliders.push({ x: 16.8, z: -14.8, radius: 3.6 });

  // Rotating Deep-Space Telemetry Dish on the western flank
  const dishTower = new THREE.Group();
  dishTower.position.set(-16.2, 0, -14.2);
  addLocalShadow(dishTower, shadowTex, 2.0);
  const tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 1.4, 8), titaniumMat);
  tBase.position.y = 0.7;
  const tMast = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 3.2, 8), titaniumMat);
  tMast.position.y = 2.8;
  const dishSpinner = new THREE.Group();
  dishSpinner.position.y = 4.5;
  const paraboloid = new THREE.Mesh(
    new THREE.SphereGeometry(2.1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.36, metalness: 0.6, side: THREE.DoubleSide }),
  );
  paraboloid.rotation.x = Math.PI * 0.65;
  const feedHorn = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.25, 8), kaptonGoldMat);
  feedHorn.position.set(0, 0.45, 0.85);
  feedHorn.rotation.x = 0.5;
  dishSpinner.add(paraboloid, feedHorn);
  dishTower.add(tBase, tMast, dishSpinner);
  group.add(dishTower);
  rotatingProps.push({ mesh: dishSpinner, speed: 0.32, axis: 'y' });
  colliders.push({ x: -16.2, z: -14.2, radius: 1.8 });

  // Iconic Lunar Mission Flag (held taut by horizontal top rod in vacuum)
  const flagGrp = new THREE.Group();
  flagGrp.position.set(7.4, 0, 15.8);
  flagGrp.rotation.y = -0.35;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.1, 8), titaniumMat);
  pole.position.y = 1.55;
  const crossRod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 6), titaniumMat);
  crossRod.rotation.z = Math.PI / 2;
  crossRod.position.set(0.75, 3.05, 0);
  const flagBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 0.88),
    new THREE.MeshStandardMaterial({ color: '#1d4ed8', emissive: '#1e3a8a', emissiveIntensity: 0.25, roughness: 0.55, side: THREE.DoubleSide }),
  );
  flagBanner.position.set(0.74, 2.6, 0);
  const flagStripe = new THREE.Mesh(
    new THREE.PlaneGeometry(1.42, 0.22),
    new THREE.MeshBasicMaterial({ color: '#f5c542', side: THREE.DoubleSide }),
  );
  flagStripe.position.set(0.74, 2.6, 0.015);
  flagGrp.add(pole, crossRod, flagBanner, flagStripe);
  group.add(flagGrp);
  colliders.push({ x: 7.4, z: 15.8, radius: 0.55 });

  // Glowing Earthrise suspended dramatically over the lunar ridge!
  const earthGrp = new THREE.Group();
  earthGrp.position.set(-22, 27, -112);
  const earthTex = createEarthriseTexture();
  const earthMesh = new THREE.Mesh(
    new THREE.SphereGeometry(11.5, 24, 18),
    new THREE.MeshBasicMaterial({ map: earthTex, fog: false }),
  );
  const earthHalo = new THREE.Mesh(
    new THREE.SphereGeometry(12.35, 20, 14),
    new THREE.MeshBasicMaterial({
      color: '#60a5fa',
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    }),
  );
  earthGrp.add(earthMesh, earthHalo);
  group.add(earthGrp);
  rotatingProps.push({ mesh: earthMesh, speed: 0.04, axis: 'y' });

  // Illuminated lunar research base floodlight towers
  [
    [-6.2, 14.5], [6.2, 14.5], [-6.2, -14.5], [6.2, -14.5],
  ].forEach(([lx, lz], idx) => {
    const post = new THREE.Group();
    post.position.set(lx, 0, lz);
    const poleM = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 2.6, 8), titaniumMat);
    poleM.position.y = 1.3;
    const lampHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.28, 0.34),
      new THREE.MeshBasicMaterial({ color: '#bae6fd' }),
    );
    lampHead.position.y = 2.68;
    post.add(poleM, lampHead);
    group.add(post);

    const pt = new THREE.PointLight('#bae6fd', isSoftwareGl ? 5.5 : 7.5, 19, 1.45);
    pt.position.set(lx, 2.9, lz);
    group.add(pt);
    flickerLights.push({
      light: pt,
      flameMesh: lampHead,
      baseIntensity: isSoftwareGl ? 5.5 : 7.5,
      baseScale: 1.0,
      phase: idx * 1.1,
    });
    colliders.push({ x: lx, z: lz, radius: 0.55 });
  });

  // 3 Basalt/titanium lunar boulder ridges shielding the 3 hidden relics
  // Relics: (-31.8, 10.4), (31.6, -10.8), (11.2, -33.4)
  const lunarScreens: [number, number, number][] = [
    [-26.5, 10.4, Math.PI / 2],
    [26.2, -10.8, Math.PI / 2],
    [11.2, -28.0, 0],
  ];
  lunarScreens.forEach(([sx, sz, rotY]) => {
    const rockGrp = new THREE.Group();
    rockGrp.position.set(sx, 0, sz);
    rockGrp.rotation.y = rotY;
    const rockA = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2, 0), craterMat);
    rockA.scale.set(1.5, 0.9, 0.75);
    rockA.position.set(-1.1, 1.3, 0);
    const rockB = new THREE.Mesh(new THREE.DodecahedronGeometry(1.85, 0), craterMat);
    rockB.scale.set(1.4, 0.85, 0.72);
    rockB.position.set(1.3, 1.1, 0.1);
    rockGrp.add(rockA, rockB);
    group.add(rockGrp);
    colliders.push({ x: sx, z: sz, radius: 1.8 });
  });

  return primaryStoneMat;
}
