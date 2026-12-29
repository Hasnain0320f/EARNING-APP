import type {
  AppState,
  LeaderboardEntry,
  PaymentMethodId,
  TransactionItem,
} from '../types';

export const DAILY_BONUS_AMOUNT = 100;
export const DAILY_BONUS_COOLDOWN_MS = 24 * 60 * 60 * 1000;
export const MIN_WITHDRAWAL_COINS = 500;
export const REFERRAL_REWARD_COINS = 500;
export const AD_REWARD_COINS = 100;
export const MEMORY_WIN_REWARD = 150;
export const PUZZLE_WIN_REWARD = 200;

export interface WheelSegment {
  label: string;
  reward: number;
  color: string;
  accent: string;
}

export const WHEEL_SEGMENTS: WheelSegment[] = [
  { label: '100', reward: 100, color: '#8f30f5', accent: '#ffffff' },
  { label: '50', reward: 50, color: '#ffcf24', accent: '#28104a' },
  { label: '250', reward: 250, color: '#0ea5e9', accent: '#ffffff' },
  { label: '500', reward: 500, color: '#ff527b', accent: '#ffffff' },
  { label: '75', reward: 75, color: '#10b981', accent: '#ffffff' },
  { label: '1000', reward: 1000, color: '#ff8a1f', accent: '#28104a' },
  { label: '150', reward: 150, color: '#6d28d9', accent: '#ffffff' },
  { label: '200', reward: 200, color: '#ec4899', accent: '#ffffff' },
];

export function formatCoins(value: number): string {
  return Math.max(0, Math.floor(value)).toLocaleString('en-US');
}

export function canClaimDailyBonus(lastClaimedAt: number | null, nowMs: number): boolean {
  if (lastClaimedAt === null) return true;
  return nowMs - lastClaimedAt >= DAILY_BONUS_COOLDOWN_MS;
}

export function getDailyBonusRemainingMs(lastClaimedAt: number | null, nowMs: number): number {
  if (lastClaimedAt === null) return 0;
  const elapsed = nowMs - lastClaimedAt;
  return Math.max(0, DAILY_BONUS_COOLDOWN_MS - elapsed);
}

export function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((n) => String(n).padStart(2, '0')).join(':');
}

export function getDailyBonusReward(currentStreak: number): number {
  // Base 100 coins + small streak bonus capped nicely
  const bonus = Math.min(currentStreak, 6) * 15;
  return DAILY_BONUS_AMOUNT + bonus;
}

export function calculateWheelRotation(
  currentRotationDeg: number,
  targetSegmentIndex: number,
  fullSpins = 5
): number {
  const segmentAngle = 360 / WHEEL_SEGMENTS.length;
  const normalizedIndex =
    ((targetSegmentIndex % WHEEL_SEGMENTS.length) + WHEEL_SEGMENTS.length) %
    WHEEL_SEGMENTS.length;
  // Pointer is at top (0 deg). Segment i starts at i * segmentAngle clockwise.
  // Its center is at i * segmentAngle + segmentAngle / 2.
  const targetCenter = normalizedIndex * segmentAngle + segmentAngle / 2;
  const desiredMod = (360 - targetCenter) % 360;
  const currentMod = ((currentRotationDeg % 360) + 360) % 360;
  const delta = (desiredMod - currentMod + 360) % 360;
  return currentRotationDeg + fullSpins * 360 + delta;
}

export function pickLuckyBoxReward(roll01: number): number {
  const clamped = Math.max(0, Math.min(0.999999, roll01));
  if (clamped < 0.35) return 75;
  if (clamped < 0.65) return 150;
  if (clamped < 0.85) return 250;
  if (clamped < 0.96) return 400;
  return 600;
}

export function calculateCrashPayout(bet: number, multiplier: number): number {
  if (bet <= 0 || multiplier < 1) return 0;
  return Math.floor(bet * multiplier);
}

export function sampleCrashPoint(roll01: number): number {
  const r = Math.max(0.001, Math.min(0.999, roll01));
  // Tighter demo odds: frequent small/early crashes, rare high multipliers
  if (r < 0.14) {
    // 14% instant / very early fly-away (1.03x - 1.18x)
    return Math.round((1.03 + (r / 0.14) * 0.15) * 100) / 100;
  }
  if (r < 0.62) {
    // 48% low flights (1.19x - 1.75x)
    return Math.round((1.19 + ((r - 0.14) / 0.48) * 0.56) * 100) / 100;
  }
  if (r < 0.87) {
    // 25% medium flights (1.76x - 2.65x)
    return Math.round((1.76 + ((r - 0.62) / 0.25) * 0.89) * 100) / 100;
  }
  if (r < 0.96) {
    // 9% rare flights (2.66x - 4.40x)
    return Math.round((2.66 + ((r - 0.87) / 0.09) * 1.74) * 100) / 100;
  }
  // 4% lucky sky flights (4.41x - 7.50x)
  return Math.round((4.41 + ((r - 0.96) / 0.04) * 3.09) * 100) / 100;
}

export interface WithdrawalValidationResult {
  valid: boolean;
  error?: string;
}

export function validateWithdrawal(
  coinsBalance: number,
  amountRaw: number,
  method: PaymentMethodId,
  accountNumber: string,
  accountHolder: string
): WithdrawalValidationResult {
  const trimmedAccount = accountNumber.trim();
  const trimmedHolder = accountHolder.trim();

  if (!Number.isFinite(amountRaw) || amountRaw <= 0) {
    return { valid: false, error: 'Enter a valid coin amount to withdraw.' };
  }
  if (Math.floor(amountRaw) < MIN_WITHDRAWAL_COINS) {
    return {
      valid: false,
      error: `Minimum withdrawal is ${formatCoins(MIN_WITHDRAWAL_COINS)} Coins.`,
    };
  }
  if (Math.floor(amountRaw) > coinsBalance) {
    return { valid: false, error: 'Insufficient coin balance for this withdrawal.' };
  }
  if (trimmedHolder.length < 2) {
    return { valid: false, error: 'Enter the account holder name.' };
  }
  const minDigits = method === 'card' ? 12 : method === 'bank' ? 10 : 11;
  const digitsOnly = trimmedAccount.replace(/\D/g, '');
  if (digitsOnly.length < minDigits) {
    return {
      valid: false,
      error:
        method === 'card'
          ? 'Enter a valid demo card number (at least 12 digits).'
          : method === 'bank'
          ? 'Enter a valid bank account number (at least 10 digits).'
          : 'Enter a valid mobile wallet number (11 digits).',
    };
  }
  return { valid: true };
}

export function applyTaskCompletion(
  state: AppState,
  taskId: string,
  taskTitle: string,
  reward: number,
  timestampLabel: string
): AppState {
  if (state.completedTaskIds.includes(taskId)) {
    return state;
  }
  const newTx: TransactionItem = {
    id: `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title: taskTitle,
    subtitle: 'Task completed',
    amount: reward,
    type: 'earn',
    status: 'Completed',
    timestamp: timestampLabel,
  };
  return {
    ...state,
    coins: state.coins + reward,
    completedTaskIds: [...state.completedTaskIds, taskId],
    tasksCompletedCount: state.tasksCompletedCount + 1,
    transactions: [newTx, ...state.transactions].slice(0, 60),
  };
}

export function buildSortedLeaderboard(
  baseEntries: LeaderboardEntry[],
  userName: string,
  userCoins: number,
  bonusOffset = 0
): LeaderboardEntry[] {
  const withoutUser = baseEntries.filter((e) => !e.isCurrentUser);
  const currentUserEntry: LeaderboardEntry = {
    id: 'current-user',
    name: userName.split(' ')[0] || 'You',
    coins: userCoins + bonusOffset,
    avatarTone: 'from-violet-500 to-fuchsia-500',
    initials: userName
      .split(' ')
      .map((s) => s[0])
      .join('')
      .slice(0, 2)
      .toUpperCase(),
    isCurrentUser: true,
  };
  return [...withoutUser, currentUserEntry].sort((a, b) => b.coins - a.coins);
}

export function isPuzzleSolved(tiles: number[]): boolean {
  if (tiles.length !== 9) return false;
  for (let i = 0; i < 8; i++) {
    if (tiles[i] !== i + 1) return false;
  }
  return tiles[8] === 0;
}

export function getMovableNeighbors(emptyIndex: number): number[] {
  const row = Math.floor(emptyIndex / 3);
  const col = emptyIndex % 3;
  const neighbors: number[] = [];
  if (row > 0) neighbors.push(emptyIndex - 3);
  if (row < 2) neighbors.push(emptyIndex + 3);
  if (col > 0) neighbors.push(emptyIndex - 1);
  if (col < 2) neighbors.push(emptyIndex + 1);
  return neighbors;
}

export function createShuffledPuzzle(steps = 28): number[] {
  const board = [1, 2, 3, 4, 5, 6, 7, 8, 0];
  let emptyIndex = 8;
  let lastEmpty = -1;
  for (let i = 0; i < steps; i++) {
    const candidates = getMovableNeighbors(emptyIndex).filter((n) => n !== lastEmpty);
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    board[emptyIndex] = board[pick];
    board[pick] = 0;
    lastEmpty = emptyIndex;
    emptyIndex = pick;
  }
  if (isPuzzleSolved(board)) {
    // Guarantee non-solved start with a simple swap pair move
    board[8] = board[7];
    board[7] = 0;
  }
  return board;
}

export function movePuzzleTile(tiles: number[], tileIndex: number): number[] {
  const emptyIndex = tiles.indexOf(0);
  if (emptyIndex === -1) return tiles;
  const movable = getMovableNeighbors(emptyIndex);
  if (!movable.includes(tileIndex)) return tiles;
  const next = [...tiles];
  next[emptyIndex] = next[tileIndex];
  next[tileIndex] = 0;
  return next;
}

export function calculateQuizReward(baseReward: number, streak: number, timeLeftSec: number): number {
  const streakBonus = Math.min(streak, 5) * 15;
  const speedBonus = timeLeftSec >= 10 ? 20 : timeLeftSec >= 5 ? 10 : 0;
  return Math.max(0, Math.floor(baseReward + streakBonus + speedBonus));
}

export function shouldAutoCashOut(
  currentMultiplier: number,
  autoCashOutEnabled: boolean,
  autoCashOutTarget: number
): boolean {
  if (!autoCashOutEnabled || !Number.isFinite(autoCashOutTarget) || autoCashOutTarget < 1.1) {
    return false;
  }
  return currentMultiplier >= autoCashOutTarget;
}

export function clampCrashBet(value: number, maxBalance: number): number {
  const minBet = 10;
  if (!Number.isFinite(value)) return minBet;
  if (maxBalance < minBet) return Math.max(0, Math.floor(maxBalance));
  return Math.max(minBet, Math.min(Math.floor(maxBalance), Math.floor(value)));
}

export type CrashMultiplierTier = 'low' | 'mid' | 'high';

export function getCrashMultiplierTier(multiplier: number): CrashMultiplierTier {
  if (multiplier >= 10) return 'high';
  if (multiplier >= 2) return 'mid';
  return 'low';
}

export interface CrashTopWinEntry {
  id: string;
  user: string;
  bet: number;
  coeff: number;
  win: number;
  period: 'day' | 'month' | 'year';
  avatarTone: string;
  initials: string;
}

export type CrashTopCategory = 'huge' | 'biggest' | 'coeff';

export function filterAndSortCrashTopWins(
  entries: CrashTopWinEntry[],
  period: 'day' | 'month' | 'year',
  category: CrashTopCategory
): CrashTopWinEntry[] {
  const filtered = entries.filter((e) =>
    period === 'year' ? true : period === 'month' ? e.period !== 'year' : e.period === 'day'
  );
  return [...filtered].sort((a, b) => {
    if (category === 'coeff') return b.coeff - a.coeff;
    if (category === 'biggest') return b.win - a.win;
    return b.win / Math.max(1, b.bet) - a.win / Math.max(1, a.bet);
  });
}

// Building Tower Betting Game (Crane Physics)
export const BUILDING_MULTIPLIERS = [
  1.1, 1.25, 1.5, 1.75, 2.0, 2.5, 3.25, 4.5, 6.0, 8.0, 10.0,
];

export function getBuildingFloorMultiplier(floorIndex: number): number {
  if (floorIndex < 0) return 1;
  if (floorIndex < BUILDING_MULTIPLIERS.length) return BUILDING_MULTIPLIERS[floorIndex];
  const extra = floorIndex - (BUILDING_MULTIPLIERS.length - 1);
  return Number((10.0 + extra * 2.5).toFixed(2));
}

export function pickBuildingTrapColumn(columns: number, roll01: number): number {
  const safeCols = Math.max(2, Math.floor(columns));
  const r = Math.max(0, Math.min(0.999999, roll01));
  return Math.floor(r * safeCols);
}

export interface TowerDropEvaluation {
  landed: boolean;
  perfect: boolean;
  tiltAngle: number;
  snappedOffset: number;
}

export function evaluateTowerDrop(offsetPx: number, blockWidthPx = 76): TowerDropEvaluation {
  const abs = Math.abs(offsetPx);
  const perfectThreshold = Math.max(6, blockWidthPx * 0.14);
  const maxSafeOffset = blockWidthPx * 0.56;
  if (abs > maxSafeOffset) {
    return {
      landed: false,
      perfect: false,
      tiltAngle: offsetPx >= 0 ? 34 : -34,
      snappedOffset: offsetPx,
    };
  }
  if (abs <= perfectThreshold) {
    return {
      landed: true,
      perfect: true,
      tiltAngle: 0,
      snappedOffset: 0,
    };
  }
  return {
    landed: true,
    perfect: false,
    tiltAngle: Number(((offsetPx / maxSafeOffset) * 14).toFixed(2)),
    snappedOffset: Math.round(offsetPx),
  };
}

// Chicken Road Betting Game
export type ChickenDifficulty = 'easy' | 'medium' | 'hard' | 'hardcore';

export const CHICKEN_LANE_MULTIPLIERS: Record<ChickenDifficulty, number[]> = {
  easy: [1.15, 1.38, 1.66, 2.02, 2.48, 3.1, 3.9, 5.0],
  medium: [1.28, 1.68, 2.25, 3.05, 4.15, 5.75, 8.1, 11.5],
  hard: [1.55, 2.45, 3.95, 6.4, 10.5, 17.5, 29.0, 48.0],
  hardcore: [1.95, 3.85, 8.2, 18.5, 44.0, 115.0, 320.0, 1000.0],
};

export function getChickenCrashChance(difficulty: ChickenDifficulty): number {
  if (difficulty === 'easy') return 0.24;
  if (difficulty === 'medium') return 0.36;
  if (difficulty === 'hard') return 0.5;
  return 0.68;
}

export function getChickenLaneMultiplier(
  laneIndex: number,
  difficulty: ChickenDifficulty
): number {
  if (laneIndex < 0) return 1;
  const list = CHICKEN_LANE_MULTIPLIERS[difficulty];
  return list[Math.min(laneIndex, list.length - 1)];
}

// Timed Lucky Box Pool Betting (Hard odds: player wins only ~8%–11% of draws)
export function calculateLuckyBoxPoolShare(totalPot: number, winnerCount = 1): number {
  if (totalPot <= 0 || winnerCount <= 0) return 0;
  // 5% house fee keeps pool balanced
  return Math.floor((totalPot * 0.95) / winnerCount);
}

export function pickHardLuckyBoxWinnerIndex(
  playerCount: number,
  yourIndex: number,
  roll01: number
): number {
  const safeCount = Math.max(2, Math.floor(playerCount));
  const r = Math.max(0, Math.min(0.999999, roll01));
  // Very tough odds: user only gets an 8% chance even with fewer seats
  const userWinChance = 0.08;
  if (r < userWinChance && yourIndex >= 0 && yourIndex < safeCount) {
    return yourIndex;
  }
  const rivalIndexes = Array.from({ length: safeCount }, (_, i) => i).filter(
    (i) => i !== yourIndex
  );
  const scaled = (r - userWinChance) / Math.max(0.01, 1 - userWinChance);
  const pick = Math.min(rivalIndexes.length - 1, Math.max(0, Math.floor(scaled * rivalIndexes.length)));
  return rivalIndexes[pick];
}

// Coins Store & Demo Deposit System
export interface CoinPackage {
  id: string;
  title: string;
  coins: number;
  bonusCoins: number;
  priceLabel: string;
  popular?: boolean;
  badge?: string;
}

export const COIN_STORE_PACKAGES: CoinPackage[] = [
  { id: 'pack-starter', title: 'Starter Pouch', coins: 500, bonusCoins: 0, priceLabel: '$0.99 demo' },
  {
    id: 'pack-popular',
    title: 'Player Pack',
    coins: 1500,
    bonusCoins: 250,
    priceLabel: '$2.49 demo',
    popular: true,
    badge: 'Popular',
  },
  {
    id: 'pack-pro',
    title: 'Pro Vault',
    coins: 4000,
    bonusCoins: 800,
    priceLabel: '$5.99 demo',
    badge: '+20% Bonus',
  },
  {
    id: 'pack-royal',
    title: 'Royal Chest',
    coins: 10000,
    bonusCoins: 2500,
    priceLabel: '$12.99 demo',
    badge: 'Best Value',
  },
];

export function validateDeposit(
  coinsAmount: number,
  referenceText: string
): { valid: boolean; error?: string } {
  if (!Number.isFinite(coinsAmount) || coinsAmount < 100) {
    return { valid: false, error: 'Minimum demo deposit is 100 coins.' };
  }
  if (referenceText.trim().length < 4) {
    return { valid: false, error: 'Enter at least 4 characters for the demo account/reference.' };
  }
  return { valid: true };
}



