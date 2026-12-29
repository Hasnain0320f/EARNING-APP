export type PageId =
  | 'home'
  | 'tasks'
  | 'games'
  | 'spin'
  | 'lucky-box'
  | 'crash'
  | 'building'
  | 'chicken'
  | 'store'
  | 'memory'
  | 'puzzle'
  | 'quiz'
  | 'ads'
  | 'refer'
  | 'wallet'
  | 'transactions'
  | 'profile'
  | 'leaderboard'
  | 'daily-bonus'
  | 'settings'
  | 'support'
  | 'privacy'
  | 'terms'
  | 'about';

export type TaskCategory = 'app' | 'survey' | 'social' | 'video';

export interface TaskItem {
  id: string;
  title: string;
  subtitle: string;
  duration: string;
  reward: number;
  category: TaskCategory;
  ctaLabel: string;
  iconKey: 'playstore' | 'video' | 'survey' | 'share' | 'social' | 'quiz';
  actionType: 'app-timer' | 'open-ads' | 'quiz' | 'share' | 'social-follow';
}

export type PaymentMethodId = 'easypaisa' | 'jazzcash' | 'bank' | 'sadapay' | 'card';

export interface TransactionItem {
  id: string;
  title: string;
  subtitle: string;
  amount: number; // positive = earned, negative = withdrawal/bet loss
  type: 'earn' | 'withdraw' | 'game' | 'referral' | 'bonus' | 'deposit';
  status: 'Completed' | 'Pending Demo' | 'Won' | 'Cashed Out';
  timestamp: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  timeAgo: string;
  read: boolean;
}

export interface ReferralEntry {
  id: string;
  name: string;
  joinedAt: string;
  reward: number;
  status: 'Verified' | 'Pending';
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  coins: number;
  avatarTone: string;
  initials: string;
  isCurrentUser?: boolean;
}

export type LeaderboardPeriod = 'today' | 'week' | 'month';
export type LanguageCode = 'en' | 'ur' | 'es';

export interface AppSettings {
  notifications: boolean;
  soundEffects: boolean;
  darkMode: boolean;
  language: LanguageCode;
}

export interface AppState {
  coins: number;
  userName: string;
  userId: string;
  referralCode: string;
  completedTaskIds: string[];
  tasksCompletedCount: number;
  gamesPlayedCount: number;
  dailyBonusLastClaimedAt: number | null;
  dailyStreak: number;
  spinsRemaining: number;
  luckyBoxesRemaining: number;
  adsWatchedToday: number;
  maxAdsPerDay: number;
  referrals: ReferralEntry[];
  transactions: TransactionItem[];
  notifications: NotificationItem[];
  settings: AppSettings;
  crashHistory: number[];
}

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'info' | 'warning';
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
}

export interface ImageQuizQuestion {
  id: string;
  category: 'Landmarks' | 'Space & Nature';
  image: string;
  imageAlt: string;
  question: string;
  options: string[];
  correctIndex: number;
  fact: string;
  baseReward: number;
}

