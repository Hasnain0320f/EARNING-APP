import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyTaskCompletion,
  buildSortedLeaderboard,
  calculateCrashPayout,
  calculateLuckyBoxPoolShare,
  calculateQuizReward,
  calculateWheelRotation,
  canClaimDailyBonus,
  clampCrashBet,
  createShuffledPuzzle,
  DAILY_BONUS_COOLDOWN_MS,
  evaluateTowerDrop,
  filterAndSortCrashTopWins,
  formatCoins,
  formatCountdown,
  getBuildingFloorMultiplier,
  getChickenCrashChance,
  getChickenLaneMultiplier,
  getCrashMultiplierTier,
  getDailyBonusRemainingMs,
  getDailyBonusReward,
  isPuzzleSolved,
  movePuzzleTile,
  pickBuildingTrapColumn,
  pickHardLuckyBoxWinnerIndex,
  pickLuckyBoxReward,
  sampleCrashPoint,
  shouldAutoCashOut,
  validateDeposit,
  validateWithdrawal,
  WHEEL_SEGMENTS,
} from './rewardsLogic';
import type { AppState } from '../types';

test('formatCoins formats numbers cleanly and prevents negative output', () => {
  assert.equal(formatCoins(1250), '1,250');
  assert.equal(formatCoins(0), '0');
  assert.equal(formatCoins(-50), '0');
});

test('daily bonus eligibility and countdown math work accurately', () => {
  const now = 1_000_000_000;
  assert.equal(canClaimDailyBonus(null, now), true);
  assert.equal(getDailyBonusRemainingMs(null, now), 0);

  const justClaimed = now - 5_000;
  assert.equal(canClaimDailyBonus(justClaimed, now), false);
  assert.equal(getDailyBonusRemainingMs(justClaimed, now), DAILY_BONUS_COOLDOWN_MS - 5_000);
  assert.equal(formatCountdown(3_661_000), '01:01:01');

  const readyAgain = now - DAILY_BONUS_COOLDOWN_MS;
  assert.equal(canClaimDailyBonus(readyAgain, now), true);
  assert.equal(getDailyBonusReward(0), 100);
  assert.equal(getDailyBonusReward(3), 145);
});

test('wheel rotation aligns targeted segment center under top pointer', () => {
  const segCount = WHEEL_SEGMENTS.length;
  const segAngle = 360 / segCount;
  for (let i = 0; i < segCount; i++) {
    const finalAngle = calculateWheelRotation(45, i, 5);
    assert.ok(finalAngle >= 45 + 5 * 360);
    const pointerPosition = (360 - (finalAngle % 360)) % 360;
    const expectedCenter = i * segAngle + segAngle / 2;
    assert.ok(
      Math.abs(pointerPosition - expectedCenter) < 0.001,
      `Segment ${i} expected center ${expectedCenter}, got ${pointerPosition}`
    );
  }
});

test('lucky box reward picker and crash payout math stay bounded', () => {
  assert.equal(pickLuckyBoxReward(0.1), 75);
  assert.equal(pickLuckyBoxReward(0.5), 150);
  assert.equal(pickLuckyBoxReward(0.99), 600);
  assert.equal(calculateCrashPayout(100, 2.35), 235);
  assert.equal(calculateCrashPayout(100, 0.9), 0);
  assert.equal(sampleCrashPoint(0.05) <= 1.18, true);
  assert.equal(sampleCrashPoint(0.4) >= 1.19 && sampleCrashPoint(0.4) <= 1.75, true);
  const cpHigh = sampleCrashPoint(0.98);
  assert.ok(cpHigh >= 4.41 && cpHigh <= 7.5);
});

test('withdrawal validation rejects invalid amounts, balances, and accounts', () => {
  assert.equal(validateWithdrawal(1250, 200, 'easypaisa', '03001234567', 'Hasnain').valid, false);
  assert.equal(validateWithdrawal(1250, 1500, 'jazzcash', '03001234567', 'Hasnain').valid, false);
  assert.equal(validateWithdrawal(1250, 500, 'jazzcash', '12345', 'Hasnain').valid, false);
  assert.equal(validateWithdrawal(1250, 500, 'bank', '12345678', 'Hasnain').valid, false);
  assert.equal(validateWithdrawal(1250, 500, 'easypaisa', '03001234567', '').valid, false);
  assert.equal(validateWithdrawal(1250, 500, 'easypaisa', '03001234567', 'Hasnain Khan').valid, true);
  assert.equal(validateWithdrawal(1250, 1000, 'bank', '0123456789012', 'Hasnain Khan').valid, true);
  assert.equal(validateWithdrawal(1250, 500, 'sadapay', '03001234567', 'Hasnain Khan').valid, true);
  assert.equal(validateWithdrawal(1250, 500, 'card', '411111', 'Hasnain Khan').valid, false);
  assert.equal(validateWithdrawal(1250, 500, 'card', '4111111111111111', 'Hasnain Khan').valid, true);
});

test('applyTaskCompletion is idempotent and updates balance and history', () => {
  const baseState: AppState = {
    coins: 1250,
    userName: 'Hasnain Khan',
    userId: 'PR12345',
    referralCode: 'PRIME123',
    completedTaskIds: [],
    tasksCompletedCount: 25,
    gamesPlayedCount: 5,
    dailyBonusLastClaimedAt: null,
    dailyStreak: 0,
    spinsRemaining: 2,
    luckyBoxesRemaining: 3,
    adsWatchedToday: 0,
    maxAdsPerDay: 5,
    referrals: [],
    transactions: [],
    notifications: [],
    settings: { notifications: true, soundEffects: true, darkMode: true, language: 'en' },
    crashHistory: [],
  };

  const once = applyTaskCompletion(baseState, 'task-app', 'Explore App', 500, 'Just now');
  assert.equal(once.coins, 1750);
  assert.equal(once.tasksCompletedCount, 26);
  assert.equal(once.transactions.length, 1);

  const twice = applyTaskCompletion(once, 'task-app', 'Explore App', 500, 'Just now');
  assert.equal(twice.coins, 1750);
  assert.equal(twice.transactions.length, 1);
});

test('leaderboard sorts descending with live current user rank', () => {
  const sorted = buildSortedLeaderboard(
    [
      { id: '1', name: 'Ali Khan', coins: 12500, avatarTone: '', initials: 'AK' },
      { id: '2', name: 'Zain', coins: 10200, avatarTone: '', initials: 'ZN' },
      { id: '3', name: 'Asif', coins: 7200, avatarTone: '', initials: 'AS' },
    ],
    'Hasnain Khan',
    8000,
    0
  );
  assert.equal(sorted[0].name, 'Ali Khan');
  assert.equal(sorted[2].isCurrentUser, true);
  assert.equal(sorted[3].name, 'Asif');
});

test('sliding puzzle shuffles cleanly and detects solved state', () => {
  const solved = [1, 2, 3, 4, 5, 6, 7, 8, 0];
  assert.equal(isPuzzleSolved(solved), true);
  const shuffled = createShuffledPuzzle(20);
  assert.equal(shuffled.length, 9);
  assert.equal(isPuzzleSolved(shuffled), false);

  const oneMoveAway = [1, 2, 3, 4, 5, 6, 7, 0, 8];
  const moved = movePuzzleTile(oneMoveAway, 8);
  assert.equal(isPuzzleSolved(moved), true);
  // Illegal move leaves board unchanged
  assert.deepEqual(movePuzzleTile(oneMoveAway, 0), oneMoveAway);
});

test('image quiz reward applies streak and speed bonuses accurately', () => {
  assert.equal(calculateQuizReward(60, 0, 3), 60);
  assert.equal(calculateQuizReward(60, 2, 12), 110);
  assert.equal(calculateQuizReward(60, 10, 6), 145);
});

test('crash auto-cashout and bet clamp handle edge values safely', () => {
  assert.equal(shouldAutoCashOut(2.0, false, 1.5), false);
  assert.equal(shouldAutoCashOut(1.4, true, 1.5), false);
  assert.equal(shouldAutoCashOut(1.5, true, 1.5), true);
  assert.equal(clampCrashBet(5, 1000), 10);
  assert.equal(clampCrashBet(5000, 1000), 1000);
  assert.equal(clampCrashBet(250, 1000), 250);
});

test('crash multiplier tiers and top wins sorting behave deterministically', () => {
  assert.equal(getCrashMultiplierTier(1.49), 'low');
  assert.equal(getCrashMultiplierTier(3.11), 'mid');
  assert.equal(getCrashMultiplierTier(12.5), 'high');

  const sample = [
    { id: '1', user: 'a***1', bet: 100, coeff: 5, win: 500, period: 'day' as const, avatarTone: '', initials: 'A1' },
    { id: '2', user: 'b***2', bet: 50, coeff: 100, win: 5000, period: 'day' as const, avatarTone: '', initials: 'B2' },
    { id: '3', user: 'c***3', bet: 1000, coeff: 8, win: 8000, period: 'month' as const, avatarTone: '', initials: 'C3' },
  ];

  const dayHuge = filterAndSortCrashTopWins(sample, 'day', 'huge');
  assert.equal(dayHuge.length, 2);
  assert.equal(dayHuge[0].id, '2');

  const monthBiggest = filterAndSortCrashTopWins(sample, 'month', 'biggest');
  assert.equal(monthBiggest.length, 3);
  assert.equal(monthBiggest[0].id, '3');

  const yearCoeff = filterAndSortCrashTopWins(sample, 'year', 'coeff');
  assert.equal(yearCoeff[0].id, '2');
});

test('building tower, chicken road, lucky box pool, and deposits calculate accurately', () => {
  assert.equal(getBuildingFloorMultiplier(0), 1.1);
  assert.equal(getBuildingFloorMultiplier(2), 1.5);
  assert.equal(getBuildingFloorMultiplier(4), 2.0);
  assert.equal(getBuildingFloorMultiplier(10), 10.0);
  assert.equal(getBuildingFloorMultiplier(11), 12.5);
  assert.equal(pickBuildingTrapColumn(3, 0.7), 2);
  assert.equal(evaluateTowerDrop(3, 78).perfect, true);
  assert.equal(evaluateTowerDrop(25, 78).landed, true);
  assert.equal(evaluateTowerDrop(60, 78).landed, false);

  assert.equal(getChickenLaneMultiplier(0, 'easy'), 1.15);
  assert.ok(getChickenLaneMultiplier(3, 'hardcore') > getChickenLaneMultiplier(3, 'hard'));
  assert.ok(getChickenCrashChance('hardcore') > getChickenCrashChance('hard'));

  assert.equal(calculateLuckyBoxPoolShare(1000, 1), 950);
  assert.equal(calculateLuckyBoxPoolShare(1000, 2), 475);
  assert.equal(pickHardLuckyBoxWinnerIndex(6, 0, 0.02), 0);
  assert.notEqual(pickHardLuckyBoxWinnerIndex(6, 0, 0.5), 0);

  assert.equal(validateDeposit(50, 'ref123').valid, false);
  assert.equal(validateDeposit(500, 'ab').valid, false);
  assert.equal(validateDeposit(500, 'DEP-1234').valid, true);
});



