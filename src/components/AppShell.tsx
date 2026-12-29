import React from 'react';
import {
  ArrowLeft,
  Bell,
  ClipboardList,
  Gamepad2,
  Gift,
  Home,
  Settings,
  ShoppingBag,
  Trophy,
  User,
  Users,
  Video,
  Wallet,
  X,
} from 'lucide-react';
import type { NotificationItem, PageId, ToastMessage } from '../types';
import { CoinIcon, PrimeLinkLogo, SafeImg } from './Icons';
import { formatCoins } from '../utils/rewardsLogic';
import { APP_ASSETS } from '../utils/assets';

interface AppShellProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  coins: number;
  userName: string;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  toast: ToastMessage | null;
  onDismissToast: () => void;
  children: React.ReactNode;
  demoDisclaimer: string;
  notifOpen: boolean;
  onSetNotifOpen: (open: boolean) => void;
}

const PAGE_TITLES: Record<PageId, string> = {
  home: 'PrimeLink',
  tasks: 'Daily Tasks',
  games: 'Games Box',
  spin: 'Lucky Spin',
  'lucky-box': 'Lucky Box Pool',
  crash: 'Aviator Crash',
  building: 'Tower Builder',
  chicken: 'Chicken Road',
  store: 'Coins Store',
  memory: 'Memory Game',
  puzzle: 'Puzzle Game',
  quiz: 'Photo Quiz',
  ads: 'View Ads',
  refer: 'Refer & Earn',
  wallet: 'My Wallet',
  transactions: 'Transaction History',
  profile: 'Profile',
  leaderboard: 'Leaderboard',
  'daily-bonus': 'Daily Bonus',
  settings: 'Settings',
  support: 'Help & Support',
  privacy: 'Privacy Policy',
  terms: 'Terms & Conditions',
  about: 'About App',
};

const BACK_TARGET: Partial<Record<PageId, PageId>> = {
  spin: 'tasks',
  'lucky-box': 'games',
  crash: 'games',
  building: 'games',
  chicken: 'games',
  store: 'home',
  memory: 'games',
  puzzle: 'games',
  quiz: 'games',
  ads: 'home',
  refer: 'home',
  wallet: 'home',
  transactions: 'profile',
  leaderboard: 'profile',
  'daily-bonus': 'home',
  settings: 'profile',
  support: 'profile',
  privacy: 'settings',
  terms: 'settings',
  about: 'profile',
};

const DESKTOP_NAV: { id: PageId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'tasks', label: 'Daily Tasks', icon: ClipboardList },
  { id: 'games', label: 'Games Box', icon: Gamepad2 },
  { id: 'store', label: 'Coins Store', icon: ShoppingBag },
  { id: 'daily-bonus', label: 'Daily Bonus', icon: Gift },
  { id: 'ads', label: 'View Ads', icon: Video },
  { id: 'refer', label: 'Refer & Earn', icon: Users },
  { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  { id: 'wallet', label: 'My Wallet', icon: Wallet },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const MOBILE_TABS: { id: PageId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'tasks', label: 'Tasks', icon: ClipboardList },
  { id: 'games', label: 'Games', icon: Gamepad2 },
  { id: 'store', label: 'Store', icon: ShoppingBag },
  { id: 'profile', label: 'Profile', icon: User },
];

function isNavActive(tabId: PageId, currentPage: PageId): boolean {
  if (tabId === currentPage) return true;
  if (tabId === 'tasks' && currentPage === 'spin') return true;
  if (tabId === 'games' && ['lucky-box', 'crash', 'building', 'chicken', 'memory', 'puzzle', 'quiz'].includes(currentPage)) return true;
  if (tabId === 'profile' && ['wallet', 'transactions', 'leaderboard', 'daily-bonus', 'ads', 'refer', 'settings', 'support', 'privacy', 'terms', 'about'].includes(currentPage)) return true;
  return false;
}

export function AppShell({
  currentPage,
  onNavigate,
  coins,
  userName,
  notifications,
  onMarkAllRead,
  toast,
  onDismissToast,
  children,
  demoDisclaimer,
  notifOpen,
  onSetNotifOpen,
}: AppShellProps) {
  const setNotifOpen = onSetNotifOpen;
  const unreadCount = notifications.filter((n) => !n.read).length;
  const backTarget = BACK_TARGET[currentPage];
  const isHome = currentPage === 'home';

  return (
    <div className="min-h-screen app-canvas text-[#1f103d] dark:text-white transition-colors duration-200 flex">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-white/90 dark:bg-[#160833]/95 border-r border-violet-200/70 dark:border-white/10 px-4 py-6 z-30">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-3 px-2 mb-7 text-left cursor-pointer group"
        >
          <PrimeLinkLogo className="w-10 h-10 shrink-0 transition-transform group-hover:scale-105" />
          <span className="font-display text-2xl font-extrabold tracking-tight text-[#250e4d] dark:text-white whitespace-nowrap">
            Prime<span className="text-[#f59e0b] dark:text-[#ffcf35]">Link</span>
          </span>
        </button>

        <nav className="flex-1 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {DESKTOP_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              currentPage === item.id ||
              (item.id === 'tasks' && currentPage === 'spin') ||
              (item.id === 'games' && ['lucky-box', 'crash', 'building', 'chicken', 'memory', 'puzzle', 'quiz'].includes(currentPage));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors min-h-[44px] cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-violet-600 text-white shadow-md shadow-violet-600/25'
                    : 'text-[#4c3473] dark:text-violet-100/80 hover:bg-violet-100 dark:hover:bg-white/10'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-4 pt-4 border-t border-violet-200/70 dark:border-white/10">
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-violet-100 dark:hover:bg-white/10 transition-colors text-left cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-[#ffcf35]/80 shrink-0 bg-[#93c5fd] shadow-sm">
              <SafeImg src={APP_ASSETS.userAvatar} alt={userName} className="w-full h-full object-cover object-top scale-[1.22]" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold truncate text-[#211042] dark:text-white">{userName}</div>
              <div className="text-xs text-violet-700 dark:text-violet-300 truncate">Premium Member</div>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar (Desktop all pages; Mobile non-home pages or compact home header) */}
        <header
          className={`sticky top-0 z-30 h-14 lg:h-16 px-4 lg:px-8 flex items-center justify-between gap-4 backdrop-blur-md border-b border-violet-200/70 dark:border-white/10 bg-white/85 dark:bg-[#19093b]/85 ${
            isHome ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            {backTarget ? (
              <button
                type="button"
                onClick={() => onNavigate(backTarget)}
                aria-label="Go back"
                className="w-10 h-10 -ml-2 rounded-xl flex items-center justify-center text-[#240f4a] dark:text-white hover:bg-violet-100 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : null}
            <h1 className="font-display text-lg lg:text-xl font-bold truncate text-[#211042] dark:text-white">
              {PAGE_TITLES[currentPage]}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Live coin counter button */}
            <button
              type="button"
              onClick={() => onNavigate('wallet')}
              aria-label={`Wallet balance ${formatCoins(coins)} coins`}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-100 dark:bg-white/12 border border-violet-200 dark:border-white/15 hover:bg-violet-200/80 dark:hover:bg-white/20 transition-colors cursor-pointer min-h-[40px]"
            >
              <CoinIcon className="w-5 h-5 shrink-0" />
              <span className="text-sm font-bold tabular-nums text-[#26104a] dark:text-white whitespace-nowrap">
                {formatCoins(coins)}
              </span>
            </button>

            {currentPage === 'profile' ? (
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                aria-label="Open Settings"
                className="w-10 h-10 rounded-xl flex items-center justify-center text-[#240f4a] dark:text-white hover:bg-violet-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Settings className="w-5 h-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setNotifOpen(true)}
                aria-label={`Notifications (${unreadCount} unread)`}
                className="relative w-10 h-10 rounded-xl flex items-center justify-center text-[#240f4a] dark:text-white hover:bg-violet-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 ? (
                  <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#ff4769] text-[10px] font-bold text-white flex items-center justify-center">
                    {unreadCount}
                  </span>
                ) : null}
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 lg:px-8 pt-4 lg:pt-6 pb-24 lg:pb-10">
          {children}
          <footer className="mt-10 text-center text-xs text-[#69528f] dark:text-violet-200/60 pb-2">
            {demoDisclaimer}
          </footer>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (64px height, <=15% of 844px mobile viewport) */}
      <nav
        aria-label="Bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-white/95 dark:bg-[#19093b]/95 backdrop-blur-md border-t border-violet-200/80 dark:border-white/10 grid grid-cols-5 items-center"
      >
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = isNavActive(tab.id, currentPage);
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center h-full min-h-[44px] transition-colors cursor-pointer ${
                active
                  ? 'text-[#6c22e3] dark:text-[#ffcf35]'
                  : 'text-[#6d598a] dark:text-violet-200/70'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-semibold mt-0.5 leading-none whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Notifications Drawer / Modal */}
      {notifOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Notifications"
          onClick={() => setNotifOpen(false)}
        >
          <div
            className="w-full sm:max-w-md bg-white dark:bg-[#1f0d47] text-[#1e1038] dark:text-white rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl border border-violet-200 dark:border-white/15 animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold">Notifications</h2>
              <div className="flex items-center gap-2">
                {unreadCount > 0 ? (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="text-xs font-semibold text-violet-700 dark:text-amber-300 hover:underline px-2 py-1 cursor-pointer"
                  >
                    Mark all read
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  aria-label="Close notifications"
                  className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-violet-100 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {notifications.length === 0 ? (
                <p className="text-sm text-center py-6 text-[#69528f] dark:text-violet-200/70">
                  No notifications yet.
                </p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-3.5 rounded-2xl border ${
                      n.read
                        ? 'bg-violet-50/70 dark:bg-white/5 border-violet-100 dark:border-white/10'
                        : 'bg-violet-100/80 dark:bg-violet-500/20 border-violet-300 dark:border-violet-400/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold">{n.title}</h3>
                      <span className="text-[11px] text-[#6d598a] dark:text-violet-200/70 whitespace-nowrap">
                        {n.timeAgo}
                      </span>
                    </div>
                    <p className="text-xs mt-1 text-[#4f3973] dark:text-violet-100/80">{n.body}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* Floating Toast Notification */}
      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-16 lg:top-20 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-sm animate-pop-in"
        >
          <div
            className={`flex items-center justify-between gap-3 px-4 py-3 rounded-2xl shadow-xl border text-sm font-semibold ${
              toast.tone === 'success'
                ? 'bg-[#1f0d47] text-amber-200 border-amber-400/50'
                : toast.tone === 'warning'
                ? 'bg-[#3d0e28] text-rose-100 border-rose-400/50'
                : 'bg-white dark:bg-[#28125c] text-[#211042] dark:text-white border-violet-300 dark:border-white/20'
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={onDismissToast}
              aria-label="Dismiss notification"
              className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-white/15 shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
