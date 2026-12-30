import * as THREE from 'three';
import type { EraDefinition, WeatherIntensity, WorldCollider } from '../types/game';
import type { ProceduralTextureLibrary } from './textures';
import type { FlickerLightHandle, WildlifeBird } from './eraBuilders';

export interface AmbientWalker {
  group: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  centerX: number;
  centerZ: number;
  radius: number;
  speed: number;
  phase: number;
  mode: 'orbit' | 'patrol_x';
  span?: number;
}

export interface LanternSway {
  mesh: THREE.Object3D;
  phase: number;
  amp: number;
}

export interface SteamPuff {
  mesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  speed: number;
  phase: number;
}

export function buildAmbientWalker(
  robeColor: string,
  accentColor: string,
  skinColor: string,
  headgearColor: string,
  centerX: number,
  centerZ: number,
  radius: number,
  speed: number,
  phase: number,
  mode: 'orbit' | 'patrol_x' = 'orbit',
  span = 8,
): AmbientWalker {
  const group = new THREE.Group();
  const robeMat = new THREE.MeshStandardMaterial({ color: robeColor, roughness: 0.86 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.65 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.7 });
  const hatMat = new THREE.MeshStandardMaterial({ color: headgearColor, roughness: 0.8 });

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.12, 0.56, 0);
  const llMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.56, 7), accentMat);
  llMesh.position.y = -0.28;
  leftLeg.add(llMesh);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.12, 0.56, 0);
  const rlMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.56, 7), accentMat);
  rlMesh.position.y = -0.28;
  rightLeg.add(rlMesh);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.76, 9), robeMat);
  torso.position.y = 0.94;
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 6, 12), accentMat);
  sash.rotation.x = Math.PI / 2;
  sash.position.y = 0.78;

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.28, 1.24, 0);
  const laMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.44, 6), robeMat);
  laMesh.position.y = -0.22;
  leftArm.add(laMesh);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.28, 1.24, 0);
  const raMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.44, 6), robeMat);
  raMesh.position.y = -0.22;
  rightArm.add(raMesh);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), skinMat);
  head.position.y = 1.5;

  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.14, 10), hatMat);
  hat.position.y = 1.66;

  group.add(leftLeg, rightLeg, torso, sash, leftArm, rightArm, head, hat);
  return {
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    centerX,
    centerZ,
    radius,
    speed,
    phase,
    mode,
    span,
  };
}

export function updateAmbientWalkers(walkers: AmbientWalker[], elapsed: number): void {
  for (const w of walkers) {
    if (w.mode === 'orbit') {
      const a = elapsed * w.speed + w.phase;
      const x = w.centerX + Math.cos(a) * w.radius;
      const z = w.centerZ + Math.sin(a) * w.radius;
      w.group.position.set(x, 0, z);
      w.group.rotation.y = -a;
    } else {
      const span = w.span ?? 8;
      const t = elapsed * w.speed + w.phase;
      const x = w.centerX + Math.sin(t) * span;
      const dir = Math.cos(t) >= 0 ? Math.PI / 2 : -Math.PI / 2;
      w.group.position.set(x, 0, w.centerZ);
      w.group.rotation.y = dir;
    }
    const stride = Math.sin(elapsed * 5.2 + w.phase * 3) * 0.36;
    w.leftLeg.rotation.x = stride;
    w.rightLeg.rotation.x = -stride;
    w.leftArm.rotation.x = -stride * 0.7;
    w.rightArm.rotation.x = stride * 0.7;
  }
}

export function createExtendedWeatherSystem(
  era: EraDefinition,
  group: THREE.Group,
  softParticleTex: THREE.Texture,
): {
  updateWeather: (
    dt: number,
    elapsed: number,
    intensity: WeatherIntensity,
    fog: THREE.FogExp2 | null,
  ) => void;
} {
  const baseFogDensity = era.theme.fogDensity;

  if (era.weather === 'cherry_blossoms') {
    const count = 165;
    const petalShape = new THREE.Shape();
    petalShape.moveTo(0, -0.09);
    petalShape.quadraticCurveTo(0.08, -0.01, 0.04, 0.09);
    petalShape.lineTo(0, 0.06);
    petalShape.lineTo(-0.04, 0.09);
    petalShape.quadraticCurveTo(-0.08, -0.01, 0, -0.09);
    const petalGeo = new THREE.ShapeGeometry(petalShape, 4);
    const petalMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const instanced = new THREE.InstancedMesh(petalGeo, petalMat, count);
    const palette = ['#ffd1dc', '#f9a8d4', '#fbcfe8', '#ffffff'];
    const pos = new Float32Array(count * 3);
    const speed = new Float32Array(count);
    const phase = new Float32Array(count);
    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();

    for (let i = 0; i < count; i++) {
      let x = (Math.random() - 0.5) * 76;
      let z = (Math.random() - 0.5) * 74 - 1.5;
      if (Math.hypot(x, z - 24) < 3.6) z -= 5.5;
      pos[i * 3] = x;
      pos[i * 3 + 1] = 0.5 + Math.random() * 11.0;
      pos[i * 3 + 2] = z;
      speed[i] = 0.55 + Math.random() * 0.55;
      phase[i] = Math.random() * Math.PI * 2;
      tmpCol.set(palette[i % palette.length]);
      instanced.setColorAt(i, tmpCol);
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
        const active = intensity === 'subtle' ? Math.floor(count * 0.45) : count;
        instanced.count = active;
        const mul = intensity === 'subtle' ? 0.65 : 1.0;

        for (let i = 0; i < active; i++) {
          let y = pos[i * 3 + 1] - speed[i] * mul * dt;
          let x = pos[i * 3] + (Math.sin(elapsed * 1.1 + phase[i]) * 0.9 + 0.35) * dt;
          let z = pos[i * 3 + 2] + Math.cos(elapsed * 0.9 + phase[i]) * 0.45 * dt;
          if (y < 0.1) {
            y = 11.0 + Math.random() * 1.2;
            x = (Math.random() - 0.5) * 76;
            z = (Math.random() - 0.5) * 74 - 1.5;
          }
          pos[i * 3] = x;
          pos[i * 3 + 1] = y;
          pos[i * 3 + 2] = z;
          dummy.position.set(x, y, z);
          dummy.rotation.set(elapsed * 1.4 + phase[i], elapsed * 0.9 + phase[i], elapsed * 1.8);
          dummy.scale.setScalar(0.9 + (i % 3) * 0.18);
          dummy.updateMatrix();
          instanced.setMatrixAt(i, dummy.matrix);
        }
        instanced.instanceMatrix.needsUpdate = true;
      },
    };
  }

  if (era.weather === 'steam_fog') {
    // Rising misty London steam plumes across the expanded Victorian district
    const count = 145;
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 80;
      positions[i * 3 + 1] = 0.4 + Math.random() * 12;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 78;
      speeds[i] = 0.8 + Math.random() * 1.3;
    }
    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    geo.setAttribute('position', posAttr);
    const mat = new THREE.PointsMaterial({
      color: '#cbd5e1',
      map: softParticleTex,
      size: 0.95,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const steamPoints = new THREE.Points(geo, mat);
    group.add(steamPoints);

    return {
      updateWeather: (dt, elapsed, intensity, fog) => {
        if (intensity === 'off') {
          steamPoints.visible = false;
          if (fog) fog.density = baseFogDensity * 0.72;
          return;
        }
        const factor = intensity === 'subtle' ? 0.48 : 1.0;
        steamPoints.visible = true;
        mat.opacity = 0.28 * factor;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < count; i++) {
          let y = arr[i * 3 + 1] + speeds[i] * factor * dt;
          if (y > 12.5) y = 0.35;
          arr[i * 3 + 1] = y;
          arr[i * 3] += Math.sin(elapsed * 0.7 + i) * dt * 0.35;
        }
        posAttr.needsUpdate = true;
        if (fog) {
          fog.density = baseFogDensity * (intensity === 'full' ? 1.15 : 0.88);
        }
      },
    };
  }

  // golden_lanterns (Islamic Golden Age / Imperial China)
  const count = 34;
  const lanterns: { mesh: THREE.Group; phase: number; speed: number; baseX: number; baseZ: number }[] = [];
  const lanternBodyMat = new THREE.MeshBasicMaterial({
    color: era.id === 'imperial_china' ? '#ff9d4a' : '#fde047',
    transparent: true,
    opacity: 0.85,
  });
  const lanternRimMat = new THREE.MeshBasicMaterial({
    color: era.id === 'imperial_china' ? '#dc2626' : '#f59e0b',
  });
  for (let i = 0; i < count; i++) {
    const lg = new THREE.Group();
    const angle = (i / count) * Math.PI * 2;
    const dist = 26 + (i % 5) * 6.5;
    const bx = Math.cos(angle) * dist;
    const bz = Math.sin(angle) * dist;
    const by = 4.5 + (i % 5) * 2.5;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.5, 8), lanternBodyMat);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.09, 8), lanternRimMat);
    cap.position.y = 0.26;
    lg.add(body, cap);
    lg.position.set(bx, by, bz);
    group.add(lg);
    lanterns.push({ mesh: lg, phase: i * 1.37, speed: 0.3 + (i % 3) * 0.14, baseX: bx, baseZ: bz });
  }

  return {
    updateWeather: (dt, elapsed, intensity, fog) => {
      if (fog) fog.density = baseFogDensity;
      if (intensity === 'off') {
        for (const l of lanterns) l.mesh.visible = false;
        return;
      }
      const activeCount = intensity === 'subtle' ? Math.floor(count * 0.5) : count;
      for (let i = 0; i < lanterns.length; i++) {
        const l = lanterns[i];
        l.mesh.visible = i < activeCount;
        if (!l.mesh.visible) continue;
        l.mesh.position.y += l.speed * dt;
        if (l.mesh.position.y > 22) l.mesh.position.y = 4.0;
        l.mesh.position.x = l.baseX + Math.sin(elapsed * 0.6 + l.phase) * 0.7;
        l.mesh.position.z = l.baseZ + Math.cos(elapsed * 0.5 + l.phase) * 0.7;
      }
    },
  };
}

function addShadow(parent: THREE.Object3D, shadowTex: THREE.Texture, radius: number): void {
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 18),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.5, depthWrite: false }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.02;
  parent.add(disc);
}

function createGeometricMosaicTexture(texLib: ProceduralTextureLibrary, c1: string, c2: string, gold: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = c1;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = gold;
  ctx.lineWidth = 3;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const cx = x * 64 + 32;
      const cy = y * 64 + 32;
      ctx.fillStyle = (x + y) % 2 === 0 ? c2 : '#e8dec8';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 22);
      ctx.lineTo(cx + 22, cy);
      ctx.lineTo(cx, cy + 22);
      ctx.lineTo(cx - 22, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.rect(cx - 14, cy - 14, 28, 28);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(11, 11);
  tex.userData = { disposable: true };
  void texLib;
  return tex;
}

export function buildNewEraScene(
  era: EraDefinition,
  texLib: ProceduralTextureLibrary,
  group: THREE.Group,
  colliders: WorldCollider[],
  flickerLights: FlickerLightHandle[],
  rotatingProps: { mesh: THREE.Object3D; speed: number; axis: 'x' | 'y' | 'z' }[],
  wildlifeBirds: WildlifeBird[],
  ambientWalkers: AmbientWalker[],
  lanternSways: LanternSway[],
  steamPuffs: SteamPuff[],
  goldMat: THREE.Material,
  metalMat: THREE.Material,
  woodMat: THREE.Material,
  shadowTex: THREE.Texture,
  buildBrazier: (
    x: number,
    z: number,
    mMat: THREE.Material,
    sMat: THREE.Material,
    flameColor: string,
    sTex: THREE.Texture,
    withLight: boolean,
    phase: number,
  ) => { group: THREE.Group; flicker: FlickerLightHandle | null },
  buildBird: (
    colorHex: string,
    centerX: number,
    centerZ: number,
    radius: number,
    altitude: number,
    speed: number,
    phase: number,
  ) => WildlifeBird,
  buildCypressTree: (x: number, z: number, wMat: THREE.Material, sTex: THREE.Texture, height?: number) => THREE.Group,
): THREE.Material {
  let primaryStoneMat: THREE.Material;

  if (era.id === 'rome') {
    const travSet = texLib.createStoneSet({
      baseColor: '#e6d8c0',
      altColor: '#d1bfa0',
      mortarColor: '#9c8669',
      rows: 6,
      cols: 4,
      repeatX: 11,
      repeatY: 11,
      seed: 51,
      roughBase: 175,
    });
    primaryStoneMat = new THREE.MeshStandardMaterial({
      map: travSet.map,
      bumpMap: travSet.bumpMap,
      bumpScale: 0.035,
      roughnessMap: travSet.roughnessMap,
      color: 0xffffff,
      roughness: 0.72,
    });
    const crimsonMat = new THREE.MeshStandardMaterial({ color: '#8f1d2c', roughness: 0.85 });

    // Distant Roman hills
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(165, 36),
      new THREE.MeshStandardMaterial({ color: '#a89674', roughness: 0.94 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.2;
    group.add(ground);

    // Expanded Travertine Forum plaza
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(43.5, 44.5, 0.2, 40), primaryStoneMat);
    plaza.position.y = -0.1;
    plaza.receiveShadow = true;
    group.add(plaza);

    // Imperial crimson senate carpet leading from spawn to Triumphal Portal
    const carpet = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.04, 52), crimsonMat);
    carpet.position.set(0, 0.02, -0.5);
    carpet.receiveShadow = true;
    group.add(carpet);

    // Grand curved Colosseum arcade backdrop behind the portal & outer north exploration sanctuary
    const arcadeCount = 15;
    for (let i = 0; i < arcadeCount; i++) {
      const a = Math.PI * 0.65 + (i / (arcadeCount - 1)) * Math.PI * 0.7;
      const dist = 42.5;
      const ax = Math.sin(a) * dist;
      const az = Math.cos(a) * dist - 4.0;
      const bay = new THREE.Group();
      bay.position.set(ax, 0, az);
      bay.rotation.y = a;

      for (const tier of [0, 1]) {
        const yOff = tier * 5.2;
        const pierL = new THREE.Mesh(new THREE.BoxGeometry(1.25, 5.0, 1.6), primaryStoneMat);
        pierL.position.set(-1.9, yOff + 2.5, 0);
        const pierR = pierL.clone();
        pierR.position.x = 1.9;
        const lint = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.95, 1.75), primaryStoneMat);
        lint.position.set(0, yOff + 5.0, 0);
        const arch = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.32, 7, 14, Math.PI), primaryStoneMat);
        arch.position.set(0, yOff + 3.3, 0);
        bay.add(pierL, pierR, lint, arch);
      }
      group.add(bay);
    }

    // Forum colonnade columns with crimson legion banners
    [-17.2, 17.2].forEach((cx) => {
      [-15.5, -5.0, 5.5, 16.0].forEach((cz) => {
        const col = new THREE.Group();
        col.position.set(cx, 0, cz);
        addShadow(col, shadowTex, 1.35);
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, 7.6, 14), primaryStoneMat);
        shaft.position.y = 3.8;
        shaft.castShadow = true;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.48, 1.65), goldMat);
        cap.position.y = 7.75;
        const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 3.0), crimsonMat);
        banner.position.set(cx < 0 ? 0.78 : -0.78, 4.7, 0);
        banner.rotation.y = cx < 0 ? Math.PI / 2 : -Math.PI / 2;
        banner.material.side = THREE.DoubleSide;
        col.add(shaft, cap, banner);
        group.add(col);
        colliders.push({ x: cx, z: cz, radius: 0.96 });
      });
    });

    // Outer Roman triumphal alcove walls concealing the 3 hidden relics
    // Relics at (-32.2, 11.2), (31.8, -10.8), (-12.0, -33.5)
    [
      [-26.8, 11.0, Math.PI / 2],
      [26.5, -10.5, Math.PI / 2],
      [-11.8, -28.6, 0],
    ].forEach(([sx, sz, rotY]) => {
      const shrine = new THREE.Group();
      shrine.position.set(sx, 0, sz);
      shrine.rotation.y = rotY;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(6.6, 3.8, 0.85), primaryStoneMat);
      wall.position.y = 1.9;
      wall.castShadow = true;
      const frieze = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.42, 1.05), goldMat);
      frieze.position.y = 3.95;
      shrine.add(wall, frieze);
      group.add(shrine);
      colliders.push({ x: sx, z: sz, radius: 1.65 });
    });

    // Distant Aqueduct spanning the eastern horizon
    const aqGroup = new THREE.Group();
    aqGroup.position.set(62, 0, -22);
    aqGroup.rotation.y = -0.35;
    for (let i = -4; i <= 4; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.5, 10.2, 1.5), primaryStoneMat);
      p.position.set(0, 5.1, i * 5.8);
      const a = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.42, 6, 12, Math.PI), primaryStoneMat);
      a.rotation.y = Math.PI / 2;
      a.position.set(0, 8.5, i * 5.8 + 2.9);
      if (i < 4) aqGroup.add(a);
      aqGroup.add(p);
    }
    const channel = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.2, 52), primaryStoneMat);
    channel.position.set(0, 10.8, 0);
    aqGroup.add(channel);
    group.add(aqGroup);

    // Cypresses & braziers across the expanded Forum
    [
      [-35.0, -16], [35.0, -16], [-35.5, 16], [35.5, 16],
      [-28.0, 14.8], [28.0, -14.2], [-24.0, -26.0], [24.0, -26.0],
    ].forEach(([x, z]) => {
      group.add(buildCypressTree(x, z, woodMat, shadowTex, 6.8));
    });
    [[-4.2, -19.5, true], [4.2, -19.5, true], [-4.2, 15.0, false], [4.2, 15.0, false]].forEach(([bx, bz, lit], i) => {
      const { group: b, flicker } = buildBrazier(bx as number, bz as number, metalMat, primaryStoneMat, '#ff9d3b', shadowTex, lit as boolean, i * 1.5);
      group.add(b);
      if (flicker) flickerLights.push(flicker);
    });

    // Circling Roman eagles
    wildlifeBirds.push(
      buildBird('#4f3622', 0, -10, 23.5, 14.5, 0.32, 0.2),
      buildBird('#3d291a', -6, -4, 27.5, 16.0, 0.28, 2.7),
    );
    wildlifeBirds.forEach((b) => group.add(b.group));

    // Strolling Roman citizens & guards
    ambientWalkers.push(
      buildAmbientWalker('#f2eadc', '#9f1239', '#d6a57c', '#e5b857', 0, -2, 22.5, 0.09, 0.5),
      buildAmbientWalker('#efe6d5', '#3f6212', '#cc9970', '#8c6239', 0, -2, 24.5, -0.075, 3.3),
    );
    ambientWalkers.forEach((w) => group.add(w.group));
  } else if (era.id === 'islamic_golden_age') {
    const mosaicTex = createGeometricMosaicTexture(texLib, '#0d4f73', '#0284c7', '#eab308');
    const sandSet = texLib.createStoneSet({
      baseColor: '#d9c198',
      altColor: '#c4ab80',
      mortarColor: '#8d7350',
      rows: 5,
      cols: 4,
      repeatX: 4,
      repeatY: 3,
      seed: 61,
      roughBase: 190,
    });
    primaryStoneMat = new THREE.MeshStandardMaterial({
      map: sandSet.map,
      bumpMap: sandSet.bumpMap,
      bumpScale: 0.03,
      color: 0xffffff,
      roughness: 0.72,
    });
    const turquoiseMat = new THREE.MeshStandardMaterial({
      color: '#0891b2',
      roughness: 0.25,
      metalness: 0.25,
    });

    const desert = new THREE.Mesh(
      new THREE.CircleGeometry(165, 36),
      new THREE.MeshStandardMaterial({ color: '#c4a472', roughness: 0.96 }),
    );
    desert.rotation.x = -Math.PI / 2;
    desert.position.y = -0.2;
    group.add(desert);

    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(42.5, 43.5, 0.2, 40),
      new THREE.MeshStandardMaterial({ map: mosaicTex, color: 0xffffff, roughness: 0.45 }),
    );
    floor.position.y = -0.1;
    floor.receiveShadow = true;
    group.add(floor);

    // Central reflection fountain basin
    const fountain = new THREE.Group();
    fountain.position.set(0, 0, 2.0);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.62, 8), primaryStoneMat);
    rim.position.y = 0.31;
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(2.3, 2.3, 0.1, 16),
      new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.12, metalness: 0.35 }),
    );
    water.position.y = 0.58;
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 1.45, 10), goldMat);
    spout.position.y = 1.1;
    fountain.add(rim, water, spout);
    group.add(fountain);
    colliders.push({ x: 0, z: 2.0, radius: 2.85 });

    // Grand House of Wisdom turquoise dome behind the portal & rear courtyard
    const domeBase = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.2, 6.4, 18), primaryStoneMat);
    domeBase.position.set(0, 3.2, -41.5);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(8.4, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.58), turquoiseMat);
    dome.position.set(0, 6.2, -41.5);
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.34, 2.8, 8), goldMat);
    finial.position.set(0, 15.6, -41.5);
    const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.12, 8, 16, Math.PI * 1.4), goldMat);
    crescent.position.set(0, 17.2, -41.5);
    crescent.rotation.z = 0.4;
    group.add(domeBase, dome, finial, crescent);

    // Flanking minarets
    [-21.5, 21.5].forEach((mx) => {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.6, 16.0, 12), primaryStoneMat);
      tower.position.set(mx, 8.0, -32.0);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(1.38, 12, 10), turquoiseMat);
      cap.position.set(mx, 16.2, -32.0);
      group.add(tower, cap);
      colliders.push({ x: mx, z: -32.0, radius: 1.75 });
    });

    // Outer courtyard turquoise-trimmed library screen walls hiding the 3 relics
    // Relics at (-31.0, 10.5), (31.4, -11.5), (-11.5, -32.8)
    [
      [-25.8, 10.5, Math.PI / 2],
      [26.2, -11.0, Math.PI / 2],
      [-11.2, -28.0, 0],
    ].forEach(([sx, sz, rotY]) => {
      const pavilion = new THREE.Group();
      pavilion.position.set(sx, 0, sz);
      pavilion.rotation.y = rotY;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.8, 0.8), primaryStoneMat);
      wall.position.y = 1.9;
      wall.castShadow = true;
      const crown = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.45, 0.98), turquoiseMat);
      crown.position.y = 4.0;
      pavilion.add(wall, crown);
      group.add(pavilion);
      colliders.push({ x: sx, z: sz, radius: 1.6 });
    });

    // Courtyard colonnade pillars
    [-16.5, 16.5].forEach((cx) => {
      [-14.5, -3.5, 7.5, 18.0].forEach((cz) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 6.8, 12), primaryStoneMat);
        col.position.set(cx, 3.4, cz);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 1.3), turquoiseMat);
        cap.position.set(cx, 7.0, cz);
        group.add(col, cap);
        colliders.push({ x: cx, z: cz, radius: 0.8 });
      });
    });

    // Overhead spinning brass celestial armillary above the courtyard
    const arm = new THREE.Group();
    arm.position.set(0, 9.5, -9.0);
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.08, 8, 28), goldMat);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.065, 8, 24), metalMat);
    r2.rotation.x = Math.PI / 3;
    arm.add(r1, r2);
    group.add(arm);
    rotatingProps.push({ mesh: r1, speed: 0.25, axis: 'y' }, { mesh: r2, speed: -0.35, axis: 'x' });

    // Glowing brass lanterns along inner & outer courtyard
    [[-12.5, -12.0], [12.5, -12.0], [-12.5, 12.0], [12.5, 12.0], [-29.0, -4.0], [29.0, 4.0]].forEach(([lx, lz], i) => {
      const { group: b, flicker } = buildBrazier(lx, lz, goldMat, primaryStoneMat, '#fbbf24', shadowTex, i < 2, i * 1.9);
      group.add(b);
      if (flicker) flickerLights.push(flicker);
    });

    // Strolling House of Wisdom scholars
    ambientWalkers.push(
      buildAmbientWalker('#1e3a5f', '#eab308', '#c6936b', '#f8fafc', 0, -2, 22.0, 0.09, 1.0),
      buildAmbientWalker('#0f766e', '#fde047', '#ba865c', '#f1f5f9', 0, -2, 23.8, -0.075, 4.1),
    );
    ambientWalkers.forEach((w) => group.add(w.group));
  } else if (era.id === 'feudal_japan') {
    const stoneSet = texLib.createStoneSet({
      baseColor: '#8d8b86',
      altColor: '#76746f',
      mortarColor: '#4c4a46',
      rows: 5,
      cols: 5,
      repeatX: 11,
      repeatY: 11,
      seed: 71,
      roughBase: 205,
    });
    primaryStoneMat = new THREE.MeshStandardMaterial({
      map: stoneSet.map,
      bumpMap: stoneSet.bumpMap,
      bumpScale: 0.03,
      color: 0xffffff,
      roughness: 0.84,
    });
    const vermilionMat = new THREE.MeshStandardMaterial({ color: '#c82323', roughness: 0.45, metalness: 0.12 });
    const darkCedarMat = new THREE.MeshStandardMaterial({ color: '#3b2419', roughness: 0.8 });

    // Lush mossy mountain ground & distant Mount Fuji-style peak
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(165, 36),
      new THREE.MeshStandardMaterial({ color: '#4f6d43', roughness: 0.94 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.2;
    group.add(ground);

    const fuji = new THREE.Mesh(
      new THREE.ConeGeometry(48, 34, 18),
      new THREE.MeshStandardMaterial({ color: '#5c6b7e', roughness: 0.95 }),
    );
    fuji.position.set(0, 16.5, -104);
    const snowCap = new THREE.Mesh(
      new THREE.ConeGeometry(16.5, 11.8, 18),
      new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.88 }),
    );
    snowCap.position.set(0, 28.2, -104);
    group.add(fuji, snowCap);

    // Expanded stone shrine plaza
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(42.5, 43.5, 0.18, 40), primaryStoneMat);
    plaza.position.y = -0.09;
    plaza.receiveShadow = true;
    group.add(plaza);

    // Tranquil Koi Ponds flanking the shrine grounds
    [[-16.5, 11.5], [16.5, 11.5], [-19.5, -14.0], [19.5, -14.0]].forEach(([px, pz]) => {
      const pond = new THREE.Mesh(
        new THREE.CircleGeometry(4.2, 22),
        new THREE.MeshStandardMaterial({ color: '#2b7a8c', roughness: 0.16, metalness: 0.3 }),
      );
      pond.rotation.x = -Math.PI / 2;
      pond.position.set(px, 0.03, pz);
      group.add(pond);
    });

    // Iconic giant vermilion Torii gate framing the avenue before the portal
    const torii = new THREE.Group();
    torii.position.set(0, 0, -14.5);
    const tL = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 7.2, 10), vermilionMat);
    tL.position.set(-4.0, 3.6, 0);
    const tR = tL.clone();
    tR.position.x = 4.0;
    const tTop = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.62, 0.82), vermilionMat);
    tTop.position.set(0, 7.2, 0);
    const tCap = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.28, 0.96), darkCedarMat);
    tCap.position.set(0, 7.6, 0);
    const tMid = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.38, 0.48), vermilionMat);
    tMid.position.set(0, 5.7, 0);
    torii.add(tL, tR, tTop, tCap, tMid);
    group.add(torii);
    colliders.push({ x: -4.0, z: -14.5, radius: 0.68 }, { x: 4.0, z: -14.5, radius: 0.68 });

    // Outer cedar & vermilion garden screens concealing the 3 hidden relics
    // Relics at (-31.5, 10.2), (31.2, -11.0), (11.2, -32.6)
    [
      [-26.2, 10.2, Math.PI / 2],
      [26.0, -10.8, Math.PI / 2],
      [10.8, -27.8, 0],
    ].forEach(([sx, sz, rotY]) => {
      const screen = new THREE.Group();
      screen.position.set(sx, 0, sz);
      screen.rotation.y = rotY;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(6.2, 3.2, 0.65), darkCedarMat);
      wall.position.y = 1.6;
      const top = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.38, 0.92), vermilionMat);
      top.position.y = 3.35;
      screen.add(wall, top);
      group.add(screen);
      colliders.push({ x: sx, z: sz, radius: 1.55 });
    });

    // Rich Sakura (Cherry Blossom) groves across the expanded shrine sanctuary
    const blossomPalette = ['#f9a8d4', '#fbcfe8', '#f472b6'];
    [
      [-22.5, 18.5], [22.5, 18.5], [-24.5, -2.5], [24.5, -2.5],
      [-22.5, -24.0], [22.5, -24.0], [-34.5, 2.0], [34.5, -2.0],
      [-33.5, 18.5], [33.5, -19.5], [-16.0, -33.5], [21.0, -32.0],
    ].forEach(([tx, tz], i) => {
      const tree = new THREE.Group();
      tree.position.set(tx, 0, tz);
      addShadow(tree, shadowTex, 2.2);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 3.6, 8), darkCedarMat);
      trunk.position.y = 1.8;
      trunk.rotation.z = i % 2 === 0 ? 0.08 : -0.08;
      const bMat = new THREE.MeshStandardMaterial({ color: blossomPalette[i % 3], roughness: 0.82 });
      const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.95, 1), bMat);
      c1.position.set(0, 4.3, 0);
      c1.scale.set(1.25, 0.68, 1.15);
      const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 1), bMat);
      c2.position.set(1.2, 3.8, 0.4);
      const c3 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 1), bMat);
      c3.position.set(-1.2, 3.9, -0.3);
      tree.add(trunk, c1, c2, c3);
      group.add(tree);
      colliders.push({ x: tx, z: tz, radius: 0.95 });
    });

    // Hanging glowing paper lanterns swaying gently under the main Torii
    [[-4.2, -14.5], [4.2, -14.5]].forEach(([lx, lz], i) => {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 5.5, lz + 0.6);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.8, 5), darkCedarMat);
      cord.position.y = -0.4;
      const paper = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 10, 8),
        new THREE.MeshBasicMaterial({ color: '#fde68a' }),
      );
      paper.scale.set(0.85, 1.18, 0.85);
      paper.position.y = -0.95;
      pivot.add(cord, paper);
      group.add(pivot);
      lanternSways.push({ mesh: pivot, phase: i * 1.9, amp: 0.14 });
    });

    // Warm shrine Toro stone lanterns
    [[-4.2, 14.5, true], [4.2, 14.5, true], [-4.2, -4.0, false], [4.2, -4.0, false]].forEach(([bx, bz, lit], i) => {
      const { group: b, flicker } = buildBrazier(bx as number, bz as number, darkCedarMat, primaryStoneMat, '#fbbf24', shadowTex, lit as boolean, i * 1.2);
      group.add(b);
      if (flicker) flickerLights.push(flicker);
    });

    // Soaring white cranes
    wildlifeBirds.push(
      buildBird('#f8fafc', 0, -8, 22.5, 13.8, 0.28, 0.7),
      buildBird('#f1f5f9', -6, -4, 27.5, 15.2, 0.24, 3.2),
    );
    wildlifeBirds.forEach((b) => group.add(b.group));

    // Strolling shrine monks & samurai
    ambientWalkers.push(
      buildAmbientWalker('#1e293b', '#dc2626', '#e6c4a8', '#334155', 0, -2, 22.5, 0.085, 0.4),
      buildAmbientWalker('#fef2f2', '#be123c', '#e6c4a8', '#1e1b18', 0, -2, 24.0, -0.075, 3.6),
    );
    ambientWalkers.forEach((w) => group.add(w.group));
  } else if (era.id === 'imperial_china') {
    const stoneSet = texLib.createStoneSet({
      baseColor: '#d1c2ad',
      altColor: '#bfa990',
      mortarColor: '#7a5244',
      rows: 6,
      cols: 6,
      repeatX: 11,
      repeatY: 11,
      seed: 81,
      roughBase: 195,
    });
    primaryStoneMat = new THREE.MeshStandardMaterial({
      map: stoneSet.map,
      bumpMap: stoneSet.bumpMap,
      bumpScale: 0.03,
      color: 0xffffff,
      roughness: 0.76,
    });
    const redLacquerMat = new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.38, metalness: 0.12 });
    const imperialGoldMat = new THREE.MeshStandardMaterial({
      color: '#d97706',
      emissive: '#78350f',
      emissiveIntensity: 0.16,
      roughness: 0.34,
      metalness: 0.6,
    });

    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(165, 36),
      new THREE.MeshStandardMaterial({ color: '#786c52', roughness: 0.94 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.2;
    group.add(ground);

    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(43.5, 44.5, 0.2, 40), primaryStoneMat);
    plaza.position.y = -0.1;
    plaza.receiveShadow = true;
    group.add(plaza);

    // Imperial crimson runner
    const runner = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.04, 52),
      new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.8 }),
    );
    runner.position.set(0, 0.02, -0.5);
    group.add(runner);

    // Grand tiered Forbidden City Pagoda Pavilion behind the portal & rear courtyard
    const pagoda = new THREE.Group();
    pagoda.position.set(0, 0, -42.5);
    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(20.0, 1.8, 10.5), primaryStoneMat);
    basePlinth.position.y = 0.9;
    const hall = new THREE.Mesh(new THREE.BoxGeometry(16.0, 5.4, 7.6), redLacquerMat);
    hall.position.y = 4.5;
    const roof1 = new THREE.Mesh(new THREE.ConeGeometry(13.5, 3.2, 4), imperialGoldMat);
    roof1.rotation.y = Math.PI / 4;
    roof1.position.y = 8.6;
    const eave1 = new THREE.Mesh(new THREE.BoxGeometry(19.0, 0.34, 19.0), redLacquerMat);
    eave1.position.y = 7.0;
    const hall2 = new THREE.Mesh(new THREE.BoxGeometry(9.6, 3.5, 5.4), redLacquerMat);
    hall2.position.y = 10.6;
    const roof2 = new THREE.Mesh(new THREE.ConeGeometry(8.8, 2.9, 4), imperialGoldMat);
    roof2.rotation.y = Math.PI / 4;
    roof2.position.y = 13.5;
    const eave2 = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.3, 12.4), redLacquerMat);
    eave2.position.y = 12.1;
    pagoda.add(basePlinth, hall, eave1, roof1, hall2, eave2, roof2);
    group.add(pagoda);

    // Red lacquer colonnades with bracketed swaying silk lanterns
    [-17.2, 17.2].forEach((cx) => {
      [-15.5, -5.0, 5.5, 16.0].forEach((cz, idx) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 7.2, 12), redLacquerMat);
        col.position.set(cx, 3.6, cz);
        group.add(col);
        colliders.push({ x: cx, z: cz, radius: 0.85 });

        const dir = cx < 0 ? 1 : -1;
        const armLen = 1.25;
        const bracket = new THREE.Mesh(new THREE.BoxGeometry(armLen, 0.15, 0.18), redLacquerMat);
        bracket.position.set(cx + dir * (armLen * 0.5), 6.35, cz);
        const capTip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.24), imperialGoldMat);
        capTip.position.set(cx + dir * armLen, 6.35, cz);
        group.add(bracket, capTip);

        const pivot = new THREE.Group();
        pivot.position.set(cx + dir * armLen, 6.26, cz);
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 6), goldMat);
        cord.position.y = -0.12;
        const lantern = new THREE.Mesh(
          new THREE.SphereGeometry(0.45, 10, 8),
          new THREE.MeshBasicMaterial({ color: '#ef4444' }),
        );
        lantern.position.y = -0.6;
        const topBand = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 8), goldMat);
        topBand.position.y = -0.22;
        const botBand = topBand.clone();
        botBand.position.y = -0.98;
        const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 0.45, 6), goldMat);
        tassel.position.y = -1.22;
        pivot.add(cord, topBand, lantern, botBand, tassel);
        group.add(pivot);
        lanternSways.push({ mesh: pivot, phase: idx * 1.4, amp: 0.12 });
      });
    });

    // Imperial spirit screen walls (Yingbi) shielding the 3 hidden relics
    // Relics at (-32.2, 11.0), (32.0, -11.2), (-12.0, -33.5)
    [
      [-26.8, 11.0, Math.PI / 2],
      [26.6, -11.0, Math.PI / 2],
      [-11.8, -28.6, 0],
    ].forEach(([sx, sz, rotY]) => {
      const yingbi = new THREE.Group();
      yingbi.position.set(sx, 0, sz);
      yingbi.rotation.y = rotY;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(6.6, 3.6, 0.78), redLacquerMat);
      wall.position.y = 1.8;
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.48, 1.15), imperialGoldMat);
      ridge.position.y = 3.78;
      yingbi.add(wall, ridge);
      group.add(yingbi);
      colliders.push({ x: sx, z: sz, radius: 1.65 });
    });

    // Distant Great Wall mountain ridge silhouette
    const wallMat = new THREE.MeshStandardMaterial({ color: '#6b655a', roughness: 0.92 });
    for (let i = -6; i <= 6; i++) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(11, 4.5, 1.8), wallMat);
      seg.position.set(i * 10.6, 4.2 + Math.sin(i * 0.8) * 1.8, -78);
      group.add(seg);
      if (i % 2 === 0) {
        const wt = new THREE.Mesh(new THREE.BoxGeometry(3.4, 7.2, 2.8), wallMat);
        wt.position.set(i * 10.6, 5.6 + Math.sin(i * 0.8) * 1.8, -78);
        group.add(wt);
      }
    }

    // Jade & gold incense braziers
    [[-4.2, -19.5, true], [4.2, -19.5, true], [-4.2, 15.0, false], [4.2, 15.0, false]].forEach(([bx, bz, lit], i) => {
      const { group: b, flicker } = buildBrazier(bx as number, bz as number, imperialGoldMat, primaryStoneMat, '#fbbf24', shadowTex, lit as boolean, i * 1.7);
      group.add(b);
      if (flicker) flickerLights.push(flicker);
    });

    wildlifeBirds.push(
      buildBird('#eab308', 0, -10, 24, 15.2, 0.28, 1.1),
      buildBird('#f59e0b', 6, -4, 28, 16.5, 0.25, 3.8),
    );
    wildlifeBirds.forEach((b) => group.add(b.group));

    ambientWalkers.push(
      buildAmbientWalker('#b91c1c', '#eab308', '#dfb893', '#ca8a04', 0, -2, 22.5, 0.09, 0.8),
      buildAmbientWalker('#065f46', '#fde047', '#dfb893', '#1f2937', 0, -2, 24.5, -0.075, 3.9),
    );
    ambientWalkers.forEach((w) => group.add(w.group));
  } else {
    // ========== INDUSTRIAL REVOLUTION (VICTORIAN LONDON) ==========
    const cobbleSet = texLib.createStoneSet({
      baseColor: '#4c535e',
      altColor: '#3b414a',
      mortarColor: '#23272e',
      rows: 7,
      cols: 6,
      repeatX: 12,
      repeatY: 12,
      seed: 91,
      roughBase: 195,
    });
    const brickSet = texLib.createStoneSet({
      baseColor: '#7d3a2c',
      altColor: '#662d22',
      mortarColor: '#3a2520',
      rows: 8,
      cols: 4,
      repeatX: 3,
      repeatY: 4,
      seed: 92,
      roughBase: 220,
    });
    primaryStoneMat = new THREE.MeshStandardMaterial({
      map: cobbleSet.map,
      bumpMap: cobbleSet.bumpMap,
      bumpScale: 0.04,
      color: 0xffffff,
      roughness: 0.84,
    });
    const brickMat = new THREE.MeshStandardMaterial({
      map: brickSet.map,
      bumpMap: brickSet.bumpMap,
      bumpScale: 0.04,
      color: 0xffffff,
      roughness: 0.9,
    });
    const ironMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.82 });

    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(42.5, 43.5, 0.2, 40),
      primaryStoneMat,
    );
    ground.position.y = -0.1;
    ground.receiveShadow = true;
    group.add(ground);

    const outer = new THREE.Mesh(
      new THREE.CircleGeometry(165, 36),
      new THREE.MeshStandardMaterial({ color: '#2b323b', roughness: 0.95 }),
    );
    outer.rotation.x = -Math.PI / 2;
    outer.position.y = -0.2;
    group.add(outer);

    // Towering Victorian Clocktower (Big Ben inspired) behind the portal
    const tower = new THREE.Group();
    tower.position.set(0, 0, -41.5);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(6.8, 22.0, 6.8), brickMat);
    shaft.position.y = 11.0;
    const clockFace = new THREE.Mesh(
      new THREE.CircleGeometry(2.6, 28),
      new THREE.MeshBasicMaterial({ color: '#fef3c7' }),
    );
    clockFace.position.set(0, 17.2, 3.48);
    const clockBezel = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.18, 8, 28), goldMat);
    clockBezel.position.set(0, 17.2, 3.52);
    tower.add(clockBezel);
    for (let t = 0; t < 12; t++) {
      const a = (t / 12) * Math.PI * 2;
      const tickLen = t % 3 === 0 ? 0.45 : 0.26;
      const tickW = t % 3 === 0 ? 0.15 : 0.09;
      const tick = new THREE.Mesh(new THREE.BoxGeometry(tickW, tickLen, 0.08), ironMat);
      tick.position.set(Math.sin(a) * 2.16, 17.2 + Math.cos(a) * 2.16, 3.54);
      tick.rotation.z = -a;
      tower.add(tick);
    }
    const handMinPivot = new THREE.Group();
    handMinPivot.position.set(0, 17.2, 3.58);
    const handMin = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.88, 0.09), ironMat);
    handMin.position.y = 0.72;
    handMinPivot.add(handMin);
    handMinPivot.rotation.z = 0.75;
    const handHourPivot = new THREE.Group();
    handHourPivot.position.set(0, 17.2, 3.62);
    const handHour = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.28, 0.09), ironMat);
    handHour.position.y = 0.46;
    handHourPivot.add(handHour);
    handHourPivot.rotation.z = -1.1;
    const centerPin = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 10), goldMat);
    centerPin.rotation.x = Math.PI / 2;
    centerPin.position.set(0, 17.2, 3.64);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(4.9, 7.0, 4), ironMat);
    spire.rotation.y = Math.PI / 4;
    spire.position.y = 25.5;
    tower.add(shaft, clockFace, handMinPivot, handHourPivot, centerPin, spire);
    group.add(tower);
    rotatingProps.push({ mesh: handMinPivot, speed: -0.45, axis: 'z' }, { mesh: handHourPivot, speed: -0.07, axis: 'z' });

    // Victorian factory blocks framing outer side alleys (concealing relics at (-31.0, 11.2) and (31.4, -11.5)!)
    const factories: [number, number][] = [
      [-23.5, -10.5],
      [23.5, -10.5],
      [-23.5, 10.5],
      [23.5, 10.5],
    ];
    factories.forEach(([fx, fz], idx) => {
      const factory = new THREE.Mesh(new THREE.BoxGeometry(6.4, 6.2, 10.2), brickMat);
      factory.position.set(fx, 3.1, fz);
      group.add(factory);
      colliders.push({ x: fx, z: fz, radius: 3.4 });

      if (fz < 0) {
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 1.15, 15.5, 10), brickMat);
        stack.position.set(fx, 7.75, fz - 4.2);
        group.add(stack);

        for (let s = 0; s < 4; s++) {
          const puff = new THREE.Mesh(
            new THREE.SphereGeometry(0.85 + s * 0.28, 8, 6),
            new THREE.MeshBasicMaterial({ color: '#cbd5e1', transparent: true, opacity: 0.35, depthWrite: false }),
          );
          puff.position.set(fx, 15.8 + s * 1.5, fz - 4.2);
          group.add(puff);
          steamPuffs.push({
            mesh: puff,
            baseX: fx,
            baseY: 15.8,
            baseZ: fz - 4.2,
            speed: 1.4 + (s % 2) * 0.4,
            phase: s * 1.5 + idx * 2.1,
          });
        }
      }
    });

    // Rear Victorian brick railway arch wall concealing the 3rd relic at (11.5, -32.8)
    const viaduct = new THREE.Group();
    viaduct.position.set(11.5, 0, -27.8);
    const vWall = new THREE.Mesh(new THREE.BoxGeometry(6.6, 4.2, 0.9), brickMat);
    vWall.position.y = 2.1;
    const vTrim = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.4, 1.1), ironMat);
    vTrim.position.y = 4.35;
    viaduct.add(vWall, vTrim);
    group.add(viaduct);
    colliders.push({ x: 11.5, z: -27.8, radius: 1.65 });

    // Giant spoked & toothed brass industrial gearwheel mounted clearly proud of the west-north factory wall (-20.3)
    const gearGroup = new THREE.Group();
    gearGroup.position.set(-19.7, 5.2, -10.5);
    gearGroup.rotation.y = Math.PI / 2;
    const gearRim = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.26, 8, 24), goldMat);
    const gearHub = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.38, 12), ironMat);
    gearHub.rotation.x = Math.PI / 2;
    gearGroup.add(gearRim, gearHub);
    for (let sp = 0; sp < 3; sp++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.24, 0.2), goldMat);
      spoke.rotation.z = (sp * Math.PI) / 3;
      gearGroup.add(spoke);
    }
    for (let gt = 0; gt < 12; gt++) {
      const a = (gt / 12) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.36), goldMat);
      tooth.position.set(Math.cos(a) * 2.68, Math.sin(a) * 2.68, 0);
      tooth.rotation.z = a - Math.PI / 2;
      gearGroup.add(tooth);
    }
    group.add(gearGroup);
    rotatingProps.push({ mesh: gearGroup, speed: 0.48, axis: 'z' });

    // Glowing Victorian iron gaslamp posts down the expanded street
    [
      [-5.2, -18.5, true], [5.2, -18.5, true],
      [-9.5, 11.5, true], [9.5, 11.5, true],
      [-15.0, 0.0, false], [15.0, 0.0, false],
    ].forEach(([gx, gz, lit], i) => {
      const { group: b, flicker } = buildBrazier(gx as number, gz as number, ironMat, primaryStoneMat, '#fbbf24', shadowTex, lit as boolean, i * 1.3);
      group.add(b);
      if (flicker) flickerLights.push(flicker);
    });

    // Strolling Victorian citizens
    ambientWalkers.push(
      buildAmbientWalker('#1f2937', '#b45309', '#e5c1a1', '#0f172a', 0, -1, 16.5, 0.11, 0.2),
      buildAmbientWalker('#334155', '#475569', '#e5c1a1', '#1e293b', 0, -1, 17.8, -0.095, 3.1),
    );
    ambientWalkers.forEach((w) => group.add(w.group));
  }

  return primaryStoneMat;
}
