import React from 'react';
import {
  ChevronRight,
  HelpCircle,
  History,
  Info,
  Settings,
  Trophy,
  Wallet,
} from 'lucide-react';
import type { PageId } from '../../types';
import { SafeImg } from '../Icons';
import { APP_ASSETS } from '../../utils/assets';
import { formatCoins } from '../../utils/rewardsLogic';

interface ProfileViewProps {
  userName: string;
  userId: string;
  coins: number;
  tasksCompletedCount: number;
  gamesPlayedCount: number;
  onNavigate: (page: PageId) => void;
}

const MENU_ITEMS: {
  id: PageId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'wallet', label: 'My Wallet', icon: Wallet },
  { id: 'transactions', label: 'Transaction History', icon: History },
  { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'support', label: 'Help & Support', icon: HelpCircle },
  { id: 'about', label: 'About App', icon: Info },
];

export function ProfileView({
  userName,
  userId,
  coins,
  tasksCompletedCount,
  gamesPlayedCount,
  onNavigate,
}: ProfileViewProps) {
  return (
    <div className="max-w-xl mx-auto space-y-5">
      {/* User Identity Header */}
      <section className="rounded-3xl bg-gradient-to-br from-[#351178] via-[#260b5c] to-[#1a073f] text-white p-6 shadow-2xl border border-white/15">
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-full overflow-hidden border-[3px] border-[#ffcf35] shadow-lg shrink-0 bg-[#93c5fd]">
            <SafeImg src={APP_ASSETS.userAvatar} alt={userName} className="w-full h-full object-cover object-top scale-[1.22]" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-extrabold truncate">{userName}</h2>
            <p className="text-sm text-violet-200 tabular-nums mt-0.5">ID: {userId}</p>
            <p className="text-xs font-bold text-[#ffcf35] mt-1">Premium Member</p>
          </div>
        </div>

        {/* 3-Column Stat Bar */}
        <div className="grid grid-cols-3 gap-2 mt-6 pt-5 border-t border-white/15 text-center">
          <div>
            <div className="font-display text-xl sm:text-2xl font-extrabold tabular-nums">
              {formatCoins(coins)}
            </div>
            <div className="text-xs text-violet-200 mt-0.5">Balance</div>
          </div>
          <div className="border-x border-white/15">
            <div className="font-display text-xl sm:text-2xl font-extrabold tabular-nums">
              {tasksCompletedCount}
            </div>
            <div className="text-xs text-violet-200 mt-0.5">Tasks</div>
          </div>
          <div>
            <div className="font-display text-xl sm:text-2xl font-extrabold tabular-nums">
              {gamesPlayedCount}
            </div>
            <div className="text-xs text-violet-200 mt-0.5">Games</div>
          </div>
        </div>
      </section>

      {/* Crisp white navigation list matching attached mockup */}
      <div className="bg-white rounded-3xl shadow-xl overflow-hidden divide-y divide-violet-100 text-[#1f103d]">
        {MENU_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className="w-full flex items-center justify-between gap-3 px-5 py-4 hover:bg-violet-50 transition-colors text-left cursor-pointer min-h-[58px]"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <span className="font-display text-base font-bold">{item.label}</span>
              </div>
              <ChevronRight className="w-5 h-5 text-[#755b9e] shrink-0" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
