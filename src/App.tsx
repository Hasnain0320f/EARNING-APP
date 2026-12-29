import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AppSettings,
  AppState,
  PageId,
  PaymentMethodId,
  TaskItem,
  ToastMessage,
  TransactionItem,
} from './types';
import { INITIAL_APP_STATE, SEED_TASKS, UI_STRINGS } from './data/seedData';
import {
  applyTaskCompletion,
  canClaimDailyBonus,
  formatCoins,
  formatCountdown,
  getDailyBonusRemainingMs,
  getDailyBonusReward,
  REFERRAL_REWARD_COINS,
} from './utils/rewardsLogic';
import {
  playCoinChime,
  playCrashBuzz,
  playSoftClick,
  playWinFanfare,
} from './utils/sound';
import { SplashScreen } from './components/SplashScreen';
import { AppShell } from './components/AppShell';
import { HomeView } from './components/views/HomeView';
import { TasksView } from './components/views/TasksView';
import { GamesView } from './components/views/GamesView';
import { SpinWheelView } from './components/views/games/SpinWheelView';
import { LuckyBoxView } from './components/views/games/LuckyBoxView';
import { CrashGameView } from './components/views/games/CrashGameView';
import { BuildingGameView } from './components/views/games/BuildingGameView';
import { ChickenGameView } from './components/views/games/ChickenGameView';
import { MemoryGameView } from './components/views/games/MemoryGameView';
import { PuzzleGameView } from './components/views/games/PuzzleGameView';
import { ImageQuizGameView } from './components/views/games/ImageQuizGameView';
import { StoreView } from './components/views/StoreView';
import { ViewAdsView } from './components/views/ViewAdsView';
import { ReferEarnView } from './components/views/ReferEarnView';
import { WithdrawView } from './components/views/WithdrawView';
import { DailyBonusView } from './components/views/DailyBonusView';
import { LeaderboardView } from './components/views/LeaderboardView';
import { ProfileView } from './components/views/ProfileView';
import { TransactionsView } from './components/views/TransactionsView';
import { SettingsView } from './components/views/SettingsView';
import { SupportLegalView } from './components/views/SupportLegalView';

const STORAGE_KEY = 'primelink_demo_state_v1';

const DEMO_INVITE_NAMES = ['Areeba Tariq', 'Usman Ali', 'Faisal Khan', 'Nadia Noor', 'Saad Malik'];

function loadState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_APP_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      ...INITIAL_APP_STATE,
      ...parsed,
      settings: {
        ...INITIAL_APP_STATE.settings,
        ...(parsed.settings || {}),
      },
    };
  } catch {
    return INITIAL_APP_STATE;
  }
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [currentPage, setCurrentPage] = useState<PageId>('home');
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return !window.location.search.includes('autostart=1');
  });
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const toastTimerRef = useRef<number | null>(null);

  // Persist to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.darkMode]);

  // Live countdown ticker for daily bonus
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const navigate = useCallback(
    (page: PageId) => {
      playSoftClick(state.settings.soundEffects);
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [state.settings.soundEffects]
  );

  const bonusAvailable = canClaimDailyBonus(state.dailyBonusLastClaimedAt, nowMs);
  const bonusCountdown = formatCountdown(
    getDailyBonusRemainingMs(state.dailyBonusLastClaimedAt, nowMs)
  );

  const handleClaimDailyBonus = useCallback(() => {
    if (!canClaimDailyBonus(state.dailyBonusLastClaimedAt, Date.now())) {
      showToast('Daily bonus already claimed today!', 'info');
      return;
    }
    const reward = getDailyBonusReward(state.dailyStreak);
    const tx: TransactionItem = {
      id: `tx-bonus-${Date.now()}`,
      title: 'Daily Bonus',
      subtitle: `Day ${state.dailyStreak + 1} streak reward`,
      amount: reward,
      type: 'bonus',
      status: 'Completed',
      timestamp: `Today, ${nowTimeLabel()}`,
    };
    setState((prev) => ({
      ...prev,
      coins: prev.coins + reward,
      dailyBonusLastClaimedAt: Date.now(),
      dailyStreak: prev.dailyStreak + 1,
      transactions: [tx, ...prev.transactions].slice(0, 60),
    }));
    playWinFanfare(state.settings.soundEffects);
    showToast(`Daily bonus claimed: +${reward} Coins!`, 'success');
  }, [state.dailyBonusLastClaimedAt, state.dailyStreak, state.settings.soundEffects, showToast]);

  const handleCompleteTask = useCallback(
    (task: TaskItem) => {
      if (state.completedTaskIds.includes(task.id)) return;
      setState((prev) =>
        applyTaskCompletion(prev, task.id, task.title, task.reward, `Today, ${nowTimeLabel()}`)
      );
      playCoinChime(state.settings.soundEffects);
      showToast(`Completed "${task.title}": +${task.reward} Coins!`, 'success');
    },
    [state.completedTaskIds, state.settings.soundEffects, showToast]
  );

  const handleSpinReward = useCallback(
    (amount: number) => {
      const tx: TransactionItem = {
        id: `tx-spin-${Date.now()}`,
        title: 'Spin Wheel Win',
        subtitle: 'Wheel prize reward',
        amount,
        type: 'game',
        status: 'Won',
        timestamp: `Today, ${nowTimeLabel()}`,
      };
      setState((prev) => ({
        ...prev,
        coins: prev.coins + amount,
        spinsRemaining: Math.max(0, prev.spinsRemaining - 1),
        gamesPlayedCount: prev.gamesPlayedCount + 1,
        transactions: [tx, ...prev.transactions].slice(0, 60),
      }));
      playWinFanfare(state.settings.soundEffects);
      showToast(`Spin Wheel won +${amount} Coins!`, 'success');
    },
    [state.settings.soundEffects, showToast]
  );

  const handleLuckyBoxPoolComplete = useCallback(
    (bet: number, payout: number, won: boolean, playerCount: number) => {
      const delta = won ? payout - bet : -bet;
      const tx: TransactionItem = {
        id: `tx-boxpool-${Date.now()}`,
        title: won ? `Lucky Box Pool Win (${playerCount}p)` : `Lucky Box Pool (${playerCount}p)`,
        subtitle: won ? `Bet ${bet} · Won ${payout}` : `Bet ${bet} entry`,
        amount: delta,
        type: 'game',
        status: won ? 'Won' : 'Completed',
        timestamp: `Today, ${nowTimeLabel()}`,
      };
      setState((prev) => ({
        ...prev,
        coins: Math.max(0, prev.coins + delta),
        gamesPlayedCount: prev.gamesPlayedCount + 1,
        transactions: [tx, ...prev.transactions].slice(0, 60),
      }));
      if (won) {
        playWinFanfare(state.settings.soundEffects);
        showToast(`Lucky Box Pool Won! +${formatCoins(payout)} Coins`, 'success');
      } else {
        playCrashBuzz(state.settings.soundEffects);
        showToast('Another player won this Lucky Box draw.', 'warning');
      }
    },
    [state.settings.soundEffects, showToast]
  );

  const handleBetRoundComplete = useCallback(
    (gameTitle: string, bet: number, payout: number, levelLabel: string, cashedOut: boolean) => {
      const delta = cashedOut ? payout - bet : -bet;
      const tx: TransactionItem = {
        id: `tx-bet-${Date.now()}`,
        title: cashedOut ? `${gameTitle} Win (${levelLabel})` : `${gameTitle} (${levelLabel})`,
        subtitle: cashedOut ? `Bet ${bet} · Won ${payout}` : `Bet ${bet} lost`,
        amount: delta,
        type: 'game',
        status: cashedOut ? 'Won' : 'Completed',
        timestamp: `Today, ${nowTimeLabel()}`,
      };
      setState((prev) => ({
        ...prev,
        coins: Math.max(0, prev.coins + delta),
        gamesPlayedCount: prev.gamesPlayedCount + 1,
        transactions: [tx, ...prev.transactions].slice(0, 60),
      }));
      if (cashedOut) {
        playWinFanfare(state.settings.soundEffects);
        showToast(`${gameTitle} Cashed Out: +${formatCoins(payout)} Coins!`, 'success');
      } else {
        playCrashBuzz(state.settings.soundEffects);
        showToast(`${gameTitle} round ended at ${levelLabel}.`, 'warning');
      }
    },
    [state.settings.soundEffects, showToast]
  );

  const handleDepositCoins = useCallback(
    (totalCoins: number, methodLabel: string, refNote: string) => {
      const tx: TransactionItem = {
        id: `tx-dep-${Date.now()}`,
        title: `Deposit · ${methodLabel}`,
        subtitle: `Demo ref: ${refNote}`,
        amount: totalCoins,
        type: 'deposit',
        status: 'Completed',
        timestamp: `Today, ${nowTimeLabel()}`,
      };
      setState((prev) => ({
        ...prev,
        coins: prev.coins + totalCoins,
        transactions: [tx, ...prev.transactions].slice(0, 60),
      }));
      playWinFanfare(state.settings.soundEffects);
      showToast(`Demo deposit credited: +${formatCoins(totalCoins)} Coins!`, 'success');
    },
    [state.settings.soundEffects, showToast]
  );

  const handleCrashRoundComplete = useCallback(
    (bet: number, payout: number, crashPoint: number, cashedOut: boolean) => {
      const delta = cashedOut ? payout - bet : -bet;
      const tx: TransactionItem = {
        id: `tx-crash-${Date.now()}`,
        title: cashedOut ? `Crash Cashout (${crashPoint.toFixed(2)}x)` : `Crash Round (${crashPoint.toFixed(2)}x)`,
        subtitle: cashedOut ? `Bet ${bet} · Won ${payout}` : `Bet ${bet} lost`,
        amount: delta,
        type: 'game',
        status: cashedOut ? 'Won' : 'Completed',
        timestamp: `Today, ${nowTimeLabel()}`,
      };
      setState((prev) => ({
        ...prev,
        coins: Math.max(0, prev.coins + delta),
        gamesPlayedCount: prev.gamesPlayedCount + 1,
        crashHistory: [crashPoint, ...prev.crashHistory].slice(0, 10),
        transactions: [tx, ...prev.transactions].slice(0, 60),
      }));
      if (cashedOut) {
        playWinFanfare(state.settings.soundEffects);
        showToast(`Cashed out ${formatCoins(payout)} Coins!`, 'success');
      } else {
        playCrashBuzz(state.settings.soundEffects);
        showToast(`Plane flew away at ${crashPoint.toFixed(2)}x.`, 'warning');
      }
    },
    [state.settings.soundEffects, showToast]
  );

  const handleMemoryOrPuzzleWin = useCallback(
    (gameTitle: string, reward: number, moves: number) => {
      const tx: TransactionItem = {
        id: `tx-game-${Date.now()}`,
        title: `${gameTitle} Win`,
        subtitle: `Completed in ${moves} moves`,
        amount: reward,
        type: 'game',
        status: 'Won',
        timestamp: `Today, ${nowTimeLabel()}`,
      };
      setState((prev) => ({
        ...prev,
        coins: prev.coins + reward,
        gamesPlayedCount: prev.gamesPlayedCount + 1,
        transactions: [tx, ...prev.transactions].slice(0, 60),
      }));
      playWinFanfare(state.settings.soundEffects);
      showToast(`${gameTitle} complete! +${reward} Coins`, 'success');
    },
    [state.settings.soundEffects, showToast]
  );

  const handleClaimAdReward = useCallback(
    (reward: number) => {
      const tx: TransactionItem = {
        id: `tx-ad-${Date.now()}`,
        title: 'Video Ad Reward',
        subtitle: 'Demo clip completed',
        amount: reward,
        type: 'earn',
        status: 'Completed',
        timestamp: `Today, ${nowTimeLabel()}`,
      };
      setState((prev) => ({
        ...prev,
        coins: prev.coins + reward,
        adsWatchedToday: prev.adsWatchedToday + 1,
        spinsRemaining: prev.spinsRemaining + 1,
        transactions: [tx, ...prev.transactions].slice(0, 60),
      }));
      playCoinChime(state.settings.soundEffects);
      showToast(`Earned +${reward} Coins and +1 Bonus Spin!`, 'success');
    },
    [state.settings.soundEffects, showToast]
  );

  const handleSimulateInvite = useCallback(() => {
    const nextName = DEMO_INVITE_NAMES[state.referrals.length % DEMO_INVITE_NAMES.length];
    const tx: TransactionItem = {
      id: `tx-ref-${Date.now()}`,
      title: 'Referral Reward',
      subtitle: `Invited ${nextName} (demo)`,
      amount: REFERRAL_REWARD_COINS,
      type: 'referral',
      status: 'Completed',
      timestamp: `Today, ${nowTimeLabel()}`,
    };
    setState((prev) => ({
      ...prev,
      coins: prev.coins + REFERRAL_REWARD_COINS,
      referrals: [
        {
          id: `ref-${Date.now()}`,
          name: nextName,
          joinedAt: 'Just now',
          reward: REFERRAL_REWARD_COINS,
          status: 'Verified',
        },
        ...prev.referrals,
      ],
      transactions: [tx, ...prev.transactions].slice(0, 60),
    }));
    playWinFanfare(state.settings.soundEffects);
    showToast(`Demo referral verified: +${REFERRAL_REWARD_COINS} Coins!`, 'success');
  }, [state.referrals.length, state.settings.soundEffects, showToast]);

  const handleWithdraw = useCallback(
    (method: PaymentMethodId, amount: number, accountNumber: string, holderName: string) => {
      const label =
        method === 'easypaisa'
          ? 'Easypaisa'
          : method === 'jazzcash'
          ? 'JazzCash'
          : method === 'sadapay'
          ? 'SadaPay / NayaPay'
          : method === 'card'
          ? 'Card'
          : 'Bank Transfer';
      const masked = accountNumber.length > 4 ? `•••${accountNumber.slice(-4)}` : accountNumber;
      const tx: TransactionItem = {
        id: `tx-wd-${Date.now()}`,
        title: `Withdrawal · ${label}`,
        subtitle: `${holderName} (${masked})`,
        amount: -amount,
        type: 'withdraw',
        status: 'Pending Demo',
        timestamp: `Today, ${nowTimeLabel()}`,
      };
      setState((prev) => ({
        ...prev,
        coins: Math.max(0, prev.coins - amount),
        transactions: [tx, ...prev.transactions].slice(0, 60),
      }));
      playCoinChime(state.settings.soundEffects);
      showToast(`Demo withdrawal request submitted (${formatCoins(amount)} Coins).`, 'info');
    },
    [state.settings.soundEffects, showToast]
  );

  const handleUpdateSettings = useCallback((partial: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...partial,
      },
    }));
  }, []);

  const handleMarkAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const handleResetDemoData = useCallback(() => {
    setState(INITIAL_APP_STATE);
    showToast('Demo data reset to initial state.', 'info');
  }, [showToast]);

  if (showSplash) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  if (currentPage === 'crash') {
    const myCrashBets = state.transactions.filter(
      (t) => t.type === 'game' && t.title.toLowerCase().includes('crash')
    );
    return (
      <CrashGameView
        coins={state.coins}
        history={state.crashHistory}
        myBets={myCrashBets}
        soundEnabled={state.settings.soundEffects}
        onToggleSound={() =>
          handleUpdateSettings({ soundEffects: !state.settings.soundEffects })
        }
        onExit={() => navigate('games')}
        onRoundComplete={handleCrashRoundComplete}
        toast={toast}
        onDismissToast={() => setToast(null)}
      />
    );
  }

  if (currentPage === 'building') {
    return (
      <BuildingGameView
        coins={state.coins}
        soundEnabled={state.settings.soundEffects}
        onToggleSound={() =>
          handleUpdateSettings({ soundEffects: !state.settings.soundEffects })
        }
        onExit={() => navigate('games')}
        onRoundComplete={(bet, payout, floor, cashed) =>
          handleBetRoundComplete('Tower Builder', bet, payout, `F${floor}`, cashed)
        }
        onNavigateStore={() => navigate('store')}
      />
    );
  }

  if (currentPage === 'chicken') {
    return (
      <ChickenGameView
        coins={state.coins}
        soundEnabled={state.settings.soundEffects}
        onToggleSound={() =>
          handleUpdateSettings({ soundEffects: !state.settings.soundEffects })
        }
        onExit={() => navigate('games')}
        onRoundComplete={(bet, payout, lane, cashed) =>
          handleBetRoundComplete('Chicken Road', bet, payout, `L${lane}`, cashed)
        }
        onNavigateStore={() => navigate('store')}
      />
    );
  }

  const unreadCount = state.notifications.filter((n) => !n.read).length;

  return (
    <AppShell
      currentPage={currentPage}
      onNavigate={navigate}
      coins={state.coins}
      userName={state.userName}
      notifications={state.notifications}
      onMarkAllRead={handleMarkAllNotificationsRead}
      toast={toast}
      onDismissToast={() => setToast(null)}
      demoDisclaimer={UI_STRINGS[state.settings.language].demoDisclaimer}
      notifOpen={notifOpen}
      onSetNotifOpen={setNotifOpen}
    >
      {currentPage === 'home' ? (
        <HomeView
          coins={state.coins}
          userName={state.userName}
          language={state.settings.language}
          unreadCount={unreadCount}
          bonusAvailable={bonusAvailable}
          bonusCountdown={bonusCountdown}
          tasks={SEED_TASKS}
          completedTaskIds={state.completedTaskIds}
          spinsRemaining={state.spinsRemaining}
          onNavigate={navigate}
          onClaimBonus={handleClaimDailyBonus}
          onOpenNotifications={() => setNotifOpen(true)}
          onStartTask={(task) => {
            if (task.actionType === 'open-ads') {
              navigate('ads');
            } else {
              navigate('tasks');
            }
          }}
        />
      ) : null}

      {currentPage === 'tasks' ? (
        <TasksView
          tasks={SEED_TASKS}
          completedTaskIds={state.completedTaskIds}
          spinsRemaining={state.spinsRemaining}
          onCompleteTask={handleCompleteTask}
          onOpenAds={() => navigate('ads')}
          onOpenSpin={() => navigate('spin')}
        />
      ) : null}

      {currentPage === 'games' ? <GamesView onNavigate={navigate} /> : null}

      {currentPage === 'spin' ? (
        <SpinWheelView
          spinsRemaining={state.spinsRemaining}
          onSpinReward={handleSpinReward}
          onWatchAdForSpin={() => navigate('ads')}
        />
      ) : null}

      {currentPage === 'lucky-box' ? (
        <LuckyBoxView
          coins={state.coins}
          boxesRemaining={state.luckyBoxesRemaining}
          onPoolComplete={handleLuckyBoxPoolComplete}
          onNavigateStore={() => navigate('store')}
        />
      ) : null}

      {currentPage === 'store' ? (
        <StoreView coins={state.coins} onDepositCoins={handleDepositCoins} />
      ) : null}

      {currentPage === 'memory' ? (
        <MemoryGameView
          onWin={(reward, moves) => handleMemoryOrPuzzleWin('Memory Game', reward, moves)}
        />
      ) : null}

      {currentPage === 'puzzle' ? (
        <PuzzleGameView
          onWin={(reward, moves) => handleMemoryOrPuzzleWin('Sliding Puzzle', reward, moves)}
        />
      ) : null}

      {currentPage === 'quiz' ? (
        <ImageQuizGameView
          onQuizComplete={(totalReward, correctCount, totalQuestions) => {
            if (totalReward > 0) {
              const tx: TransactionItem = {
                id: `tx-quiz-${Date.now()}`,
                title: 'Photo Quiz Reward',
                subtitle: `${correctCount}/${totalQuestions} correct`,
                amount: totalReward,
                type: 'game',
                status: 'Won',
                timestamp: `Today, ${nowTimeLabel()}`,
              };
              setState((prev) => ({
                ...prev,
                coins: prev.coins + totalReward,
                gamesPlayedCount: prev.gamesPlayedCount + 1,
                transactions: [tx, ...prev.transactions].slice(0, 60),
              }));
              playWinFanfare(state.settings.soundEffects);
              showToast(`Photo Quiz won +${totalReward} Coins!`, 'success');
            }
          }}
        />
      ) : null}

      {currentPage === 'ads' ? (
        <ViewAdsView
          adsWatchedToday={state.adsWatchedToday}
          maxAdsPerDay={state.maxAdsPerDay}
          onClaimAdReward={handleClaimAdReward}
        />
      ) : null}

      {currentPage === 'refer' ? (
        <ReferEarnView
          referralCode={state.referralCode}
          referrals={state.referrals}
          onCopySuccess={(msg) => showToast(msg, 'success')}
          onSimulateInvite={handleSimulateInvite}
        />
      ) : null}

      {currentPage === 'wallet' ? (
        <WithdrawView
          coins={state.coins}
          userName={state.userName}
          onWithdraw={handleWithdraw}
          onDepositCoins={handleDepositCoins}
          onNavigate={navigate}
        />
      ) : null}

      {currentPage === 'transactions' ? (
        <TransactionsView transactions={state.transactions} />
      ) : null}

      {currentPage === 'daily-bonus' ? (
        <DailyBonusView
          available={bonusAvailable}
          countdown={bonusCountdown}
          streak={state.dailyStreak}
          onClaim={handleClaimDailyBonus}
          onOpenAds={() => navigate('ads')}
        />
      ) : null}

      {currentPage === 'leaderboard' ? (
        <LeaderboardView userName={state.userName} userCoins={state.coins} />
      ) : null}

      {currentPage === 'profile' ? (
        <ProfileView
          userName={state.userName}
          userId={state.userId}
          coins={state.coins}
          tasksCompletedCount={state.tasksCompletedCount}
          gamesPlayedCount={state.gamesPlayedCount}
          onNavigate={navigate}
        />
      ) : null}

      {currentPage === 'settings' ? (
        <SettingsView
          settings={state.settings}
          onUpdateSettings={handleUpdateSettings}
          onNavigate={navigate}
          onResetDemoData={handleResetDemoData}
        />
      ) : null}

      {currentPage === 'support' ||
      currentPage === 'privacy' ||
      currentPage === 'terms' ||
      currentPage === 'about' ? (
        <SupportLegalView mode={currentPage} />
      ) : null}
    </AppShell>
  );
}
