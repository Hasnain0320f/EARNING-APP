import React from 'react';
import { Calendar, Check, Clock, Video } from 'lucide-react';
import { CoinIcon, SafeImg } from '../Icons';
import { APP_ASSETS } from '../../utils/assets';
import { getDailyBonusReward } from '../../utils/rewardsLogic';

interface DailyBonusViewProps {
  available: boolean;
  countdown: string;
  streak: number;
  onClaim: () => void;
  onOpenAds: () => void;
}

export function DailyBonusView({
  available,
  countdown,
  streak,
  onClaim,
  onOpenAds,
}: DailyBonusViewProps) {
  const nextReward = getDailyBonusReward(streak);

  return (
    <div className="max-w-xl mx-auto flex flex-col items-center text-center space-y-6 py-2">
      <div className="relative w-52 h-52 sm:w-60 sm:h-60">
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-fuchsia-500/30 blur-3xl"
        />
        <div className={`relative w-full h-full rounded-3xl overflow-hidden shadow-2xl border-2 border-amber-300/60 ${available ? 'animate-float-slow' : 'opacity-90'}`}>
          <SafeImg
            src={APP_ASSETS.dailyBonusGift}
            alt="Daily bonus gift box"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#211042] dark:text-white">
          Claim Your Daily Bonus
        </h2>
        <p className="mt-1.5 text-lg font-display font-bold text-amber-600 dark:text-[#ffcf35] tabular-nums">
          Get {nextReward} Coins Free!
        </p>
        <p className="mt-1 text-xs text-[#69528f] dark:text-violet-200/80">
          Current streak: {streak} {streak === 1 ? 'day' : 'days'} in a row
        </p>
      </div>

      {/* 7-Day Streak Strip */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2 w-full">
        {Array.from({ length: 7 }).map((_, idx) => {
          const dayNum = idx + 1;
          const completed = idx < streak % 7;
          const isToday = idx === streak % 7;
          const reward = 100 + idx * 15;
          return (
            <div
              key={dayNum}
              className={`rounded-2xl py-2.5 px-1 flex flex-col items-center justify-center border text-center ${
                completed
                  ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-700 dark:text-emerald-200'
                  : isToday
                  ? 'bg-gradient-to-b from-amber-300/40 to-violet-600/30 border-[#ffcf35] text-[#240e4a] dark:text-white'
                  : 'bg-white dark:bg-white/5 border-violet-200 dark:border-white/10 text-[#6c5294] dark:text-violet-200/70'
              }`}
            >
              <span className="text-[10px] font-bold">D{dayNum}</span>
              <div className="my-1">
                {completed ? (
                  <Check className="w-4 h-4 mx-auto text-emerald-500" />
                ) : (
                  <CoinIcon className="w-5 h-5 mx-auto" />
                )}
              </div>
              <span className="text-[10px] font-bold tabular-nums">{reward}</span>
            </div>
          );
        })}
      </div>

      {/* Claim Action */}
      <div className="w-full space-y-3">
        <button
          type="button"
          disabled={!available}
          onClick={onClaim}
          className={`w-full py-4 rounded-2xl font-display font-extrabold text-lg min-h-[54px] flex items-center justify-center gap-2 transition-transform ${
            available
              ? 'btn-gold cursor-pointer'
              : 'bg-violet-200 text-violet-500 dark:bg-white/10 dark:text-violet-200/60 cursor-not-allowed'
          }`}
        >
          <Calendar className="w-5 h-5" />
          <span>{available ? 'Claim Now' : 'Bonus Claimed'}</span>
        </button>

        <div className="flex items-center justify-center gap-2 text-sm font-semibold text-[#5a4185] dark:text-violet-200 tabular-nums">
          <Clock className="w-4 h-4" />
          <span>
            {available ? 'Ready to claim right now' : `Next Bonus in: ${countdown}`}
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenAds}
          className="btn-violet w-full py-3 rounded-2xl font-display font-bold text-sm min-h-[46px] flex items-center justify-center gap-2 cursor-pointer"
        >
          <Video className="w-4 h-4" />
          <span>Earn Extra Coins with Demo Ads</span>
        </button>
      </div>
    </div>
  );
}
