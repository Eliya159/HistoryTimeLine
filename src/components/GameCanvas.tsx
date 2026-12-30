import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ERAS_DATA } from '../data/erasData';
import { clampPlayerPosition, RELIC_COLLECT_MAX_DISTANCE } from '../game/rules';
import { buildEraScene, type BuiltEraScene } from '../three/eraBuilders';
import type {
  EraId,
  GameMode,
  HoverTarget,
  InteractableKind,
  MinimapSnapshot,
  NearbyPrompt,
  TimeOfDay,
  WeatherIntensity,
} from '../types/game';
import { soundEngine } from '../audio/soundEngine';

export interface MobileInputState {
  moveX: number;
  moveZ: number;
  turnDelta: number;
}

interface GameCanvasProps {
  eraId: EraId;
  mode: GameMode;
  modalOpen: boolean;
  portalUnlocked: boolean;
  collectedRelics: string[];
  activatedLevers: string[];
  openedChests: string[];
  weatherIntensity: WeatherIntensity;
  timeOfDay: TimeOfDay;
  warpTargetEra: EraId | null;
  warpFlashRef: React.RefObject<HTMLDivElement | null>;
  minimapStateRef: React.MutableRefObject<MinimapSnapshot>;
  onWarpComplete: (eraId: EraId) => void;
  mobileInputRef: React.MutableRefObject<MobileInputState>;
  onInteract: (target: { id: string; kind: InteractableKind; tooFar?: boolean }) => void;
  onHoverChange: (hover: HoverTarget | null) => void;
  onNearbyChange: (nearby: NearbyPrompt | null) => void;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _ndc = new THREE.Vector2();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function GameCanvas({
  eraId,
  mode,
  modalOpen,
  portalUnlocked,
  collectedRelics,
  activatedLevers,
  openedChests,
  weatherIntensity,
  timeOfDay,
  warpTargetEra,
  warpFlashRef,
  minimapStateRef,
  onWarpComplete,
  mobileInputRef,
  onInteract,
  onHoverChange,
  onNearbyChange,
}: GameCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  // Refs so React state updates never tear down the WebGLRenderer
  const modeRef = useRef(mode);
  const modalOpenRef = useRef(modalOpen);
  const eraIdRef = useRef(eraId);
  const portalUnlockedRef = useRef(portalUnlocked);
  const collectedRelicsRef = useRef(collectedRelics);
  const activatedLeversRef = useRef(activatedLevers);
  const openedChestsRef = useRef(openedChests);
  const weatherIntensityRef = useRef(weatherIntensity);
  const timeOfDayRef = useRef(timeOfDay);
  const onWarpCompleteRef = useRef(onWarpComplete);
  const onInteractRef = useRef(onInteract);
  const onHoverChangeRef = useRef(onHoverChange);
  const onNearbyChangeRef = useRef(onNearbyChange);

  modeRef.current = mode;
  modalOpenRef.current = modalOpen;
  portalUnlockedRef.current = portalUnlocked;
  collectedRelicsRef.current = collectedRelics;
  activatedLeversRef.current = activatedLevers;
  openedChestsRef.current = openedChests;
  weatherIntensityRef.current = weatherIntensity;
  timeOfDayRef.current = timeOfDay;
  onWarpCompleteRef.current = onWarpComplete;
  onInteractRef.current = onInteract;
  onHoverChangeRef.current = onHoverChange;
  onNearbyChangeRef.current = onNearbyChange;

  // Imperative era switch trigger
  const sceneControllerRef = useRef<{
    loadEra: (id: EraId) => void;
    updatePortal: (unlocked: boolean) => void;
    syncRelics: (ids: string[]) => void;
    syncWorldProps: (levers: string[], chests: string[]) => void;
    startWarp: (targetEraId: EraId) => void;
    triggerInteractNearby: () => void;
  } | null>(null);

  useEffect(() => {
    if (eraIdRef.current !== eraId && !warpTargetEra) {
      eraIdRef.current = eraId;
      sceneControllerRef.current?.loadEra(eraId);
    }
  }, [eraId, warpTargetEra]);

  useEffect(() => {
    if (warpTargetEra) {
      sceneControllerRef.current?.startWarp(warpTargetEra);
    }
  }, [warpTargetEra]);

  useEffect(() => {
    sceneControllerRef.current?.updatePortal(portalUnlocked);
  }, [portalUnlocked]);

  useEffect(() => {
    sceneControllerRef.current?.syncRelics(collectedRelics);
  }, [collectedRelics]);

  useEffect(() => {
    sceneControllerRef.current?.syncWorldProps(activatedLevers, openedChests);
  }, [activatedLevers, openedChests]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = ERAS_DATA[eraIdRef.current].theme.exposure;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.setAttribute('data-testid', 'game-canvas');
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      58,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.2,
      240,
    );

    // Mandatory studio environment reflection map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // Player rig state (first-person / elevated traveler perspective)
    const player = {
      x: 0,
      z: 12.5,
      yaw: 0, // 0 faces -Z toward portal
      pitch: -0.06,
      walkPhase: 0,
      stepAccum: 0,
    };

    let currentBuilt: BuiltEraScene | null = null;
    let currentEraDef = ERAS_DATA[eraIdRef.current];
    let hitMeshes: THREE.Mesh[] = [];
    const hitLookup = new Map<THREE.Mesh, BuiltEraScene['interactables'][number]>();

    // ========== 3D DOUBLE-HELIX TIME WARP TUNNEL ==========
    const warpGroup = new THREE.Group();
    warpGroup.visible = false;

    const helixPtsA: THREE.Vector3[] = [];
    const helixPtsB: THREE.Vector3[] = [];
    const helixTurns = 5.5;
    const helixLen = 58;
    const helixSteps = 96;
    for (let i = 0; i <= helixSteps; i++) {
      const f = i / helixSteps;
      const a = f * Math.PI * 2 * helixTurns;
      const radius = 2.65 + Math.sin(f * Math.PI) * 1.15;
      const z = -f * helixLen - 1.2;
      helixPtsA.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, z));
      helixPtsB.push(new THREE.Vector3(Math.cos(a + Math.PI) * radius, Math.sin(a + Math.PI) * radius, z));
    }
    const helixGeoA = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPtsA), 120, 0.22, 8, false);
    const helixGeoB = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPtsB), 120, 0.22, 8, false);
    const helixMatA = new THREE.MeshBasicMaterial({
      color: '#2de2e6',
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const helixMatB = new THREE.MeshBasicMaterial({
      color: '#ffd166',
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const helixMeshA = new THREE.Mesh(helixGeoA, helixMatA);
    const helixMeshB = new THREE.Mesh(helixGeoB, helixMatB);
    const helixPivot = new THREE.Group();
    helixPivot.add(helixMeshA, helixMeshB);
    warpGroup.add(helixPivot);

    // Inner glowing energy rune rings pulsing down the double-helix corridor
    const warpRings: THREE.Mesh[] = [];
    const warpRingGeo = new THREE.TorusGeometry(3.55, 0.08, 8, 36);
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#2de2e6' : '#ffd166',
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(warpRingGeo, mat);
      ring.position.z = -i * 5.2 - 2.0;
      warpRings.push(ring);
      warpGroup.add(ring);
    }

    const streakCount = 210;
    const streakPositions = new Float32Array(streakCount * 3);
    for (let i = 0; i < streakCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = 1.4 + Math.random() * 5.8;
      streakPositions[i * 3] = Math.cos(angle) * r;
      streakPositions[i * 3 + 1] = Math.sin(angle) * r;
      streakPositions[i * 3 + 2] = -Math.random() * 58;
    }
    const streakGeo = new THREE.BufferGeometry();
    streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPositions, 3));
    const streakCanvas = document.createElement('canvas');
    streakCanvas.width = 64;
    streakCanvas.height = 64;
    const sCtx = streakCanvas.getContext('2d');
    if (sCtx) {
      const grad = sCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.45, 'rgba(200,240,255,0.78)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 64, 64);
    }
    const warpSpriteTex = new THREE.CanvasTexture(streakCanvas);
    const streakMat = new THREE.PointsMaterial({
      color: '#ffffff',
      map: warpSpriteTex,
      size: 0.62,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const warpStreaks = new THREE.Points(streakGeo, streakMat);
    warpGroup.add(warpStreaks);
    camera.add(warpGroup);
    scene.add(camera);

    const warpSrcCol = new THREE.Color();
    const warpDstCol = new THREE.Color();
    const warpTmpCol = new THREE.Color();

    const warpState: {
      active: boolean;
      targetEra: EraId | null;
      phase: 'entering' | 'exiting';
      t: number;
      swapped: boolean;
    } = {
      active: false,
      targetEra: null,
      phase: 'entering',
      t: 0,
      swapped: false,
    };

    const loadEra = (id: EraId) => {
      if (currentBuilt) {
        scene.remove(currentBuilt.group);
        currentBuilt.dispose();
        currentBuilt = null;
        hitLookup.clear();
        hitMeshes = [];
      }

      const era = ERAS_DATA[id];
      currentEraDef = era;
      scene.background = new THREE.Color(era.theme.fogColor);
      scene.fog = new THREE.FogExp2(era.theme.fogColor, era.theme.fogDensity);
      renderer.toneMappingExposure = era.theme.exposure;

      const built = buildEraScene(era, maxAnisotropy, isSoftwareGl);
      built.updatePortalState(portalUnlockedRef.current);
      built.setCollectedRelics(collectedRelicsRef.current);
      built.syncWorldPropsState(activatedLeversRef.current, openedChestsRef.current);
      scene.add(built.group);
      currentBuilt = built;

      hitMeshes = built.interactables.map((h) => {
        hitLookup.set(h.hitMesh, h);
        return h.hitMesh;
      });

      player.x = era.spawn.x;
      player.z = era.spawn.z;
      player.yaw = era.spawnYaw;
      player.pitch = -0.05;
      player.walkPhase = 0;

      minimapStateRef.current.playerX = player.x;
      minimapStateRef.current.playerZ = player.z;
      minimapStateRef.current.playerYaw = player.yaw;
      minimapStateRef.current.arenaRadius = era.arenaRadius;

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      onHoverChangeRef.current(null);
      onNearbyChangeRef.current(null);
    };

    loadEra(eraIdRef.current);

    // Input state
    const keys = new Set<string>();
    let isDragging = false;
    let dragMoved = 0;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let lastHoverTime = 0;
    let hoveredId: string | null = null;
    let lastNearbyId: string | null = null;
    let lastNearbyLocked: boolean | undefined = undefined;
    let lastHoverEmit = 0;

    const raycaster = new THREE.Raycaster();
    raycaster.far = 36;

    const clearInputs = () => {
      keys.clear();
      isDragging = false;
      mobileInputRef.current.moveX = 0;
      mobileInputRef.current.moveZ = 0;
      mobileInputRef.current.turnDelta = 0;
    };

    const getNearbyHandle = () => {
      if (!currentBuilt) return null;
      let best: BuiltEraScene['interactables'][number] | null = null;
      let bestDist = 5.2;
      for (const h of currentBuilt.interactables) {
        if (!h.group.visible) continue;
        const d = Math.hypot(h.position.x - player.x, h.position.z - player.z);
        if (d < bestDist) {
          bestDist = d;
          best = h;
        }
      }
      return best;
    };

    const triggerInteractNearby = () => {
      if (modeRef.current !== 'playing' || modalOpenRef.current || warpState.active) return;
      const nearby = getNearbyHandle();
      if (nearby) {
        soundEngine.unlock();
        soundEngine.playClick();
        onInteractRef.current({ id: nearby.id, kind: nearby.kind });
      }
    };

    const startWarp = (targetEraId: EraId) => {
      if (warpState.active) return;
      warpSrcCol.set(ERAS_DATA[eraIdRef.current].theme.portalColor);
      warpDstCol.set(ERAS_DATA[targetEraId].theme.portalColor);
      const accent2 = ERAS_DATA[targetEraId].theme.accentCss;
      helixMatA.color.copy(warpSrcCol);
      helixMatB.color.set(accent2);
      for (let i = 0; i < warpRings.length; i++) {
        const m = warpRings[i].material as THREE.MeshBasicMaterial;
        m.color.set(i % 2 === 0 ? ERAS_DATA[targetEraId].theme.portalColor : accent2);
      }
      if (warpFlashRef.current) {
        warpFlashRef.current.style.background = `radial-gradient(circle at center, #ffffff 0%, ${ERAS_DATA[targetEraId].theme.portalColor} 58%, ${accent2} 100%)`;
        warpFlashRef.current.style.opacity = '0';
      }
      warpState.active = true;
      warpState.targetEra = targetEraId;
      warpState.phase = 'entering';
      warpState.t = 0;
      warpState.swapped = false;
      warpGroup.visible = true;
      onHoverChangeRef.current(null);
      onNearbyChangeRef.current(null);
    };

    sceneControllerRef.current = {
      loadEra,
      updatePortal: (unlocked: boolean) => {
        currentBuilt?.updatePortalState(unlocked);
      },
      syncRelics: (ids: string[]) => {
        currentBuilt?.setCollectedRelics(ids);
      },
      syncWorldProps: (levers: string[], chests: string[]) => {
        currentBuilt?.syncWorldPropsState(levers, chests);
      },
      startWarp,
      triggerInteractNearby,
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const code = e.code;
      if (
        [
          'KeyW',
          'KeyA',
          'KeyS',
          'KeyD',
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
          'ShiftLeft',
          'ShiftRight',
        ].includes(code)
      ) {
        keys.add(code);
        soundEngine.unlock();
      } else if (code === 'KeyE' && modeRef.current === 'playing' && !modalOpenRef.current) {
        triggerInteractNearby();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (modeRef.current !== 'playing' || modalOpenRef.current) return;
      soundEngine.unlock();
      isDragging = true;
      dragMoved = 0;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
    };

    const updateHoverRaycast = (clientX: number, clientY: number) => {
      if (modeRef.current !== 'playing' || modalOpenRef.current || !currentBuilt) {
        if (hoveredId !== null) {
          hoveredId = null;
          onHoverChangeRef.current(null);
          renderer.domElement.style.cursor = 'default';
        }
        return;
      }
      const rect = renderer.domElement.getBoundingClientRect();
      _ndc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      _ndc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;

      raycaster.setFromCamera(_ndc, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);

      if (hits.length > 0) {
        const visibleHit = hits.find((hit) => {
          const h = hitLookup.get(hit.object as THREE.Mesh);
          return Boolean(h && h.group.visible);
        });
        const handle = visibleHit ? hitLookup.get(visibleHit.object as THREE.Mesh) : null;
        if (handle) {
          hoveredId = handle.id;
          renderer.domElement.style.cursor = 'pointer';
          const distToHandle = Math.hypot(handle.position.x - player.x, handle.position.z - player.z);
          const hoverLabel =
            distToHandle > RELIC_COLLECT_MAX_DISTANCE
              ? handle.kind === 'relic'
                ? 'שריד נסתר — התקרבו כדי לאסוף'
                : handle.kind === 'lever'
                  ? 'מנוף נסתר — התקרבו כדי להפעיל'
                  : handle.kind === 'chest'
                    ? 'תיבה סודית — התקרבו כדי לבחון'
                    : handle.kind === 'plaque'
                      ? 'שלט ארכיאולוגי — התקרבו כדי לקרוא'
                      : handle.label
              : handle.label;
          onHoverChangeRef.current({
            id: handle.id,
            kind: handle.kind,
            label: hoverLabel,
            screenX: clientX,
            screenY: clientY,
            locked: handle.kind === 'portal' && !portalUnlockedRef.current,
          });
          return;
        }
      }
      if (hoveredId !== null) {
        hoveredId = null;
        renderer.domElement.style.cursor = 'grab';
        onHoverChangeRef.current(null);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (modeRef.current !== 'playing' || modalOpenRef.current) return;
      if (isDragging) {
        const dx = e.clientX - lastPointerX;
        const dy = e.clientY - lastPointerY;
        dragMoved += Math.abs(dx) + Math.abs(dy);
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        player.yaw -= dx * 0.0052;
        player.pitch = THREE.MathUtils.clamp(player.pitch - dy * 0.0036, -0.42, 0.42);
      }

      const now = performance.now();
      if (now - lastHoverTime > 55) {
        lastHoverTime = now;
        updateHoverRaycast(e.clientX, e.clientY);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      if (modeRef.current !== 'playing' || modalOpenRef.current || dragMoved > 10) return;

      const rect = renderer.domElement.getBoundingClientRect();
      _ndc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      _ndc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      raycaster.setFromCamera(_ndc, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0 && !warpState.active) {
        const visibleHit = hits.find((hit) => {
          const h = hitLookup.get(hit.object as THREE.Mesh);
          return Boolean(h && h.group.visible);
        });
        const handle = visibleHit ? hitLookup.get(visibleHit.object as THREE.Mesh) : null;
        if (handle) {
          const distToHandle = Math.hypot(handle.position.x - player.x, handle.position.z - player.z);
          const needsProximity =
            handle.kind === 'relic' ||
            handle.kind === 'lever' ||
            handle.kind === 'chest' ||
            handle.kind === 'plaque';
          if (needsProximity && distToHandle > RELIC_COLLECT_MAX_DISTANCE) {
            onInteractRef.current({ id: handle.id, kind: handle.kind, tooFar: true });
          } else {
            soundEngine.playClick();
            onInteractRef.current({ id: handle.id, kind: handle.kind });
          }
        }
      }
    };

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };

    const onVisibility = () => {
      if (document.hidden) clearInputs();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', onResize);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      elapsed += dt;

      if (currentBuilt) {
        // Animate ambient dust motes / embers
        const posAttr = currentBuilt.dustPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        const vels = currentBuilt.dustVelocities;
        for (let i = 0; i < vels.length; i++) {
          let y = arr[i * 3 + 1] + vels[i] * dt;
          if (y > 9.5) y = 0.5;
          arr[i * 3 + 1] = y;
          arr[i * 3] += Math.sin(elapsed * 0.6 + i) * dt * 0.12;
        }
        posAttr.needsUpdate = true;

        // Dynamic era weather, time-of-day lighting (including starry night & auto cycle) & animated wildlife
        const fogObj = scene.fog instanceof THREE.FogExp2 ? scene.fog : null;
        const { nightFactor, twilightFactor } = currentBuilt.applyTimeOfDay(
          timeOfDayRef.current,
          dt,
          elapsed,
          fogObj,
          () => {
            if (modeRef.current === 'playing' && !modalOpenRef.current) {
              soundEngine.playNightCricket();
            }
          },
        );
        scene.environmentIntensity = THREE.MathUtils.clamp(
          1.0 - nightFactor * 0.82 - twilightFactor * 0.25,
          0.16,
          1.0,
        );
        renderer.toneMappingExposure =
          currentEraDef.theme.exposure * (1 - nightFactor * 0.14 - twilightFactor * 0.04);
        if (fogObj && scene.background instanceof THREE.Color) {
          scene.background.copy(fogObj.color);
        }
        currentBuilt.updateWeather(dt, elapsed, weatherIntensityRef.current, fogObj, () => {
          if (modeRef.current === 'playing' && !modalOpenRef.current && weatherIntensityRef.current !== 'off') {
            soundEngine.playThunder();
          }
        });
        currentBuilt.updateWildlife(dt, elapsed);

        // Flicker torches & braziers
        for (const f of currentBuilt.flickerLights) {
          const wave = Math.sin(elapsed * 6.5 + f.phase) * 0.14 + Math.sin(elapsed * 13.1 + f.phase * 2) * 0.08;
          f.light.intensity = f.baseIntensity * (1 + wave);
          const s = f.baseScale * (1 + wave * 0.9);
          f.flameMesh.scale.set(1 - wave * 0.3, s, 1 - wave * 0.3);
        }

        // Rotate portal rings & hero artifacts
        currentBuilt.portal.ringInner.rotation.z += dt * (currentBuilt.portal.unlocked ? 1.25 : 0.22);
        currentBuilt.portal.ringOuter.rotation.z -= dt * 0.08;
        if (currentBuilt.portal.unlocked) {
          const mat = currentBuilt.portal.energyDisc.material as THREE.MeshBasicMaterial;
          mat.opacity = 0.54 + Math.sin(elapsed * 3.4) * 0.12;
        }
        for (const rp of currentBuilt.rotatingProps) {
          rp.mesh.rotation[rp.axis] += rp.speed * dt;
        }

        // Articulated NPC idle breathing, head turn & floating hidden relics
        for (const h of currentBuilt.interactables) {
          if (!h.group.visible) continue;
          if (h.kind === 'npc' && h.npcBody && h.npcHead) {
            h.npcBody.position.y = 0.08 + Math.sin(elapsed * 2.1 + h.position.x) * 0.015;
            const dx = player.x - h.position.x;
            const dz = player.z - h.position.z;
            const targetWorldYaw = Math.atan2(dx, dz);
            const relYaw = THREE.MathUtils.clamp(
              Math.atan2(Math.sin(targetWorldYaw - (h.baseYaw ?? 0)), Math.cos(targetWorldYaw - (h.baseYaw ?? 0))),
              -0.75,
              0.75,
            );
            h.npcHead.rotation.y = THREE.MathUtils.damp(h.npcHead.rotation.y, relYaw, 4.5, dt);
          } else if (h.kind === 'relic' && h.floatMesh) {
            h.floatMesh.position.y = 1.05 + Math.sin(elapsed * 2.6 + h.position.x) * 0.12;
            h.floatMesh.rotation.y += dt * 1.45;
          }

          // Hover highlight glow ring
          const isHovered = h.id === hoveredId;
          const ringMat = h.glowRing.material as THREE.MeshBasicMaterial;
          const targetOp = isHovered
            ? 0.85
            : h.kind === 'portal' && currentBuilt.portal.unlocked
              ? 0.6
              : h.kind === 'relic'
                ? 0.52
                : 0.26;
          ringMat.opacity = THREE.MathUtils.damp(ringMat.opacity, targetOp, 8, dt);
          const targetScale = isHovered ? 1.12 : 1.0;
          const sc = THREE.MathUtils.damp(h.glowRing.scale.x, targetScale, 8, dt);
          h.glowRing.scale.set(sc, sc, 1);
        }

        // Update 3D Double-Helix Spiral Time Tunnel & Luminous Flash Peak
        if (warpState.active && warpState.targetEra) {
          warpState.t += dt;
          const enterDur = 0.92;
          const exitDur = 0.88;
          const tunnelSpeed = 48;
          helixPivot.rotation.z += dt * 3.8;
          helixPivot.position.z = ((elapsed * 14) % 10.5) - 2.5;
          for (let i = 0; i < warpRings.length; i++) {
            warpRings[i].position.z += tunnelSpeed * dt;
            warpRings[i].rotation.z += dt * (i % 2 === 0 ? 2.8 : -2.4);
            if (warpRings[i].position.z > 2.2) {
              warpRings[i].position.z -= warpRings.length * 5.2;
            }
          }
          const sAttr = warpStreaks.geometry.getAttribute('position') as THREE.BufferAttribute;
          const sArr = sAttr.array as Float32Array;
          for (let i = 0; i < streakCount; i++) {
            sArr[i * 3 + 2] += 60 * dt;
            if (sArr[i * 3 + 2] > 1.5) sArr[i * 3 + 2] = -58;
          }
          sAttr.needsUpdate = true;

          if (warpState.phase === 'entering') {
            const p = Math.min(1, warpState.t / enterDur);
            warpTmpCol.copy(warpSrcCol).lerp(warpDstCol, p * 0.65);
            helixMatA.color.copy(warpTmpCol);
            helixMatA.opacity = THREE.MathUtils.lerp(0.25, 0.98, p);
            helixMatB.opacity = THREE.MathUtils.lerp(0.25, 0.98, p);
            camera.fov = THREE.MathUtils.lerp(58, 92, p * p);
            camera.updateProjectionMatrix();
            streakMat.opacity = THREE.MathUtils.lerp(0.25, 0.98, p);
            for (const ring of warpRings) {
              (ring.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.lerp(0.12, 0.78, p);
            }
            if (warpFlashRef.current) {
              const flash = p > 0.62 ? Math.pow((p - 0.62) / 0.38, 1.8) : 0;
              warpFlashRef.current.style.opacity = String(flash.toFixed(3));
            }
            if (p >= 1 && !warpState.swapped) {
              warpState.swapped = true;
              const dest = warpState.targetEra;
              eraIdRef.current = dest;
              loadEra(dest);
              warpState.phase = 'exiting';
              warpState.t = 0;
            }
          } else {
            const p = Math.min(1, warpState.t / exitDur);
            helixMatA.color.copy(warpDstCol);
            helixMatA.opacity = THREE.MathUtils.lerp(0.98, 0, p);
            helixMatB.opacity = THREE.MathUtils.lerp(0.98, 0, p);
            camera.fov = THREE.MathUtils.lerp(92, 58, 1 - (1 - p) * (1 - p));
            camera.updateProjectionMatrix();
            streakMat.opacity = THREE.MathUtils.lerp(0.98, 0, p);
            for (const ring of warpRings) {
              (ring.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.lerp(0.78, 0, p);
            }
            if (warpFlashRef.current) {
              const flash = Math.max(0, 1 - p * 2.1);
              warpFlashRef.current.style.opacity = String(flash.toFixed(3));
            }
            if (p >= 1) {
              const doneEra = warpState.targetEra;
              warpState.active = false;
              warpState.targetEra = null;
              warpGroup.visible = false;
              if (warpFlashRef.current) warpFlashRef.current.style.opacity = '0';
              camera.fov = 58;
              camera.updateProjectionMatrix();
              onWarpCompleteRef.current(doneEra);
            }
          }
        }

        if (modeRef.current === 'title') {
          // Cinematic slow orbital tour of the expanded temple courtyard on Title Screen
          const angle = elapsed * 0.14 + 0.35;
          const radius = 24.5;
          camera.position.set(
            Math.sin(angle) * radius,
            7.8 + Math.sin(elapsed * 0.3) * 0.55,
            Math.cos(angle) * radius * 0.85 + 3.0,
          );
          camera.lookAt(0, 3.2, -10.0);
        } else {
          // Active player movement when playing, no modal is open, and not warping
          if (modeRef.current === 'playing' && !modalOpenRef.current && !warpState.active) {
            let fwd = 0;
            let strafe = 0;
            if (keys.has('KeyW') || keys.has('ArrowUp')) fwd += 1;
            if (keys.has('KeyS') || keys.has('ArrowDown')) fwd -= 1;
            if (keys.has('KeyA') || keys.has('ArrowLeft')) strafe -= 1;
            if (keys.has('KeyD') || keys.has('ArrowRight')) strafe += 1;

            fwd += mobileInputRef.current.moveZ;
            strafe += mobileInputRef.current.moveX;

            if (mobileInputRef.current.turnDelta !== 0) {
              player.yaw -= mobileInputRef.current.turnDelta * dt * 2.2;
            }

            const mag = Math.hypot(fwd, strafe);
            if (mag > 0.01) {
              const nf = fwd / Math.max(1, mag);
              const ns = strafe / Math.max(1, mag);
              const isSprinting = keys.has('ShiftLeft') || keys.has('ShiftRight');
              const speed = isSprinting ? 12.8 : 8.8;
              const sinY = Math.sin(player.yaw);
              const cosY = Math.cos(player.yaw);
              const dx = (-sinY * nf + cosY * ns) * speed * dt;
              const dz = (-cosY * nf - sinY * ns) * speed * dt;

              const clamped = clampPlayerPosition(
                player.x + dx,
                player.z + dz,
                currentEraDef.arenaRadius,
                0.75,
                currentBuilt.colliders,
              );
              const movedDist = Math.hypot(clamped.x - player.x, clamped.z - player.z);
              player.x = clamped.x;
              player.z = clamped.z;
              player.walkPhase += movedDist * 1.65;
              player.stepAccum += movedDist;
              const stepStride = isSprinting ? 2.6 : 2.25;
              if (player.stepAccum >= stepStride) {
                player.stepAccum = 0;
                soundEngine.playFootstep();
              }
            }

            // Update nearby prompt state cleanly (throttled to discrete changes)
            if (now - lastHoverEmit > 120) {
              lastHoverEmit = now;
              const nearby = getNearbyHandle();
              const nextId = nearby ? nearby.id : null;
              const nextLocked = nearby ? nearby.kind === 'portal' && !portalUnlockedRef.current : undefined;
              if (nextId !== lastNearbyId || nextLocked !== lastNearbyLocked) {
                lastNearbyId = nextId;
                lastNearbyLocked = nextLocked;
                onNearbyChangeRef.current(
                  nearby
                    ? {
                        id: nearby.id,
                        kind: nearby.kind,
                        label: nearby.label,
                        locked: nextLocked,
                      }
                    : null,
                );
              }
            }
          }

          // Sync live minimap snapshot imperatively (zero React re-renders!)
          minimapStateRef.current.playerX = player.x;
          minimapStateRef.current.playerZ = player.z;
          minimapStateRef.current.playerYaw = player.yaw;
          minimapStateRef.current.arenaRadius = currentEraDef.arenaRadius;

          // Camera position with gentle gait bob
          const bobY = Math.sin(player.walkPhase * 2) * 0.045;
          camera.position.set(player.x, 1.85 + bobY, player.z);

          _vec3A.set(
            -Math.sin(player.yaw) * Math.cos(player.pitch),
            Math.sin(player.pitch),
            -Math.cos(player.yaw) * Math.cos(player.pitch),
          );
          _vec3B.copy(camera.position).add(_vec3A);
          camera.lookAt(_vec3B);
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      sceneControllerRef.current = null;

      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      if (currentBuilt) {
        scene.remove(currentBuilt.group);
        currentBuilt.dispose();
      }
      helixGeoA.dispose();
      helixGeoB.dispose();
      helixMatA.dispose();
      helixMatB.dispose();
      warpRingGeo.dispose();
      warpRings.forEach((r) => (r.material as THREE.Material).dispose());
      streakGeo.dispose();
      streakMat.dispose();
      warpSpriteTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [mobileInputRef, minimapStateRef, warpFlashRef]);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 w-full h-full z-0"
      aria-label="עולם תלת-ממדי היסטורי"
    />
  );
}
