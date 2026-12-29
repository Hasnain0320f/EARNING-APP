import React, { useEffect, useState } from 'react';
import { CheckCircle2, Flame, Gift, Sparkles, X } from 'lucide-react';
import type { TaskCategory, TaskItem } from '../../types';
import { CoinIcon, SpinWheelArt, TaskIconBadge } from '../Icons';
import { DAILY_QUIZ_QUESTIONS, SURVEY_QUESTIONS } from '../../data/seedData';

interface TasksViewProps {
  tasks: TaskItem[];
  completedTaskIds: string[];
  spinsRemaining: number;
  onCompleteTask: (task: TaskItem) => void;
  onOpenAds: () => void;
  onOpenSpin: () => void;
}

const SPECIAL_CHEST_TASK: TaskItem = {
  id: 'task-special-chest',
  title: 'Special Daily Crate',
  subtitle: 'Completed 3 missions',
  duration: 'Bonus',
  reward: 250,
  category: 'app',
  ctaLabel: 'Open Crate',
  iconKey: 'playstore',
  actionType: 'share',
};

const FILTERS: { id: 'all' | TaskCategory; label: string }[] = [
  { id: 'all', label: 'All Tasks' },
  { id: 'app', label: 'App' },
  { id: 'video', label: 'Video' },
  { id: 'survey', label: 'Survey' },
  { id: 'social', label: 'Social' },
];

export function TasksView({
  tasks,
  completedTaskIds,
  spinsRemaining,
  onCompleteTask,
  onOpenAds,
  onOpenSpin,
}: TasksViewProps) {
  const [filter, setFilter] = useState<'all' | TaskCategory>('all');
  const [activeTask, setActiveTask] = useState<TaskItem | null>(null);
  const [timerSec, setTimerSec] = useState(3);
  const [quizStep, setQuizStep] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);

  const visibleTasks =
    filter === 'all' ? tasks : tasks.filter((task) => task.category === filter);

  // App exploration timer
  useEffect(() => {
    if (!activeTask || activeTask.actionType !== 'app-timer') return;
    if (timerSec <= 0) return;
    const t = window.setTimeout(() => setTimerSec((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [activeTask, timerSec]);

  const handleTriggerTask = (task: TaskItem) => {
    if (completedTaskIds.includes(task.id)) return;
    if (task.actionType === 'open-ads') {
      onOpenAds();
      return;
    }
    setActiveTask(task);
    setTimerSec(3);
    setQuizStep(0);
    setQuizScore(0);
    setQuizFeedback(null);
  };

  const handleFinishTask = () => {
    if (!activeTask) return;
    onCompleteTask(activeTask);
    setActiveTask(null);
  };

  const questions =
    activeTask?.id === 'task-daily-challenge' ? DAILY_QUIZ_QUESTIONS : SURVEY_QUESTIONS;

  const handleSelectOption = (optionIndex: number) => {
    const q = questions[quizStep];
    const isCorrect = q.correctIndex === -1 || optionIndex === q.correctIndex;
    const nextScore = quizScore + (isCorrect ? 1 : 0);
    if (q.correctIndex !== -1) {
      setQuizFeedback(isCorrect ? 'Correct answer!' : 'Nice try! Moving to next.');
    }
    if (quizStep + 1 < questions.length) {
      window.setTimeout(() => {
        setQuizScore(nextScore);
        setQuizStep((s) => s + 1);
        setQuizFeedback(null);
      }, q.correctIndex === -1 ? 150 : 450);
    } else {
      window.setTimeout(() => {
        setQuizScore(nextScore);
        handleFinishTask();
      }, 300);
    }
  };

  return (
    <div className="space-y-5">
      {/* Featured Daily Lucky Spin (moved from Games Box into Daily Tasks) */}
      <section
        aria-label="Daily Lucky Spin"
        className="relative rounded-3xl p-5 sm:p-6 bg-gradient-to-r from-[#5b18c9] via-[#8c28d9] to-[#ec4899] text-white shadow-xl border border-white/20 overflow-hidden flex items-center justify-between gap-4"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 w-44 h-44 rounded-full bg-[#ffcf35]/25 blur-2xl"
        />
        <div className="relative z-10 min-w-0">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#ffe05c]">
            Daily Reward Task · {spinsRemaining} {spinsRemaining === 1 ? 'Spin' : 'Spins'} Left
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight mt-0.5">
            Lucky Spin Wheel
          </h2>
          <p className="text-xs sm:text-sm text-white/90 mt-1 max-w-md">
            Spin once a day as part of your daily tasks to win up to 1,000 bonus demo coins.
          </p>
          <button
            type="button"
            onClick={onOpenSpin}
            className="mt-4 btn-gold px-6 py-2.5 rounded-2xl font-display font-extrabold text-sm sm:text-base cursor-pointer min-h-[44px]"
          >
            {spinsRemaining > 0 ? 'Spin Now →' : 'Open Spin Wheel →'}
          </button>
        </div>
        <button
          type="button"
          onClick={onOpenSpin}
          aria-label="Open Lucky Spin Wheel"
          className="relative z-10 shrink-0 cursor-pointer hover:scale-105 transition-transform"
        >
          <SpinWheelArt className="w-24 h-24 sm:w-28 sm:h-28 drop-shadow-2xl" />
        </button>
      </section>

      {/* Special Update: Daily Mission Crate Progress + Flash Bonus */}
      {(() => {
        const doneCoreCount = tasks.filter((t) => completedTaskIds.includes(t.id)).length;
        const chestGoal = 3;
        const chestPct = Math.min(100, Math.round((doneCoreCount / chestGoal) * 100));
        const chestUnlocked = doneCoreCount >= chestGoal;
        const chestClaimed = completedTaskIds.includes(SPECIAL_CHEST_TASK.id);

        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
            <section
              aria-label="Special daily mission crate"
              className="lg:col-span-7 rounded-3xl p-4 sm:p-5 bg-white dark:bg-[#1e0c46] border border-amber-300/45 shadow-lg flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-[#240f4a] shadow-md shrink-0">
                    <Gift className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-[#ffcf35]">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Special Mission Crate</span>
                    </div>
                    <h3 className="font-display text-base sm:text-lg font-extrabold text-[#211042] dark:text-white truncate">
                      Complete {chestGoal} Tasks · +{SPECIAL_CHEST_TASK.reward} Coins
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!chestUnlocked || chestClaimed}
                  onClick={() => onCompleteTask(SPECIAL_CHEST_TASK)}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold min-h-[40px] whitespace-nowrap shrink-0 ${
                    chestClaimed
                      ? 'bg-emerald-100 text-emerald-700 cursor-default'
                      : chestUnlocked
                      ? 'btn-gold cursor-pointer'
                      : 'bg-violet-100 dark:bg-white/10 text-[#6d598a] dark:text-violet-300/60 cursor-not-allowed'
                  }`}
                >
                  {chestClaimed ? 'Claimed ✓' : chestUnlocked ? 'Open Crate' : `${doneCoreCount}/${chestGoal}`}
                </button>
              </div>
              <div className="space-y-1">
                <div className="h-2.5 w-full rounded-full bg-violet-100 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-amber-400 transition-all duration-300"
                    style={{ width: `${chestPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#6d598a] dark:text-violet-200/80 tabular-nums">
                  <span>{Math.min(doneCoreCount, chestGoal)} of {chestGoal} missions toward bonus crate</span>
                  <span>{chestPct}%</span>
                </div>
              </div>
            </section>

            <section
              aria-label="Flash bonus task"
              className="lg:col-span-5 rounded-3xl p-4 sm:p-5 bg-gradient-to-br from-[#ff7e29] via-[#f43f5e] to-[#7c3aed] text-white shadow-lg flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider bg-black/25 px-2 py-0.5 rounded-full">
                  <Flame className="w-3.5 h-3.5 text-[#ffcf35]" />
                  <span>Special Update · 2× Video</span>
                </div>
                <h3 className="font-display text-lg font-extrabold mt-1.5 leading-tight">
                  Flash Ad Reward Boost
                </h3>
                <p className="text-xs text-white/90 mt-0.5">
                  Watch a short clip for bonus coins + extra spin!
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenAds}
                className="btn-gold px-4 py-2.5 rounded-xl font-display font-extrabold text-xs sm:text-sm min-h-[42px] shrink-0 cursor-pointer whitespace-nowrap"
              >
                Watch →
              </button>
            </section>
          </div>
        );
      })()}

      {/* Filter tabs matching PrimeLink mockup */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filter tasks">
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(f.id)}
              className={`px-4 py-2.5 rounded-full text-sm font-bold whitespace-nowrap shrink-0 transition-colors min-h-[42px] cursor-pointer ${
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

      {/* Progress summary line */}
      <div className="flex items-center justify-between text-xs sm:text-sm font-medium text-[#5f468a] dark:text-violet-200/80 px-1">
        <span>
          {tasks.filter((t) => completedTaskIds.includes(t.id)).length} of {tasks.length} demo tasks completed
        </span>
        <span className="tabular-nums">
          Total available:{' '}
          <strong className="text-amber-600 dark:text-amber-300">
            {(tasks.reduce((acc, t) => acc + t.reward, 0) + SPECIAL_CHEST_TASK.reward).toLocaleString()} Coins
          </strong>
        </span>
      </div>

      {/* Crisp white task cards matching attached mockup */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {visibleTasks.map((task) => {
          const done = completedTaskIds.includes(task.id);
          return (
            <div
              key={task.id}
              className="bg-white rounded-2xl p-4 shadow-md shadow-violet-950/15 flex items-center gap-3.5 text-[#1f103d]"
            >
              <TaskIconBadge iconKey={task.iconKey} />
              <div className="flex-1 min-w-0">
                <h2 className="text-sm sm:text-base font-bold truncate">{task.title}</h2>
                <div className="flex items-center gap-1.5 mt-0.5 text-xs sm:text-sm font-bold text-amber-600 tabular-nums">
                  <CoinIcon className="w-4 h-4 shrink-0" />
                  <span>+{task.reward} Coins</span>
                </div>
                <p className="text-xs text-[#6d598a] mt-0.5">
                  {task.subtitle} · {task.duration}
                </p>
              </div>
              <button
                type="button"
                disabled={done}
                onClick={() => handleTriggerTask(task)}
                aria-label={`${done ? 'Completed' : task.ctaLabel} ${task.title}`}
                className={`px-4 py-2.5 rounded-xl text-sm font-bold min-h-[44px] min-w-[82px] shrink-0 whitespace-nowrap transition-colors ${
                  done
                    ? 'bg-emerald-100 text-emerald-700 cursor-default flex items-center justify-center gap-1'
                    : 'btn-violet cursor-pointer'
                }`}
              >
                {done ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Done</span>
                  </>
                ) : (
                  task.ctaLabel
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Interactive Task Completion Modal */}
      {activeTask ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label={activeTask.title}
        >
          <div className="w-full max-w-md bg-white dark:bg-[#1f0d47] text-[#1e1038] dark:text-white rounded-3xl p-6 shadow-2xl border border-violet-200 dark:border-white/15 animate-pop-in">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <TaskIconBadge iconKey={activeTask.iconKey} />
                <div>
                  <h3 className="font-display text-lg font-bold">{activeTask.title}</h3>
                  <div className="text-xs font-semibold text-amber-600 dark:text-amber-300 flex items-center gap-1">
                    <CoinIcon className="w-3.5 h-3.5" />
                    <span>Reward: +{activeTask.reward} Coins</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTask(null)}
                aria-label="Close task dialog"
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-violet-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeTask.actionType === 'app-timer' ? (
              <div className="text-center py-4">
                <p className="text-sm text-[#543a7d] dark:text-violet-200 mb-5">
                  Demo verification: keep this preview open briefly to confirm the app exploration task.
                </p>
                <div className="w-20 h-20 mx-auto rounded-full bg-violet-100 dark:bg-violet-500/20 border-4 border-violet-500 flex items-center justify-center font-display text-3xl font-extrabold tabular-nums">
                  {timerSec > 0 ? timerSec : '✓'}
                </div>
                <button
                  type="button"
                  disabled={timerSec > 0}
                  onClick={handleFinishTask}
                  className={`mt-6 w-full py-3 rounded-2xl font-display font-bold text-base min-h-[48px] transition-all ${
                    timerSec > 0
                      ? 'bg-violet-200 text-violet-500 dark:bg-white/10 dark:text-violet-300/60 cursor-not-allowed'
                      : 'btn-gold cursor-pointer'
                  }`}
                >
                  {timerSec > 0 ? `Verifying (${timerSec}s)...` : `Claim +${activeTask.reward} Coins`}
                </button>
              </div>
            ) : activeTask.actionType === 'quiz' ? (
              <div className="space-y-4">
                <div className="text-xs font-semibold text-violet-600 dark:text-amber-300">
                  Question {quizStep + 1} of {questions.length}
                </div>
                <p className="text-base font-bold leading-snug">
                  {questions[quizStep].question}
                </p>
                <div className="space-y-2.5">
                  {questions[quizStep].options.map((opt, idx) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleSelectOption(idx)}
                      className="w-full text-left px-4 py-3 rounded-2xl border border-violet-200 dark:border-white/15 bg-violet-50 dark:bg-white/5 hover:bg-violet-600 hover:text-white hover:border-violet-600 transition-colors text-sm font-semibold min-h-[46px] cursor-pointer"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {quizFeedback ? (
                  <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-300 text-center">
                    {quizFeedback}
                  </p>
                ) : null}
              </div>
            ) : (
              <div className="space-y-4 py-2 text-center">
                <p className="text-sm text-[#543a7d] dark:text-violet-200">
                  {activeTask.actionType === 'share'
                    ? 'Tap below to copy your PrimeLink demo invite link and confirm the share task.'
                    : 'Confirm you visited the PrimeLink community channel to claim your demo coins.'}
                </p>
                <button
                  type="button"
                  onClick={handleFinishTask}
                  className="btn-gold w-full py-3 rounded-2xl font-display font-bold text-base min-h-[48px] cursor-pointer"
                >
                  Confirm &amp; Claim +{activeTask.reward} Coins
                </button>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
