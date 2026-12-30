import * as THREE from 'three';
import type {
  ArchaeologicalPlaqueDefinition,
  ChestStyle,
  EraId,
  SecretChestDefinition,
  SecretLeverDefinition,
  WorldCollider,
} from '../types/game';
import type { InteractableHandle } from './eraBuilders';

export interface NightSkySystem {
  group: THREE.Group;
  starPoints: THREE.Points;
  starMat: THREE.PointsMaterial;
  moonGroup: THREE.Group;
  moonMat: THREE.MeshBasicMaterial;
  moonHaloMat: THREE.SpriteMaterial;
  fireflyPoints: THREE.Points;
  fireflyMat: THREE.PointsMaterial;
  update: (
    dt: number,
    elapsed: number,
    phase: number,
    starOpacity: number,
    fireflyOpacity: number,
    nightFactor: number,
    snap?: boolean,
  ) => void;
}

export interface LeverVisualHandle {
  id: string;
  pivot: THREE.Group;
  indicatorMat: THREE.MeshStandardMaterial;
  activated: boolean;
  currentAngle: number;
}

export interface ChestVisualHandle {
  id: string;
  lidPivot: THREE.Group;
  lockMat: THREE.MeshStandardMaterial;
  treasureGlow: THREE.Mesh;
  glowRing: THREE.Mesh;
  unlocked: boolean;
  opened: boolean;
  currentLidAngle: number;
}

export interface AnimatedAnimal {
  group: THREE.Group;
  kind: 'quadruped' | 'bird_ground' | 'koi' | 'butterfly' | 'owl' | 'cat';
  centerX: number;
  centerZ: number;
  radiusX: number;
  radiusZ: number;
  baseY: number;
  speed: number;
  phase: number;
  legs?: THREE.Object3D[];
  wings?: [THREE.Object3D, THREE.Object3D];
  tail?: THREE.Object3D;
  head?: THREE.Object3D;
}

function createPlaqueInscriptionTexture(
  bgHex: string,
  borderHex: string,
  inkHex: string,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 236, 172);
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, 216, 152);

  // Decorative top emblem
  ctx.fillStyle = borderHex;
  ctx.beginPath();
  ctx.arc(128, 42, 9, 0, Math.PI * 2);
  ctx.fill();

  // Carved inscription lines
  ctx.fillStyle = inkHex;
  const rows = [68, 92, 116, 140];
  rows.forEach((y, i) => {
    const w = i === rows.length - 1 ? 112 : 168 - (i % 2) * 18;
    ctx.fillRect(128 - w / 2, y, w, 6);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.disposable = true;
  return tex;
}

function createMoonTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(116, 112, 16, 128, 128, 124);
  grad.addColorStop(0, '#fffef4');
  grad.addColorStop(0.65, '#e8edf7');
  grad.addColorStop(1, '#bcc7db');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle lunar maria craters
  const craters = [
    [92, 88, 28, 0.14],
    [154, 112, 22, 0.12],
    [118, 156, 32, 0.11],
    [164, 164, 14, 0.15],
    [82, 144, 16, 0.1],
  ];
  for (const [cx, cy, r, a] of craters) {
    ctx.fillStyle = `rgba(110, 125, 155, ${a})`;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.disposable = true;
  return tex;
}

function buildMiniGlowRing(colorHex: string, radius: number): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(colorHex),
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(radius * 0.8, radius, 26), mat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  return ring;
}

function addGroundShadow(parent: THREE.Object3D, shadowTex: THREE.Texture, radius: number): void {
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 18),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.02;
  parent.add(disc);
}

// ==================== STARRY NIGHT SKY, MOON & FIREFLIES ====================

export function createNightSkyAndFireflies(
  softParticleTex: THREE.Texture,
  arenaRadius: number,
): NightSkySystem {
  const group = new THREE.Group();

  // 1. Starfield dome (440 crisp stars across upper hemisphere)
  const starCount = 440;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const palette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#cfe4ff'),
    new THREE.Color('#fff2cc'),
    new THREE.Color('#b8d4ff'),
  ];
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    // Populate from just above horizon (4deg) up to zenith so stars fill forward vista
    const u = 0.06 + Math.random() * 0.92;
    const phi = Math.acos(u);
    const r = 166 + (Math.random() - 0.5) * 8;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const col = palette[i % palette.length];
    const bright = 0.72 + Math.random() * 0.28;
    starCol[i * 3] = col.r * bright;
    starCol[i * 3 + 1] = col.g * bright;
    starCol[i * 3 + 2] = col.b * bright;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const starMat = new THREE.PointsMaterial({
    size: 3.1,
    map: softParticleTex,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    sizeAttenuation: true,
  });
  const starPoints = new THREE.Points(starGeo, starMat);
  starPoints.frustumCulled = false;
  group.add(starPoints);

  // 2. Moon + soft lunar halo
  const moonGroup = new THREE.Group();
  const moonTex = createMoonTexture();
  const moonMat = new THREE.MeshBasicMaterial({
    map: moonTex,
    color: new THREE.Color('#f4f8ff'),
    transparent: true,
    opacity: 0,
    fog: false,
  });
  const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(6.8, 24, 20), moonMat);
  moonGroup.add(moonMesh);

  const moonHaloMat = new THREE.SpriteMaterial({
    map: softParticleTex,
    color: new THREE.Color('#9ec5ff'),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const moonHalo = new THREE.Sprite(moonHaloMat);
  moonHalo.scale.set(28, 28, 1);
  moonGroup.add(moonHalo);
  group.add(moonGroup);

  // 3. Courtyard nocturnal fireflies (72 drifting glowing motes)
  const ffCount = 72;
  const ffPos = new Float32Array(ffCount * 3);
  const ffBase = new Float32Array(ffCount * 4); // x, y, z, phase
  const spreadR = Math.max(24, arenaRadius - 4);
  for (let i = 0; i < ffCount; i++) {
    const a = (i / ffCount) * Math.PI * 2 + Math.random() * 0.5;
    const rad = 8 + Math.random() * (spreadR - 8);
    const x = Math.cos(a) * rad;
    const y = 0.75 + Math.random() * 3.8;
    const z = Math.sin(a) * rad;
    ffPos[i * 3] = x;
    ffPos[i * 3 + 1] = y;
    ffPos[i * 3 + 2] = z;
    ffBase[i * 4] = x;
    ffBase[i * 4 + 1] = y;
    ffBase[i * 4 + 2] = z;
    ffBase[i * 4 + 3] = Math.random() * Math.PI * 2;
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const fireflyMat = new THREE.PointsMaterial({
    size: 0.42,
    map: softParticleTex,
    color: new THREE.Color('#d9ff78'),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const fireflyPoints = new THREE.Points(ffGeo, fireflyMat);
  fireflyPoints.frustumCulled = false;
  group.add(fireflyPoints);

  const update = (
    dt: number,
    elapsed: number,
    phase: number,
    starOpacity: number,
    fireflyOpacity: number,
    nightFactor: number,
    snap = false,
  ) => {
    const k = snap ? 1 : 1 - Math.exp(-8.5 * dt);
    const twinkle = 0.88 + Math.sin(elapsed * 2.1) * 0.12;
    starMat.opacity = THREE.MathUtils.lerp(starMat.opacity, starOpacity * twinkle, k);
    starPoints.visible = starMat.opacity > 0.015;
    starPoints.rotation.y = elapsed * 0.0045;

    // Moon arcs gracefully across the forward mid-sky so it frames landmarks dramatically
    const moonAngle = (phase - 0.5) * Math.PI * 2 + Math.PI;
    const moonAlt = Math.max(14, 24 + Math.cos(moonAngle) * 14);
    const moonX = -24 + Math.sin(moonAngle) * 44;
    const moonZ = -126;
    moonGroup.position.set(moonX, moonAlt, moonZ);
    const targetMoonOp = THREE.MathUtils.clamp((nightFactor - 0.15) / 0.45, 0, 1);
    moonMat.opacity = THREE.MathUtils.lerp(moonMat.opacity, targetMoonOp, k);
    moonHaloMat.opacity = THREE.MathUtils.lerp(moonHaloMat.opacity, targetMoonOp * 0.54, k);
    moonGroup.visible = moonMat.opacity > 0.015;

    const targetFfOp = fireflyOpacity * (0.76 + Math.sin(elapsed * 3.2) * 0.24);
    fireflyMat.opacity = THREE.MathUtils.lerp(fireflyMat.opacity, targetFfOp, k);
    fireflyPoints.visible = fireflyMat.opacity > 0.02;

    if (fireflyPoints.visible) {
      const attr = ffGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < ffCount; i++) {
        const bx = ffBase[i * 4];
        const by = ffBase[i * 4 + 1];
        const bz = ffBase[i * 4 + 2];
        const ph = ffBase[i * 4 + 3];
        attr.setXYZ(
          i,
          bx + Math.sin(elapsed * 0.75 + ph) * 1.15,
          by + Math.sin(elapsed * 1.35 + ph * 1.7) * 0.55,
          bz + Math.cos(elapsed * 0.65 + ph) * 1.15,
        );
      }
      attr.needsUpdate = true;
    }
  };

  return {
    group,
    starPoints,
    starMat,
    moonGroup,
    moonMat,
    moonHaloMat,
    fireflyPoints,
    fireflyMat,
    update,
  };
}

// ==================== ARCHAEOLOGICAL PLAQUES ====================

export function buildArchaeologicalPlaque(
  plaque: ArchaeologicalPlaqueDefinition,
  shadowTex: THREE.Texture,
  stoneMat: THREE.Material,
  woodMat: THREE.Material,
  accentHex: string,
): { group: THREE.Group; handle: InteractableHandle } {
  const g = new THREE.Group();
  g.position.set(plaque.position.x, 0, plaque.position.z);
  g.rotation.y = plaque.rotationY;
  addGroundShadow(g, shadowTex, 1.15);

  const glowRing = buildMiniGlowRing(accentHex, 1.15);
  g.add(glowRing);

  const accentMeshes: THREE.Mesh[] = [];
  const brassMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c89f4c'),
    roughness: 0.34,
    metalness: 0.78,
  });

  if (plaque.style === 'wood_shrine') {
    // Traditional wooden roofed sanctuary plaque
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 0.55), stoneMat);
    base.position.y = 0.12;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    for (const sx of [-0.58, 0.58]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 1.85, 8), woodMat);
      post.position.set(sx, 1.05, 0);
      post.castShadow = true;
      g.add(post);
    }

    const boardTex = createPlaqueInscriptionTexture('#3b2316', '#e0a94c', '#f5e2c0');
    const boardMat = new THREE.MeshStandardMaterial({
      map: boardTex,
      roughness: 0.65,
      metalness: 0.08,
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.82, 0.1), boardMat);
    board.position.set(0, 1.32, 0);
    board.castShadow = true;
    g.add(board);
    accentMeshes.push(board);

    const roofMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#8f2424'),
      roughness: 0.55,
      metalness: 0.1,
    });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.16, 0.74), roofMat);
    roof.position.set(0, 1.98, 0);
    roof.castShadow = true;
    g.add(roof);
  } else if (plaque.style === 'iron_victorian') {
    // Cast-iron Victorian street/museum plaque
    const ironMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#2a313a'),
      roughness: 0.42,
      metalness: 0.72,
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 0.3, 10), ironMat);
    base.position.y = 0.15;
    base.castShadow = true;
    g.add(base);

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 1.35, 10), ironMat);
    pillar.position.y = 0.9;
    pillar.castShadow = true;
    g.add(pillar);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.88, 0.12), brassMat);
    frame.position.set(0, 1.54, 0);
    frame.castShadow = true;
    g.add(frame);

    const faceTex = createPlaqueInscriptionTexture('#1c3354', '#d8b467', '#edf3fa');
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(1.12, 0.74),
      new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.38, metalness: 0.2 }),
    );
    face.position.set(0, 1.54, 0.068);
    g.add(face);
    accentMeshes.push(frame);
  } else {
    // Classical marble or carved ancient stone stele
    const isMarble = plaque.style === 'marble';
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.34, 0.62), stoneMat);
    plinth.position.y = 0.17;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    g.add(plinth);

    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.14, 1.58, 0.26), stoneMat);
    slab.position.y = 1.12;
    slab.castShadow = true;
    slab.receiveShadow = true;
    g.add(slab);

    const cap = new THREE.Mesh(
      isMarble
        ? new THREE.ConeGeometry(0.84, 0.42, 4)
        : new THREE.CylinderGeometry(0.56, 0.56, 0.26, 16, 1, false, 0, Math.PI),
      stoneMat,
    );
    if (isMarble) {
      cap.position.set(0, 2.08, 0);
      cap.rotation.y = Math.PI / 4;
    } else {
      cap.rotation.x = Math.PI / 2;
      cap.rotation.z = Math.PI / 2;
      cap.position.set(0, 1.9, 0);
    }
    cap.castShadow = true;
    g.add(cap);

    const tabletTex = createPlaqueInscriptionTexture(
      isMarble ? '#ece6da' : '#6c5840',
      '#c89d47',
      isMarble ? '#3d352a' : '#f2d9a0',
    );
    const tablet = new THREE.Mesh(
      new THREE.PlaneGeometry(0.88, 1.14),
      new THREE.MeshStandardMaterial({ map: tabletTex, roughness: 0.58, metalness: 0.18 }),
    );
    tablet.position.set(0, 1.18, 0.138);
    g.add(tablet);
    accentMeshes.push(slab);
  }

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 2.35, 1.15),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 1.15;
  g.add(hitMesh);

  const handle: InteractableHandle = {
    id: plaque.id,
    kind: 'plaque',
    label: `קרא שלט ארכיאולוגי: ${plaque.title}`,
    hitMesh,
    group: g,
    position: new THREE.Vector3(plaque.position.x, 1.25, plaque.position.z),
    glowRing,
    baseEmissiveMeshes: accentMeshes,
  };

  return { group: g, handle };
}

// ==================== SECRET MECHANICAL LEVER ====================

export function buildSecretLever(
  lever: SecretLeverDefinition,
  shadowTex: THREE.Texture,
  stoneMat: THREE.Material,
  metalMat: THREE.Material,
  goldMat: THREE.Material,
): { group: THREE.Group; handle: InteractableHandle; visual: LeverVisualHandle } {
  const g = new THREE.Group();
  g.position.set(lever.position.x, 0, lever.position.z);
  g.rotation.y = lever.rotationY;
  addGroundShadow(g, shadowTex, 1.1);

  const glowRing = buildMiniGlowRing('#f59e0b', 1.1);
  g.add(glowRing);

  // Heavy beveled pedestal housing
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.3, 1.05), stoneMat);
  base.position.y = 0.15;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.72, 0.72), stoneMat);
  housing.position.y = 0.64;
  housing.castShadow = true;
  housing.receiveShadow = true;
  g.add(housing);

  // Metal gear track plate on top
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.56), metalMat);
  plate.position.y = 1.02;
  plate.castShadow = true;
  g.add(plate);

  // Rotating drum + lever arm
  const pivot = new THREE.Group();
  pivot.position.set(0, 1.06, 0);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.32, 12), metalMat);
  drum.rotation.z = Math.PI / 2;
  pivot.add(drum);

  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.08, 10), metalMat);
  arm.position.y = 0.54;
  arm.castShadow = true;
  pivot.add(arm);

  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), goldMat);
  knob.position.y = 1.08;
  knob.castShadow = true;
  pivot.add(knob);

  pivot.rotation.x = -0.6;
  g.add(pivot);

  // Indicator crystal on front face (amber when unpulled -> bright emerald when pulled)
  const indicatorMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f59e0b'),
    emissive: new THREE.Color('#d97706'),
    emissiveIntensity: 0.75,
    roughness: 0.25,
    metalness: 0.3,
  });
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), indicatorMat);
  gem.position.set(0, 0.68, 0.39);
  g.add(gem);

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 2.25, 1.55),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 1.1;
  g.add(hitMesh);

  const handle: InteractableHandle = {
    id: lever.id,
    kind: 'lever',
    label: lever.prompt,
    hitMesh,
    group: g,
    position: new THREE.Vector3(lever.position.x, 1.25, lever.position.z),
    glowRing,
    baseEmissiveMeshes: [knob, gem],
  };

  const visual: LeverVisualHandle = {
    id: lever.id,
    pivot,
    indicatorMat,
    activated: false,
    currentAngle: -0.6,
  };

  return { group: g, handle, visual };
}

// ==================== SECRET TREASURE CHEST ====================

function getChestPalette(style: ChestStyle): { body: string; trim: string } {
  switch (style) {
    case 'sandstone_gold':
      return { body: '#c29b58', trim: '#e7bd52' };
    case 'marble_bronze':
      return { body: '#d8d2c7', trim: '#9a7038' };
    case 'iron_oak':
      return { body: '#4a3221', trim: '#4b5563' };
    case 'lacquer_red':
      return { body: '#8f1d1d', trim: '#e5b84b' };
    case 'walnut_brass':
    default:
      return { body: '#5a3822', trim: '#cfa14b' };
  }
}

export function buildSecretChest(
  chest: SecretChestDefinition,
  shadowTex: THREE.Texture,
): { group: THREE.Group; handle: InteractableHandle; visual: ChestVisualHandle } {
  const g = new THREE.Group();
  g.position.set(chest.position.x, 0, chest.position.z);
  g.rotation.y = chest.rotationY;
  addGroundShadow(g, shadowTex, 1.35);

  const glowRing = buildMiniGlowRing('#f5c542', 1.25);
  g.add(glowRing);

  const pal = getChestPalette(chest.style);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(pal.body),
    roughness: 0.62,
    metalness: 0.14,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(pal.trim),
    roughness: 0.3,
    metalness: 0.82,
  });

  // Stone base plinth
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(1.72, 0.16, 1.18),
    new THREE.MeshStandardMaterial({ color: '#47433d', roughness: 0.85, metalness: 0.06 }),
  );
  plinth.position.y = 0.08;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Lower chest box
  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.68, 0.92), bodyMat);
  lower.position.y = 0.5;
  lower.castShadow = true;
  lower.receiveShadow = true;
  g.add(lower);

  // Metallic side reinforcement bands
  for (const sx of [-0.62, 0, 0.62]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.71, 0.96), trimMat);
    band.position.set(sx, 0.5, 0);
    g.add(band);
  }

  // Front lock clasp (iron gray when locked -> radiant gold when unlocked)
  const lockMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#6b7280'),
    emissive: new THREE.Color('#374151'),
    emissiveIntensity: 0.25,
    roughness: 0.32,
    metalness: 0.85,
  });
  const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.08), lockMat);
  lockPlate.position.set(0, 0.76, 0.48);
  g.add(lockPlate);

  // Interior treasure mound & golden light glow
  const treasureGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 14, 10),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ffe066'),
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 1.35,
      roughness: 0.2,
      metalness: 0.85,
    }),
  );
  treasureGlow.scale.set(1.25, 0.48, 0.78);
  treasureGlow.position.set(0, 0.82, 0);
  treasureGlow.visible = false;
  g.add(treasureGlow);

  // Articulated hinged lid (pivoted at back edge y=0.84, z=-0.46)
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.84, -0.46);

  const lidArch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 1.46, 14, 1, false, 0, Math.PI),
    bodyMat,
  );
  lidArch.rotation.z = Math.PI / 2;
  lidArch.position.set(0, 0, 0.46);
  lidArch.castShadow = true;
  lidPivot.add(lidArch);

  for (const sx of [-0.62, 0, 0.62]) {
    const lidBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.485, 0.485, 0.1, 14, 1, false, 0, Math.PI),
      trimMat,
    );
    lidBand.rotation.z = Math.PI / 2;
    lidBand.position.set(sx, 0, 0.46);
    lidPivot.add(lidBand);
  }
  g.add(lidPivot);

  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 1.75, 1.45),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 0.85;
  g.add(hitMesh);

  const handle: InteractableHandle = {
    id: chest.id,
    kind: 'chest',
    label: `תיבה סודית: ${chest.title}`,
    hitMesh,
    group: g,
    position: new THREE.Vector3(chest.position.x, 1.0, chest.position.z),
    glowRing,
    baseEmissiveMeshes: [lockPlate],
  };

  const visual: ChestVisualHandle = {
    id: chest.id,
    lidPivot,
    lockMat,
    treasureGlow,
    glowRing,
    unlocked: false,
    opened: false,
    currentLidAngle: 0,
  };

  return { group: g, handle, visual };
}

// ==================== ERA-SPECIFIC ARTICULATED WILDLIFE ====================

function buildQuadruped(
  bodyColor: string,
  accentColor: string,
  scale: number,
  variant: 'camel' | 'goat' | 'horse' | 'deer',
  shadowTex: THREE.Texture,
): { group: THREE.Group; legs: THREE.Object3D[]; head: THREE.Object3D; tail: THREE.Object3D } {
  const g = new THREE.Group();
  addGroundShadow(g, shadowTex, 0.95 * scale);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(bodyColor),
    roughness: 0.78,
    metalness: 0.04,
  });
  const accMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentColor),
    roughness: 0.65,
    metalness: 0.08,
  });

  const bodyLen = variant === 'camel' ? 1.55 : variant === 'horse' ? 1.5 : 1.1;
  const legH = variant === 'camel' ? 1.12 : variant === 'horse' ? 0.96 : 0.65;

  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.56 * scale, 0.54 * scale, bodyLen * scale),
    bodyMat,
  );
  torso.position.y = (legH + 0.25) * scale;
  torso.castShadow = true;
  g.add(torso);

  if (variant === 'camel') {
    const hump = new THREE.Mesh(new THREE.SphereGeometry(0.36 * scale, 10, 8), bodyMat);
    hump.scale.set(0.85, 1.05, 1.15);
    hump.position.set(0, (legH + 0.58) * scale, 0);
    g.add(hump);

    const blanket = new THREE.Mesh(
      new THREE.BoxGeometry(0.62 * scale, 0.36 * scale, 0.64 * scale),
      accMat,
    );
    blanket.position.set(0, (legH + 0.36) * scale, 0);
    g.add(blanket);
  }

  // Neck + Head group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, (legH + 0.38) * scale, (bodyLen * 0.45) * scale);

  const neckH = variant === 'camel' ? 0.85 : variant === 'horse' ? 0.65 : 0.45;
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11 * scale, 0.16 * scale, neckH * scale, 8),
    bodyMat,
  );
  neck.position.set(0, (neckH * 0.45) * scale, 0.14 * scale);
  neck.rotation.x = 0.35;
  headGroup.add(neck);

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.24 * scale, 0.24 * scale, 0.44 * scale),
    bodyMat,
  );
  head.position.set(0, (neckH * 0.86) * scale, 0.34 * scale);
  headGroup.add(head);

  if (variant === 'goat' || variant === 'deer') {
    for (const sx of [-0.09, 0.09]) {
      const horn = new THREE.Mesh(
        new THREE.CylinderGeometry(
          0.02 * scale,
          0.032 * scale,
          (variant === 'deer' ? 0.5 : 0.32) * scale,
          6,
        ),
        accMat,
      );
      horn.position.set(sx * scale, (neckH * 1.1) * scale, 0.24 * scale);
      horn.rotation.z = sx > 0 ? -0.35 : 0.35;
      horn.rotation.x = -0.25;
      headGroup.add(horn);
    }
  }
  g.add(headGroup);

  // 4 Articulated legs
  const legs: THREE.Object3D[] = [];
  const legOffsets: [number, number][] = [
    [-0.2 * scale, bodyLen * 0.35 * scale],
    [0.2 * scale, bodyLen * 0.35 * scale],
    [-0.2 * scale, -bodyLen * 0.35 * scale],
    [0.2 * scale, -bodyLen * 0.35 * scale],
  ];
  for (const [lx, lz] of legOffsets) {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, legH * scale, lz);
    const legMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065 * scale, 0.05 * scale, legH * scale, 7),
      bodyMat,
    );
    legMesh.position.y = -(legH * 0.5) * scale;
    legMesh.castShadow = true;
    legPivot.add(legMesh);
    g.add(legPivot);
    legs.push(legPivot);
  }

  // Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, (legH + 0.3) * scale, -(bodyLen * 0.5) * scale);
  const tailMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03 * scale, 0.045 * scale, 0.45 * scale, 6),
    accMat,
  );
  tailMesh.position.set(0, -0.2 * scale, -0.08 * scale);
  tailMesh.rotation.x = -0.4;
  tailPivot.add(tailMesh);
  g.add(tailPivot);

  return { group: g, legs, head: headGroup, tail: tailPivot };
}

function buildGroundBird(
  bodyColor: string,
  accentColor: string,
  scale: number,
  variant: 'peacock' | 'crane' | 'pigeon',
  shadowTex: THREE.Texture,
): { group: THREE.Group; head: THREE.Object3D; tail: THREE.Object3D; legs: THREE.Object3D[] } {
  const g = new THREE.Group();
  addGroundShadow(g, shadowTex, 0.48 * scale);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(bodyColor),
    roughness: 0.62,
    metalness: variant === 'peacock' ? 0.35 : 0.08,
  });
  const accMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentColor),
    roughness: 0.5,
    metalness: variant === 'peacock' ? 0.42 : 0.08,
  });

  const legH = variant === 'crane' ? 0.72 : variant === 'peacock' ? 0.42 : 0.22;
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.28 * scale, 10, 8), bodyMat);
  body.scale.set(0.85, 0.8, 1.35);
  body.position.y = (legH + 0.22) * scale;
  body.castShadow = true;
  g.add(body);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, (legH + 0.34) * scale, 0.28 * scale);
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(
      0.045 * scale,
      0.065 * scale,
      (variant === 'crane' ? 0.62 : 0.34) * scale,
      7,
    ),
    bodyMat,
  );
  neck.position.y = (variant === 'crane' ? 0.28 : 0.16) * scale;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.1 * scale, 8, 8), bodyMat);
  head.position.set(0, (variant === 'crane' ? 0.58 : 0.34) * scale, 0.05 * scale);
  headGroup.add(head);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.038 * scale, 0.18 * scale, 6), accMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, (variant === 'crane' ? 0.57 : 0.33) * scale, 0.18 * scale);
  headGroup.add(beak);
  g.add(headGroup);

  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, (legH + 0.24) * scale, -0.3 * scale);
  if (variant === 'peacock') {
    const fan = new THREE.Mesh(
      new THREE.CircleGeometry(0.75 * scale, 14, 0, Math.PI),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#138a72'),
        emissive: new THREE.Color('#0c4a6e'),
        emissiveIntensity: 0.22,
        roughness: 0.42,
        metalness: 0.38,
        side: THREE.DoubleSide,
      }),
    );
    fan.rotation.x = -0.35;
    fan.position.y = 0.05 * scale;
    tailGroup.add(fan);
  } else {
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11 * scale, 0.38 * scale, 6), accMat);
    tail.rotation.x = -Math.PI * 0.65;
    tail.position.z = -0.14 * scale;
    tailGroup.add(tail);
  }
  g.add(tailGroup);

  const legs: THREE.Object3D[] = [];
  for (const sx of [-0.09 * scale, 0.09 * scale]) {
    const lp = new THREE.Group();
    lp.position.set(sx, legH * scale, 0);
    const lm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025 * scale, 0.025 * scale, legH * scale, 5),
      accMat,
    );
    lm.position.y = -(legH * 0.5) * scale;
    lp.add(lm);
    g.add(lp);
    legs.push(lp);
  }

  return { group: g, head: headGroup, tail: tailGroup, legs };
}

function buildKoiFish(colorHex: string): { group: THREE.Group; tail: THREE.Object3D } {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    roughness: 0.28,
    metalness: 0.15,
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mat);
  body.scale.set(0.68, 0.52, 2.05);
  g.add(body);

  const tailPivot = new THREE.Group();
  tailPivot.position.z = -0.32;
  const fin = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.28, 4),
    new THREE.MeshStandardMaterial({ color: '#fff7ed', roughness: 0.35 }),
  );
  fin.rotation.x = Math.PI / 2;
  fin.scale.set(0.25, 1, 1);
  fin.position.z = -0.14;
  tailPivot.add(fin);
  g.add(tailPivot);

  return { group: g, tail: tailPivot };
}

function buildButterfly(colorHex: string): {
  group: THREE.Group;
  wings: [THREE.Object3D, THREE.Object3D];
} {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.16, 6),
    new THREE.MeshBasicMaterial({ color: '#27272a' }),
  );
  body.rotation.x = Math.PI / 2;
  g.add(body);

  const wingMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(colorHex),
    side: THREE.DoubleSide,
  });
  const leftPivot = new THREE.Group();
  const lw = new THREE.Mesh(new THREE.CircleGeometry(0.14, 8), wingMat);
  lw.rotation.x = -Math.PI / 2;
  lw.position.x = -0.12;
  leftPivot.add(lw);
  g.add(leftPivot);

  const rightPivot = new THREE.Group();
  const rw = new THREE.Mesh(new THREE.CircleGeometry(0.14, 8), wingMat);
  rw.rotation.x = -Math.PI / 2;
  rw.position.x = 0.12;
  rightPivot.add(rw);
  g.add(rightPivot);

  return { group: g, wings: [leftPivot, rightPivot] };
}

function buildTempleCat(shadowTex: THREE.Texture): { group: THREE.Group; tail: THREE.Object3D } {
  const g = new THREE.Group();
  addGroundShadow(g, shadowTex, 0.45);
  const mat = new THREE.MeshStandardMaterial({ color: '#1f1d24', roughness: 0.52, metalness: 0.18 });
  const goldCollar = new THREE.MeshStandardMaterial({
    color: '#e6b84c',
    roughness: 0.25,
    metalness: 0.85,
  });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.62, 10), mat);
  body.position.y = 0.31;
  body.castShadow = true;
  g.add(body);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 8, 16), goldCollar);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.58;
  g.add(collar);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat);
  head.position.set(0, 0.72, 0.05);
  g.add(head);

  for (const sx of [-0.09, 0.09]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 4), mat);
    ear.position.set(sx, 0.88, 0.04);
    g.add(ear);
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.18, -0.18);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.035, 0.48, 6), mat);
  tail.position.set(0, 0.16, -0.12);
  tail.rotation.x = -0.65;
  tailPivot.add(tail);
  g.add(tailPivot);

  return { group: g, tail: tailPivot };
}

function buildFlyingOwl(
  bodyColor = '#c4b59d',
  wingColor = bodyColor,
): { group: THREE.Group; wings: [THREE.Object3D, THREE.Object3D] } {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.78 });
  const wingMat = new THREE.MeshStandardMaterial({ color: wingColor, roughness: 0.78 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), bodyMat);
  body.scale.set(0.85, 0.72, 1.45);
  g.add(body);

  const lp = new THREE.Group();
  const lw = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.04, 0.34), wingMat);
  lw.position.x = -0.4;
  lp.add(lw);
  g.add(lp);

  const rp = new THREE.Group();
  const rw = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.04, 0.34), wingMat);
  rw.position.x = 0.4;
  rp.add(rw);
  g.add(rp);

  return { group: g, wings: [lp, rp] };
}

export function buildEraWildlife(
  eraId: EraId,
  parent: THREE.Group,
  shadowTex: THREE.Texture,
): AnimatedAnimal[] {
  const animals: AnimatedAnimal[] = [];

  if (eraId === 'egypt') {
    // 2 desert camels strolling outer sandstone perimeter + 2 sacred temple cats
    [0, Math.PI].forEach((ph, idx) => {
      const camel = buildQuadruped('#c9a46a', '#9c3228', 1.05, 'camel', shadowTex);
      parent.add(camel.group);
      animals.push({
        group: camel.group,
        kind: 'quadruped',
        centerX: 0,
        centerZ: 0,
        radiusX: 35.5 + idx * 1.4,
        radiusZ: 34.5,
        baseY: 0,
        speed: 0.055,
        phase: ph + 0.6,
        legs: camel.legs,
        head: camel.head,
        tail: camel.tail,
      });
    });
    for (const [cx, cz, ry] of [
      [-15.5, 19.5, 0.65],
      [15.8, 19.2, -0.7],
    ] as [number, number, number][]) {
      const cat = buildTempleCat(shadowTex);
      cat.group.position.set(cx, 0, cz);
      cat.group.rotation.y = ry;
      parent.add(cat.group);
      animals.push({
        group: cat.group,
        kind: 'cat',
        centerX: cx,
        centerZ: cz,
        radiusX: 0,
        radiusZ: 0,
        baseY: 0,
        speed: 0,
        phase: cx,
        tail: cat.tail,
      });
    }
  } else if (eraId === 'greece') {
    // 2 Mediterranean white goats strolling outer marble terrace
    [0.4, 3.6].forEach((ph) => {
      const goat = buildQuadruped('#f0ece3', '#8c7a62', 0.95, 'goat', shadowTex);
      parent.add(goat.group);
      animals.push({
        group: goat.group,
        kind: 'quadruped',
        centerX: 0,
        centerZ: -2,
        radiusX: 34.5,
        radiusZ: 33.5,
        baseY: 0,
        speed: 0.068,
        phase: ph,
        legs: goat.legs,
        head: goat.head,
        tail: goat.tail,
      });
    });
  } else if (eraId === 'rome') {
    // 2 Roman chestnut horses trotting outer forum ring
    [0.9, 4.1].forEach((ph) => {
      const horse = buildQuadruped('#7a482b', '#3a2214', 1.0, 'horse', shadowTex);
      parent.add(horse.group);
      animals.push({
        group: horse.group,
        kind: 'quadruped',
        centerX: 0,
        centerZ: 0,
        radiusX: 35.2,
        radiusZ: 34.2,
        baseY: 0,
        speed: 0.082,
        phase: ph,
        legs: horse.legs,
        head: horse.head,
        tail: horse.tail,
      });
    });
  } else if (eraId === 'islamic_golden_age') {
    // 3 courtyard peacocks displaying emerald-teal plumes
    [0.3, 2.5, 4.6].forEach((ph, idx) => {
      const pea = buildGroundBird('#166088', '#e2b94e', 1.05, 'peacock', shadowTex);
      parent.add(pea.group);
      animals.push({
        group: pea.group,
        kind: 'bird_ground',
        centerX: idx === 0 ? -15 : idx === 1 ? 15 : 0,
        centerZ: idx === 2 ? -14 : 6,
        radiusX: 4.5,
        radiusZ: 4.5,
        baseY: 0,
        speed: 0.22,
        phase: ph,
        head: pea.head,
        tail: pea.tail,
        legs: pea.legs,
      });
    });
  } else if (eraId === 'middle_ages') {
    // 2 forest stags + 2 gliding nocturnal owls
    [0.5, 3.7].forEach((ph) => {
      const deer = buildQuadruped('#8a5d3b', '#e6dac5', 1.0, 'deer', shadowTex);
      parent.add(deer.group);
      animals.push({
        group: deer.group,
        kind: 'quadruped',
        centerX: 0,
        centerZ: 0,
        radiusX: 31.5,
        radiusZ: 30.8,
        baseY: 0,
        speed: 0.075,
        phase: ph,
        legs: deer.legs,
        head: deer.head,
        tail: deer.tail,
      });
    });
    [0, Math.PI].forEach((ph) => {
      const owl = buildFlyingOwl();
      parent.add(owl.group);
      animals.push({
        group: owl.group,
        kind: 'owl',
        centerX: 0,
        centerZ: -8,
        radiusX: 20,
        radiusZ: 18,
        baseY: 11.5,
        speed: 0.28,
        phase: ph,
        wings: owl.wings,
      });
    });
  } else if (eraId === 'feudal_japan') {
    // 2 tranquil reflective Koi ponds with swimming Koi + 2 red-crowned cranes
    const pondCenters: [number, number][] = [
      [-17.5, -5.5],
      [17.5, -5.5],
    ];
    pondCenters.forEach(([px, pz], pIdx) => {
      const basin = new THREE.Mesh(
        new THREE.RingGeometry(2.8, 3.25, 24),
        new THREE.MeshStandardMaterial({ color: '#6b7280', roughness: 0.85 }),
      );
      basin.rotation.x = -Math.PI / 2;
      basin.position.set(px, 0.05, pz);
      parent.add(basin);

      const water = new THREE.Mesh(
        new THREE.CircleGeometry(2.85, 24),
        new THREE.MeshStandardMaterial({
          color: '#1e5b73',
          roughness: 0.14,
          metalness: 0.35,
          transparent: true,
          opacity: 0.85,
        }),
      );
      water.rotation.x = -Math.PI / 2;
      water.position.set(px, 0.04, pz);
      parent.add(water);

      const colors = ['#f97316', '#ef4444', '#fbbf24'];
      colors.forEach((col, cIdx) => {
        const koi = buildKoiFish(col);
        parent.add(koi.group);
        animals.push({
          group: koi.group,
          kind: 'koi',
          centerX: px,
          centerZ: pz,
          radiusX: 1.35 + cIdx * 0.35,
          radiusZ: 1.15 + cIdx * 0.3,
          baseY: 0.12,
          speed: (pIdx === 0 ? 0.55 : -0.52) * (1 + cIdx * 0.12),
          phase: cIdx * 2.1 + pIdx,
          tail: koi.tail,
        });
      });
    });

    [0.8, 4.0].forEach((ph) => {
      const crane = buildGroundBird('#f8fafc', '#dc2626', 1.08, 'crane', shadowTex);
      parent.add(crane.group);
      animals.push({
        group: crane.group,
        kind: 'bird_ground',
        centerX: 0,
        centerZ: 2,
        radiusX: 33.5,
        radiusZ: 32.0,
        baseY: 0,
        speed: 0.062,
        phase: ph,
        head: crane.head,
        tail: crane.tail,
        legs: crane.legs,
      });
    });
  } else if (eraId === 'imperial_china') {
    // 2 imperial cranes + 1 ceremonial jade koi basin
    const water = new THREE.Mesh(
      new THREE.CircleGeometry(3.2, 24),
      new THREE.MeshStandardMaterial({
        color: '#1b615d',
        roughness: 0.16,
        metalness: 0.32,
        transparent: true,
        opacity: 0.86,
      }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, 0.04, 8.5);
    parent.add(water);

    ['#f59e0b', '#ef4444', '#fde047', '#fb923c'].forEach((col, i) => {
      const koi = buildKoiFish(col);
      parent.add(koi.group);
      animals.push({
        group: koi.group,
        kind: 'koi',
        centerX: 0,
        centerZ: 8.5,
        radiusX: 1.55 + (i % 2) * 0.55,
        radiusZ: 1.45 + (i % 2) * 0.5,
        baseY: 0.12,
        speed: 0.48 + i * 0.07,
        phase: i * 1.55,
        tail: koi.tail,
      });
    });

    [1.1, 4.2].forEach((ph) => {
      const crane = buildGroundBird('#fffaf0', '#b91c1c', 1.12, 'crane', shadowTex);
      parent.add(crane.group);
      animals.push({
        group: crane.group,
        kind: 'bird_ground',
        centerX: 0,
        centerZ: -4,
        radiusX: 34.5,
        radiusZ: 33.0,
        baseY: 0,
        speed: 0.06,
        phase: ph,
        head: crane.head,
        tail: crane.tail,
        legs: crane.legs,
      });
    });
  } else if (eraId === 'renaissance') {
    // 6 fluttering Tuscan butterflies + 3 courtyard doves
    const bfCols = ['#f59e0b', '#38bdf8', '#fb7185', '#facc15', '#c084fc', '#fb923c'];
    bfCols.forEach((col, i) => {
      const bf = buildButterfly(col);
      parent.add(bf.group);
      animals.push({
        group: bf.group,
        kind: 'butterfly',
        centerX: (i % 2 === 0 ? -1 : 1) * (10 + (i % 3) * 4.5),
        centerZ: -6 + i * 4.2,
        radiusX: 3.4,
        radiusZ: 2.8,
        baseY: 1.85 + (i % 3) * 0.55,
        speed: 0.72 + i * 0.08,
        phase: i * 1.2,
        wings: bf.wings,
      });
    });
    [0.2, 2.3, 4.4].forEach((ph, idx) => {
      const dove = buildGroundBird('#f4f4f5', '#d97706', 0.85, 'pigeon', shadowTex);
      parent.add(dove.group);
      animals.push({
        group: dove.group,
        kind: 'bird_ground',
        centerX: (idx - 1) * 14,
        centerZ: 8,
        radiusX: 3.8,
        radiusZ: 3.4,
        baseY: 0,
        speed: 0.34,
        phase: ph,
        head: dove.head,
        tail: dove.tail,
        legs: dove.legs,
      });
    });
  } else if (eraId === 'industrial_revolution') {
    // 4 London street pigeons pecking & strutting across outer cobbles
    [0.4, 1.9, 3.5, 5.1].forEach((ph, idx) => {
      const pigeon = buildGroundBird('#64748b', '#334155', 0.88, 'pigeon', shadowTex);
      parent.add(pigeon.group);
      animals.push({
        group: pigeon.group,
        kind: 'bird_ground',
        centerX: idx < 2 ? -15.5 : 15.5,
        centerZ: idx % 2 === 0 ? 10 : -11,
        radiusX: 3.6,
        radiusZ: 3.2,
        baseY: 0,
        speed: 0.36,
        phase: ph,
        head: pigeon.head,
        tail: pigeon.tail,
        legs: pigeon.legs,
      });
    });
  } else if (eraId === 'maya_empire') {
    // Golden jungle jaguar patrolling outer terrace + 2 scarlet macaws soaring overhead
    const jaguar = buildQuadruped('#c6842c', '#45260c', 0.92, 'deer', shadowTex);
    parent.add(jaguar.group);
    animals.push({
      group: jaguar.group,
      kind: 'quadruped',
      centerX: 0,
      centerZ: -2,
      radiusX: 28.5,
      radiusZ: 24.5,
      baseY: 0,
      speed: 0.12,
      phase: 1.3,
      head: jaguar.head,
      tail: jaguar.tail,
      legs: jaguar.legs,
    });
    [0.5, 3.6].forEach((ph, idx) => {
      const macaw = buildFlyingOwl('#dc2626', '#facc15');
      parent.add(macaw.group);
      animals.push({
        group: macaw.group,
        kind: 'owl',
        centerX: idx === 0 ? -6 : 8,
        centerZ: -12,
        radiusX: 18,
        radiusZ: 15,
        baseY: 9.2 + idx * 1.4,
        speed: 0.24 + idx * 0.04,
        phase: ph,
        wings: macaw.wings,
      });
    });
  } else if (eraId === 'viking_age') {
    // Antlered Nordic elk/stag grazing near the pine edge + 2 Norse ravens soaring over the fjord
    const elk = buildQuadruped('#5e4937', '#8b7355', 1.24, 'deer', shadowTex);
    parent.add(elk.group);
    animals.push({
      group: elk.group,
      kind: 'quadruped',
      centerX: 16,
      centerZ: 14,
      radiusX: 9.5,
      radiusZ: 7.5,
      baseY: 0,
      speed: 0.11,
      phase: 0.8,
      head: elk.head,
      tail: elk.tail,
      legs: elk.legs,
    });
    [0.2, 3.3].forEach((ph, idx) => {
      const raven = buildFlyingOwl('#1e293b', '#334155');
      parent.add(raven.group);
      animals.push({
        group: raven.group,
        kind: 'owl',
        centerX: idx === 0 ? -8 : 10,
        centerZ: -14,
        radiusX: 20,
        radiusZ: 16,
        baseY: 10.0 + idx * 1.6,
        speed: 0.23,
        phase: ph,
        wings: raven.wings,
      });
    });
  } else if (eraId === 'space_age') {
    // Automated Lunar Rover patrolling the outer crater track + Orbital Satellite gliding overhead
    const roverGrp = new THREE.Group();
    addGroundShadow(roverGrp, shadowTex, 1.35);
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.36, 1.75),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.35, metalness: 0.72 }),
    );
    chassis.position.y = 0.52;
    const foil = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.22, 1.15),
      new THREE.MeshStandardMaterial({ color: '#f5b82e', roughness: 0.28, metalness: 0.88 }),
    );
    foil.position.set(0, 0.78, -0.1);
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.75, 6),
      new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.7, roughness: 0.35 }),
    );
    mast.position.set(0, 1.15, 0.45);
    const cameraHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.2, 0.22),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
    );
    cameraHead.position.set(0, 1.52, 0.45);
    const wheelMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.75, metalness: 0.35 });
    const wheels: THREE.Object3D[] = [];
    [
      [-0.68, 0.28, 0.62],
      [0.68, 0.28, 0.62],
      [-0.68, 0.28, -0.62],
      [0.68, 0.28, -0.62],
    ].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 12), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, wy, wz);
      roverGrp.add(w);
      wheels.push(w);
    });
    roverGrp.add(chassis, foil, mast, cameraHead);
    parent.add(roverGrp);
    animals.push({
      group: roverGrp,
      kind: 'quadruped',
      centerX: 0,
      centerZ: -2,
      radiusX: 29.0,
      radiusZ: 25.5,
      baseY: 0,
      speed: 0.13,
      phase: 2.1,
      legs: wheels,
    });

    // Gleaming orbital research satellite gliding across the lunar sky
    const satGrp = new THREE.Group();
    const satCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      new THREE.MeshStandardMaterial({ color: '#f5b82e', roughness: 0.25, metalness: 0.9 }),
    );
    const wingMat = new THREE.MeshStandardMaterial({
      color: '#1d4ed8',
      emissive: '#1e40af',
      emissiveIntensity: 0.45,
      roughness: 0.28,
      metalness: 0.65,
    });
    const panelL = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.65), wingMat);
    panelL.position.x = -1.45;
    const panelR = panelL.clone();
    panelR.position.x = 1.45;
    satGrp.add(satCore, panelL, panelR);
    parent.add(satGrp);
    animals.push({
      group: satGrp,
      kind: 'owl',
      centerX: 0,
      centerZ: -16,
      radiusX: 32,
      radiusZ: 24,
      baseY: 16.5,
      speed: 0.16,
      phase: 0.9,
    });
  } else if (eraId === 'first_temple' || eraId === 'second_temple') {
    // Flock of white Jerusalem doves soaring gracefully above the Temple Mount
    const skyDoveCount = eraId === 'second_temple' ? 5 : 4;
    for (let i = 0; i < skyDoveCount; i++) {
      const dove = buildFlyingOwl('#f8fafc', '#e2e8f0');
      dove.group.scale.setScalar(0.84);
      parent.add(dove.group);
      animals.push({
        group: dove.group,
        kind: 'owl',
        centerX: (i % 2 === 0 ? -1 : 1) * (4 + i * 2.5),
        centerZ: -16 + i * 3.5,
        radiusX: 16 + i * 2.4,
        radiusZ: 14 + i * 2.0,
        baseY: 9.8 + (i % 3) * 1.9,
        speed: (i % 2 === 0 ? 1 : -1) * (0.24 + i * 0.025),
        phase: i * 1.35,
        wings: dove.wings,
      });
    }
    // Gentle white courtyard doves pecking near the outer Jerusalem stone edges
    [0.6, 2.7, 4.9].forEach((ph, idx) => {
      const groundDove = buildGroundBird('#f8fafc', '#d4a853', 0.86, 'pigeon', shadowTex);
      parent.add(groundDove.group);
      animals.push({
        group: groundDove.group,
        kind: 'bird_ground',
        centerX: idx === 0 ? -15.5 : idx === 1 ? 15.5 : 0,
        centerZ: idx === 2 ? 15.2 : 11.5,
        radiusX: 3.4,
        radiusZ: 2.8,
        baseY: 0,
        speed: 0.3,
        phase: ph,
        head: groundDove.head,
        tail: groundDove.tail,
        legs: groundDove.legs,
      });
    });
  }

  return animals;
}

export function updateEraAnimals(animals: AnimatedAnimal[], elapsed: number): void {
  for (let i = 0; i < animals.length; i++) {
    const a = animals[i];
    if (a.kind === 'cat') {
      if (a.tail) a.tail.rotation.z = Math.sin(elapsed * 2.1 + a.phase) * 0.28;
      continue;
    }

    const angle = elapsed * a.speed + a.phase;
    const nx = a.centerX + Math.cos(angle) * a.radiusX;
    const nz = a.centerZ + Math.sin(angle) * a.radiusZ;
    // Tangent heading along ellipse
    const dx = -Math.sin(angle) * a.radiusX * a.speed;
    const dz = Math.cos(angle) * a.radiusZ * a.speed;
    a.group.rotation.y = Math.atan2(dx, dz);

    if (a.kind === 'butterfly') {
      a.group.position.set(nx, a.baseY + Math.sin(elapsed * 3.1 + a.phase) * 0.42, nz);
      if (a.wings) {
        const flap = Math.sin(elapsed * 16 + a.phase) * 0.72;
        a.wings[0].rotation.z = -flap;
        a.wings[1].rotation.z = flap;
      }
    } else if (a.kind === 'owl') {
      a.group.position.set(nx, a.baseY + Math.sin(elapsed * 1.3 + a.phase) * 0.55, nz);
      if (a.wings) {
        const flap = Math.sin(elapsed * 5.2 + a.phase) * 0.38;
        a.wings[0].rotation.z = flap;
        a.wings[1].rotation.z = -flap;
      }
    } else if (a.kind === 'koi') {
      a.group.position.set(nx, a.baseY, nz);
      if (a.tail) a.tail.rotation.y = Math.sin(elapsed * 6.8 + a.phase) * 0.42;
    } else if (a.kind === 'bird_ground') {
      a.group.position.set(nx, a.baseY, nz);
      if (a.head) a.head.rotation.x = Math.sin(elapsed * 4.5 + a.phase) * 0.22;
      if (a.legs && a.legs.length >= 2) {
        const stride = Math.sin(elapsed * 5.6 + a.phase) * 0.34;
        a.legs[0].rotation.x = stride;
        a.legs[1].rotation.x = -stride;
      }
    } else if (a.kind === 'quadruped') {
      a.group.position.set(nx, a.baseY + Math.abs(Math.sin(elapsed * 3.8 + a.phase)) * 0.04, nz);
      if (a.legs && a.legs.length >= 4) {
        const stride = Math.sin(elapsed * 3.8 + a.phase) * 0.36;
        a.legs[0].rotation.x = stride;
        a.legs[3].rotation.x = stride;
        a.legs[1].rotation.x = -stride;
        a.legs[2].rotation.x = -stride;
      }
      if (a.head) a.head.rotation.x = Math.sin(elapsed * 1.9 + a.phase) * 0.1;
      if (a.tail) a.tail.rotation.z = Math.sin(elapsed * 2.8 + a.phase) * 0.18;
    }
  }
}

export function addWorldPropColliders(
  colliders: WorldCollider[],
  plaques: ArchaeologicalPlaqueDefinition[],
  lever: SecretLeverDefinition,
  chest: SecretChestDefinition,
): void {
  for (const p of plaques) {
    colliders.push({ x: p.position.x, z: p.position.z, radius: 0.85 });
  }
  colliders.push({ x: lever.position.x, z: lever.position.z, radius: 0.85 });
  colliders.push({ x: chest.position.x, z: chest.position.z, radius: 1.05 });
}
