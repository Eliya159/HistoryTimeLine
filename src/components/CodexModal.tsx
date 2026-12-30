import { useState } from 'react';
import {
  X,
  Lock,
  BookOpen,
  Gem,
  Trophy,
  Compass,
  Columns,
  Shield,
  Palette,
  Sparkles,
  Check,
  Landmark,
  Crown,
  Moon,
  Flower2,
  Flame,
  Cog,
  Sun,
  Anchor,
  Rocket,
} from 'lucide-react';
import { ACHIEVEMENTS, ALL_ERAS_LIST } from '../data/erasData';
import type { AchievementDefinition, CodexTab, EraId, EraTheme } from '../types/game';
import { EraBadgeSvg } from './PuzzleSymbols';

interface CodexModalProps {
  currentEraId: EraId;
  theme: EraTheme;
  discoveredCodex: string[];
  collectedRelics: string[];
  achievements: string[];
  initialTab?: CodexTab;
  onClose: () => void;
}

function AchievementIcon({ icon, className }: { icon: AchievementDefinition['icon']; className?: string }) {
  switch (icon) {
    case 'compass':
      return <Compass className={className} />;
    case 'gem':
      return <Gem className={className} />;
    case 'pyramid':
      return <Landmark className={className} />;
    case 'columns':
      return <Columns className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'palette':
      return <Palette className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    case 'laurel':
      return <Crown className={className} />;
    case 'moon':
      return <Moon className={className} />;
    case 'sakura':
      return <Flower2 className={className} />;
    case 'lantern':
      return <Flame className={className} />;
    case 'cog':
      return <Cog className={className} />;
    case 'maya_glyph':
      return <Sun className={className} />;
    case 'viking_helm':
      return <Anchor className={className} />;
    case 'rocket':
      return <Rocket className={className} />;
    case 'temple_pillars':
      return <Landmark className={className} />;
    case 'menorah':
      return <Flame className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

export function CodexModal({
  currentEraId,
  theme,
  discoveredCodex,
  collectedRelics,
  achievements,
  initialTab = 'codex',
  onClose,
}: CodexModalProps) {
  const [tab, setTab] = useState<CodexTab>(initialTab);
  const [selectedEra, setSelectedEra] = useState<EraId>(currentEraId);
  const activeEra = ALL_ERAS_LIST.find((e) => e.id === selectedEra) ?? ALL_ERAS_LIST[0];

  const totalEntries = ALL_ERAS_LIST.reduce((sum, e) => sum + e.codex.length, 0);
  const totalRelics = ALL_ERAS_LIST.reduce((sum, e) => sum + e.relics.length, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-modal="true"
      aria-label="יומן היסטורי, שרידים והישגים"
    >
      <div
        className="w-full max-w-3xl max-h-[86vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden text-right"
        style={{
          backgroundColor: theme.surfaceCss,
          borderColor: theme.borderCss,
          color: theme.textCss,
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl font-bold">
              {tab === 'codex'
                ? 'יומן היסטורי'
                : tab === 'relics'
                  ? 'שרידי עתיקות שנאספו'
                  : 'הישגים ותגי היסטוריון'}
            </h2>
            <p className="text-xs mt-0.5 tabular-nums" style={{ color: theme.mutedCss }}>
              {tab === 'codex' && `נתגלו ${discoveredCodex.length} מתוך ${totalEntries} רשומות היסטוריות`}
              {tab === 'relics' && `נאספו ${collectedRelics.length} מתוך ${totalRelics} שרידים נסתרים`}
              {tab === 'achievements' && `הושגו ${achievements.length} מתוך ${ACHIEVEMENTS.length} תגי היסטוריון`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור יומן"
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main section tabs */}
        <div className="flex items-center gap-1.5 px-6 py-2.5 border-b border-white/10 bg-black/30">
          {(
            [
              { id: 'codex', label: 'רשומות היסטוריות', count: `${discoveredCodex.length}/${totalEntries}`, Icon: BookOpen },
              { id: 'relics', label: 'שרידים שנאספו', count: `${collectedRelics.length}/${totalRelics}`, Icon: Gem },
              { id: 'achievements', label: 'הישגים ותגים', count: `${achievements.length}/${ACHIEVEMENTS.length}`, Icon: Trophy },
            ] as const
          ).map(({ id, label, count, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                  active ? 'text-[#14100b]' : 'bg-white/5 hover:bg-white/10 text-white/85'
                }`}
                style={active ? { backgroundColor: theme.accentCss } : undefined}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
                <span className="text-[11px] opacity-80 tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>

        {/* Era sub-tabs (shown for codex & relics) */}
        {(tab === 'codex' || tab === 'relics') && (
          <div className="flex overflow-x-auto gap-1.5 px-6 py-3 border-b border-white/10 bg-black/20 shrink-0">
            {ALL_ERAS_LIST.map((era) => {
              const active = era.id === selectedEra;
              const foundCount =
                tab === 'codex'
                  ? era.codex.filter((c) => discoveredCodex.includes(c.id)).length
                  : era.relics.filter((r) => collectedRelics.includes(r.id)).length;
              const eraTotal = tab === 'codex' ? era.codex.length : era.relics.length;
              return (
                <button
                  key={era.id}
                  type="button"
                  onClick={() => setSelectedEra(era.id)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                    active ? 'text-[#14100b] font-bold' : 'bg-white/5 hover:bg-white/10 text-white/85'
                  }`}
                  style={active ? { backgroundColor: era.theme.accentCss } : undefined}
                >
                  <EraBadgeSvg eraId={era.id} className="w-4 h-4" />
                  {era.name}
                  <span className="text-xs opacity-75 tabular-nums">
                    {foundCount}/{eraTotal}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto historical-scroll p-6 space-y-4">
          {tab === 'codex' &&
            activeEra.codex.map((entry) => {
              const unlocked = discoveredCodex.includes(entry.id);
              if (!unlocked) {
                return (
                  <div
                    key={entry.id}
                    className="p-4 rounded-xl border border-white/10 bg-black/20 flex items-center gap-3 opacity-70"
                  >
                    <Lock className="w-5 h-5 shrink-0" style={{ color: theme.mutedCss }} />
                    <div>
                      <h3 className="font-semibold text-base">רשומה נעולה · {activeEra.name}</h3>
                      <p className="text-sm" style={{ color: theme.mutedCss }}>
                        דברו עם הדמויות בתקופה או פתרו חידות כדי לגלות מידע זה.
                      </p>
                    </div>
                  </div>
                );
              }
              return (
                <article
                  key={entry.id}
                  className="p-5 rounded-xl border border-white/12 bg-white/5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                    <h3 className="font-display text-xl font-bold">{entry.title}</h3>
                    <span className="text-xs" style={{ color: activeEra.theme.accentCss }}>
                      {entry.period} · {entry.sourceLabel}
                    </span>
                  </div>
                  <p className="text-sm font-medium mb-2" style={{ color: theme.textCss }}>
                    {entry.summary}
                  </p>
                  <p className="text-sm leading-relaxed" style={{ color: theme.mutedCss }}>
                    {entry.detail}
                  </p>
                </article>
              );
            })}

          {tab === 'relics' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {activeEra.relics.map((relic) => {
                const found = collectedRelics.includes(relic.id);
                return (
                  <div
                    key={relic.id}
                    className={`p-4 rounded-xl border transition-colors ${
                      found ? 'bg-white/8 border-white/20' : 'bg-black/25 border-white/10 opacity-75'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border"
                        style={{
                          backgroundColor: found ? `${relic.color}26` : 'rgba(255,255,255,0.04)',
                          borderColor: found ? relic.color : 'rgba(255,255,255,0.12)',
                        }}
                      >
                        {found ? (
                          <Gem className="w-5 h-5" style={{ color: relic.color }} />
                        ) : (
                          <Lock className="w-4 h-4" style={{ color: theme.mutedCss }} />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-bold text-sm sm:text-base">
                            {found ? relic.name : 'שריד נסתר טרם נמצא'}
                          </h3>
                          {found && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                        </div>
                        <p className="text-xs sm:text-sm mt-1 leading-relaxed" style={{ color: theme.mutedCss }}>
                          {found
                            ? relic.fact
                            : `סיירו ברחבי ${activeEra.name} וחפשו את הפריט הזוהר בצדדים.`}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'achievements' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {ACHIEVEMENTS.map((ach) => {
                const earned = achievements.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`p-4 rounded-xl border flex items-start gap-3 ${
                      earned
                        ? 'bg-white/10 border-amber-400/45'
                        : 'bg-black/25 border-white/10 opacity-65'
                    }`}
                  >
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border"
                      style={{
                        backgroundColor: earned ? `${theme.accentCss}28` : 'rgba(255,255,255,0.04)',
                        borderColor: earned ? theme.accentCss : 'rgba(255,255,255,0.12)',
                      }}
                    >
                      <AchievementIcon
                        icon={ach.icon}
                        className="w-5 h-5"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-bold text-sm sm:text-base">{ach.title}</h3>
                        {earned && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                      </div>
                      <p className="text-xs sm:text-sm mt-1 leading-relaxed" style={{ color: theme.mutedCss }}>
                        {ach.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
