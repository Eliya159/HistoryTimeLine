import { ScrollText, Sparkles, X } from 'lucide-react';
import type {
  ArchaeologicalPlaqueDefinition,
  EraTheme,
  SecretChestDefinition,
} from '../types/game';

interface WorldPropModalProps {
  theme: EraTheme;
  plaque?: ArchaeologicalPlaqueDefinition | null;
  chest?: SecretChestDefinition | null;
  onClose: () => void;
}

export function WorldPropModal({ theme, plaque, chest, onClose }: WorldPropModalProps) {
  if (!plaque && !chest) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/72"
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label={plaque ? plaque.title : chest?.title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border p-6 shadow-2xl space-y-5"
        style={{
          backgroundColor: theme.surfaceCss,
          borderColor: theme.accentCss,
          color: theme.textCss,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div
              className="flex items-center gap-1.5 text-xs font-medium"
              style={{ color: theme.accentCss }}
            >
              {plaque ? (
                <>
                  <ScrollText className="w-3.5 h-3.5 shrink-0" />
                  <span>כתובת ארכיאולוגית</span>
                  <span aria-hidden="true">·</span>
                  <span>{plaque.period}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>אוצר סודי שנחשף</span>
                </>
              )}
            </div>
            <h2 className="font-display text-2xl font-bold leading-snug">
              {plaque ? plaque.title : chest?.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="סגור"
            className="p-2 rounded-lg bg-white/8 hover:bg-white/15 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {plaque ? (
          <div className="space-y-4">
            <blockquote
              className="p-4 rounded-xl bg-black/28 border text-base font-medium leading-relaxed"
              style={{ borderColor: theme.borderCss }}
            >
              "{plaque.inscription}"
            </blockquote>
            <p className="text-sm leading-relaxed" style={{ color: theme.mutedCss }}>
              {plaque.historicalNote}
            </p>
          </div>
        ) : (
          chest && (
            <div className="space-y-4">
              <div
                className="p-4 rounded-xl bg-black/28 border space-y-1"
                style={{ borderColor: theme.accentCss }}
              >
                <div className="text-xs" style={{ color: theme.mutedCss }}>
                  ממצא נדיר בתוך התיבה
                </div>
                <div className="font-display text-lg font-bold" style={{ color: theme.accentCss }}>
                  {chest.treasureName}
                </div>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: theme.textCss }}>
                {chest.historicalFact}
              </p>
            </div>
          )
        )}

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl font-bold text-sm text-[#14100b] transition-colors hover:brightness-110"
            style={{ backgroundColor: theme.accentCss }}
          >
            המשך בחקירה
          </button>
        </div>
      </div>
    </div>
  );
}
