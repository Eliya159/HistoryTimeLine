import { useState } from 'react';
import { CheckCircle2, Compass, HelpCircle, Lock, Music, Sparkles, X } from 'lucide-react';
import { ALL_ERAS_LIST, ERA_ORDER, ERA_TIMELINE_META, ERAS_DATA } from '../data/erasData';
import { ERA_WORLD_PROPS } from '../data/worldPropsData';
import { getEraRelicCount, getEraSolvedCount, isEraUnlocked } from '../game/rules';
import type { EpochCategory, EraId, EraTheme, GameProgress } from '../types/game';
import { EraBadgeSvg } from './PuzzleSymbols';

interface EraMapModalProps {
  progress: GameProgress;
  theme: EraTheme;
  onSelectEra: (eraId: EraId) => void;
  onOpenTrivia?: () => void;
  onClose: () => void;
}

type EpochFilter = 'all' | EpochCategory;

const EPOCH_FILTERS: { id: EpochFilter; label: string }[] = [
  { id: 'all', label: 'כל התקופות' },
  { id: 'ancient', label: 'העת העתיקה' },
  { id: 'medieval', label: 'ימי הביניים' },
  { id: 'modern', label: 'העת החדשה והחלל' },
];

export function EraMapModal({
  progress,
  theme,
  onSelectEra,
  onOpenTrivia,
  onClose,
}: EraMapModalProps) {
  const [epochFilter, setEpochFilter] = useState<EpochFilter>('all');
  const [selectedEraId, setSelectedEraId] = useState<EraId>(progress.currentEra);

  const visibleEras =
    epochFilter === 'all'
      ? ALL_ERAS_LIST
      : ALL_ERAS_LIST.filter((e) => ERA_TIMELINE_META[e.id].epoch === epochFilter);

  const focusedEra =
    visibleEras.find((e) => e.id === selectedEraId) ??
    ALL_ERAS_LIST.find((e) => e.id === selectedEraId) ??
    visibleEras[0] ??
    ALL_ERAS_LIST[0];

  const focusedMeta = ERA_TIMELINE_META[focusedEra.id];
  const focusedUnlocked = isEraUnlocked(progress, focusedEra.id);
  const focusedIsCurrent = progress.currentEra === focusedEra.id;
  const focusedSolved = getEraSolvedCount(progress, focusedEra.id);
  const focusedTotalPuzzles = focusedEra.puzzles.length;
  const focusedRelics = getEraRelicCount(progress, focusedEra.id);
  const focusedWorldProps = ERA_WORLD_PROPS[focusedEra.id];
  const focusedPlaquesRead = focusedWorldProps.plaques.filter((p) =>
    progress.readPlaques.includes(p.id),
  ).length;
  const focusedChestOpened = progress.openedChests.includes(focusedWorldProps.chest.id);

  const focusedIdx = ERA_ORDER.indexOf(focusedEra.id);
  const prevEra = focusedIdx > 0 ? ERAS_DATA[ERA_ORDER[focusedIdx - 1]] : null;

  const unlockedCount = progress.unlockedEras.length;
  const completedCount = ALL_ERAS_LIST.filter(
    (e) => getEraSolvedCount(progress, e.id) >= e.puzzles.length,
  ).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
      role="dialog"
      aria-modal="true"
      aria-label="ציר הזמן ההיסטורי"
    >
      <div
        className="w-full max-w-5xl max-h-[88vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden text-right"
        style={{
          backgroundColor: theme.surfaceCss,
          borderColor: theme.borderCss,
          color: theme.textCss,
        }}
      >
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-white/10 shrink-0">
          <div>
            <h2 className="font-display text-2xl font-bold">ציר הזמן ההיסטורי</h2>
            <p className="text-xs mt-1 tabular-nums" style={{ color: theme.mutedCss }}>
              2500 לפנה&quot;ס – 1969 לספירה · פתוחות {unlockedCount}/{ALL_ERAS_LIST.length} · הושלמו {completedCount}/{ALL_ERAS_LIST.length}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Interactive Epoch Filter Segmented Control */}
            <div
              className="flex items-center gap-1 p-1 rounded-xl bg-black/35 border border-white/10"
              role="tablist"
              aria-label="סינון לפי עידן היסטורי"
            >
              {EPOCH_FILTERS.map((f) => {
                const active = epochFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setEpochFilter(f.id);
                      const nextList =
                        f.id === 'all'
                          ? ALL_ERAS_LIST
                          : ALL_ERAS_LIST.filter((e) => ERA_TIMELINE_META[e.id].epoch === f.id);
                      if (nextList.length > 0 && !nextList.some((e) => e.id === selectedEraId)) {
                        setSelectedEraId(nextList[0].id);
                      }
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active ? 'text-[#14100b] font-bold' : 'text-white/75 hover:text-white'
                    }`}
                    style={active ? { backgroundColor: theme.accentCss } : undefined}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            {onOpenTrivia && (
              <button
                type="button"
                onClick={onOpenTrivia}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  borderColor: theme.accentCss,
                  color: theme.accentCss,
                }}
              >
                <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                <span>חידון טריוויה (12)</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="סגור ציר זמן"
              className="p-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Horizontal Chronological Timeline Track */}
        <div className="px-6 pt-5 pb-4 border-b border-white/10 overflow-x-auto historical-scroll shrink-0 bg-black/20">
          <div className="relative min-w-max flex items-stretch gap-3 pt-1 pb-2">
            {/* Golden Horizontal Timeline Spine */}
            <div
              aria-hidden="true"
              className="absolute top-[52px] right-8 left-8 h-[2px] pointer-events-none"
              style={{ backgroundColor: 'rgba(232, 184, 84, 0.3)' }}
            />

            {visibleEras.map((era) => {
              const meta = ERA_TIMELINE_META[era.id];
              const unlocked = isEraUnlocked(progress, era.id);
              const isCurrent = progress.currentEra === era.id;
              const isSelected = focusedEra.id === era.id;
              const solved = getEraSolvedCount(progress, era.id);
              const total = era.puzzles.length;
              const complete = solved >= total;
              const eraOrderNum = ERA_ORDER.indexOf(era.id) + 1;

              return (
                <button
                  key={era.id}
                  type="button"
                  onClick={() => setSelectedEraId(era.id)}
                  aria-label={`תחנת זמן ${eraOrderNum}: ${era.name} (${meta.shortYear})`}
                  aria-pressed={isSelected}
                  className={`relative z-10 w-[138px] rounded-xl p-3 border text-center transition-colors flex flex-col items-center gap-2 cursor-pointer shrink-0 ${
                    isSelected
                      ? 'bg-[#2a2117]'
                      : unlocked
                        ? 'bg-[#1a140f] hover:bg-[#241c14]'
                        : 'bg-[#120e0b] hover:bg-[#191410]'
                  }`}
                  style={{
                    borderColor: isSelected
                      ? era.theme.accentCss
                      : isCurrent
                        ? 'rgba(255,255,255,0.42)'
                        : 'rgba(255,255,255,0.1)',
                    color: unlocked ? theme.textCss : 'rgba(235,222,200,0.58)',
                  }}
                >
                  {/* Year Marker */}
                  <span
                    className="text-[11px] font-medium tabular-nums whitespace-nowrap"
                    style={{ color: isSelected ? era.theme.accentCss : theme.mutedCss }}
                  >
                    {meta.shortYear}
                  </span>

                  {/* Timeline Node Emblem */}
                  <div
                    className="w-11 h-11 rounded-full flex items-center justify-center border-2 relative"
                    style={{
                      backgroundColor: unlocked ? '#15100c' : '#0f0c0a',
                      borderColor: complete
                        ? '#34d399'
                        : isCurrent || isSelected
                          ? era.theme.accentCss
                          : unlocked
                            ? 'rgba(255,255,255,0.28)'
                            : 'rgba(255,255,255,0.14)',
                    }}
                  >
                    <EraBadgeSvg eraId={era.id} className="w-6 h-6" />
                  </div>

                  {/* Era Name & Progress Readout */}
                  <div className="w-full">
                    <div className="font-display text-sm font-bold leading-snug truncate">
                      {era.name}
                    </div>
                    <div className="mt-1 flex items-center justify-center gap-1 text-[11px] tabular-nums">
                      {!unlocked ? (
                        <>
                          <Lock className="w-3 h-3 text-white/45" />
                          <span>נעול</span>
                        </>
                      ) : complete ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          <span className="text-emerald-300">הושלם</span>
                        </>
                      ) : (
                        <span style={{ color: era.theme.accentCss }}>
                          {solved}/{total} חידות
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Era Spotlight Preview & Warp Action */}
        <div className="flex-1 overflow-y-auto historical-scroll px-6 py-5 flex flex-col justify-between gap-5">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
            <div className="flex items-start gap-4 flex-1 min-w-0">
              <div
                className="w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'rgba(255,255,255,0.06)',
                  borderColor: focusedEra.theme.accentCss,
                }}
              >
                <EraBadgeSvg eraId={focusedEra.id} className="w-9 h-9" />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <h3 className="font-display text-2xl font-bold leading-tight">
                    {focusedEra.name}
                  </h3>
                  <span
                    className="text-xs font-medium tabular-nums"
                    style={{ color: focusedEra.theme.accentCss }}
                  >
                    {focusedEra.years}
                  </span>
                </div>
                <p className="text-xs mt-1" style={{ color: theme.mutedCss }}>
                  {focusedEra.location} · {focusedEra.subtitle}
                </p>
                <p className="text-sm leading-relaxed mt-3 max-w-2xl text-white/90">
                  {focusedEra.intro}
                </p>

                {/* Musical Soundtrack Info */}
                <div
                  className="mt-3 flex flex-wrap items-center gap-2 text-xs"
                  style={{ color: theme.mutedCss }}
                >
                  <Music className="w-3.5 h-3.5 shrink-0" style={{ color: focusedEra.theme.accentCss }} />
                  <span className="font-semibold text-white/90">פסקול התקופה: {focusedMeta.musicTitle}</span>
                  <span aria-hidden="true">·</span>
                  <span>{focusedMeta.musicInstruments}</span>
                </div>
              </div>
            </div>

            {/* Clean Unboxed Era Stats & Primary Action */}
            <div className="md:w-72 shrink-0 flex flex-col justify-between gap-4 border-t md:border-t-0 md:border-r border-white/10 pt-4 md:pt-0 md:pr-5">
              <div className="space-y-2 text-xs tabular-nums">
                <div className="flex items-center justify-between">
                  <span style={{ color: theme.mutedCss }}>חידות היסטוריות</span>
                  <span className="font-semibold">
                    {focusedSolved}/{focusedTotalPuzzles}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span style={{ color: theme.mutedCss }}>שרידים נסתרים</span>
                  <span className="font-semibold">
                    {focusedRelics}/{focusedEra.relics.length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span style={{ color: theme.mutedCss }}>שלטים ארכיאולוגיים</span>
                  <span className="font-semibold">
                    {focusedPlaquesRead}/{focusedWorldProps.plaques.length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span style={{ color: theme.mutedCss }}>תיבת אוצר סודית</span>
                  <span className={focusedChestOpened ? 'text-emerald-300 font-semibold' : 'font-semibold'}>
                    {focusedChestOpened ? 'נפתחה' : 'חבויה במפה'}
                  </span>
                </div>
              </div>

              {focusedIsCurrent ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full px-4 py-2.5 rounded-xl border text-sm font-semibold flex items-center justify-center gap-2 hover:bg-white/10 transition-colors cursor-pointer"
                  style={{ borderColor: focusedEra.theme.accentCss, color: theme.textCss }}
                >
                  <Compass className="w-4 h-4" />
                  <span>חזרה לתקופה הנוכחית</span>
                </button>
              ) : focusedUnlocked ? (
                <button
                  type="button"
                  onClick={() => onSelectEra(focusedEra.id)}
                  className="w-full px-4 py-2.5 rounded-xl text-sm font-bold text-[#14100b] flex items-center justify-center gap-2 hover:opacity-95 transition-opacity cursor-pointer"
                  style={{ backgroundColor: focusedEra.theme.accentCss }}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>שגר דרך מנהרת הזמן</span>
                </button>
              ) : (
                <div
                  className="w-full px-3.5 py-2.5 rounded-xl border border-white/10 bg-black/30 text-xs leading-relaxed flex items-start gap-2"
                  style={{ color: theme.mutedCss }}
                >
                  <Lock className="w-4 h-4 shrink-0 mt-0.5 text-white/50" />
                  <span>
                    {prevEra
                      ? `תקופה נעולה — פתרו את כל ${prevEra.puzzles.length} החידות בתקופת ${prevEra.name} כדי לפתוח את השער.`
                      : 'תקופה נעולה עדיין.'}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
