import React, { useState } from 'react';
import type { LeaderboardPeriod } from '../../types';
import { LEADERBOARD_DATA } from '../../data/seedData';
import { buildSortedLeaderboard, formatCoins } from '../../utils/rewardsLogic';
import { CoinIcon, CrownSvg, SafeImg } from '../Icons';
import { APP_ASSETS } from '../../utils/assets';

interface LeaderboardViewProps {
  userName: string;
  userCoins: number;
}

const PERIODS: { id: LeaderboardPeriod; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
];

export function LeaderboardView({ userName, userCoins }: LeaderboardViewProps) {
  const [period, setPeriod] = useState<LeaderboardPeriod>('today');
  const offset = period === 'today' ? 4550 : period === 'week' ? 12400 : 38000;
  const entries = buildSortedLeaderboard(LEADERBOARD_DATA[period], userName, userCoins, offset);
  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);

  const podiumOrder = [top3[1], top3[0], top3[2]]; // #2, #1, #3

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Segmented Period Tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-white/80 dark:bg-white/10 border border-violet-200 dark:border-white/15">
        {PERIODS.map((p) => {
          const active = period === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`py-2.5 rounded-xl text-xs sm:text-sm font-bold min-h-[42px] transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-gradient-to-r from-[#8c32ff] to-[#6520e3] text-white shadow-md'
                  : 'text-[#3c2266] dark:text-violet-100 hover:bg-violet-100 dark:hover:bg-white/10'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {/* Top 3 Podium matching attached mockup */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4 items-end pt-6">
        {podiumOrder.map((entry, idx) => {
          if (!entry) return null;
          const rank = idx === 1 ? 1 : idx === 0 ? 2 : 3;
          const isFirst = rank === 1;
          const tone = rank === 1 ? 'gold' : rank === 2 ? 'silver' : 'bronze';
          const cardBg =
            rank === 1
              ? 'bg-gradient-to-b from-[#ffe26a] via-[#fbbf24] to-[#d97706] text-[#28104a] h-48 sm:h-52'
              : rank === 2
              ? 'bg-gradient-to-b from-[#cbd5e1] to-[#64748b] text-[#0f172a] h-40 sm:h-44'
              : 'bg-gradient-to-b from-[#fdba74] to-[#c2410c] text-[#2e1005] h-36 sm:h-40';

          return (
            <div key={entry.id} className="flex flex-col items-center">
              <CrownSvg className={`${isFirst ? 'w-11 h-8' : 'w-9 h-7'} -mb-1.5 z-10`} tone={tone} />
              <div
                className={`w-full rounded-t-3xl rounded-b-2xl p-3 flex flex-col items-center justify-between shadow-xl border border-white/40 ${cardBg}`}
              >
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full overflow-hidden border-2 border-white shadow-md bg-white/30 flex items-center justify-center font-display font-extrabold text-sm">
                  {entry.isCurrentUser ? (
                    <SafeImg src={APP_ASSETS.userAvatar} alt={entry.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className={`w-full h-full bg-gradient-to-br ${entry.avatarTone} text-white flex items-center justify-center`}>
                      {entry.initials}
                    </div>
                  )}
                </div>
                <div className="font-display text-2xl font-extrabold leading-none">{rank}</div>
                <div className="text-center w-full">
                  <div className="text-xs sm:text-sm font-extrabold truncate">{entry.name}</div>
                  <div className="text-[11px] sm:text-xs font-bold tabular-nums opacity-90">
                    {formatCoins(entry.coins)}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Ranks #4+ */}
      <div className="bg-white dark:bg-[#1f0d47] rounded-3xl p-3 sm:p-4 border border-violet-200 dark:border-white/10 divide-y divide-violet-100 dark:divide-white/10 shadow-lg">
        {rest.map((entry, idx) => {
          const rank = idx + 4;
          return (
            <div
              key={entry.id}
              className={`flex items-center justify-between gap-3 px-3 py-3 rounded-2xl ${
                entry.isCurrentUser
                  ? 'bg-amber-400/20 border border-amber-400/50 my-1'
                  : ''
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-6 text-center font-display text-base font-extrabold tabular-nums text-[#593e86] dark:text-violet-200">
                  {rank}
                </span>
                <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 border border-violet-200 dark:border-white/20">
                  {entry.isCurrentUser ? (
                    <SafeImg src={APP_ASSETS.userAvatar} alt={entry.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className={`w-full h-full bg-gradient-to-br ${entry.avatarTone} text-white text-xs font-extrabold flex items-center justify-center`}>
                      {entry.initials}
                    </div>
                  )}
                </div>
                <span className="text-sm sm:text-base font-bold truncate text-[#211042] dark:text-white">
                  {entry.name}
                  {entry.isCurrentUser ? ' (You)' : ''}
                </span>
              </div>
              <div className="flex items-center gap-1.5 font-display text-sm sm:text-base font-extrabold tabular-nums text-[#211042] dark:text-[#ffcf35] shrink-0">
                <CoinIcon className="w-4 h-4" />
                <span>{formatCoins(entry.coins)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
