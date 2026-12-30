import { useEffect, useRef, useState } from 'react';
import { Compass, Gem } from 'lucide-react';
import {
  RELIC_RADAR_REVEAL_RADIUS,
  getNearestUncollectedRelicDistance,
  isRelicRevealedOnMinimap,
} from '../game/rules';
import { ERA_WORLD_PROPS } from '../data/worldPropsData';
import type { EraDefinition, MinimapSnapshot } from '../types/game';

interface MinimapProps {
  era: EraDefinition;
  solvedPuzzles: string[];
  collectedRelics: string[];
  readPlaques: string[];
  activatedLevers: string[];
  openedChests: string[];
  portalUnlocked: boolean;
  minimapStateRef: React.MutableRefObject<MinimapSnapshot>;
}

type ProximityTier = 'none' | 'warm' | 'close';

export function Minimap({
  era,
  solvedPuzzles,
  collectedRelics,
  readPlaques,
  activatedLevers,
  openedChests,
  portalUnlocked,
  minimapStateRef,
}: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [open, setOpen] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.innerWidth >= 640;
  });
  const [proximity, setProximity] = useState<ProximityTier>('none');
  const proximityRef = useRef<ProximityTier>('none');

  const dataRef = useRef({
    era,
    solvedPuzzles,
    collectedRelics,
    readPlaques,
    activatedLevers,
    openedChests,
    portalUnlocked,
  });
  dataRef.current = {
    era,
    solvedPuzzles,
    collectedRelics,
    readPlaques,
    activatedLevers,
    openedChests,
    portalUnlocked,
  };

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 128;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const draw = () => {
      const snap = minimapStateRef.current;
      const {
        era: curEra,
        solvedPuzzles: solved,
        collectedRelics: relics,
        readPlaques: plaquesRead,
        activatedLevers: leversAct,
        openedChests: chestsOpen,
        portalUnlocked: unlocked,
      } = dataRef.current;

      const cx = size / 2;
      const cy = size / 2;
      const mapR = size / 2 - 10;
      const worldR = Math.max(12, snap.arenaRadius || curEra.arenaRadius);
      const scale = mapR / worldR;

      const worldProps = ERA_WORLD_PROPS[curEra.id];
      const nearestDist = getNearestUncollectedRelicDistance(
        curEra.id,
        relics,
        snap.playerX,
        snap.playerZ,
      );
      const nextTier: ProximityTier =
        nearestDist !== null && nearestDist <= 8.5
          ? 'close'
          : nearestDist !== null && nearestDist <= RELIC_RADAR_REVEAL_RADIUS
            ? 'warm'
            : 'none';
      if (nextTier !== proximityRef.current) {
        proximityRef.current = nextTier;
        setProximity(nextTier);
      }

      ctx.clearRect(0, 0, size, size);

      // Subtle dark translucent radar disc
      ctx.beginPath();
      ctx.arc(cx, cy, mapR + 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(12, 10, 8, 0.78)';
      ctx.fill();
      ctx.lineWidth = nextTier === 'none' ? 1.5 : 2.2;
      ctx.strokeStyle = nextTier === 'none' ? curEra.theme.borderCss : curEra.theme.accentCss;
      ctx.stroke();

      // Inner guide rings & crosshairs
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, mapR * 0.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - mapR, cy);
      ctx.lineTo(cx + mapR, cy);
      ctx.moveTo(cx, cy - mapR);
      ctx.lineTo(cx, cy + mapR);
      ctx.stroke();

      // Arena perimeter ring
      ctx.beginPath();
      ctx.arc(cx, cy, mapR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Player radar scan radius (shows local relic & secret detection zone)
      const ux = cx + snap.playerX * scale;
      const uz = cy + snap.playerZ * scale;
      const scanR = RELIC_RADAR_REVEAL_RADIUS * scale;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, mapR, 0, Math.PI * 2);
      ctx.clip();
      ctx.beginPath();
      ctx.arc(ux, uz, scanR, 0, Math.PI * 2);
      ctx.fillStyle =
        nextTier === 'none' ? 'rgba(255, 255, 255, 0.04)' : 'rgba(245, 197, 86, 0.12)';
      ctx.fill();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle =
        nextTier === 'none' ? 'rgba(255, 255, 255, 0.18)' : 'rgba(245, 197, 86, 0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      // Time Portal marker (north / -Z)
      const pxP = cx + curEra.portalPosition.x * scale;
      const pzP = cy + curEra.portalPosition.z * scale;
      ctx.beginPath();
      ctx.arc(pxP, pzP, unlocked ? 6.0 : 4.5, 0, Math.PI * 2);
      ctx.fillStyle = unlocked ? curEra.theme.portalColor : 'rgba(148, 163, 184, 0.65)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // Archaeological plaques (soft ivory dots once nearby or read)
      for (const plaque of worldProps.plaques) {
        const isRead = plaquesRead.includes(plaque.id);
        if (
          !isRead &&
          !isRelicRevealedOnMinimap(snap.playerX, snap.playerZ, plaque.position.x, plaque.position.z)
        ) {
          continue;
        }
        const qx = cx + plaque.position.x * scale;
        const qz = cy + plaque.position.z * scale;
        ctx.beginPath();
        ctx.arc(qx, qz, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = isRead ? '#94a3b8' : '#e2e8f0';
        ctx.fill();
      }

      // Secret lever (orange triangle once within radar scan or activated)
      const lever = worldProps.lever;
      const leverDone = leversAct.includes(lever.id);
      if (
        leverDone ||
        isRelicRevealedOnMinimap(snap.playerX, snap.playerZ, lever.position.x, lever.position.z)
      ) {
        const lx = cx + lever.position.x * scale;
        const lz = cy + lever.position.z * scale;
        ctx.beginPath();
        ctx.moveTo(lx, lz - 3.6);
        ctx.lineTo(lx + 3.4, lz + 2.8);
        ctx.lineTo(lx - 3.4, lz + 2.8);
        ctx.closePath();
        ctx.fillStyle = leverDone ? '#34d399' : '#fb923c';
        ctx.fill();
      }

      // Secret chest (golden rectangle once within radar scan, lever unlocked, or opened)
      const chest = worldProps.chest;
      const chestOpened = chestsOpen.includes(chest.id);
      if (
        chestOpened ||
        leverDone ||
        isRelicRevealedOnMinimap(snap.playerX, snap.playerZ, chest.position.x, chest.position.z)
      ) {
        const chx = cx + chest.position.x * scale;
        const chz = cy + chest.position.z * scale;
        ctx.fillStyle = chestOpened ? '#34d399' : leverDone ? '#facc15' : '#9ca3af';
        ctx.fillRect(chx - 3.2, chz - 2.4, 6.4, 4.8);
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(chx - 3.2, chz - 2.4, 6.4, 4.8);
      }

      // Uncollected hidden relics — revealed ONLY when player explores within radar range!
      for (const relic of curEra.relics) {
        if (relics.includes(relic.id)) continue;
        if (!isRelicRevealedOnMinimap(snap.playerX, snap.playerZ, relic.position.x, relic.position.z)) {
          continue;
        }
        const rx = cx + relic.position.x * scale;
        const rz = cy + relic.position.z * scale;
        ctx.save();
        ctx.translate(rx, rz);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = relic.color;
        ctx.fillRect(-3.0, -3.0, 6.0, 6.0);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.9;
        ctx.strokeRect(-3.0, -3.0, 6.0, 6.0);
        ctx.restore();
      }

      // Puzzle artifacts (amber unsolved, emerald solved)
      for (const puzzle of curEra.puzzles) {
        const x = cx + puzzle.position.x * scale;
        const z = cy + puzzle.position.z * scale;
        const isSolved = solved.includes(puzzle.id);
        ctx.fillStyle = isSolved ? '#34d399' : '#fbbf24';
        ctx.fillRect(x - 3.4, z - 3.4, 6.8, 6.8);
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 1;
        ctx.strokeRect(x - 3.4, z - 3.4, 6.8, 6.8);
      }

      // NPCs (sky dots)
      for (const npc of curEra.npcs) {
        const nx = cx + npc.position.x * scale;
        const nz = cy + npc.position.z * scale;
        ctx.beginPath();
        ctx.arc(nx, nz, 3.4, 0, Math.PI * 2);
        ctx.fillStyle = '#60a5fa';
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Player heading cone & position dot
      const fx = -Math.sin(snap.playerYaw);
      const fz = -Math.cos(snap.playerYaw);
      const heading = Math.atan2(fz, fx);

      ctx.beginPath();
      ctx.moveTo(ux, uz);
      ctx.arc(ux, uz, 14, heading - 0.45, heading + 0.45);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 244, 194, 0.28)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(ux, uz, 4.0, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = curEra.theme.accentCss;
      ctx.stroke();

      // Tiny North indicator ("צ")
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('צ', cx, 7);
    };

    draw();
    const id = window.setInterval(draw, 65);
    return () => window.clearInterval(id);
  }, [open, minimapStateRef]);

  return (
    <div className="fixed top-[62px] sm:top-[78px] left-2 sm:left-4 z-10 pointer-events-auto flex flex-col items-center gap-1.5">
      {open ? (
        <>
          <div className="relative rounded-full shadow-xl" aria-label="מיני-מפה חיה">
            <canvas
              ref={canvasRef}
              className="w-[104px] h-[104px] sm:w-[128px] sm:h-[128px] block rounded-full"
            />
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="הסתר מיני-מפה"
              title="הסתר מיני-מפה"
              className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full border flex items-center justify-center shadow-md transition-colors hover:brightness-125"
              style={{
                backgroundColor: era.theme.surfaceCss,
                borderColor: era.theme.borderCss,
                color: era.theme.textCss,
              }}
            >
              <Compass className="w-3.5 h-3.5" />
            </button>
          </div>
          {proximity !== 'none' && (
            <div
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold shadow-md whitespace-nowrap"
              style={{
                backgroundColor: era.theme.surfaceCss,
                borderColor: era.theme.accentCss,
                color: era.theme.accentCss,
              }}
            >
              <Gem className="w-3 h-3 shrink-0" />
              <span>{proximity === 'close' ? 'שריד ממש לידך!' : 'אות שריד קרוב'}</span>
            </div>
          )}
        </>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="הצג מיני-מפה"
          title="הצג מיני-מפה"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-semibold shadow-lg transition-colors hover:brightness-110"
          style={{
            backgroundColor: era.theme.surfaceCss,
            borderColor: era.theme.borderCss,
            color: era.theme.textCss,
          }}
        >
          <Compass className="w-3.5 h-3.5" style={{ color: era.theme.accentCss }} />
          <span>מפה</span>
        </button>
      )}
    </div>
  );
}
