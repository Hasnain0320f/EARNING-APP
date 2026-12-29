import React, { useEffect, useRef, useState } from 'react';
import { CrownSvg, PrimeLinkLogo } from './Icons';

interface SplashScreenProps {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const [progress, setProgress] = useState(0);
  const onFinishRef = useRef(onFinish);
  const finishedRef = useRef(false);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    const start = performance.now();
    const duration = 1250;
    let rafId = 0;
    let doneTimer: number | null = null;

    const finishOnce = () => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      onFinishRef.current();
    };

    const tick = (now: number) => {
      const elapsed = Math.max(0, now - start);
      const pct = Math.max(0, Math.min(100, Math.round((elapsed / duration) * 100)));
      setProgress(pct);
      if (pct >= 100) {
        doneTimer = window.setTimeout(finishOnce, 120);
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    // Hard failsafe so splash can never hang even in throttled tabs
    const failsafe = window.setTimeout(finishOnce, duration + 900);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (doneTimer !== null) window.clearTimeout(doneTimer);
      window.clearTimeout(failsafe);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0d0420] text-white flex flex-col items-center justify-center px-6 py-10 overflow-hidden"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 30%, #4b18ab 0%, #1d0847 45%, #090318 100%)',
      }}
    >
      {/* 3D Perspective Floor Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[44vh] opacity-35"
        style={{
          perspective: '420px',
          overflow: 'hidden',
        }}
      >
        <div
          className="w-[180%] -ml-[40%] h-[200%]"
          style={{
            transform: 'rotateX(68deg)',
            backgroundImage:
              'linear-gradient(rgba(168,85,247,0.45) 1px, transparent 1px), linear-gradient(90deg, rgba(255,207,53,0.3) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
            maskImage: 'linear-gradient(to top, rgba(0,0,0,1) 15%, rgba(0,0,0,0) 85%)',
            WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,1) 15%, rgba(0,0,0,0) 85%)',
          }}
        />
      </div>

      {/* Volumetric glowing rings */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] rounded-full bg-fuchsia-500/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[44%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[260px] h-[260px] rounded-full bg-amber-400/20 blur-2xl"
      />

      {/* Central 3D Stage */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-sm w-full animate-pop-in">
        <div className="relative w-48 h-48 flex items-center justify-center mb-3">
          {/* Glowing tilted orbital ring */}
          <div
            aria-hidden="true"
            className="absolute inset-3 rounded-full border-2 border-[#ffcf35]/50 shadow-[0_0_24px_rgba(255,207,53,0.35)]"
            style={{ transform: 'rotateX(66deg) rotateZ(-14deg)' }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-6 rounded-full border border-violet-300/45"
            style={{ transform: 'rotateX(62deg) rotateZ(22deg)' }}
          />

          {/* Orbiting miniature 3D gold coins */}
          <span
            aria-hidden="true"
            className="absolute w-5 h-5 rounded-full bg-gradient-to-br from-[#fff394] via-[#ffc414] to-[#b45309] border border-white/60 shadow-lg animate-orbit-coin"
          />
          <span
            aria-hidden="true"
            className="absolute w-3.5 h-3.5 rounded-full bg-gradient-to-br from-[#f472b6] to-[#7c3aed] border border-white/60 shadow-lg animate-orbit-coin"
            style={{ animationDelay: '-2.7s' }}
          />

          {/* 3D Rotating Emblem Cube/Medallion */}
          <div className="relative animate-spin-3d flex flex-col items-center">
            <CrownSvg className="w-16 h-11 -mb-2.5 drop-shadow-[0_6px_14px_rgba(255,207,53,0.65)]" tone="gold" />
            <div className="w-28 h-28 rounded-3xl p-1 bg-gradient-to-br from-[#fff08a] via-[#f59e0b] to-[#9333ea] shadow-[0_22px_50px_rgba(168,85,247,0.65)]">
              <div className="w-full h-full rounded-[20px] bg-gradient-to-br from-[#3b127d] to-[#170638] flex items-center justify-center border border-white/20">
                <PrimeLinkLogo className="w-20 h-20" />
              </div>
            </div>
          </div>
        </div>

        <h1 className="font-display text-4xl sm:text-5xl font-black tracking-tight text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.55)]">
          Prime<span className="text-[#ffcf35]">Link</span>
        </h1>
        <p className="mt-1.5 text-xs font-bold tracking-[0.22em] uppercase text-amber-200/90">
          3D Rewards Arcade
        </p>

        {/* Glassmorphic Progress Card */}
        <div className="mt-7 w-full max-w-[280px] rounded-2xl p-4 bg-white/8 backdrop-blur-md border border-white/15 shadow-2xl">
          <div className="h-3.5 w-full rounded-full bg-[#1b093b] border border-amber-300/40 p-0.5 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#ff7e29] via-[#ffcf35] to-[#fff08a] transition-all duration-75 relative overflow-hidden"
              style={{ width: `${progress}%` }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent animate-shimmer" />
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs font-bold text-violet-100 tabular-nums">
            <span>Loading arcade...</span>
            <span className="text-[#ffcf35]">{progress}%</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onFinish}
          className="mt-6 px-6 py-2.5 rounded-xl text-sm font-bold text-white/90 bg-white/10 hover:bg-white/20 border border-white/20 transition-colors min-h-[44px] cursor-pointer whitespace-nowrap"
        >
          Skip Intro
        </button>
      </div>
    </div>
  );
}
