import React, { useEffect, useState } from 'react';
import { CheckCircle2, Play } from 'lucide-react';
import { ClapperboardArt, CoinIcon } from '../Icons';
import { AD_REWARD_COINS } from '../../utils/rewardsLogic';

interface ViewAdsViewProps {
  adsWatchedToday: number;
  maxAdsPerDay: number;
  onClaimAdReward: (reward: number) => void;
}

const DEMO_AD_DURATION_SEC = 5;

export function ViewAdsView({
  adsWatchedToday,
  maxAdsPerDay,
  onClaimAdReward,
}: ViewAdsViewProps) {
  const [watching, setWatching] = useState(false);
  const [remaining, setRemaining] = useState(DEMO_AD_DURATION_SEC);
  const [readyToClaim, setReadyToClaim] = useState(false);

  const adsLeft = Math.max(0, maxAdsPerDay - adsWatchedToday);

  useEffect(() => {
    if (!watching) return;
    if (remaining <= 0) {
      setWatching(false);
      setReadyToClaim(true);
      return;
    }
    const timer = window.setTimeout(() => setRemaining((r) => r - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [watching, remaining]);

  const startAd = () => {
    if (adsLeft <= 0 || watching) return;
    setReadyToClaim(false);
    setRemaining(DEMO_AD_DURATION_SEC);
    setWatching(true);
  };

  const claimReward = () => {
    if (!readyToClaim) return;
    setReadyToClaim(false);
    onClaimAdReward(AD_REWARD_COINS);
  };

  const pct = watching
    ? Math.round(((DEMO_AD_DURATION_SEC - remaining) / DEMO_AD_DURATION_SEC) * 100)
    : readyToClaim
    ? 100
    : 0;

  return (
    <div className="max-w-lg mx-auto flex flex-col items-center text-center space-y-6 py-4">
      <div className="relative">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-violet-500/25 blur-3xl rounded-full"
        />
        <ClapperboardArt className={`relative w-44 h-40 ${watching ? 'animate-float-slow' : ''}`} />
      </div>

      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#211042] dark:text-white leading-tight">
          Watch Video Ads
          <br />
          <span className="text-violet-700 dark:text-[#ffcf35]">&amp; Earn Coins</span>
        </h2>
        <p className="mt-2 text-sm text-[#5d4388] dark:text-violet-200">
          Short demo clip preview ({DEMO_AD_DURATION_SEC}s) — simulates a 30s rewarded video ad.
        </p>
      </div>

      <div className="flex items-center gap-2.5 text-2xl font-display font-extrabold text-amber-600 dark:text-[#ffcf35] tabular-nums">
        <CoinIcon className="w-8 h-8" />
        <span>+{AD_REWARD_COINS} Coins</span>
      </div>

      {/* Progress bar when playing/ready */}
      {(watching || readyToClaim) ? (
        <div className="w-full max-w-sm bg-white dark:bg-[#1f0d47] rounded-2xl p-4 border border-violet-200 dark:border-white/15 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-[#25104d] dark:text-white">
              {readyToClaim ? 'Demo clip complete' : 'Playing demo video preview...'}
            </span>
            <span className="tabular-nums text-violet-700 dark:text-amber-300">
              {readyToClaim ? '100%' : `${remaining}s left`}
            </span>
          </div>
          <div className="w-full h-3 rounded-full bg-violet-100 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#ffcf35] to-[#ff8b39] transition-all duration-500 rounded-full"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      ) : null}

      <div className="w-full space-y-3">
        {readyToClaim ? (
          <button
            type="button"
            onClick={claimReward}
            className="btn-gold w-full py-4 rounded-2xl font-display font-extrabold text-lg min-h-[54px] flex items-center justify-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-5 h-5" />
            <span>Claim +{AD_REWARD_COINS} Coins</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={watching || adsLeft <= 0}
            onClick={startAd}
            className={`w-full py-4 rounded-2xl font-display font-extrabold text-lg min-h-[54px] flex items-center justify-center gap-2 transition-transform ${
              watching || adsLeft <= 0
                ? 'bg-violet-200 text-violet-500 dark:bg-white/10 dark:text-violet-300/60 cursor-not-allowed'
                : 'btn-gold cursor-pointer'
            }`}
          >
            <Play className="w-5 h-5 fill-current" />
            <span>
              {watching
                ? `Watching (${remaining}s)...`
                : adsLeft <= 0
                ? 'Daily Limit Reached'
                : 'Watch Ad'}
            </span>
          </button>
        )}

        <p className="text-xs sm:text-sm font-semibold text-[#5d4388] dark:text-violet-200/80 tabular-nums">
          Ads remaining today: {adsLeft} / {maxAdsPerDay}
        </p>
      </div>
    </div>
  );
}
