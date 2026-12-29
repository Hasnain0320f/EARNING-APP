import React from 'react';

export function CoinIcon({ className = 'w-6 h-6' }: { className?: string }) {
  const uid = React.useId().replace(/:/g, '');
  const outerId = `coinOuter-${uid}`;
  const innerId = `coinInner-${uid}`;
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={outerId} x1="4" y1="2" x2="32" y2="34" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFF08A" />
          <stop offset="0.5" stopColor="#FFC81D" />
          <stop offset="1" stopColor="#E08600" />
        </linearGradient>
        <linearGradient id={innerId} x1="8" y1="6" x2="28" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFD94A" />
          <stop offset="1" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <circle cx="18" cy="18" r="16" fill={`url(#${outerId})`} />
      <circle cx="18" cy="18" r="12.5" fill={`url(#${innerId})`} stroke="#B45309" strokeWidth="1.2" strokeOpacity="0.45" />
      <path
        d="M18 10.5V25.5M14.5 14.8C14.5 13.1 16 12 18 12C20 12 21.5 13 21.5 14.5C21.5 17.8 14.5 16.8 14.5 20.5C14.5 22.1 16.1 23.2 18 23.2C20 23.2 21.5 22.1 21.5 20.5"
        stroke="#78350F"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PrimeLinkLogo({ className = 'w-12 h-12' }: { className?: string }) {
  const uid = React.useId().replace(/:/g, '');
  const ringId = `plRing-${uid}`;
  const bgId = `plBg-${uid}`;
  return (
    <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={ringId} x1="10" y1="10" x2="70" y2="70" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFE169" />
          <stop offset="0.55" stopColor="#FFAF19" />
          <stop offset="1" stopColor="#B85CE6" />
        </linearGradient>
        <linearGradient id={bgId} x1="0" y1="0" x2="80" y2="80" gradientUnits="userSpaceOnUse">
          <stop stopColor="#5B1BC4" />
          <stop offset="1" stopColor="#2A0B63" />
        </linearGradient>
      </defs>
      <circle cx="40" cy="40" r="36" fill={`url(#${bgId})`} stroke={`url(#${ringId})`} strokeWidth="4" />
      <path
        d="M16 49C28 60 58 55 68 35"
        stroke="#FFCF35"
        strokeWidth="4.5"
        strokeLinecap="round"
        opacity="0.95"
      />
      <path
        d="M31 55V24H46C53.2 24 58 28.1 58 34.5C58 40.9 53.2 45 46 45H39.5V55H31ZM39.5 37.8H45.2C47.8 37.8 49.4 36.6 49.4 34.5C49.4 32.4 47.8 31.2 45.2 31.2H39.5V37.8Z"
        fill="#FFE37A"
      />
    </svg>
  );
}

export function CrownSvg({ className = 'w-8 h-8', tone = 'gold' }: { className?: string; tone?: 'gold' | 'silver' | 'bronze' }) {
  const fills = {
    gold: ['#FFF08A', '#F59E0B', '#D97706'],
    silver: ['#F1F5F9', '#CBD5E1', '#64748B'],
    bronze: ['#FED7AA', '#EA580C', '#9A3412'],
  }[tone];
  return (
    <svg viewBox="0 0 48 36" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 28L7 10L16 18L24 5L32 18L41 10L44 28H4Z"
        fill={fills[1]}
        stroke={fills[2]}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <rect x="6" y="28" width="36" height="5" rx="2.5" fill={fills[2]} />
      <circle cx="7" cy="9" r="2.8" fill={fills[0]} />
      <circle cx="24" cy="4.5" r="3.2" fill={fills[0]} />
      <circle cx="41" cy="9" r="2.8" fill={fills[0]} />
      <circle cx="24" cy="22" r="2.6" fill={tone === 'gold' ? '#EC4899' : fills[0]} />
    </svg>
  );
}

export function SpinWheelArt({ className = 'w-20 h-20' }: { className?: string }) {
  const colors = ['#8f30f5', '#ffcf24', '#0ea5e9', '#ff527b', '#10b981', '#ff8a1f', '#6d28d9', '#ec4899'];
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <circle cx="50" cy="50" r="46" fill="#2a0d5c" stroke="#ffcf35" strokeWidth="4" />
      {colors.map((c, i) => {
        const a1 = (i * 45 - 90) * (Math.PI / 180);
        const a2 = ((i + 1) * 45 - 90) * (Math.PI / 180);
        const x1 = 50 + 40 * Math.cos(a1);
        const y1 = 50 + 40 * Math.sin(a1);
        const x2 = 50 + 40 * Math.cos(a2);
        const y2 = 50 + 40 * Math.sin(a2);
        return (
          <path
            key={c}
            d={`M50 50 L${x1} ${y1} A40 40 0 0 1 ${x2} ${y2} Z`}
            fill={c}
            stroke="#2a0d5c"
            strokeWidth="1.2"
          />
        );
      })}
      <circle cx="50" cy="50" r="12" fill="#ffe05c" stroke="#b45309" strokeWidth="2" />
      <path d="M50 3 L44 15 H56 Z" fill="#ff3b6b" stroke="#ffffff" strokeWidth="1.5" />
    </svg>
  );
}

export function ClapperboardArt({ className = 'w-32 h-32' }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 130" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="clapBody" x1="16" y1="45" x2="122" y2="118" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6D28D9" />
          <stop offset="1" stopColor="#2E1065" />
        </linearGradient>
      </defs>
      {/* Top angled clapper */}
      <g transform="rotate(-14 22 48)">
        <rect x="18" y="24" width="102" height="22" rx="6" fill="#3B0764" stroke="#E9D5FF" strokeWidth="2.5" />
        <path d="M32 24L42 46M56 24L66 46M80 24L90 46M104 24L114 46" stroke="#F8FAFC" strokeWidth="7" strokeLinecap="butt" />
      </g>
      {/* Main board */}
      <rect x="18" y="48" width="104" height="68" rx="12" fill="url(#clapBody)" stroke="#DDD6FE" strokeWidth="2.5" />
      {/* Play icon */}
      <circle cx="70" cy="82" r="21" fill="#FFFFFF" fillOpacity="0.14" stroke="#FFCF35" strokeWidth="2.5" />
      <path d="M64 71L82 82L64 93V71Z" fill="#FFCF35" />
      {/* Sparkles */}
      <path d="M126 24L128 30L134 32L128 34L126 40L124 34L118 32L124 30L126 24Z" fill="#FFE05C" />
      <path d="M14 70L15.5 74L19.5 75.5L15.5 77L14 81L12.5 77L8.5 75.5L12.5 74L14 70Z" fill="#FF6B9E" />
    </svg>
  );
}

export function MemoryCardsArt({ className = 'w-20 h-20' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      <g transform="rotate(-14 38 55)">
        <rect x="18" y="20" width="44" height="58" rx="8" fill="#FFF7ED" stroke="#F59E0B" strokeWidth="2.5" />
        <path d="M40 34L44 43L54 44L47 50L49 60L40 55L31 60L33 50L26 44L36 43L40 34Z" fill="#F97316" />
      </g>
      <g transform="rotate(12 64 52)">
        <rect x="40" y="18" width="44" height="58" rx="8" fill="#EFF6FF" stroke="#8B5CF6" strokeWidth="2.5" />
        <circle cx="62" cy="46" r="11" fill="#7C3AED" />
        <path d="M58 46L61 49L67 43" stroke="#FFCF35" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

export function PuzzleBoardArt({ className = 'w-20 h-20' }: { className?: string }) {
  const tiles = [
    { x: 16, y: 16, c: '#7C3AED', n: '1' },
    { x: 40, y: 16, c: '#EC4899', n: '2' },
    { x: 64, y: 16, c: '#0EA5E9', n: '3' },
    { x: 16, y: 40, c: '#10B981', n: '4' },
    { x: 40, y: 40, c: '#FFCF35', n: '5', dark: true },
    { x: 64, y: 40, c: '#F97316', n: '6' },
    { x: 16, y: 64, c: '#6366F1', n: '7' },
    { x: 40, y: 64, c: '#F43F5E', n: '8' },
  ];
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      <rect x="10" y="10" width="80" height="80" rx="14" fill="#1E0B42" stroke="#A78BFA" strokeWidth="2" />
      {tiles.map((t) => (
        <g key={t.n}>
          <rect x={t.x} y={t.y} width="20" height="20" rx="5" fill={t.c} />
          <text
            x={t.x + 10}
            y={t.y + 14}
            textAnchor="middle"
            fontSize="11"
            fontWeight="800"
            fill={t.dark ? '#28104A' : '#FFFFFF'}
            fontFamily="Outfit, sans-serif"
          >
            {t.n}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function CoinStackArt({ className = 'w-20 h-20' }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 80" fill="none" className={className} aria-hidden="true">
      {/* Left tall stack */}
      {[56, 47, 38, 29, 20].map((y) => (
        <g key={y}>
          <ellipse cx="34" cy={y + 6} rx="22" ry="8" fill="#B45309" />
          <ellipse cx="34" cy={y} rx="22" ry="8" fill="#FFD23F" stroke="#F59E0B" strokeWidth="1.5" />
        </g>
      ))}
      <text x="34" y="24" textAnchor="middle" fontSize="11" fontWeight="800" fill="#92400E" fontFamily="Outfit, sans-serif">$</text>
      {/* Right short stack */}
      {[60, 51, 42].map((y) => (
        <g key={y}>
          <ellipse cx="64" cy={y + 6} rx="20" ry="7.5" fill="#B45309" />
          <ellipse cx="64" cy={y} rx="20" ry="7.5" fill="#FFE05C" stroke="#F59E0B" strokeWidth="1.5" />
        </g>
      ))}
      <text x="64" y="46" textAnchor="middle" fontSize="10" fontWeight="800" fill="#92400E" fontFamily="Outfit, sans-serif">$</text>
    </svg>
  );
}

export function TaskIconBadge({ iconKey }: { iconKey: string }) {
  switch (iconKey) {
    case 'playstore':
      return (
        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-500/15 to-emerald-500/15 flex items-center justify-center shrink-0">
          <svg viewBox="0 0 28 28" className="w-7 h-7" fill="none" aria-hidden="true">
            <path d="M5 4L18 14L5 24V4Z" fill="#0EA5E9" />
            <path d="M5 4L20 11L15 14L5 4Z" fill="#10B981" />
            <path d="M5 24L20 17L15 14L5 24Z" fill="#F43F5E" />
            <path d="M18 14L24 14L20 11L18 14Z" fill="#F59E0B" />
            <path d="M18 14L24 14L20 17L18 14Z" fill="#FBBF24" />
          </svg>
        </div>
      );
    case 'video':
      return (
        <div className="w-11 h-11 rounded-xl bg-violet-100 dark:bg-violet-500/20 flex items-center justify-center shrink-0">
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" aria-hidden="true">
            <rect x="2.5" y="4" width="19" height="16" rx="4" fill="#6D28D9" />
            <path d="M10 8.5L15.5 12L10 15.5V8.5Z" fill="#FFFFFF" />
          </svg>
        </div>
      );
    case 'survey':
      return (
        <div className="w-11 h-11 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 flex items-center justify-center shrink-0">
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" aria-hidden="true">
            <rect x="5" y="3.5" width="14" height="17" rx="3" stroke="#4F46E5" strokeWidth="2" />
            <path d="M8.5 9H15.5M8.5 13H15.5M8.5 17H12.5" stroke="#4F46E5" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
      );
    case 'share':
      return (
        <div className="w-11 h-11 rounded-xl bg-blue-100 dark:bg-blue-500/20 flex items-center justify-center shrink-0">
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" aria-hidden="true">
            <circle cx="18" cy="5.5" r="2.8" fill="#2563EB" />
            <circle cx="6" cy="12" r="2.8" fill="#2563EB" />
            <circle cx="18" cy="18.5" r="2.8" fill="#2563EB" />
            <path d="M8.5 10.6L15.5 6.9M8.5 13.4L15.5 17.1" stroke="#2563EB" strokeWidth="2" />
          </svg>
        </div>
      );
    case 'social':
      return (
        <div className="w-11 h-11 rounded-xl bg-purple-100 dark:bg-purple-500/20 flex items-center justify-center shrink-0">
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" aria-hidden="true">
            <circle cx="9.5" cy="8.5" r="3.5" fill="#7C3AED" />
            <path d="M3.5 19C3.5 15.8 6.2 13.5 9.5 13.5C12.8 13.5 15.5 15.8 15.5 19" fill="#7C3AED" />
            <circle cx="16.5" cy="9.5" r="2.5" fill="#A855F7" />
            <path d="M16.5 14C19 14 21 15.8 21 18.5" stroke="#A855F7" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </div>
      );
    default:
      return (
        <div className="w-11 h-11 rounded-xl bg-amber-100 dark:bg-amber-500/20 flex items-center justify-center shrink-0">
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9" fill="#F59E0B" />
            <path d="M9.5 9.5C9.5 8 10.6 7 12 7C13.5 7 14.5 7.9 14.5 9.2C14.5 10.9 12 11.2 12 13M12 16.5V16.8" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </div>
      );
  }
}

export function QuizGameArt({ className = 'w-20 h-20' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      <rect x="12" y="14" width="76" height="54" rx="12" fill="#311073" stroke="#FFCF35" strokeWidth="3" />
      <circle cx="34" cy="36" r="7" fill="#FFE05C" />
      <path d="M18 58L38 40L54 53L68 42L82 58V62C82 64.2 80.2 66 78 66H22C19.8 66 18 64.2 18 62V58Z" fill="#7C3AED" />
      <circle cx="72" cy="72" r="18" fill="#FF4D79" stroke="#FFFFFF" strokeWidth="3" />
      <text
        x="72"
        y="79"
        textAnchor="middle"
        fontSize="22"
        fontWeight="800"
        fill="#FFFFFF"
        fontFamily="Outfit, sans-serif"
      >
        ?
      </text>
    </svg>
  );
}

export function SafeImg({
  src,
  alt,
  className = '',
  fallbackLabel,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}) {
  const imgRef = React.useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = React.useState(false);
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    setFailed(false);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  // Preserve object-* crop directives on the inner <img> while outer frame owns sizing/rounding
  const objectClasses = className
    .split(/\s+/)
    .filter((cls) => cls.startsWith('object-') || cls.startsWith('scale-'))
    .join(' ');
  const imgClass = `absolute inset-0 w-full h-full ${objectClasses || 'object-cover'} transition-opacity duration-300 ${
    loaded ? 'opacity-100' : 'opacity-0'
  }`;

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-violet-700 to-indigo-900 text-white/90 text-xs font-semibold p-2 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        {fallbackLabel || alt}
      </div>
    );
  }

  return (
    <span className={`relative block overflow-hidden ${className}`}>
      {!loaded ? (
        <span
          aria-hidden="true"
          data-testid="glass-skeleton"
          className="glass-skeleton absolute inset-0 rounded-[inherit]"
        />
      ) : null}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading="eager"
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={() => {
          setFailed(true);
          setLoaded(true);
        }}
        className={imgClass}
      />
    </span>
  );
}

