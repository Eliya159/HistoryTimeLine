export function PuzzleSymbolSvg({ symbolKey, className = 'w-12 h-12' }: { symbolKey: string; className?: string }) {
  switch (symbolKey) {
    case 'ankh':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <ellipse cx="32" cy="19" rx="10" ry="12" stroke="#e8b854" strokeWidth="4.5" />
          <path d="M32 31V56M18 39H46" stroke="#e8b854" strokeWidth="4.5" strokeLinecap="round" />
        </svg>
      );
    case 'eye':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M8 30C15 18 49 18 56 30C49 42 15 42 8 30Z" stroke="#4cc4d4" strokeWidth="4" />
          <circle cx="32" cy="30" r="6.5" fill="#e8b854" />
          <path d="M32 36L28 50M39 36C44 42 47 47 50 51" stroke="#4cc4d4" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'scarab':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="12" r="5" fill="#e8b854" />
          <ellipse cx="32" cy="36" rx="12" ry="16" fill="#2c7a7b" stroke="#e8b854" strokeWidth="3" />
          <path d="M32 20V52M19 28L10 22M19 36L8 36M20 44L11 50M45 28L54 22M45 36L56 36M44 44L53 50" stroke="#e8b854" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'feather':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M24 54C24 38 30 14 44 10C48 22 42 40 24 54Z" fill="#f3e6c8" stroke="#d9a441" strokeWidth="3" />
          <path d="M24 54C28 38 36 22 44 10" stroke="#a67c37" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'lion':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M12 10H52V32C52 46 32 56 32 56C32 56 12 46 12 32V10Z" fill="#8b2622" stroke="#e5b857" strokeWidth="3.5" />
          <circle cx="32" cy="27" r="9" fill="#e5b857" />
          <path d="M23 22L28 16L32 20L36 16L41 22" stroke="#e5b857" strokeWidth="3" strokeLinecap="round" />
          <path d="M24 37H40L32 45L24 37Z" fill="#e5b857" />
        </svg>
      );
    case 'fleur':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M12 10H52V32C52 46 32 56 32 56C32 56 12 46 12 32V10Z" fill="#234375" stroke="#e5b857" strokeWidth="3.5" />
          <path d="M32 16C26 24 27 32 32 46C37 32 38 24 32 16Z" fill="#f3e9d2" />
          <path d="M32 34C24 30 20 26 22 20C27 22 29 28 32 34ZM32 34C40 30 44 26 42 20C37 22 35 28 32 34Z" fill="#f3e9d2" />
          <path d="M23 36H41" stroke="#e5b857" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'eagle':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M12 10H52V32C52 46 32 56 32 56C32 56 12 46 12 32V10Z" fill="#3a404c" stroke="#c9ccd4" strokeWidth="3.5" />
          <path d="M18 28L28 24L32 18L36 24L46 28L38 35L32 46L26 35L18 28Z" fill="#e0e4ec" />
        </svg>
      );
    case 'cross':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M12 10H52V32C52 46 32 56 32 56C32 56 12 46 12 32V10Z" fill="#2d2638" stroke="#e0e4ec" strokeWidth="3.5" />
          <path d="M32 16V48M20 30H44" stroke="#f0f4f8" strokeWidth="6" strokeLinecap="square" />
        </svg>
      );
    case 'roman_eagle':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="24" fill="#7c1d28" stroke="#e5b857" strokeWidth="3.5" />
          <path d="M14 28L26 24L32 14L38 24L50 28L40 38L32 48L24 38L14 28Z" fill="#f3d280" />
        </svg>
      );
    case 'laurel':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="24" fill="#2f3f29" stroke="#e5b857" strokeWidth="3" />
          <path d="M22 44C14 34 16 20 26 14M42 44C50 34 48 20 38 14" stroke="#e5c85c" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M22 46L32 42L42 46" stroke="#e5c85c" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'arch':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M12 52V30C12 18 20 12 32 12C44 12 52 18 52 30V52" stroke="#e5c690" strokeWidth="6" />
          <path d="M20 52V32C20 24 25 20 32 20C39 20 44 24 44 32V52" stroke="#b97a45" strokeWidth="3" />
          <path d="M10 52H54" stroke="#e5b857" strokeWidth="4" />
        </svg>
      );
    case 'spqr':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="8" y="18" width="48" height="28" rx="4" fill="#8b1e28" stroke="#f0c869" strokeWidth="3" />
          <text x="32" y="37" textAnchor="middle" fill="#f7e3a8" fontSize="14" fontWeight="bold" fontFamily="serif">SPQR</text>
        </svg>
      );
    case 'paper':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="16" y="10" width="32" height="44" rx="3" fill="#f3e6c8" stroke="#b98a43" strokeWidth="3" />
          <path d="M23 22H41M23 30H41M23 38H36" stroke="#7d5928" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'print':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="12" y="14" width="40" height="36" rx="4" fill="#3a2a1e" stroke="#e5b857" strokeWidth="3" />
          <rect x="20" y="22" width="10" height="20" fill="#d9a441" />
          <rect x="34" y="22" width="10" height="20" fill="#c73e3a" />
        </svg>
      );
    case 'compass_cn':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="22" fill="#1d4d42" stroke="#e5b857" strokeWidth="3.5" />
          <path d="M32 14L38 32L32 50L26 32L32 14Z" fill="#dc2626" />
          <path d="M32 32L38 32L32 50L26 32Z" fill="#f4ecd8" />
        </svg>
      );
    case 'powder':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="36" r="14" fill="#2d333b" stroke="#e5b857" strokeWidth="2.5" />
          <path d="M32 22C34 15 40 14 44 10" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="46" cy="9" r="4.5" fill="#fde047" />
        </svg>
      );
    case 'maya_shell':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <ellipse cx="32" cy="34" rx="20" ry="13" fill="#065f46" stroke="#34d399" strokeWidth="3.5" />
          <path d="M16 34H48M24 23V45M32 21V47M40 23V45" stroke="#a7f3d0" strokeWidth="2.6" />
        </svg>
      );
    case 'maya_sun':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="12" fill="#eab308" stroke="#fef08a" strokeWidth="3" />
          <path d="M32 8V16M32 48V56M8 32H16M48 32H56M15 15L21 21M43 43L49 49M49 15L43 21M21 43L15 49" stroke="#facc15" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'maya_pyramid':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="8" y="46" width="48" height="8" fill="#a89e82" stroke="#34d399" strokeWidth="2" />
          <rect x="14" y="36" width="36" height="10" fill="#bfb598" stroke="#34d399" strokeWidth="2" />
          <rect x="20" y="26" width="24" height="10" fill="#d4cab0" stroke="#34d399" strokeWidth="2" />
          <rect x="25" y="16" width="14" height="10" fill="#10b981" stroke="#ecfdf5" strokeWidth="2" />
        </svg>
      );
    case 'maya_jaguar':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="34" r="18" fill="#c27a2c" stroke="#fde68a" strokeWidth="3" />
          <path d="M18 18L24 24L16 26Z M46 18L40 24L48 26Z" fill="#c27a2c" stroke="#fde68a" strokeWidth="2" />
          <circle cx="25" cy="31" r="3" fill="#10b981" />
          <circle cx="39" cy="31" r="3" fill="#10b981" />
          <path d="M28 41H36M32 37V44" stroke="#451a03" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'rune_fehu':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="10" y="8" width="44" height="48" rx="6" fill="#1e293b" stroke="#7dd3fc" strokeWidth="2.5" />
          <path d="M24 50V14M24 28L42 14M24 38L40 26" stroke="#38bdf8" strokeWidth="4.5" strokeLinecap="round" />
        </svg>
      );
    case 'rune_raido':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="10" y="8" width="44" height="48" rx="6" fill="#1e293b" stroke="#7dd3fc" strokeWidth="2.5" />
          <path d="M24 50V14L40 24L24 34L42 50" stroke="#f59e0b" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'rune_sowilo':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="10" y="8" width="44" height="48" rx="6" fill="#1e293b" stroke="#7dd3fc" strokeWidth="2.5" />
          <path d="M40 14L22 30L42 34L24 50" stroke="#fde047" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'rune_tiwaz':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="10" y="8" width="44" height="48" rx="6" fill="#1e293b" stroke="#7dd3fc" strokeWidth="2.5" />
          <path d="M32 50V14M18 26L32 14L46 26" stroke="#e2e8f0" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'temple_pillars':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="8" y="50" width="48" height="6" rx="2" fill="#d4be93" />
          <rect x="16" y="18" width="9" height="32" fill="#c9853b" stroke="#f6d379" strokeWidth="2" />
          <rect x="39" y="18" width="9" height="32" fill="#c9853b" stroke="#f6d379" strokeWidth="2" />
          <path d="M13 18H28L25 11H16L13 18Z M36 18H51L48 11H39L36 18Z" fill="#f0c35e" />
          <circle cx="20.5" cy="14.5" r="2" fill="#7c2d12" />
          <circle cx="43.5" cy="14.5" r="2" fill="#7c2d12" />
        </svg>
      );
    case 'temple_cedar':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="29" y="40" width="6" height="16" fill="#7c4a21" />
          <path d="M12 42H52L44 33H20L12 42Z" fill="#2f663c" stroke="#a7f3d0" strokeWidth="1.5" />
          <path d="M17 33H47L40 24H24L17 33Z" fill="#3a7d4a" stroke="#a7f3d0" strokeWidth="1.5" />
          <path d="M23 24H41L32 12L23 24Z" fill="#4e9a5e" stroke="#f0c35e" strokeWidth="1.5" />
        </svg>
      );
    case 'temple_laver':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <ellipse cx="32" cy="24" rx="22" ry="7" fill="#38bdf8" stroke="#f0c35e" strokeWidth="3" />
          <path d="M10 24C12 37 20 42 32 42C44 42 52 37 54 24" fill="#b87638" stroke="#f0c35e" strokeWidth="2.5" />
          <path d="M18 42V52M27 42V52M37 42V52M46 42V52M14 52H50" stroke="#d99b43" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'temple_harp':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="18" y="44" width="28" height="9" rx="2" fill="#8b5a2b" stroke="#f0c35e" strokeWidth="2" />
          <path d="M21 44C16 32 16 18 22 14H42C48 18 48 32 43 44" stroke="#f0c35e" strokeWidth="4" strokeLinecap="round" />
          <path d="M26 15V44M32 15V44M38 15V44" stroke="#fef3c7" strokeWidth="2" />
        </svg>
      );
    case 'temple_menorah':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M32 14V52M20 52H44M24 47H40" stroke="#f5cb69" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M12 18C12 34 22 41 32 41C42 41 52 34 52 18" stroke="#f5cb69" strokeWidth="3" strokeLinecap="round" />
          <path d="M19 18C19 30 25 35 32 35C39 35 45 30 45 18" stroke="#f5cb69" strokeWidth="3" strokeLinecap="round" />
          <path d="M25.5 18C25.5 25 28.5 29 32 29C35.5 29 38.5 25 38.5 18" stroke="#f5cb69" strokeWidth="3" strokeLinecap="round" />
          <circle cx="12" cy="13" r="2.2" fill="#fde047" />
          <circle cx="19" cy="13" r="2.2" fill="#fde047" />
          <circle cx="25.5" cy="13" r="2.2" fill="#fde047" />
          <circle cx="32" cy="11.5" r="2.4" fill="#fff7c2" />
          <circle cx="38.5" cy="13" r="2.2" fill="#fde047" />
          <circle cx="45" cy="13" r="2.2" fill="#fde047" />
          <circle cx="52" cy="13" r="2.2" fill="#fde047" />
        </svg>
      );
    case 'temple_altar':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="14" y="30" width="36" height="22" fill="#e7d7b6" stroke="#b59b72" strokeWidth="2.5" />
          <rect x="12" y="24" width="7" height="7" fill="#f1e7d2" stroke="#b59b72" strokeWidth="2" />
          <rect x="45" y="24" width="7" height="7" fill="#f1e7d2" stroke="#b59b72" strokeWidth="2" />
          <path d="M14 41H50" stroke="#b91c1c" strokeWidth="2.5" />
          <path d="M32 10C37 16 39 22 32 28C25 22 27 16 32 10Z" fill="#f97316" />
          <path d="M32 16C34.5 20 35 23 32 26C29 23 29.5 20 32 16Z" fill="#fde047" />
        </svg>
      );
    case 'temple_kiyor':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <ellipse cx="32" cy="24" rx="19" ry="6" fill="#38bdf8" stroke="#f5cb69" strokeWidth="2.5" />
          <path d="M13 24C15 36 22 40 32 40C42 40 49 36 51 24" fill="#b87638" stroke="#f5cb69" strokeWidth="2.5" />
          <path d="M27 40H37L41 53H23L27 40Z" fill="#9a5c28" stroke="#f5cb69" strokeWidth="2" />
          <path d="M14 31C11 33 11 37 13 39M50 31C53 33 53 37 51 39" stroke="#7dd3fc" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'temple_shofar':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M12 46C22 46 34 38 40 24C43 18 48 16 52 18C54 20 53 26 48 32C40 42 26 52 14 50Z" fill="#d9a441" stroke="#fef3c7" strokeWidth="2.5" />
          <path d="M44 13L50 10M49 24L56 22M46 30L53 32" stroke="#60a5fa" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    default:
      return null;
  }
}

export function EraBadgeSvg({ eraId, className = 'w-6 h-6' }: { eraId: string; className?: string }) {
  if (eraId === 'egypt') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path d="M12 3L21 19H3L12 3Z" fill="#d9a441" stroke="#30200d" strokeWidth="1.6" />
        <path d="M12 3L16 19H12V3Z" fill="#f3d280" />
      </svg>
    );
  }
  if (eraId === 'first_temple') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <rect x="3" y="18" width="18" height="2.6" rx="0.8" fill="#d4be93" />
        <rect x="5.5" y="7" width="3.5" height="11" fill="#c9853b" stroke="#f6d379" strokeWidth="1" />
        <rect x="15" y="7" width="3.5" height="11" fill="#c9853b" stroke="#f6d379" strokeWidth="1" />
        <path d="M9 18V11C9 9.2 10.3 8 12 8C13.7 8 15 9.2 15 11V18" fill="#7c4a21" stroke="#f0c35e" strokeWidth="1.2" />
        <path d="M4.5 7H19.5" stroke="#f0c35e" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (eraId === 'second_temple') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path d="M12 5V20M8 20H16" stroke="#f5cb69" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M4 7C4 13.5 7.5 16 12 16C16.5 16 20 13.5 20 7" stroke="#f5cb69" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M7 7C7 11.5 9.2 13.5 12 13.5C14.8 13.5 17 11.5 17 7" stroke="#f5cb69" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M9.6 7C9.6 9.8 10.6 11 12 11C13.4 11 14.4 9.8 14.4 7" stroke="#f5cb69" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="12" cy="4.2" r="1.2" fill="#fff7c2" />
      </svg>
    );
  }
  if (eraId === 'greece') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path d="M3 9L12 4L21 9H3Z" fill="#e5edf5" stroke="#1b344d" strokeWidth="1.5" />
        <path d="M6 10V18M12 10V18M18 10V18M4 19H20" stroke="#78b9e6" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (eraId === 'rome') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <rect x="3" y="8" width="18" height="12" rx="2" fill="#9f1239" stroke="#f3c669" strokeWidth="1.5" />
        <path d="M7 20V14C7 12.2 8.2 11 9.5 11C10.8 11 12 12.2 12 14V20M14 20V14C14 12.2 15.2 11 16.5 11C17.8 11 19 12.2 19 14V20" stroke="#f3d9a4" strokeWidth="1.4" />
        <path d="M3 8L12 4L21 8" stroke="#f3c669" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    );
  }
  if (eraId === 'islamic_golden_age') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="8" fill="#075985" stroke="#eab308" strokeWidth="1.6" />
        <path d="M14.5 7.5A5 5 0 1 0 14.5 16.5A3.8 3.8 0 1 1 14.5 7.5Z" fill="#fde047" />
        <circle cx="16.5" cy="12" r="1.2" fill="#fde047" />
      </svg>
    );
  }
  if (eraId === 'middle_ages') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path d="M5 4H19V12C19 17 12 21 12 21C12 21 5 17 5 12V4Z" fill="#8f2924" stroke="#e5b857" strokeWidth="1.6" />
        <path d="M12 7V16M8 11H16" stroke="#f0e6d2" strokeWidth="2" />
      </svg>
    );
  }
  if (eraId === 'feudal_japan') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path d="M3 7H21M5 10H19" stroke="#dc2626" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M7.5 10V20M16.5 10V20" stroke="#991b1b" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="15" r="2.2" fill="#f472b6" />
      </svg>
    );
  }
  if (eraId === 'imperial_china') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path d="M3 10C7 9 10 6 12 4C14 6 17 9 21 10H3Z" fill="#eab308" stroke="#7f1d1d" strokeWidth="1.3" />
        <rect x="6" y="10" width="12" height="9" fill="#b91c1c" stroke="#eab308" strokeWidth="1.2" />
        <path d="M10 19V14H14V19" fill="#fde047" />
      </svg>
    );
  }
  if (eraId === 'industrial_revolution') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="5.5" fill="#475569" stroke="#f59e0b" strokeWidth="2.2" strokeDasharray="3 2" />
        <circle cx="12" cy="12" r="2.4" fill="#fbbf24" />
      </svg>
    );
  }
  if (eraId === 'maya_empire') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <rect x="3" y="16" width="18" height="4" fill="#a89e82" stroke="#10b981" strokeWidth="1.2" />
        <rect x="6" y="11" width="12" height="5" fill="#c7be9f" stroke="#10b981" strokeWidth="1.2" />
        <rect x="9" y="6" width="6" height="5" fill="#10b981" stroke="#ecfdf5" strokeWidth="1.2" />
      </svg>
    );
  }
  if (eraId === 'viking_age') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path d="M3 16C6 19 18 19 21 16L19 14H5L3 16Z" fill="#7c4a21" stroke="#7dd3fc" strokeWidth="1.3" />
        <path d="M12 5V14M7 7H17L15 13H9L7 7Z" fill="#b91c1c" stroke="#f8fafc" strokeWidth="1.2" />
      </svg>
    );
  }
  if (eraId === 'space_age') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" fill="#0f172a" stroke="#60a5fa" strokeWidth="1.4" />
        <path d="M12 5.5C14.2 8 14.5 11.5 14 14.5H10C9.5 11.5 9.8 8 12 5.5Z" fill="#e2e8f0" />
        <path d="M10 14.5L8 17.5H11L12 16L13 17.5H16L14 14.5" fill="#f59e0b" />
        <circle cx="12" cy="10.2" r="1.3" fill="#38bdf8" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8" fill="#2d5a73" stroke="#e5a26e" strokeWidth="1.6" />
      <ellipse cx="12" cy="12" rx="8" ry="3.2" stroke="#f3d29e" strokeWidth="1.4" />
      <path d="M12 4V20" stroke="#f3d29e" strokeWidth="1.4" />
    </svg>
  );
}
