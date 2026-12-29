import type {
  AppState,
  ImageQuizQuestion,
  LanguageCode,
  LeaderboardEntry,
  LeaderboardPeriod,
  QuizQuestion,
  TaskItem,
} from '../types';
import { APP_ASSETS } from '../utils/assets';

export const SEED_TASKS: TaskItem[] = [
  {
    id: 'task-download-app',
    title: 'Download & Open App',
    subtitle: 'Easy Task',
    duration: '1 min',
    reward: 500,
    category: 'app',
    ctaLabel: 'Start',
    iconKey: 'playstore',
    actionType: 'app-timer',
  },
  {
    id: 'task-watch-video',
    title: 'Watch 30s Video',
    subtitle: 'Easy Task',
    duration: '30 sec',
    reward: 100,
    category: 'video',
    ctaLabel: 'Watch',
    iconKey: 'video',
    actionType: 'open-ads',
  },
  {
    id: 'task-complete-survey',
    title: 'Complete Survey',
    subtitle: 'Short Quiz',
    duration: '2-3 min',
    reward: 300,
    category: 'survey',
    ctaLabel: 'Start',
    iconKey: 'survey',
    actionType: 'quiz',
  },
  {
    id: 'task-share-app',
    title: 'Share App',
    subtitle: 'Easy Task',
    duration: '1 min',
    reward: 200,
    category: 'social',
    ctaLabel: 'Share',
    iconKey: 'share',
    actionType: 'share',
  },
  {
    id: 'task-follow-social',
    title: 'Follow on Social',
    subtitle: 'Community',
    duration: '1 min',
    reward: 150,
    category: 'social',
    ctaLabel: 'Follow',
    iconKey: 'social',
    actionType: 'social-follow',
  },
  {
    id: 'task-daily-challenge',
    title: 'Daily Challenge Quiz',
    subtitle: 'Bonus Quiz',
    duration: '1 min',
    reward: 75,
    category: 'survey',
    ctaLabel: 'Play',
    iconKey: 'quiz',
    actionType: 'quiz',
  },
];

export const SURVEY_QUESTIONS: QuizQuestion[] = [
  {
    question: 'Which PrimeLink activity do you enjoy the most?',
    options: ['Spin Wheel & Lucky Box', 'Crash Game & Arcade', 'Quick Tasks & Quizzes'],
    correctIndex: -1, // Any answer accepted in survey
  },
  {
    question: 'How often do you check daily bonus streaks?',
    options: ['Every day', 'A few times a week', 'Whenever I open the app'],
    correctIndex: -1,
  },
  {
    question: 'What mini-game would you like to see next?',
    options: ['Word Scramble', 'Color Match Rush', 'Trivia Tournament'],
    correctIndex: -1,
  },
];

export const DAILY_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    question: 'What is the minimum withdrawal amount in PrimeLink?',
    options: ['250 Coins', '500 Coins', '1,000 Coins'],
    correctIndex: 1,
  },
  {
    question: 'How many coins can you earn per verified friend referral?',
    options: ['100 Coins', '250 Coins', '500 Coins'],
    correctIndex: 2,
  },
  {
    question: 'What color ribbon wraps the Daily Bonus box?',
    options: ['Gold', 'Silver', 'Green'],
    correctIndex: 0,
  },
];

export const LEADERBOARD_DATA: Record<LeaderboardPeriod, LeaderboardEntry[]> = {
  today: [
    { id: 'lb-1', name: 'Ali Khan', coins: 12500, avatarTone: 'from-amber-400 to-orange-500', initials: 'AK' },
    { id: 'lb-2', name: 'Zain', coins: 10200, avatarTone: 'from-sky-400 to-indigo-500', initials: 'ZN' },
    { id: 'lb-3', name: 'Rizwan', coins: 8750, avatarTone: 'from-emerald-400 to-teal-600', initials: 'RZ' },
    { id: 'lb-4', name: 'Asif', coins: 7200, avatarTone: 'from-rose-400 to-pink-600', initials: 'AS' },
    { id: 'lb-5', name: 'Hamza', coins: 6500, avatarTone: 'from-violet-400 to-purple-600', initials: 'HZ' },
    { id: 'lb-6', name: 'Bilal', coins: 4900, avatarTone: 'from-cyan-400 to-blue-600', initials: 'BL' },
  ],
  week: [
    { id: 'lbw-1', name: 'Ali Khan', coins: 42800, avatarTone: 'from-amber-400 to-orange-500', initials: 'AK' },
    { id: 'lbw-2', name: 'Sana Tariq', coins: 38450, avatarTone: 'from-pink-400 to-rose-600', initials: 'ST' },
    { id: 'lbw-3', name: 'Zain', coins: 31900, avatarTone: 'from-sky-400 to-indigo-500', initials: 'ZN' },
    { id: 'lbw-4', name: 'Rizwan', coins: 24300, avatarTone: 'from-emerald-400 to-teal-600', initials: 'RZ' },
    { id: 'lbw-5', name: 'Hamza', coins: 19700, avatarTone: 'from-violet-400 to-purple-600', initials: 'HZ' },
    { id: 'lbw-6', name: 'Usman', coins: 15200, avatarTone: 'from-orange-400 to-amber-600', initials: 'US' },
  ],
  month: [
    { id: 'lbm-1', name: 'Sana Tariq', coins: 128400, avatarTone: 'from-pink-400 to-rose-600', initials: 'ST' },
    { id: 'lbm-2', name: 'Ali Khan', coins: 114200, avatarTone: 'from-amber-400 to-orange-500', initials: 'AK' },
    { id: 'lbm-3', name: 'Rizwan', coins: 96500, avatarTone: 'from-emerald-400 to-teal-600', initials: 'RZ' },
    { id: 'lbm-4', name: 'Zain', coins: 84100, avatarTone: 'from-sky-400 to-indigo-500', initials: 'ZN' },
    { id: 'lbm-5', name: 'Asif', coins: 71900, avatarTone: 'from-rose-400 to-pink-600', initials: 'AS' },
    { id: 'lbm-6', name: 'Ayesha', coins: 62300, avatarTone: 'from-indigo-400 to-violet-600', initials: 'AY' },
  ],
};

export const INITIAL_APP_STATE: AppState = {
  coins: 1250,
  userName: 'Hasnain Khan',
  userId: 'PR12345',
  referralCode: 'PRIME123',
  completedTaskIds: [],
  tasksCompletedCount: 25,
  gamesPlayedCount: 5,
  dailyBonusLastClaimedAt: null,
  dailyStreak: 2,
  spinsRemaining: 2,
  luckyBoxesRemaining: 3,
  adsWatchedToday: 0,
  maxAdsPerDay: 5,
  referrals: [
    { id: 'ref-1', name: 'Zain Ahmed', joinedAt: '2 days ago', reward: 500, status: 'Verified' },
    { id: 'ref-2', name: 'Hamza Raza', joinedAt: '5 days ago', reward: 500, status: 'Verified' },
  ],
  transactions: [
    {
      id: 'tx-seed-1',
      title: 'Welcome Bonus',
      subtitle: 'New account reward',
      amount: 500,
      type: 'bonus',
      status: 'Completed',
      timestamp: 'Today, 09:15 AM',
    },
    {
      id: 'tx-seed-2',
      title: 'Referral Reward',
      subtitle: 'Invited Zain Ahmed',
      amount: 500,
      type: 'referral',
      status: 'Completed',
      timestamp: '2 days ago',
    },
    {
      id: 'tx-seed-3',
      title: 'Spin Wheel Win',
      subtitle: 'Lucky daily spin',
      amount: 250,
      type: 'game',
      status: 'Won',
      timestamp: 'Yesterday',
    },
  ],
  notifications: [
    {
      id: 'notif-1',
      title: 'Daily Bonus Ready',
      body: 'Claim your free daily bonus and keep your streak growing.',
      timeAgo: 'Just now',
      read: false,
    },
    {
      id: 'notif-2',
      title: '2 Free Spins Available',
      body: 'Try the Spin Wheel for a chance to win up to 1,000 demo coins.',
      timeAgo: '2h ago',
      read: false,
    },
    {
      id: 'notif-3',
      title: 'Referral Verified',
      body: 'Zain Ahmed joined using PRIME123 (+500 coins).',
      timeAgo: '2d ago',
      read: true,
    },
  ],
  settings: {
    notifications: true,
    soundEffects: true,
    darkMode: true,
    language: 'en',
  },
  crashHistory: [1.84, 3.2, 1.42, 4.65, 2.15],
};

export const UI_STRINGS: Record<
  LanguageCode,
  {
    welcomeBack: string;
    yourBalance: string;
    withdraw: string;
    dailyBonus: string;
    claimNow: string;
    popularOffers: string;
    seeAll: string;
    quickAccess: string;
    demoDisclaimer: string;
  }
> = {
  en: {
    welcomeBack: 'Welcome Back!',
    yourBalance: 'Your Balance',
    withdraw: 'Withdraw',
    dailyBonus: 'Daily Bonus',
    claimNow: 'Claim Now',
    popularOffers: 'Popular Offers',
    seeAll: 'See All',
    quickAccess: 'Quick Access',
    demoDisclaimer: 'Sample UI · Demo coins only · No real money payouts',
  },
  ur: {
    welcomeBack: 'خوش آمدید!',
    yourBalance: 'آپ کا بیلنس',
    withdraw: 'نکالیں',
    dailyBonus: 'روزانہ بونس',
    claimNow: 'حاصل کریں',
    popularOffers: 'مقبول آفرز',
    seeAll: 'سب دیکھیں',
    quickAccess: 'فوری رسائی',
    demoDisclaimer: 'ڈیمو ایپ · صرف ڈیمو سکے · اصل رقم کی ادائیگی نہیں',
  },
  es: {
    welcomeBack: '¡Bienvenido!',
    yourBalance: 'Tu Saldo',
    withdraw: 'Retirar',
    dailyBonus: 'Bono Diario',
    claimNow: 'Reclamar',
    popularOffers: 'Ofertas Populares',
    seeAll: 'Ver Todo',
    quickAccess: 'Acceso Rápido',
    demoDisclaimer: 'UI de muestra · Solo monedas demo · Sin pagos reales',
  },
};

export const IMAGE_QUIZ_QUESTIONS: ImageQuizQuestion[] = [
  {
    id: 'iq-eiffel',
    category: 'Landmarks',
    image: APP_ASSETS.quizEiffel,
    imageAlt: 'Tall iron lattice tower glowing over a green park at sunset',
    question: 'In which city does this famous iron tower stand?',
    options: ['Rome, Italy', 'Paris, France', 'Madrid, Spain', 'Vienna, Austria'],
    correctIndex: 1,
    fact: 'Completed in 1889, the Eiffel Tower stands 330 meters tall above the Champ de Mars.',
    baseReward: 60,
  },
  {
    id: 'iq-saturn',
    category: 'Space & Nature',
    image: APP_ASSETS.quizSaturn,
    imageAlt: 'Golden gas giant planet surrounded by wide icy rings in deep space',
    question: 'Which planet is famous for this vast system of bright icy rings?',
    options: ['Jupiter', 'Uranus', 'Saturn', 'Neptune'],
    correctIndex: 2,
    fact: 'Saturn’s rings stretch up to 282,000 km wide yet average only about 10 meters thick.',
    baseReward: 60,
  },
  {
    id: 'iq-fuji',
    category: 'Landmarks',
    image: APP_ASSETS.quizFuji,
    imageAlt: 'Snow-capped volcanic peak reflected in a calm lake with cherry blossoms',
    question: 'Identify this iconic snow-capped peak seen in spring:',
    options: ['Mount Kilimanjaro', 'Mount Fuji', 'Matterhorn', 'Mount Rainier'],
    correctIndex: 1,
    fact: 'Mount Fuji is Japan’s tallest peak at 3,776 meters and a UNESCO World Heritage site.',
    baseReward: 60,
  },
  {
    id: 'iq-pyramids',
    category: 'Landmarks',
    image: APP_ASSETS.quizPyramids,
    imageAlt: 'Three ancient stone pyramids towering over golden desert dunes at sunset',
    question: 'These ancient stone monuments are located near which major city?',
    options: ['Cairo, Egypt', 'Amman, Jordan', 'Marrakech, Morocco', 'Muscat, Oman'],
    correctIndex: 0,
    fact: 'Built over 4,500 years ago, the Great Pyramid of Giza was the tallest structure for 3,800 years.',
    baseReward: 60,
  },
  {
    id: 'iq-aurora',
    category: 'Space & Nature',
    image: APP_ASSETS.quizAurora,
    imageAlt: 'Glowing emerald green ribbons dancing over snowy Arctic fjord mountains',
    question: 'What creates these glowing green and violet ribbons in the night sky?',
    options: [
      'Moonlight reflecting off ocean mist',
      'Solar particles hitting Earth’s atmosphere',
      'High-altitude volcanic ash clouds',
      'Ice crystals refracting city lights',
    ],
    correctIndex: 1,
    fact: 'The Aurora Borealis occurs when charged particles from the sun collide with oxygen and nitrogen gases.',
    baseReward: 75,
  },
  {
    id: 'iq-gamepad',
    category: 'Space & Nature',
    image: APP_ASSETS.gamepadBanner,
    imageAlt: 'Purple wireless game controller wearing a golden crown surrounded by coins',
    question: 'In classic console controllers, which button layout sits on the right side?',
    options: ['D-pad directions', 'Analog throttle lever', 'Face action buttons (A/B/X/Y)', 'Volume wheel'],
    correctIndex: 2,
    fact: 'Most modern controllers group four color- or letter-coded action buttons under the right thumb.',
    baseReward: 50,
  },
];

export const CRASH_DEMO_PILOTS = [
  { name: 'demo8980', bet: 150, target: 2.15, avatarTone: 'from-sky-500 to-indigo-600', initials: 'D8' },
  { name: 'Ali K.', bet: 250, target: 1.65, avatarTone: 'from-amber-400 to-orange-500', initials: 'AK' },
  { name: 'Sana T.', bet: 100, target: 3.1, avatarTone: 'from-pink-500 to-rose-600', initials: 'ST' },
  { name: 'Rizwan', bet: 400, target: 2.45, avatarTone: 'from-emerald-400 to-teal-600', initials: 'RZ' },
  { name: 'Hamza', bet: 200, target: 1.9, avatarTone: 'from-violet-500 to-purple-700', initials: 'HZ' },
  { name: 'Areeba', bet: 300, target: 4.2, avatarTone: 'from-cyan-400 to-blue-600', initials: 'AR' },
];

export const CRASH_TOP_WINS = [
  { id: 'tw-1', user: 't***3', bet: 100, coeff: 100.0, win: 10000, period: 'day' as const, avatarTone: 'from-fuchsia-500 to-pink-600', initials: 'T3' },
  { id: 'tw-2', user: 'm***8', bet: 150, coeff: 42.5, win: 6375, period: 'day' as const, avatarTone: 'from-amber-400 to-rose-500', initials: 'M8' },
  { id: 'tw-3', user: 'v***1', bet: 200, coeff: 18.4, win: 3680, period: 'day' as const, avatarTone: 'from-sky-400 to-indigo-600', initials: 'V1' },
  { id: 'tw-4', user: 'g***7', bet: 500, coeff: 12.2, win: 6100, period: 'day' as const, avatarTone: 'from-emerald-400 to-teal-600', initials: 'G7' },
  { id: 'tw-5', user: 'r***4', bet: 300, coeff: 86.0, win: 25800, period: 'month' as const, avatarTone: 'from-purple-500 to-indigo-600', initials: 'R4' },
  { id: 'tw-6', user: 'k***2', bet: 250, coeff: 145.6, win: 36400, period: 'month' as const, avatarTone: 'from-pink-500 to-orange-500', initials: 'K2' },
  { id: 'tw-7', user: 'z***9', bet: 100, coeff: 412.8, win: 41280, period: 'year' as const, avatarTone: 'from-rose-500 to-red-600', initials: 'Z9' },
  { id: 'tw-8', user: 'a***5', bet: 500, coeff: 210.4, win: 105200, period: 'year' as const, avatarTone: 'from-amber-400 to-yellow-500', initials: 'A5' },
];


