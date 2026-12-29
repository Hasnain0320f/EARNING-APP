import React, { useRef, useState } from 'react';
import { Calendar, Gift, Sparkles, Video } from 'lucide-react';
import {
  calculateWheelRotation,
  WHEEL_SEGMENTS,
} from '../../../utils/rewardsLogic';
import { CoinIcon, SafeImg } from '../../Icons';
import { APP_ASSETS } from '../../../utils/assets';
import { GameLoader } from '../../GameLoader';

interface SpinWheelViewProps {
  spinsRemaining: number;
  onSpinReward: (amount: number) => void;
  onWatchAdForSpin: () => void;
}

const CONFETTI_PIECES = [
  { color: '#FFCF35', tx: '-110px', ty: '-120px' },
  { color: '#EC4899', tx: '95px', ty: '-130px' },
  { color: '#38BDF8', tx: '-75px', ty: '-155px' },
  { color: '#34D399', tx: '60px', ty: '-145px' },
  { color: '#A855F7', tx: '-140px', ty: '-70px' },
  { color: '#FB923C', tx: '135px', ty: '-75px' },
  { color: '#FFE05C', tx: '-35px', ty: '-170px' },
  { color: '#F43F5E', tx: '35px', ty: '-165px' },
  { color: '#FFFFFF', tx: '0px', ty: '-185px' },
  { color: '#22D3EE', tx: '-120px', ty: '-25px' },
  { color: '#FBBF24', tx: '125px', ty: '-20px' },
  { color: '#C084FC', tx: '0px', ty: '-140px' },
];

export function SpinWheelView({
  spinsRemaining,
  onSpinReward,
  onWatchAdForSpin,
}: SpinWheelViewProps) {
  const [loading, setLoading] = useState(true);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [lastWin, setLastWin] = useState<number | null>(null);
  const [winHistory, setWinHistory] = useState<number[]>([250, 100, 500]);
  const [burstKey, setBurstKey] = useState(0);
  const timerRef = useRef<number | null>(null);

  if (loading) {
    return (
      <GameLoader
        kind="spin"
        title="Lucky Spin"
        subtitle="Preparing daily prize wheel..."
        durationMs={720}
        onComplete={() => setLoading(false)}
      />
    );
  }

  const handleSpin = () => {
    if (spinning || spinsRemaining <= 0) return;
    setSpinning(true);
    setLastWin(null);

    const targetIndex = Math.floor(Math.random() * WHEEL_SEGMENTS.length);
    const nextAngle = calculateWheelRotation(rotation, targetIndex, 6);
    setRotation(nextAngle);

    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const won = WHEEL_SEGMENTS[targetIndex].reward;
      setSpinning(false);
      setLastWin(won);
      setWinHistory((prev) => [won, ...prev].slice(0, 6));
      setBurstKey((k) => k + 1);
      onSpinReward(won);
    }, 3400);
  };

  const segAngle = 360 / WHEEL_SEGMENTS.length;

  return (
    <div className="max-w-xl mx-auto flex flex-col items-center text-center space-y-5">
      {/* Recent Wins Bar */}
      <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-1">
        <span className="text-xs font-bold text-[#5e4587] dark:text-violet-200/80 whitespace-nowrap">
          Recent Wins:
        </span>
        {winHistory.map((val, i) => (
          <span
            key={`${val}-${i}`}
            className="text-xs font-extrabold tabular-nums px-2.5 py-1 rounded-full bg-amber-400/20 text-amber-700 dark:text-[#ffcf35] border border-amber-400/40 whitespace-nowrap"
          >
            +{val}
          </span>
        ))}
      </div>

      {/* Wheel Stage */}
      <div className="relative w-[308px] h-[308px] sm:w-[360px] sm:h-[360px] flex items-center justify-center">
        {/* Ambient spotlight halo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-tr from-fuchsia-500/35 via-violet-500/25 to-amber-400/35 blur-3xl"
        />

        {/* Celebratory confetti burst */}
        {lastWin !== null ? (
          <div key={burstKey} aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
            {CONFETTI_PIECES.map((p, idx) => (
              <span
                key={idx}
                className="w-3 h-3 rounded-sm absolute animate-confetti-burst"
                style={
                  {
                    backgroundColor: p.color,
                    '--tx': p.tx,
                    '--ty': p.ty,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        ) : null}

        {/* Top pointer */}
        <div
          aria-hidden="true"
          className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 drop-shadow-xl"
        >
          <svg width="38" height="44" viewBox="0 0 36 42" fill="none">
            <path d="M18 40L4 12C4 6.5 10.3 2 18 2C25.7 2 32 6.5 32 12L18 40Z" fill="#FF3B6B" stroke="#FFFFFF" strokeWidth="2.5" />
            <circle cx="18" cy="13" r="4.5" fill="#FFE05C" />
          </svg>
        </div>

        {/* Outer metallic golden rim */}
        <div className="w-full h-full rounded-full p-3.5 bg-gradient-to-b from-[#fff08a] via-[#f59e0b] to-[#92400e] shadow-[0_18px_55px_rgba(124,58,237,0.55)] relative">
          {/* Pulsing marquee bulbs */}
          {Array.from({ length: 16 }).map((_, i) => {
            const angle = (i * 22.5 * Math.PI) / 180;
            const left = 50 + 47 * Math.cos(angle);
            const top = 50 + 47 * Math.sin(angle);
            return (
              <span
                key={i}
                aria-hidden="true"
                className="absolute w-2.5 h-2.5 rounded-full bg-[#fffde0] shadow-[0_0_8px_#fff59d] animate-bulb-pulse"
                style={{
                  left: `${left}%`,
                  top: `${top}%`,
                  animationDelay: `${(i % 4) * 0.22}s`,
                }}
              />
            );
          })}

          {/* Rotating SVG Wheel */}
          <svg
            viewBox="0 0 300 300"
            className="w-full h-full rounded-full ring-2 ring-[#28104a]/40"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: spinning ? 'transform 3.3s cubic-bezier(0.12, 0.88, 0.16, 1)' : 'none',
            }}
            aria-label="Prize spin wheel"
          >
            {WHEEL_SEGMENTS.map((seg, i) => {
              const startDeg = i * segAngle - 90;
              const endDeg = (i + 1) * segAngle - 90;
              const a1 = (startDeg * Math.PI) / 180;
              const a2 = (endDeg * Math.PI) / 180;
              const x1 = 150 + 144 * Math.cos(a1);
              const y1 = 150 + 144 * Math.sin(a1);
              const x2 = 150 + 144 * Math.cos(a2);
              const y2 = 150 + 144 * Math.sin(a2);
              const midDeg = startDeg + segAngle / 2;
              const midRad = (midDeg * Math.PI) / 180;
              const tx = 150 + 96 * Math.cos(midRad);
              const ty = 150 + 96 * Math.sin(midRad);
              return (
                <g key={seg.label}>
                  <path
                    d={`M150 150 L${x1} ${y1} A144 144 0 0 1 ${x2} ${y2} Z`}
                    fill={seg.color}
                    stroke="#28104a"
                    strokeWidth="2.5"
                  />
                  <g transform={`translate(${tx}, ${ty}) rotate(${midDeg + 90})`}>
                    <text
                      x="0"
                      y="6"
                      textAnchor="middle"
                      fontSize="20"
                      fontWeight="800"
                      fill={seg.accent}
                      fontFamily="Outfit, sans-serif"
                    >
                      {seg.label}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>

          {/* Center SPIN button */}
          <button
            type="button"
            disabled={spinning || spinsRemaining <= 0}
            onClick={handleSpin}
            aria-label="Spin the wheel"
            className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-22 h-22 rounded-full border-4 border-white font-display font-extrabold text-base tracking-wide shadow-2xl transition-transform ${
              spinning || spinsRemaining <= 0
                ? 'bg-slate-400 text-white cursor-not-allowed'
                : 'btn-gold cursor-pointer hover:scale-105'
            }`}
          >
            {spinning ? '...' : 'SPIN'}
          </button>
        </div>
      </div>

      {/* Win banner */}
      {lastWin !== null ? (
        <div
          role="status"
          className="w-full rounded-2xl bg-emerald-500/18 border border-emerald-400/55 p-4 flex items-center justify-center gap-3 animate-pop-in"
        >
          <Sparkles className="w-6 h-6 text-amber-400" />
          <CoinIcon className="w-7 h-7" />
          <span className="font-display text-2xl font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">
            Jackpot! +{lastWin} Coins
          </span>
        </div>
      ) : null}

      {/* Bottom Promotional Card */}
      <div className="w-full bg-bonus-banner rounded-3xl p-5 text-white shadow-xl flex items-center gap-4 text-left border border-white/20">
        <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0 border border-white/25">
          <SafeImg src={APP_ASSETS.dailyBonusGift} alt="Spin rewards" className="w-full h-full object-cover" />
        </div>
        <div className="flex-1">
          <h2 className="font-display text-xl sm:text-2xl font-extrabold leading-tight">
            Spin &amp; Win
          </h2>
          <p className="text-sm font-semibold text-white/95">
            Win up to 1,000 Demo Coins on every spin!
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 w-full">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#472c70] dark:text-violet-100 tabular-nums">
          <Calendar className="w-4 h-4" />
          <span>Spins remaining: {spinsRemaining}</span>
        </div>

        <button
          type="button"
          disabled={spinning || spinsRemaining <= 0}
          onClick={handleSpin}
          className={`px-7 py-3 rounded-2xl font-display font-bold text-base min-h-[48px] transition-transform flex items-center gap-2 ${
            spinning || spinsRemaining <= 0
              ? 'bg-violet-200 text-violet-500 dark:bg-white/10 dark:text-violet-300/60 cursor-not-allowed'
              : 'btn-gold cursor-pointer'
          }`}
        >
          <Gift className="w-5 h-5" />
          <span>{spinning ? 'Spinning...' : 'Spin Now'}</span>
        </button>

        {spinsRemaining === 0 ? (
          <button
            type="button"
            onClick={onWatchAdForSpin}
            className="btn-violet px-5 py-3 rounded-2xl font-display font-bold text-sm min-h-[48px] cursor-pointer flex items-center gap-2"
          >
            <Video className="w-4 h-4" />
            <span>Watch Ad (+1 Spin)</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
