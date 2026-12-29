import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Award, CheckCircle2, Clock, Flame, RotateCcw, XCircle } from 'lucide-react';
import { IMAGE_QUIZ_QUESTIONS } from '../../../data/seedData';
import { calculateQuizReward, formatCoins } from '../../../utils/rewardsLogic';
import { CoinIcon, SafeImg } from '../../Icons';
import { GameLoader } from '../../GameLoader';

interface ImageQuizGameViewProps {
  onQuizComplete: (totalReward: number, correctCount: number, totalQuestions: number) => void;
}

const QUESTION_TIME_SEC = 15;
const AUTO_ADVANCE_MS = 1600;

export function ImageQuizGameView({ onQuizComplete }: ImageQuizGameViewProps) {
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<'All' | 'Landmarks' | 'Space & Nature'>('All');
  const [qIndex, setQIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(QUESTION_TIME_SEC);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalCoins, setTotalCoins] = useState(0);
  const [lastEarned, setLastEarned] = useState<number>(0);
  const [finished, setFinished] = useState(false);

  const totalCoinsRef = useRef(0);
  const correctCountRef = useRef(0);
  const autoAdvanceRef = useRef<number | null>(null);
  const onQuizCompleteRef = useRef(onQuizComplete);
  onQuizCompleteRef.current = onQuizComplete;

  const questions =
    category === 'All'
      ? IMAGE_QUIZ_QUESTIONS
      : IMAGE_QUIZ_QUESTIONS.filter((q) => q.category === category);

  const currentQ = questions[qIndex];

  // Preload quiz photos in background so transitions are fast (while SafeImg shows glass skeleton until ready)
  useEffect(() => {
    IMAGE_QUIZ_QUESTIONS.forEach((q) => {
      const img = new Image();
      img.src = q.image;
    });
  }, []);

  const clearAutoAdvance = useCallback(() => {
    if (autoAdvanceRef.current !== null) {
      window.clearTimeout(autoAdvanceRef.current);
      autoAdvanceRef.current = null;
    }
  }, []);

  const advanceToNext = useCallback(() => {
    clearAutoAdvance();
    if (qIndex + 1 < questions.length) {
      setQIndex((i) => i + 1);
      setSelected(null);
      setTimeLeft(QUESTION_TIME_SEC);
      setLastEarned(0);
    } else {
      setFinished(true);
      onQuizCompleteRef.current(totalCoinsRef.current, correctCountRef.current, questions.length);
    }
  }, [clearAutoAdvance, qIndex, questions.length]);

  const advanceToNextRef = useRef(advanceToNext);
  advanceToNextRef.current = advanceToNext;

  // Question countdown timer
  useEffect(() => {
    if (finished || selected !== null || !currentQ) return;
    if (timeLeft <= 0) {
      setSelected(-1); // Timeout
      setStreak(0);
      setLastEarned(0);
      return;
    }
    const timer = window.setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [timeLeft, selected, finished, currentQ]);

  // Automatically advance after answering (or timeout) — immune to parent re-renders
  useEffect(() => {
    if (finished || selected === null) return;
    autoAdvanceRef.current = window.setTimeout(() => {
      advanceToNextRef.current();
    }, AUTO_ADVANCE_MS);
    return () => clearAutoAdvance();
  }, [finished, selected, qIndex, clearAutoAdvance]);

  const handleCategoryChange = (next: 'All' | 'Landmarks' | 'Space & Nature') => {
    clearAutoAdvance();
    setCategory(next);
    setQIndex(0);
    setSelected(null);
    setTimeLeft(QUESTION_TIME_SEC);
    setStreak(0);
    setCorrectCount(0);
    setTotalCoins(0);
    correctCountRef.current = 0;
    totalCoinsRef.current = 0;
    setLastEarned(0);
    setFinished(false);
  };

  const handleAnswer = (optIdx: number) => {
    if (selected !== null || !currentQ) return;
    setSelected(optIdx);
    const isCorrect = optIdx === currentQ.correctIndex;
    if (isCorrect) {
      const earned = calculateQuizReward(currentQ.baseReward, streak, timeLeft);
      setStreak((s) => s + 1);
      setCorrectCount((c) => {
        const next = c + 1;
        correctCountRef.current = next;
        return next;
      });
      setTotalCoins((sum) => {
        const next = sum + earned;
        totalCoinsRef.current = next;
        return next;
      });
      setLastEarned(earned);
    } else {
      setStreak(0);
      setLastEarned(0);
    }
  };

  const restart = () => {
    handleCategoryChange(category);
  };

  if (loading) {
    return (
      <GameLoader
        kind="quiz"
        title="Photo Quiz"
        subtitle="Loading landmark photos..."
        durationMs={700}
        onComplete={() => setLoading(false)}
      />
    );
  }

  if (finished) {
    const accuracy = Math.round((correctCount / Math.max(1, questions.length)) * 100);
    return (
      <div className="max-w-lg mx-auto bg-white dark:bg-[#1e0c46] rounded-3xl p-7 text-center border border-violet-200 dark:border-white/15 shadow-2xl space-y-5 animate-pop-in">
        <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-[#ffe05c] to-[#f59e0b] flex items-center justify-center shadow-lg">
          <Award className="w-10 h-10 text-[#28104a]" />
        </div>
        <div>
          <h2 className="font-display text-3xl font-extrabold text-[#211042] dark:text-white">
            Quiz Complete!
          </h2>
          <p className="text-sm text-[#685090] dark:text-violet-200 mt-1">
            You answered {correctCount} of {questions.length} correctly ({accuracy}% accuracy).
          </p>
        </div>

        <div className="rounded-2xl bg-violet-50 dark:bg-white/10 p-4 flex items-center justify-center gap-3">
          <CoinIcon className="w-9 h-9" />
          <div className="text-left">
            <div className="text-xs font-semibold text-[#685090] dark:text-violet-200">
              Total Coins Won
            </div>
            <div className="font-display text-3xl font-extrabold tabular-nums text-amber-600 dark:text-[#ffcf35]">
              +{formatCoins(totalCoins)}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={restart}
          className="btn-gold w-full py-4 rounded-2xl font-display font-extrabold text-base min-h-[52px] cursor-pointer flex items-center justify-center gap-2"
        >
          <RotateCcw className="w-5 h-5" />
          <span>Play Another Round</span>
        </button>
      </div>
    );
  }

  const pct = ((qIndex + (selected !== null ? 1 : 0)) / Math.max(1, questions.length)) * 100;
  const isCorrectAnswer = selected !== null && selected === currentQ.correctIndex;

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Category Selector */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(['All', 'Landmarks', 'Space & Nature'] as const).map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategoryChange(cat)}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer min-h-[40px] transition-colors ${
                active
                  ? 'bg-gradient-to-r from-[#8c32ff] to-[#6520e3] text-white shadow-md'
                  : 'bg-white/80 dark:bg-white/10 text-[#3c2266] dark:text-violet-100 hover:bg-white dark:hover:bg-white/20'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* HUD Progress Bar */}
      <div className="bg-white dark:bg-[#1e0c46] rounded-2xl p-3.5 border border-violet-200 dark:border-white/15 shadow-sm space-y-2">
        <div className="flex items-center justify-between text-xs sm:text-sm font-bold tabular-nums">
          <span className="text-[#211042] dark:text-white">
            Question {qIndex + 1} / {questions.length}
          </span>
          <span className="flex items-center gap-1 text-orange-500">
            <Flame className="w-4 h-4" />
            <span>Streak: {streak}</span>
          </span>
          <span
            className={`flex items-center gap-1 ${
              timeLeft <= 5 ? 'text-rose-500' : 'text-violet-700 dark:text-amber-300'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{timeLeft}s</span>
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-violet-100 dark:bg-white/10 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#8c32ff] via-[#ec4899] to-[#ffcf35] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Main Visual Question Card */}
      <div className="bg-white dark:bg-[#1e0c46] rounded-3xl overflow-hidden border border-violet-200 dark:border-white/15 shadow-2xl">
        <div className="relative h-56 sm:h-72 w-full bg-[#13062c]">
          <SafeImg
            key={currentQ.id}
            src={currentQ.image}
            alt={currentQ.imageAlt}
            className="w-full h-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 to-transparent pointer-events-none"
          />
          <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white text-xs font-bold pointer-events-none">
            <span>{currentQ.category}</span>
            <span className="flex items-center gap-1 text-[#ffcf35] tabular-nums">
              <CoinIcon className="w-4 h-4" />
              <span>+{currentQ.baseReward}+ Coins</span>
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#211042] dark:text-white leading-snug">
            {currentQ.question}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {currentQ.options.map((opt, idx) => {
              const isPicked = selected === idx;
              const isRight = idx === currentQ.correctIndex;
              let btnStyle =
                'bg-violet-50 dark:bg-white/8 border-violet-200 dark:border-white/15 text-[#211042] dark:text-white hover:bg-violet-100 dark:hover:bg-white/15';
              if (selected !== null) {
                if (isRight) {
                  btnStyle =
                    'bg-emerald-500/20 border-emerald-500 text-emerald-800 dark:text-emerald-200';
                } else if (isPicked) {
                  btnStyle =
                    'bg-rose-500/20 border-rose-500 text-rose-800 dark:text-rose-200';
                } else {
                  btnStyle =
                    'bg-violet-50/50 dark:bg-white/5 border-violet-100 dark:border-white/10 text-[#6c5294] dark:text-violet-300/60';
                }
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={selected !== null}
                  onClick={() => handleAnswer(idx)}
                  className={`w-full text-left px-4 py-3.5 rounded-2xl border-2 font-semibold text-sm flex items-center justify-between gap-2 transition-colors min-h-[50px] cursor-pointer disabled:cursor-default ${btnStyle}`}
                >
                  <span>{opt}</span>
                  {selected !== null && isRight ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                  ) : null}
                  {selected !== null && isPicked && !isRight ? (
                    <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                  ) : null}
                </button>
              );
            })}
          </div>

          {selected !== null ? (
            <div className="space-y-2.5 pt-1 animate-pop-in">
              <div
                role="status"
                className={`rounded-2xl p-3.5 text-xs sm:text-sm font-medium overflow-hidden relative ${
                  isCorrectAnswer
                    ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border border-emerald-400/40'
                    : 'bg-rose-500/15 text-rose-800 dark:text-rose-200 border border-rose-400/40'
                }`}
              >
                <div className="font-bold mb-0.5 flex items-center justify-between gap-2">
                  <span>
                    {isCorrectAnswer
                      ? `Correct! +${lastEarned} Coins`
                      : selected === -1
                      ? 'Time is up!'
                      : 'Not quite — good try!'}
                  </span>
                  <button
                    type="button"
                    onClick={advanceToNext}
                    className="text-[11px] font-extrabold underline cursor-pointer shrink-0"
                  >
                    {qIndex + 1 < questions.length ? 'Next now →' : 'See score →'}
                  </button>
                </div>
                <p>{currentQ.fact}</p>

                {/* Auto-advance shrinking progress bar */}
                <div className="mt-2.5 h-1 w-full rounded-full bg-black/15 dark:bg-white/15 overflow-hidden">
                  <div
                    key={`auto-${qIndex}-${selected}`}
                    className={`h-full animate-shrink-bar ${
                      isCorrectAnswer ? 'bg-emerald-500' : 'bg-rose-500'
                    }`}
                  />
                </div>
                <div className="mt-1 text-[10px] font-semibold opacity-80">
                  {qIndex + 1 < questions.length
                    ? 'Next question automatically...'
                    : 'Loading your final score...'}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
