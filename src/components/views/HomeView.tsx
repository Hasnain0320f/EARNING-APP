import React from 'react';
import {
  ArrowDownLeft,
  Bell,
  ChevronRight,
  ClipboardList,
  Gamepad2,
  Gift,
  ShoppingBag,
  Sparkles,
  Users,
} from 'lucide-react';
import type { LanguageCode, PageId, TaskItem } from '../../types';
import {
  CoinIcon,
  MemoryCardsArt,
  PuzzleBoardArt,
  SafeImg,
  TaskIconBadge,
} from '../Icons';
import { APP_ASSETS } from '../../utils/assets';
import { formatCoins } from '../../utils/rewardsLogic';
import { UI_STRINGS } from '../../data/seedData';

interface HomeViewProps {
  coins: number;
  userName: string;
  language: LanguageCode;
  unreadCount: number;
  bonusAvailable: boolean;
  bonusCountdown: string;
  tasks: TaskItem[];
  completedTaskIds: string[];
  spinsRemaining: number;
  onNavigate: (page: PageId) => void;
  onClaimBonus: () => void;
  onStartTask: (task: TaskItem) => void;
  onOpenNotifications: () => void;
}

export function HomeView({
  coins,
  userName,
  language,
  unreadCount,
  bonusAvailable,
  bonusCountdown,
  tasks,
  completedTaskIds,
  spinsRemaining,
  onNavigate,
  onClaimBonus,
  onStartTask,
  onOpenNotifications,
}: HomeViewProps) {
  const t = UI_STRINGS[language];
  const featuredTasks = tasks.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Mobile Hero Greeting */}
      <div className="flex lg:hidden items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="flex items-center gap-3 text-left cursor-pointer min-w-0"
        >
          <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#ffcf35]/90 shrink-0 shadow-md bg-[#93c5fd]">
            <SafeImg src={APP_ASSETS.userAvatar} alt={userName} className="w-full h-full object-cover object-top scale-[1.22]" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#6c5296] dark:text-violet-200/80">
              {t.welcomeBack}
            </div>
            <div className="font-display text-lg font-bold leading-tight truncate text-[#211042] dark:text-white">
              {userName}
            </div>
            <div className="text-[11px] font-bold text-amber-600 dark:text-amber-300">
              VIP Arcade Member
            </div>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('store')}
            aria-label="Open Coins Store"
            className="w-10 h-10 rounded-2xl bg-amber-400/20 border border-amber-400/50 flex items-center justify-center text-amber-600 dark:text-[#ffcf35] cursor-pointer"
          >
            <ShoppingBag className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={`Notifications (${unreadCount} unread)`}
            className="relative w-10 h-10 rounded-2xl bg-white dark:bg-white/10 border border-violet-200 dark:border-white/15 flex items-center justify-center text-[#28104a] dark:text-white cursor-pointer"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 ? (
              <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#ff4769] text-[10px] font-bold text-white flex items-center justify-center">
                {unreadCount}
              </span>
            ) : null}
          </button>
        </div>
      </div>

      {/* Top Row: Royal Wallet Hero + Daily Bonus & Lucky Spin Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <section
          aria-label="Your coin balance"
          className="lg:col-span-7 relative overflow-hidden bg-gradient-to-br from-[#6d24eb] via-[#4c15b3] to-[#270a63] rounded-3xl p-5 sm:p-6 text-white shadow-2xl border border-white/20 flex flex-col justify-between"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-12 w-48 h-48 rounded-full bg-[#ffcf35]/20 blur-3xl"
          />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs sm:text-sm font-semibold text-violet-100/90">
                {t.yourBalance}
              </p>
              <div className="mt-1.5 flex items-center gap-3">
                <CoinIcon className="w-10 h-10 shrink-0" />
                <span
                  data-testid="home-coin-balance"
                  className="font-display text-4xl sm:text-5xl font-black tracking-tight tabular-nums"
                >
                  {formatCoins(coins)}
                </span>
              </div>
              <p className="mt-1 text-xs text-violet-200/85">
                Demo coins · Instant store deposits &amp; rewards
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('store')}
                className="px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 font-display font-bold text-sm flex items-center gap-1.5 cursor-pointer min-h-[44px] whitespace-nowrap transition-colors"
              >
                <ArrowDownLeft className="w-4 h-4 text-[#86efac]" />
                <span>Deposit</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('wallet')}
                className="btn-gold px-5 py-2.5 rounded-2xl font-display font-bold text-sm flex items-center gap-1.5 cursor-pointer min-h-[44px] whitespace-nowrap transition-transform"
              >
                <span>{t.withdraw}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Upgraded Quick Access Row */}
          <div className="relative z-10 mt-6 pt-5 border-t border-white/15 grid grid-cols-4 gap-2.5">
            {[
              { id: 'tasks' as PageId, label: 'Tasks', icon: ClipboardList, tone: 'from-sky-400 to-blue-600' },
              { id: 'games' as PageId, label: 'Games', icon: Gamepad2, tone: 'from-amber-400 to-orange-500' },
              { id: 'store' as PageId, label: 'Store', icon: ShoppingBag, tone: 'from-pink-500 to-rose-600' },
              { id: 'refer' as PageId, label: 'Refer', icon: Users, tone: 'from-emerald-400 to-teal-600' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className="group flex flex-col items-center gap-1.5 py-2 px-1 rounded-2xl hover:bg-white/10 transition-colors cursor-pointer min-h-[44px]"
                >
                  <div
                    className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${item.tone} flex items-center justify-center text-white shadow-lg transition-transform group-hover:-translate-y-0.5`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-bold text-white whitespace-nowrap">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Stacked Right Promo Column: Daily Bonus + Lucky Spin Task Callout */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <section
            aria-label="Daily bonus"
            className="flex-1 bg-bonus-banner rounded-3xl p-5 text-white shadow-xl flex items-center justify-between gap-4 overflow-hidden relative"
          >
            <div className="relative z-10 flex flex-col items-start justify-between h-full">
              <div>
                <h2 className="font-display text-2xl font-extrabold leading-tight">
                  {t.dailyBonus}
                </h2>
                <p className="mt-1 text-xs sm:text-sm font-semibold text-white/95">
                  {bonusAvailable ? 'Claim 100 Coins Free!' : `Next in ${bonusCountdown}`}
                </p>
              </div>
              <button
                type="button"
                onClick={bonusAvailable ? onClaimBonus : () => onNavigate('daily-bonus')}
                className="mt-4 btn-gold px-5 py-2 rounded-xl font-display font-bold text-sm cursor-pointer min-h-[42px] whitespace-nowrap"
              >
                {bonusAvailable ? t.claimNow : 'View Streak'}
              </button>
            </div>
            <div className="w-24 h-24 rounded-2xl overflow-hidden shrink-0 shadow-2xl border border-white/25 animate-float-slow">
              <SafeImg
                src={APP_ASSETS.dailyBonusGift}
                alt="Daily bonus gift box"
                className="w-full h-full object-cover"
              />
            </div>
          </section>

          <button
            type="button"
            onClick={() => onNavigate('tasks')}
            className="rounded-3xl p-4 bg-white dark:bg-[#210f4d] border border-violet-200 dark:border-white/15 shadow-lg flex items-center justify-between gap-3 text-left hover:border-amber-400 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-fuchsia-500 to-violet-600 flex items-center justify-center text-white shrink-0">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-violet-700 dark:text-[#ffcf35]">
                  Daily Tasks · {spinsRemaining} spins
                </div>
                <div className="font-display text-base font-bold text-[#211042] dark:text-white truncate">
                  Lucky Spin moved to Tasks
                </div>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-violet-600 dark:text-amber-300 shrink-0" />
          </button>
        </div>
      </div>

      {/* Hot Betting Games Showcase */}
      <section aria-labelledby="hot-games-heading">
        <div className="flex items-center justify-between mb-3.5">
          <h2
            id="hot-games-heading"
            className="font-display text-lg sm:text-xl font-bold text-[#211042] dark:text-white"
          >
            Featured Games
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('games')}
            className="flex items-center gap-1 text-sm font-semibold text-violet-700 dark:text-amber-300 hover:underline cursor-pointer min-h-[40px]"
          >
            <span>All Games</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <button
            type="button"
            onClick={() => onNavigate('crash')}
            className="group bg-gradient-to-br from-[#17124f] via-[#2f104e] to-[#4e0b22] text-white rounded-3xl p-4 flex flex-col items-center text-center shadow-lg border border-white/15 hover:-translate-y-0.5 transition-transform cursor-pointer"
          >
            <div className="w-20 h-20 rounded-2xl overflow-hidden mb-2.5 border border-rose-400/45 shadow-md relative">
              <SafeImg src={APP_ASSETS.crashAviatorBg} alt="Aviator Crash" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
              <svg viewBox="0 0 64 40" className="w-12 h-8 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-12 drop-shadow" fill="none" aria-hidden="true">
                <path d="M6 22L18 14H42C50 14 56 18 58 22C56 26 50 28 42 28H18L6 22Z" fill="#E50539" stroke="#FFFFFF" strokeWidth="1.5" />
                <path d="M12 22H52" stroke="#FFCF35" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </div>
            <h3 className="font-display text-base font-bold">Aviator Crash</h3>
            <p className="text-xs text-rose-200 mt-0.5">Slow climb · Bet</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('building')}
            className="group bg-gradient-to-br from-[#0e3f6e] via-[#1b5a8e] to-[#1d1545] text-white rounded-3xl p-4 flex flex-col items-center text-center shadow-lg border border-sky-300/30 hover:-translate-y-0.5 transition-transform cursor-pointer"
          >
            <div className="w-20 h-20 rounded-2xl overflow-hidden mb-2.5 border border-amber-300/45 shadow-md bg-sky-500">
              <SafeImg src={APP_ASSETS.towerBuilderIcon} alt="Tower Builder" className="w-full h-full object-cover scale-[1.24] group-hover:scale-[1.3] transition-transform" />
            </div>
            <h3 className="font-display text-base font-bold">Tower Builder</h3>
            <p className="text-xs text-sky-200 mt-0.5">Crane stack · 1.1x+</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('chicken')}
            className="group bg-gradient-to-br from-[#192330] via-[#1f3646] to-[#421a12] text-white rounded-3xl p-4 flex flex-col items-center text-center shadow-lg border border-emerald-300/30 hover:-translate-y-0.5 transition-transform cursor-pointer"
          >
            <div className="w-20 h-20 rounded-2xl overflow-hidden mb-2.5 border border-emerald-300/45 shadow-md bg-slate-900">
              <SafeImg src={APP_ASSETS.chickenRoadIcon} alt="Chicken Road" className="w-full h-full object-cover scale-[1.24] group-hover:scale-[1.3] transition-transform" />
            </div>
            <h3 className="font-display text-base font-bold">Chicken Road</h3>
            <p className="text-xs text-amber-200 mt-0.5">Fire lanes &amp; Hardcore</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('lucky-box')}
            className="group bg-gradient-to-br from-[#3b0c4f] to-[#6a1568] text-white rounded-3xl p-4 flex flex-col items-center text-center shadow-lg border border-white/15 hover:-translate-y-0.5 transition-transform cursor-pointer"
          >
            <div className="w-20 h-20 rounded-2xl overflow-hidden mb-2.5 border border-amber-300/35 shadow-md">
              <SafeImg src={APP_ASSETS.luckyTreasureBox} alt="Lucky Box Pool" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
            </div>
            <h3 className="font-display text-base font-bold">Lucky Box Pool</h3>
            <p className="text-xs text-pink-200 mt-0.5">10-player timed bet</p>
          </button>
        </div>

        {/* Secondary Games & Store Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mt-3.5">
          <button
            type="button"
            onClick={() => onNavigate('memory')}
            className="bg-white dark:bg-[#22104d] border border-violet-200 dark:border-white/10 rounded-2xl p-4 flex items-center justify-between gap-3 text-left hover:border-violet-400 dark:hover:border-amber-300/50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <MemoryCardsArt className="w-11 h-11 shrink-0" />
              <div className="min-w-0">
                <h3 className="font-display text-sm font-bold text-[#211042] dark:text-white truncate">
                  Memory Game
                </h3>
                <p className="text-xs text-[#69528f] dark:text-violet-200/80 truncate">3D flip pairs</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-violet-600 dark:text-amber-300 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('puzzle')}
            className="bg-white dark:bg-[#22104d] border border-violet-200 dark:border-white/10 rounded-2xl p-4 flex items-center justify-between gap-3 text-left hover:border-violet-400 dark:hover:border-amber-300/50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <PuzzleBoardArt className="w-11 h-11 shrink-0" />
              <div className="min-w-0">
                <h3 className="font-display text-sm font-bold text-[#211042] dark:text-white truncate">
                  Picture Puzzle
                </h3>
                <p className="text-xs text-[#69528f] dark:text-violet-200/80 truncate">+200 Coins</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-violet-600 dark:text-amber-300 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('store')}
            className="bg-gradient-to-r from-[#ff7e29]/15 to-[#ec4899]/15 border border-amber-400/40 rounded-2xl p-4 flex items-center justify-between gap-3 text-left hover:border-amber-400 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-[#261047] shrink-0">
                <Gift className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-sm font-bold text-[#211042] dark:text-white truncate">
                  Coins Store
                </h3>
                <p className="text-xs text-amber-700 dark:text-amber-300 truncate">
                  Demo packs &amp; bonus
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0" />
          </button>
        </div>
      </section>

      {/* Popular Offers / Daily Tasks */}
      <section aria-labelledby="popular-offers-heading">
        <div className="flex items-center justify-between mb-3.5">
          <h2
            id="popular-offers-heading"
            className="font-display text-lg sm:text-xl font-bold text-[#211042] dark:text-white"
          >
            {t.popularOffers}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('tasks')}
            className="flex items-center gap-1 text-sm font-semibold text-violet-700 dark:text-amber-300 hover:underline cursor-pointer min-h-[40px]"
          >
            <span>{t.seeAll}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {featuredTasks.map((task) => {
            const done = completedTaskIds.includes(task.id);
            return (
              <div
                key={task.id}
                className="bg-white rounded-2xl p-4 shadow-md shadow-violet-950/10 flex items-center gap-3.5 text-[#1f103d]"
              >
                <TaskIconBadge iconKey={task.iconKey} />
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-bold truncate">{task.title}</h3>
                  <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-amber-600 tabular-nums">
                    <CoinIcon className="w-4 h-4 shrink-0" />
                    <span>+{task.reward} Coins</span>
                  </div>
                  <p className="text-[11px] text-[#6d598a] mt-0.5">
                    {task.subtitle} · {task.duration}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={done}
                  onClick={() => onStartTask(task)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold min-h-[40px] shrink-0 whitespace-nowrap transition-colors ${
                    done
                      ? 'bg-emerald-100 text-emerald-700 cursor-default'
                      : 'btn-violet cursor-pointer'
                  }`}
                >
                  {done ? 'Done' : task.ctaLabel}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
