import React, { useEffect, useRef, useState } from 'react';
import { Gift, HelpCircle, Layers, Plane, Sparkles } from 'lucide-react';
import { APP_ASSETS } from '../utils/assets';
import { SafeImg } from './Icons';

export type GameLoaderKind =
  | 'crash'
  | 'building'
  | 'chicken'
  | 'lucky-box'
  | 'spin'
  | 'memory'
  | 'puzzle'
  | 'quiz';

interface GameLoaderProps {
  kind: GameLoaderKind;
  title: string;
  subtitle?: string;
  durationMs?: number;
  onComplete: () => void;
}

const LOADER_THEME: Record<
  GameLoaderKind,
  { accent: string; bg: string; bar: string; icon: React.ReactNode }
> = {
  crash: {
    accent: '#e50539',
    bg: 'radial-gradient(circle at 50% 40%, #3d0918 0%, #10080d 55%, #07080a 100%)',
    bar: 'from-[#e50539] via-[#f59e0b] to-[#28a909]',
    icon: <Plane className="w-12 h-12 text-white -rotate-12" />,
  },
  building: {
    accent: '#38bdf8',
    bg: 'radial-gradient(circle at 50% 35%, #0b4f8c 0%, #11325b 55%, #08182e 100%)',
    bar: 'from-[#f59e0b] via-[#fde047] to-[#38bdf8]',
    icon: (
      <div className="w-full h-full rounded-3xl overflow-hidden">
        <SafeImg src={APP_ASSETS.towerBuilderIcon} alt="Tower Builder" className="w-full h-full object-cover scale-[1.12]" />
      </div>
    ),
  },
  chicken: {
    accent: '#10b981',
    bg: 'radial-gradient(circle at 50% 35%, #163042 0%, #111827 55%, #070b12 100%)',
    bar: 'from-[#10b981] via-[#fbbf24] to-[#ef4444]',
    icon: (
      <div className="w-full h-full rounded-3xl overflow-hidden">
        <SafeImg src={APP_ASSETS.chickenRoadIcon} alt="Chicken Road" className="w-full h-full object-cover scale-[1.12]" />
      </div>
    ),
  },
  'lucky-box': {
    accent: '#ec4899',
    bg: 'radial-gradient(circle at 50% 35%, #4d105d 0%, #1d0940 55%, #0d041f 100%)',
    bar: 'from-[#ec4899] via-[#f59e0b] to-[#fde047]',
    icon: <Gift className="w-12 h-12 text-white" />,
  },
  spin: {
    accent: '#a855f7',
    bg: 'radial-gradient(circle at 50% 35%, #461291 0%, #1a073d 55%, #0c031e 100%)',
    bar: 'from-[#a855f7] via-[#ec4899] to-[#ffcf35]',
    icon: <Sparkles className="w-12 h-12 text-white" />,
  },
  memory: {
    accent: '#38bdf8',
    bg: 'radial-gradient(circle at 50% 35%, #16306e 0%, #170938 55%, #0a041a 100%)',
    bar: 'from-[#38bdf8] via-[#818cf8] to-[#f472b6]',
    icon: <Layers className="w-12 h-12 text-white" />,
  },
  puzzle: {
    accent: '#8b5cf6',
    bg: 'radial-gradient(circle at 50% 35%, #37187a 0%, #170838 55%, #0b031d 100%)',
    bar: 'from-[#8b5cf6] via-[#22d3ee] to-[#facc15]',
    icon: <Layers className="w-12 h-12 text-white" />,
  },
  quiz: {
    accent: '#0ea5e9',
    bg: 'radial-gradient(circle at 50% 35%, #123e73 0%, #1f0a4a 55%, #0c0420 100%)',
    bar: 'from-[#0ea5e9] via-[#a855f7] to-[#ffcf35]',
    icon: <HelpCircle className="w-12 h-12 text-white" />,
  },
};

export function GameLoader({
  kind,
  title,
  subtitle = 'Preparing game arena...',
  durationMs = 680,
  onComplete,
}: GameLoaderProps) {
  const [pct, setPct] = useState(0);
  const theme = LOADER_THEME[kind];
  const onCompleteRef = useRef(onComplete);
  const finishedRef = useRef(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const start = performance.now();
    let rafId = 0;
    let doneTimer: number | null = null;

    const finishOnce = () => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      onCompleteRef.current();
    };

    const tick = (now: number) => {
      const next = Math.min(100, Math.round(((now - start) / durationMs) * 100));
      setPct(next);
      if (next >= 100) {
        doneTimer = window.setTimeout(finishOnce, 80);
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    const failsafe = window.setTimeout(finishOnce, durationMs + 700);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (doneTimer !== null) window.clearTimeout(doneTimer);
      window.clearTimeout(failsafe);
    };
  }, [durationMs]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-white overflow-hidden"
      style={{ backgroundImage: theme.bg }}
      data-testid="game-loader"
    >
      {/* Perspective 3D Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[38vh] opacity-30"
        style={{ perspective: '380px' }}
      >
        <div
          className="w-[180%] -ml-[40%] h-[200%]"
          style={{
            transform: 'rotateX(68deg)',
            backgroundImage: `linear-gradient(${theme.accent}66 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.22) 1px, transparent 1px)`,
            backgroundSize: '42px 42px',
            maskImage: 'linear-gradient(to top, rgba(0,0,0,1) 10%, rgba(0,0,0,0) 85%)',
            WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,1) 10%, rgba(0,0,0,0) 85%)',
          }}
        />
      </div>

      {/* 3D Floating Emblem */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-xs w-full animate-pop-in">
        <div className="relative w-36 h-36 flex items-center justify-center mb-4">
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full blur-2xl opacity-50"
            style={{ backgroundColor: theme.accent }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-2 rounded-full border-2 opacity-60"
            style={{ borderColor: theme.accent, transform: 'rotateX(66deg) rotateZ(-12deg)' }}
          />
          <div
            className="w-24 h-24 rounded-3xl flex items-center justify-center animate-spin-3d border border-white/25 shadow-2xl"
            style={{
              background: `linear-gradient(145deg, ${theme.accent}, #180838)`,
              boxShadow: `0 20px 50px ${theme.accent}66`,
            }}
          >
            {theme.icon}
          </div>
        </div>

        <h2 className="font-display text-3xl font-black tracking-tight text-white">
          {title}
        </h2>
        <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-white/70">
          {subtitle}
        </p>

        <div className="mt-6 w-full rounded-2xl p-3 bg-white/8 backdrop-blur-md border border-white/15">
          <div className="h-2.5 w-full rounded-full bg-black/35 overflow-hidden">
            <div
              className={`h-full rounded-full bg-gradient-to-r ${theme.bar} transition-all duration-75 relative overflow-hidden`}
              style={{ width: `${pct}%` }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/45 to-transparent animate-shimmer" />
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] font-bold text-white/80 tabular-nums">
            <span>Loading</span>
            <span>{pct}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
