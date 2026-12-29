import React, { useState } from 'react';
import type { PageId } from '../../types';
import {
  MemoryCardsArt,
  PuzzleBoardArt,
  SafeImg,
} from '../Icons';
import { APP_ASSETS } from '../../utils/assets';

interface GamesViewProps {
  onNavigate: (page: PageId) => void;
}

type GameFilter = 'all' | 'betting' | 'arcade' | 'puzzle' | 'quiz';

interface GameCardData {
  id: PageId;
  title: string;
  subtitle: string;
  badge?: string;
  category: Exclude<GameFilter, 'all'>[];
  gradient: string;
  renderArt: () => React.ReactNode;
}

const GAMES: GameCardData[] = [
  {
    id: 'crash',
    title: 'Aviator Crash',
    subtitle: 'Slow climb · Live odds',
    badge: 'Hot',
    category: ['betting', 'arcade'],
    gradient: 'from-[#1a145c] via-[#341682] to-[#7c1d6f]',
    renderArt: () => (
      <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden shadow-2xl border border-amber-300/40 relative">
        <SafeImg
          src={APP_ASSETS.crashAviatorBg}
          alt="Aviator Crash sky backdrop"
          className="w-full h-full object-cover"
        />
        <svg
          viewBox="0 0 64 40"
          className="w-16 h-10 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-12 drop-shadow-lg"
          fill="none"
          aria-hidden="true"
        >
          <path d="M6 22L18 14H42C50 14 56 18 58 22C56 26 50 28 42 28H18L6 22Z" fill="#E50539" stroke="#FFFFFF" strokeWidth="1.5" />
          <path d="M12 22L4 12L15 15L18 22Z" fill="#B8042E" />
          <path d="M26 24L20 35L32 35L38 24Z" fill="#FB7185" />
          <path d="M30 14C34 9 42 9 45 14H30Z" fill="#BAE6FD" />
          <path d="M12 22H52" stroke="#FFCF35" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </div>
    ),
  },
  {
    id: 'building',
    title: 'Tower Builder',
    subtitle: 'Swing & stack crane floors',
    badge: 'New',
    category: ['betting', 'arcade'],
    gradient: 'from-[#0d3b66] via-[#1b5e91] to-[#1a1842]',
    renderArt: () => (
      <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden shadow-2xl border border-amber-300/45 bg-sky-500">
        <SafeImg
          src={APP_ASSETS.towerBuilderIcon}
          alt="Tower Builder crane block game"
          className="w-full h-full object-cover scale-[1.24]"
        />
      </div>
    ),
  },
  {
    id: 'chicken',
    title: 'Chicken Road',
    subtitle: 'Dodge manhole flames',
    badge: 'Hot',
    category: ['betting', 'arcade'],
    gradient: 'from-[#182230] via-[#1e3545] to-[#3f1812]',
    renderArt: () => (
      <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden shadow-2xl border border-emerald-400/45 bg-slate-900">
        <SafeImg
          src={APP_ASSETS.chickenRoadIcon}
          alt="Chicken Road manhole fire game"
          className="w-full h-full object-cover scale-[1.24]"
        />
      </div>
    ),
  },
  {
    id: 'lucky-box',
    title: 'Lucky Box Pool',
    subtitle: '10-player timed betting',
    badge: 'Pool',
    category: ['betting'],
    gradient: 'from-[#4d0f5f] via-[#731371] to-[#2e0b4e]',
    renderArt: () => (
      <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden shadow-2xl border border-amber-300/35">
        <SafeImg
          src={APP_ASSETS.luckyTreasureBox}
          alt="Lucky Box Pool"
          className="w-full h-full object-cover"
        />
      </div>
    ),
  },
  {
    id: 'quiz',
    title: 'Photo Quiz',
    subtitle: 'Guess images & win coins',
    category: ['quiz'],
    gradient: 'from-[#163a70] via-[#2c1f7d] to-[#5d1a9c]',
    renderArt: () => (
      <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden shadow-2xl border border-amber-300/40 relative">
        <SafeImg
          src={APP_ASSETS.quizEiffel}
          alt="Photo Quiz featuring Eiffel Tower"
          className="w-full h-full object-cover"
        />
        <span className="absolute bottom-1.5 right-1.5 w-7 h-7 rounded-full bg-[#ff4769] border-2 border-white text-white font-display font-extrabold text-sm flex items-center justify-center shadow">
          ?
        </span>
      </div>
    ),
  },
  {
    id: 'memory',
    title: 'Memory Game',
    subtitle: '3D flip pairs & streaks',
    category: ['puzzle'],
    gradient: 'from-[#1d2e78] via-[#34268a] to-[#1a1452]',
    renderArt: () => <MemoryCardsArt className="w-24 h-24 sm:w-28 sm:h-28 drop-shadow-xl" />,
  },
  {
    id: 'puzzle',
    title: 'Puzzle Game',
    subtitle: 'Picture & number boards',
    category: ['puzzle'],
    gradient: 'from-[#2f136b] via-[#531a99] to-[#1f0a47]',
    renderArt: () => <PuzzleBoardArt className="w-24 h-24 sm:w-28 sm:h-28 drop-shadow-xl" />,
  },
];

const FILTERS: { id: GameFilter; label: string }[] = [
  { id: 'all', label: 'All Games' },
  { id: 'betting', label: 'Betting' },
  { id: 'arcade', label: 'Arcade' },
  { id: 'puzzle', label: 'Puzzle' },
  { id: 'quiz', label: 'Quiz' },
];

export function GamesView({ onNavigate }: GamesViewProps) {
  const [filter, setFilter] = useState<GameFilter>('all');
  const visible =
    filter === 'all' ? GAMES : GAMES.filter((g) => g.category.includes(filter));

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative rounded-3xl overflow-hidden bg-[#1e0744] bg-gradient-to-r from-[#240954] via-[#2c0d63] to-[#170533] text-white shadow-2xl border border-white/15">
        <div className="grid grid-cols-1 sm:grid-cols-12 items-center">
          <div className="sm:col-span-6 p-6 sm:p-8 relative z-10">
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-tight">
              Play Games
              <br />
              <span className="text-[#ffcf35]">&amp; Win Big Coins</span>
            </h2>
            <p className="mt-2 text-sm text-violet-100">
              Try new <strong>Tower Builder</strong>, <strong>Chicken Road</strong>, or the timed 10-player <strong>Lucky Box Pool</strong>!
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('crash')}
                className="btn-gold px-5 py-3 rounded-2xl font-display font-bold text-sm cursor-pointer min-h-[46px]"
              >
                Play Aviator
              </button>
              <button
                type="button"
                onClick={() => onNavigate('chicken')}
                className="px-5 py-3 rounded-2xl bg-emerald-500/25 hover:bg-emerald-500/40 border border-emerald-400/45 font-display font-bold text-sm cursor-pointer min-h-[46px]"
              >
                Chicken Road
              </button>
            </div>
          </div>
          <div className="sm:col-span-6 h-48 sm:h-64 relative">
            <SafeImg
              src={APP_ASSETS.gamepadBanner}
              alt="Purple game controller with golden crown"
              className="w-full h-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="hidden sm:block absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#280b5c] to-transparent"
            />
          </div>
        </div>
      </section>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filter games">
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(f.id)}
              className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap shrink-0 min-h-[42px] transition-colors cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-[#8c32ff] to-[#6520e3] text-white shadow-lg shadow-violet-600/30'
                  : 'bg-white/80 dark:bg-white/10 text-[#381d66] dark:text-violet-100 hover:bg-white dark:hover:bg-white/20'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Games Grid (Spin Wheel moved to Daily Tasks) */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {visible.map((game) => (
          <button
            key={game.id}
            type="button"
            onClick={() => onNavigate(game.id)}
            className={`group rounded-3xl p-5 bg-gradient-to-br ${game.gradient} text-white border border-white/15 shadow-xl flex flex-col items-center text-center hover:-translate-y-1 transition-all cursor-pointer min-h-[225px] justify-between relative`}
          >
            {game.badge ? (
              <span className="self-end -mt-1 -mr-1 text-[10px] font-extrabold tracking-wide uppercase px-2.5 py-0.5 rounded-full bg-[#ffcf35] text-[#261047]">
                {game.badge}
              </span>
            ) : (
              <span className="h-4" aria-hidden="true" />
            )}
            <div className="my-1 transition-transform duration-200 group-hover:scale-105">
              {game.renderArt()}
            </div>
            <div>
              <h3 className="font-display text-lg font-bold leading-snug">
                {game.title}
              </h3>
              <p className="text-xs text-violet-100/85 mt-0.5">{game.subtitle}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
