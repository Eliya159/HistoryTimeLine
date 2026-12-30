import { Play, Clock, HelpCircle } from 'lucide-react';

interface TitleScreenProps {
  hasSavedProgress: boolean;
  onStart: () => void;
  onOpenMap: () => void;
  onOpenTrivia: () => void;
}

export function TitleScreen({
  hasSavedProgress,
  onStart,
  onOpenMap,
  onOpenTrivia,
}: TitleScreenProps) {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-10 pointer-events-none">
      {/* Upper calm negative-space scrim for crisp Hebrew title lockup */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(16,11,7,0.72) 0%, rgba(16,11,7,0.28) 44%, rgba(16,11,7,0.76) 100%)',
        }}
      />

      {/* Bespoke Inline SVG Title Emblem over top sky negative space */}
      <div className="relative z-10 flex flex-col items-center text-center pt-4 md:pt-8 pointer-events-auto">
        <svg
          viewBox="0 0 120 48"
          className="w-28 h-11 mb-2"
          fill="none"
          aria-hidden="true"
        >
          <path d="M12 24H40M80 24H108" stroke="#e5b857" strokeWidth="2" strokeLinecap="round" />
          <circle cx="60" cy="24" r="16" stroke="#e5b857" strokeWidth="2.5" fill="rgba(22,15,9,0.75)" />
          <path d="M60 12V24L68 29" stroke="#f6dfa0" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="60" cy="24" r="2.5" fill="#f6dfa0" />
        </svg>

        <h1
          className="font-display text-4xl sm:text-5xl md:text-6xl font-black tracking-tight text-[#fbf3df] text-balance"
          style={{ textShadow: '0 4px 24px rgba(0,0,0,0.65)' }}
        >
          מסע בזמן: תעלומות ההיסטוריה
        </h1>

        <p
          className="mt-3 text-sm sm:text-base md:text-lg text-[#ead7b3] max-w-3xl"
          style={{ textShadow: '0 2px 10px rgba(0,0,0,0.75)' }}
        >
          מצרים · בית ראשון · יוון · בית שני · רומא · מאיה · בגדד · ויקינגים · ימי הביניים · יפן · סין · רנסאנס · לונדון · עידן החלל — 14 תקופות היסטוריות
        </p>
      </div>

      {/* Primary Start Actions & single flat control hint line */}
      <div className="relative z-10 flex flex-col items-center gap-4 pb-3 pointer-events-auto">
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-xl bg-[#d9a441] hover:bg-[#e8b654] text-[#17110a] font-bold text-lg shadow-xl transition-transform active:scale-95 whitespace-nowrap cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            {hasSavedProgress ? 'המשך במסע' : 'התחל במסע'}
          </button>

          <button
            type="button"
            data-open-trivia="true"
            onClick={onOpenTrivia}
            className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#1e160f]/90 hover:bg-[#2c2116] text-[#f5e7ca] border border-[#d9a441]/55 font-semibold text-base transition-colors whitespace-nowrap cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-[#e5b857]" />
            חידון טריוויה (12 שאלות)
          </button>

          {hasSavedProgress && (
            <button
              type="button"
              onClick={onOpenMap}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#1e160f]/90 hover:bg-[#2c2116] text-[#f5e7ca] border border-[#d9a441]/45 font-semibold text-base transition-colors whitespace-nowrap cursor-pointer"
            >
              <Clock className="w-4 h-4" />
              ציר הזמן ההיסטורי
            </button>
          )}
        </div>

        <p className="text-xs sm:text-sm text-[#e7d8bc]/90 tracking-wide">
          WASD / חצים לתנועה · Shift לריצה · גרירת עכבר לסיבוב · לחיצה או E לאינטראקציה · Esc להשהיה
        </p>
      </div>
    </div>
  );
}
