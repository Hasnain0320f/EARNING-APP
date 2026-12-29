import React, { useEffect, useState } from 'react';
import { Clock, Hash, Image as ImageIcon, Lightbulb, RotateCcw } from 'lucide-react';
import {
  createShuffledPuzzle,
  getMovableNeighbors,
  isPuzzleSolved,
  movePuzzleTile,
  PUZZLE_WIN_REWARD,
} from '../../../utils/rewardsLogic';
import { APP_ASSETS } from '../../../utils/assets';
import { CoinIcon, SafeImg } from '../../Icons';
import { GameLoader } from '../../GameLoader';

interface PuzzleGameViewProps {
  onWin: (reward: number, moves: number) => void;
}

const TILE_COLORS = [
  'bg-violet-600',
  'bg-pink-600',
  'bg-sky-600',
  'bg-emerald-600',
  'bg-amber-400 text-[#28104a]',
  'bg-orange-500',
  'bg-indigo-600',
  'bg-rose-500',
];

export function PuzzleGameView({ onWin }: PuzzleGameViewProps) {
  const [loading, setLoading] = useState(true);
  const [tiles, setTiles] = useState<number[]>(() => createShuffledPuzzle(24));
  const [mode, setMode] = useState<'numbers' | 'picture'>('picture');
  const [moves, setMoves] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [hintIndex, setHintIndex] = useState<number | null>(null);
  const [won, setWon] = useState(false);
  const [picLoaded, setPicLoaded] = useState(false);

  useEffect(() => {
    const img = new Image();
    img.src = APP_ASSETS.quizFuji;
    if (img.complete && img.naturalWidth > 0) {
      setPicLoaded(true);
    } else {
      img.onload = () => setPicLoaded(true);
      img.onerror = () => setPicLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (won || moves === 0) return;
    const t = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [won, moves]);

  const handleTileClick = (index: number) => {
    if (won) return;
    const next = movePuzzleTile(tiles, index);
    if (next === tiles) return;
    const nextMoves = moves + 1;
    setTiles(next);
    setMoves(nextMoves);
    setHintIndex(null);
    if (isPuzzleSolved(next)) {
      setWon(true);
      onWin(PUZZLE_WIN_REWARD, nextMoves);
    }
  };

  const showHint = () => {
    const emptyIdx = tiles.indexOf(0);
    if (emptyIdx === -1) return;
    const candidates = getMovableNeighbors(emptyIdx);
    // Prefer a tile that isn't currently in its solved home slot
    const best = candidates.find((idx) => tiles[idx] !== idx + 1) ?? candidates[0];
    setHintIndex(best);
  };

  const reset = () => {
    setTiles(createShuffledPuzzle(24));
    setMoves(0);
    setElapsedSec(0);
    setHintIndex(null);
    setWon(false);
  };

  if (loading) {
    return (
      <GameLoader
        kind="puzzle"
        title="Puzzle Game"
        subtitle="Shuffling picture tiles..."
        durationMs={700}
        onComplete={() => setLoading(false)}
      />
    );
  }

  return (
    <div className="max-w-md mx-auto space-y-4">
      {/* Mode Toggle: Picture Puzzle vs Number Tiles */}
      <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-white/80 dark:bg-white/10 border border-violet-200 dark:border-white/15">
        <button
          type="button"
          onClick={() => setMode('picture')}
          className={`py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 min-h-[40px] cursor-pointer transition-colors ${
            mode === 'picture'
              ? 'bg-gradient-to-r from-[#8c32ff] to-[#6520e3] text-white shadow'
              : 'text-[#3c2266] dark:text-violet-100'
          }`}
        >
          <ImageIcon className="w-4 h-4" />
          <span>Picture Mode</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('numbers')}
          className={`py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 min-h-[40px] cursor-pointer transition-colors ${
            mode === 'numbers'
              ? 'bg-gradient-to-r from-[#8c32ff] to-[#6520e3] text-white shadow'
              : 'text-[#3c2266] dark:text-violet-100'
          }`}
        >
          <Hash className="w-4 h-4" />
          <span>Numbers Mode</span>
        </button>
      </div>

      {/* Live HUD */}
      <div className="flex items-center justify-between bg-white dark:bg-[#1e0c46] rounded-2xl p-3.5 border border-violet-200 dark:border-white/15 shadow-sm text-xs sm:text-sm font-bold tabular-nums">
        <span className="text-violet-700 dark:text-amber-300">Moves: {moves}</span>
        <span className="flex items-center gap-1 text-[#5e4587] dark:text-violet-200">
          <Clock className="w-3.5 h-3.5" />
          {elapsedSec}s
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={showHint}
            aria-label="Show move hint"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-400/25 text-amber-700 dark:text-amber-300 cursor-pointer"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span>Hint</span>
          </button>
          <button
            type="button"
            onClick={reset}
            aria-label="Shuffle puzzle"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-violet-100 dark:bg-white/10 text-[#2c135c] dark:text-white cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {won ? (
        <div
          role="status"
          className="rounded-2xl bg-emerald-500/18 border border-emerald-400/55 p-4 flex items-center justify-center gap-3 animate-pop-in"
        >
          <CoinIcon className="w-7 h-7" />
          <span className="font-display text-lg font-extrabold text-emerald-700 dark:text-emerald-300">
            Solved in {moves} moves ({elapsedSec}s)! +{PUZZLE_WIN_REWARD} Coins
          </span>
        </div>
      ) : null}

      {/* Puzzle Grid */}
      <div className="grid grid-cols-3 gap-2.5 p-3.5 rounded-3xl bg-[#1b093f] border-2 border-violet-400/35 shadow-2xl">
        {tiles.map((num, idx) => {
          if (num === 0) {
            return (
              <div
                key="empty"
                className="aspect-square rounded-2xl bg-white/5 border border-dashed border-white/20"
                aria-hidden="true"
              />
            );
          }
          const isHint = hintIndex === idx;
          const targetRow = Math.floor((num - 1) / 3);
          const targetCol = (num - 1) % 3;
          const colorCls = TILE_COLORS[(num - 1) % TILE_COLORS.length];

          if (mode === 'picture') {
            return (
              <button
                key={num}
                type="button"
                onClick={() => handleTileClick(idx)}
                aria-label={`Move picture piece ${num}`}
                className={`relative aspect-square rounded-2xl overflow-hidden shadow-lg active:scale-95 transition-transform cursor-pointer border-2 ${
                  isHint ? 'border-[#ffcf35] ring-2 ring-[#ffcf35]' : 'border-white/25'
                }`}
                style={
                  picLoaded
                    ? {
                        backgroundImage: `url(${APP_ASSETS.quizFuji})`,
                        backgroundSize: '300% 300%',
                        backgroundPosition: `${targetCol * 50}% ${targetRow * 50}%`,
                      }
                    : undefined
                }
              >
                {!picLoaded ? (
                  <span
                    aria-hidden="true"
                    className="glass-skeleton absolute inset-0 rounded-[inherit]"
                  />
                ) : null}
                <span className="absolute top-1.5 left-1.5 w-5 h-5 rounded-md bg-black/55 text-white text-[10px] font-extrabold flex items-center justify-center z-10">
                  {num}
                </span>
              </button>
            );
          }

          return (
            <button
              key={num}
              type="button"
              onClick={() => handleTileClick(idx)}
              aria-label={`Move tile ${num}`}
              className={`aspect-square rounded-2xl ${colorCls} text-white font-display text-3xl sm:text-4xl font-extrabold shadow-lg active:scale-95 transition-transform cursor-pointer ${
                isHint ? 'ring-4 ring-[#ffcf35]' : ''
              }`}
            >
              {num}
            </button>
          );
        })}
      </div>

      {/* Reference thumbnail in picture mode */}
      {mode === 'picture' ? (
        <div className="flex items-center justify-center gap-3 bg-white dark:bg-[#1e0c46] rounded-2xl p-3 border border-violet-200 dark:border-white/10">
          <SafeImg
            src={APP_ASSETS.quizFuji}
            alt="Target solved Mount Fuji image"
            className="w-12 h-12 rounded-xl object-cover border border-violet-300/40 shrink-0"
          />
          <p className="text-xs font-medium text-[#5a4185] dark:text-violet-200 text-left">
            Arrange the pieces to match the target photo. Earn +{PUZZLE_WIN_REWARD} demo coins!
          </p>
        </div>
      ) : (
        <p className="text-center text-xs text-[#69528f] dark:text-violet-200/80">
          Order tiles 1 → 8 with the empty slot last to earn +{PUZZLE_WIN_REWARD} demo coins.
        </p>
      )}
    </div>
  );
}
