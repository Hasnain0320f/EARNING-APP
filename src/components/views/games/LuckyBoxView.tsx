import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Gift, RotateCcw, Sparkles, Star } from 'lucide-react';
import { CoinIcon } from '../../Icons';
import { formatCoins } from '../../../utils/rewardsLogic';
import {
  getTotalProbabilityPct,
  LUCKY_BOX_DESIGNS,
  LUCKY_BOX_REWARDS,
  pickLuckyBoxRewardEntry,
  type LuckyBoxRewardEntry,
  type LuckyBoxState,
} from '../../../utils/luckyBoxLogic';
import { GameLoader } from '../../GameLoader';

interface LuckyBoxViewProps {
  coins: number;
  boxesRemaining: number;
  onPoolComplete: (bet: number, payout: number, won: boolean, playerCount: number) => void;
  onNavigateStore: () => void;
}

export function LuckyBoxView({
  coins,
  onPoolComplete,
}: LuckyBoxViewProps) {
  const [loading, setLoading] = useState(true);
  const [selectedBoxIdx, setSelectedBoxIdx] = useState(1);
  const [boxState, setBoxState] = useState<LuckyBoxState>('READY');
  const [revealedReward, setRevealedReward] = useState<LuckyBoxRewardEntry | null>(null);
  const [burstKey, setBurstKey] = useState(0);
  const [sessionWins, setSessionWins] = useState<LuckyBoxRewardEntry[]>([]);

  const openingLockRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const onPoolCompleteRef = useRef(onPoolComplete);

  useEffect(() => {
    onPoolCompleteRef.current = onPoolComplete;
  }, [onPoolComplete]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const activeBox = LUCKY_BOX_DESIGNS[selectedBoxIdx];
  const totalOddsPct = getTotalProbabilityPct(LUCKY_BOX_REWARDS);

  const handleOpenBox = useCallback(() => {
    // Prevent duplicate opens or rewards from repeated taps
    if (openingLockRef.current || boxState !== 'READY') return;
    openingLockRef.current = true;
    setRevealedReward(null);
    setBoxState('OPENING');

    // Generate valid reward deterministically from transparent probability table
    const picked = pickLuckyBoxRewardEntry(Math.random(), LUCKY_BOX_REWARDS);

    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setRevealedReward(picked);
      setBurstKey((k) => k + 1);
      setSessionWins((prev) => [picked, ...prev].slice(0, 5));
      setBoxState('REVEAL');
      // Pure virtual reward credit (bet = 0 => exact positive +points delta, zero paid gambling)
      onPoolCompleteRef.current(0, picked.points, true, 1);
    }, 900);
  }, [boxState]);

  const handleReset = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    openingLockRef.current = false;
    setRevealedReward(null);
    setBoxState('READY');
  }, []);

  if (loading) {
    return (
      <GameLoader
        kind="lucky-box"
        title="Lucky Box"
        subtitle="Preparing virtual reward boxes..."
        durationMs={520}
        onComplete={() => setLoading(false)}
      />
    );
  }

  return (
    <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* Main Box Opening Stage */}
      <section className="lg:col-span-7 bg-white dark:bg-[#1e0c46]/95 rounded-3xl p-4 sm:p-6 border border-violet-200 dark:border-white/15 shadow-2xl space-y-4 text-center">
        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-bold">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-100 dark:bg-white/10 text-violet-800 dark:text-amber-300">
            <Gift className="w-4 h-4" />
            <span>Virtual Rewards</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-400/15 text-amber-800 dark:text-amber-200 tabular-nums">
            <CoinIcon className="w-4 h-4" />
            <span>{formatCoins(coins)} pts</span>
          </span>
        </div>

        {/* Attractive Stylized CSS Gift Box with Opening Animation */}
        <div className="relative h-56 sm:h-64 pt-5 flex items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-b from-violet-50 to-indigo-100/70 dark:from-[#160936] dark:to-[#241052] border border-violet-200/80 dark:border-white/10">
          <div
            aria-hidden="true"
            className={`absolute w-48 h-48 rounded-full bg-gradient-to-tr ${activeBox.glowClass} blur-2xl`}
          />

          {/* Confetti spark burst on reveal */}
          {boxState === 'REVEAL' && revealedReward ? (
            <div key={burstKey} aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
              {[-95, -62, -28, 28, 62, 95].map((tx, i) => (
                <span
                  key={i}
                  className="w-3 h-3 rounded-full absolute bg-[#ffcf35] animate-confetti-burst"
                  style={
                    {
                      '--tx': `${tx}px`,
                      '--ty': `${-85 - (i % 2) * 28}px`,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>
          ) : null}

          <div
            className={`relative w-36 h-36 sm:w-40 sm:h-40 flex flex-col items-center justify-end transition-transform ${
              boxState === 'OPENING' ? 'animate-gift-shake' : ''
            }`}
          >
            {/* Box Lid */}
            <div
              className={`relative z-10 w-40 sm:w-44 h-10 rounded-xl bg-gradient-to-b ${activeBox.lidClass} border-2 border-white/40 shadow-lg flex items-center justify-center transition-all duration-500 ${
                boxState === 'REVEAL' ? '-translate-y-8 -rotate-10 opacity-95' : 'translate-y-1'
              }`}
            >
              {/* Bow Ribbon Loop */}
              <div className="absolute -top-4 flex items-end gap-1">
                <span className={`w-6 h-5 rounded-full ${activeBox.ribbonClass} -rotate-12 border border-amber-700/30`} />
                <span className={`w-6 h-5 rounded-full ${activeBox.ribbonClass} rotate-12 border border-amber-700/30`} />
              </div>
              <span className={`w-7 h-full ${activeBox.ribbonClass}`} />
            </div>

            {/* Reward Pop Icon inside box */}
            {boxState === 'REVEAL' && revealedReward ? (
              <div className="absolute top-2 z-0 flex flex-col items-center animate-pop-in">
                <div className="w-14 h-14 rounded-2xl bg-amber-300 text-amber-950 border-2 border-white shadow-xl flex items-center justify-center">
                  {revealedReward.rarity === 'special' ? (
                    <Star className="w-8 h-8 fill-amber-900" />
                  ) : (
                    <Sparkles className="w-8 h-8" />
                  )}
                </div>
              </div>
            ) : null}

            {/* Box Base */}
            <div
              className={`relative z-10 w-36 sm:w-40 h-24 rounded-b-2xl rounded-t-md bg-gradient-to-b ${activeBox.primaryClass} border-2 border-white/30 shadow-2xl flex items-center justify-center overflow-hidden`}
            >
              <span className={`absolute inset-y-0 w-7 ${activeBox.ribbonClass}`} />
              <span className={`absolute inset-x-0 h-5 ${activeBox.ribbonClass} opacity-90`} />
              <div className="relative z-10 w-9 h-9 rounded-full bg-white/95 shadow flex items-center justify-center text-violet-900">
                <Gift className="w-5 h-5" />
              </div>
            </div>
          </div>

          <div className="absolute bottom-2 inset-x-3 flex justify-center">
            <span className="px-3 py-0.5 rounded-full bg-slate-950/70 text-white text-[11px] font-bold">
              {boxState === 'READY'
                ? `${activeBox.name} · Ready to Open`
                : boxState === 'OPENING'
                ? 'Opening Box...'
                : revealedReward
                ? `Won ${revealedReward.label}!`
                : 'Revealed'}
            </span>
          </div>
        </div>

        {/* Selectable Box Designs */}
        <div className="grid grid-cols-3 gap-2">
          {LUCKY_BOX_DESIGNS.map((box, idx) => {
            const active = selectedBoxIdx === idx;
            return (
              <button
                key={box.id}
                type="button"
                disabled={boxState === 'OPENING'}
                onClick={() => {
                  setSelectedBoxIdx(idx);
                  if (boxState === 'REVEAL') handleReset();
                }}
                className={`rounded-2xl p-2.5 border-2 flex flex-col items-center gap-1 cursor-pointer transition-all disabled:opacity-55 ${
                  active
                    ? `${box.ringClass} bg-violet-600/12 dark:bg-amber-400/15 shadow-sm`
                    : 'border-violet-200 dark:border-white/10 bg-violet-50/70 dark:bg-white/5'
                }`}
              >
                <span className={`w-7 h-5 rounded-md bg-gradient-to-br ${box.primaryClass} border border-white/40 flex items-center justify-center`}>
                  <Gift className="w-3.5 h-3.5 text-white" />
                </span>
                <span className="text-[11px] font-extrabold text-[#211042] dark:text-white leading-tight">
                  {box.name}
                </span>
                <span className="text-[10px] text-[#6d598a] dark:text-violet-200/75 hidden sm:block">
                  {box.tagline}
                </span>
              </button>
            );
          })}
        </div>

        {/* Clear Result Message Banner */}
        {boxState === 'REVEAL' && revealedReward ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-2xl p-3.5 border border-emerald-400/50 bg-emerald-500/15 flex items-center justify-center gap-3 animate-pop-in"
          >
            <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0" />
            <div className="text-left">
              <div className="text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                {revealedReward.description} · {revealedReward.probabilityPct}% Chance
              </div>
              <div className="font-display text-xl font-black text-[#211042] dark:text-white tabular-nums">
                +{formatCoins(revealedReward.points)} Virtual Points ({revealedReward.label})
              </div>
            </div>
          </div>
        ) : null}

        {/* Primary Action: Open Box / Open Another */}
        <div className="flex gap-2">
          {boxState === 'REVEAL' ? (
            <button
              type="button"
              onClick={handleReset}
              className="btn-gold w-full py-3.5 rounded-2xl font-display font-extrabold text-base min-h-[48px] flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset & Open Another Box</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={boxState === 'OPENING'}
              onClick={handleOpenBox}
              className="btn-gold w-full py-3.5 rounded-2xl font-display font-extrabold text-base min-h-[48px] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              <span>{boxState === 'OPENING' ? 'Opening Box...' : `Open ${activeBox.name}`}</span>
            </button>
          )}
        </div>

        <p className="text-[11px] font-semibold text-[#6d598a] dark:text-violet-200/75">
          Virtual points only · No paid entry, deposits, or cash withdrawals.
        </p>
      </section>

      {/* Transparent Reward Odds Table (100% Total) */}
      <aside className="lg:col-span-5 bg-white dark:bg-[#1e0c46]/95 rounded-3xl p-4 sm:p-5 border border-violet-200 dark:border-white/15 shadow-xl space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-extrabold text-[#211042] dark:text-white">
            Reward Odds
          </h3>
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">
            Total: {totalOddsPct}%
          </span>
        </div>

        <div className="space-y-2">
          {LUCKY_BOX_REWARDS.map((item) => {
            const isLastWon = revealedReward?.id === item.id;
            return (
              <div
                key={item.id}
                className={`rounded-2xl p-2.5 border flex items-center justify-between gap-2 transition-colors ${
                  isLastWon
                    ? 'border-amber-400 bg-amber-400/15'
                    : `${item.badgeColor}`
                }`}
              >
                <div className="min-w-0">
                  <div className={`text-xs font-extrabold ${item.textColor}`}>
                    {item.label}
                  </div>
                  <div className="text-[10px] font-semibold text-[#6d598a] dark:text-violet-200/80">
                    {item.description} · +{formatCoins(item.points)} pts
                  </div>
                </div>
                <span className="font-mono text-xs font-black px-2 py-1 rounded-lg bg-white/80 dark:bg-slate-950/60 text-[#211042] dark:text-white tabular-nums shrink-0">
                  {item.probabilityPct}%
                </span>
              </div>
            );
          })}
        </div>

        {sessionWins.length > 0 ? (
          <div className="pt-2 border-t border-violet-200 dark:border-white/10 space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#6d598a] dark:text-violet-200/75">
              Recent Reveals
            </div>
            <div className="flex flex-wrap gap-1.5">
              {sessionWins.map((w, idx) => (
                <span
                  key={`${w.id}-${idx}`}
                  className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-violet-100 dark:bg-white/10 text-[#211042] dark:text-amber-200 tabular-nums"
                >
                  +{w.points} ({w.rarity})
                </span>
              ))}
            </div>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
