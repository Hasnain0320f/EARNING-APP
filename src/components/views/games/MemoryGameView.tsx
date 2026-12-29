import React, { useEffect, useState } from 'react';
import {
  Clock,
  Crown,
  Flame,
  Gem,
  Heart,
  Moon,
  RotateCcw,
  Shield,
  Star,
  Zap,
} from 'lucide-react';
import { MEMORY_WIN_REWARD } from '../../../utils/rewardsLogic';
import { CoinIcon } from '../../Icons';
import { GameLoader } from '../../GameLoader';

interface MemoryGameViewProps {
  onWin: (reward: number, moves: number) => void;
}

interface CardItem {
  uid: number;
  pairId: string;
  label: string;
  color: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const ALL_PAIR_DEFS = [
  { pairId: 'crown', label: 'Crown', color: 'from-amber-400 to-orange-500', Icon: Crown },
  { pairId: 'gem', label: 'Gem', color: 'from-sky-400 to-blue-600', Icon: Gem },
  { pairId: 'star', label: 'Star', color: 'from-yellow-400 to-amber-500', Icon: Star },
  { pairId: 'heart', label: 'Heart', color: 'from-rose-400 to-pink-600', Icon: Heart },
  { pairId: 'flame', label: 'Flame', color: 'from-orange-400 to-red-500', Icon: Flame },
  { pairId: 'zap', label: 'Bolt', color: 'from-violet-400 to-purple-600', Icon: Zap },
  { pairId: 'moon', label: 'Moon', color: 'from-indigo-400 to-blue-700', Icon: Moon },
  { pairId: 'shield', label: 'Shield', color: 'from-emerald-400 to-teal-600', Icon: Shield },
];

function createDeck(pairCount: number): CardItem[] {
  const defs = ALL_PAIR_DEFS.slice(0, pairCount);
  const doubled: CardItem[] = [];
  let uid = 0;
  for (const def of defs) {
    doubled.push({ uid: uid++, ...def });
    doubled.push({ uid: uid++, ...def });
  }
  for (let i = doubled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled;
}

export function MemoryGameView({ onWin }: MemoryGameViewProps) {
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'easy' | 'pro'>('easy');
  const pairCount = mode === 'easy' ? 6 : 8;
  const rewardAmount = mode === 'easy' ? MEMORY_WIN_REWARD : MEMORY_WIN_REWARD + 100;

  const [deck, setDeck] = useState<CardItem[]>(() => createDeck(6));
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [combo, setCombo] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [locked, setLocked] = useState(false);
  const [won, setWon] = useState(false);

  useEffect(() => {
    if (won || (moves === 0 && flipped.length === 0)) return;
    const t = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [won, moves, flipped.length]);

  useEffect(() => {
    if (flipped.length !== 2) return;
    const [a, b] = flipped;
    const cardA = deck[a];
    const cardB = deck[b];
    if (!cardA || !cardB) return;

    setLocked(true);
    if (cardA.pairId === cardB.pairId) {
      window.setTimeout(() => {
        setCombo((c) => c + 1);
        setMatched((prev) => {
          const next = [...prev, cardA.pairId];
          if (next.length === pairCount && !won) {
            setWon(true);
            onWin(rewardAmount, moves);
          }
          return next;
        });
        setFlipped([]);
        setLocked(false);
      }, 300);
    } else {
      window.setTimeout(() => {
        setCombo(0);
        setFlipped([]);
        setLocked(false);
      }, 650);
    }
  }, [flipped, deck, moves, onWin, won, pairCount, rewardAmount]);

  const handleFlip = (index: number) => {
    if (locked || won) return;
    const card = deck[index];
    if (!card || matched.includes(card.pairId) || flipped.includes(index)) return;
    setFlipped((prev) => {
      const next = [...prev, index];
      if (next.length === 2) setMoves((m) => m + 1);
      return next;
    });
  };

  const resetGame = (nextMode: 'easy' | 'pro' = mode) => {
    const count = nextMode === 'easy' ? 6 : 8;
    setMode(nextMode);
    setDeck(createDeck(count));
    setFlipped([]);
    setMatched([]);
    setMoves(0);
    setCombo(0);
    setElapsedSec(0);
    setLocked(false);
    setWon(false);
  };

  const stars = moves <= pairCount + 3 ? 3 : moves <= pairCount + 7 ? 2 : 1;

  if (loading) {
    return (
      <GameLoader
        kind="memory"
        title="Memory Game"
        subtitle="Arranging 3D flip deck..."
        durationMs={700}
        onComplete={() => setLoading(false)}
      />
    );
  }

  return (
    <div className="max-w-lg mx-auto space-y-5">
      {/* Difficulty Toggle */}
      <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-white/80 dark:bg-white/10 border border-violet-200 dark:border-white/15">
        <button
          type="button"
          onClick={() => resetGame('easy')}
          className={`py-2 rounded-xl text-xs sm:text-sm font-bold min-h-[40px] cursor-pointer transition-colors ${
            mode === 'easy'
              ? 'bg-gradient-to-r from-[#8c32ff] to-[#6520e3] text-white shadow'
              : 'text-[#3c2266] dark:text-violet-100'
          }`}
        >
          Classic (6 Pairs · +{MEMORY_WIN_REWARD})
        </button>
        <button
          type="button"
          onClick={() => resetGame('pro')}
          className={`py-2 rounded-xl text-xs sm:text-sm font-bold min-h-[40px] cursor-pointer transition-colors ${
            mode === 'pro'
              ? 'bg-gradient-to-r from-[#8c32ff] to-[#6520e3] text-white shadow'
              : 'text-[#3c2266] dark:text-violet-100'
          }`}
        >
          Pro (8 Pairs · +{MEMORY_WIN_REWARD + 100})
        </button>
      </div>

      {/* Live HUD */}
      <div className="flex items-center justify-between bg-white dark:bg-[#1e0c46] rounded-2xl p-3.5 border border-violet-200 dark:border-white/15 shadow-sm text-xs sm:text-sm font-bold tabular-nums">
        <span className="text-[#25104d] dark:text-white">
          Pairs: {matched.length}/{pairCount}
        </span>
        <span className="text-violet-700 dark:text-amber-300">Moves: {moves}</span>
        <span className="flex items-center gap-1 text-[#5e4587] dark:text-violet-200">
          <Clock className="w-3.5 h-3.5" />
          {elapsedSec}s
        </span>
        <button
          type="button"
          onClick={() => resetGame(mode)}
          aria-label="Restart memory game"
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-violet-100 dark:bg-white/10 text-[#2c135c] dark:text-white cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {combo >= 2 && !won ? (
        <div className="text-center text-xs font-extrabold text-amber-500 animate-pop-in">
          Combo Streak ×{combo}!
        </div>
      ) : null}

      {won ? (
        <div
          role="status"
          className="rounded-2xl bg-emerald-500/18 border border-emerald-400/55 p-4 text-center space-y-1.5 animate-pop-in"
        >
          <div className="flex items-center justify-center gap-1">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`w-5 h-5 ${s <= stars ? 'text-amber-400 fill-amber-400' : 'text-slate-400'}`}
              />
            ))}
          </div>
          <div className="flex items-center justify-center gap-2 font-display text-lg font-extrabold text-emerald-700 dark:text-emerald-300">
            <CoinIcon className="w-6 h-6" />
            <span>Won +{rewardAmount} Coins in {moves} moves ({elapsedSec}s)!</span>
          </div>
        </div>
      ) : null}

      {/* 3D Flip Card Grid */}
      <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
        {deck.map((card, idx) => {
          const isRevealed = flipped.includes(idx) || matched.includes(card.pairId);
          const Icon = card.Icon;
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleFlip(idx)}
              aria-label={isRevealed ? `Card ${card.label}` : `Hidden card ${idx + 1}`}
              className="aspect-square perspective-1000 cursor-pointer"
            >
              <div
                className={`relative w-full h-full transition-transform duration-300 preserve-3d ${
                  isRevealed ? 'rotate-y-180' : ''
                }`}
              >
                {/* Back face */}
                <div className="absolute inset-0 backface-hidden rounded-2xl bg-gradient-to-br from-[#4b1ca8] to-[#240a57] border-2 border-violet-300/45 flex items-center justify-center text-[#ffcf35] font-display text-2xl font-extrabold shadow-md">
                  ?
                </div>
                {/* Front face */}
                <div
                  className={`absolute inset-0 backface-hidden rotate-y-180 rounded-2xl bg-gradient-to-br ${card.color} border-2 border-white/65 text-white flex flex-col items-center justify-center shadow-lg`}
                >
                  <Icon className="w-8 h-8 drop-shadow" />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
