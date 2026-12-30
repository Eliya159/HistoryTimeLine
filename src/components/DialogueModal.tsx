import { useState } from 'react';
import { BookOpen, ChevronLeft, Puzzle, X } from 'lucide-react';
import type { EraTheme, NpcDefinition } from '../types/game';

interface DialogueModalProps {
  npc: NpcDefinition;
  theme: EraTheme;
  puzzleSolved: boolean;
  onClose: () => void;
  onOpenLinkedPuzzle: (puzzleId: string) => void;
  onOpenCodex: () => void;
}

export function DialogueModal({
  npc,
  theme,
  puzzleSolved,
  onClose,
  onOpenLinkedPuzzle,
  onOpenCodex,
}: DialogueModalProps) {
  const [lineIdx, setLineIdx] = useState(0);
  const allMessages = [{ speaker: npc.name, text: npc.greeting }, ...npc.lines];
  const current = allMessages[lineIdx];
  const isLast = lineIdx >= allMessages.length - 1;

  return (
    <div
      className="fixed inset-0 z-40 flex items-end md:items-center justify-center p-4 bg-black/55"
      role="dialog"
      aria-modal="true"
      aria-label={`שיחה עם ${npc.name}`}
    >
      <div
        className="w-full max-w-2xl rounded-2xl p-6 shadow-2xl border text-right"
        style={{
          backgroundColor: theme.surfaceCss,
          borderColor: theme.borderCss,
          color: theme.textCss,
        }}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl font-bold leading-tight">{npc.name}</h2>
            <p className="text-sm mt-0.5" style={{ color: theme.mutedCss }}>
              {npc.role}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור שיחה"
            className="p-2 rounded-lg hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-5 min-h-[110px]">
          <p className="text-base md:text-lg leading-relaxed" style={{ color: theme.textCss }}>
            &ldquo;{current.text}&rdquo;
          </p>
          <p className="text-xs mt-4 tabular-nums" style={{ color: theme.mutedCss }}>
            קטע {lineIdx + 1} מתוך {allMessages.length} · העובדות נשמרו ביומן ההיסטורי
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenCodex}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium bg-white/10 hover:bg-white/15 transition-colors whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4" />
              יומן היסטורי
            </button>
            {npc.linkedPuzzleId && !puzzleSolved && (
              <button
                type="button"
                onClick={() => onOpenLinkedPuzzle(npc.linkedPuzzleId!)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium bg-white/10 hover:bg-white/15 transition-colors whitespace-nowrap"
              >
                <Puzzle className="w-4 h-4" />
                פתח חידה
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!isLast ? (
              <button
                type="button"
                onClick={() => setLineIdx((i) => i + 1)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-sm font-bold text-[#14100b] transition-opacity hover:opacity-90 whitespace-nowrap"
                style={{ backgroundColor: theme.accentCss }}
              >
                המשך
                <ChevronLeft className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-lg text-sm font-bold text-[#14100b] transition-opacity hover:opacity-90 whitespace-nowrap"
                style={{ backgroundColor: theme.accentCss }}
              >
                סיום שיחה
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
