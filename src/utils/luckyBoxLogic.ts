export type LuckyBoxRarity = 'common' | 'bonus' | 'rare' | 'epic' | 'special';

export interface LuckyBoxRewardEntry {
  id: string;
  rarity: LuckyBoxRarity;
  label: string;
  description: string;
  points: number;
  probabilityPct: number; // must sum strictly to 100
  badgeColor: string;
  textColor: string;
}

export interface LuckyBoxDesign {
  id: 'ruby' | 'sapphire' | 'emerald';
  name: string;
  tagline: string;
  primaryClass: string;
  lidClass: string;
  ribbonClass: string;
  glowClass: string;
  ringClass: string;
}

export const LUCKY_BOX_DESIGNS: LuckyBoxDesign[] = [
  {
    id: 'ruby',
    name: 'Ruby Spark',
    tagline: 'Crimson Gift Box',
    primaryClass: 'from-rose-600 via-red-500 to-rose-700',
    lidClass: 'from-rose-400 to-red-600',
    ribbonClass: 'bg-amber-300',
    glowClass: 'from-rose-500/40 via-amber-400/25 to-transparent',
    ringClass: 'border-rose-400',
  },
  {
    id: 'sapphire',
    name: 'Sapphire Star',
    tagline: 'Crystal Reward Vault',
    primaryClass: 'from-sky-600 via-blue-600 to-indigo-700',
    lidClass: 'from-sky-400 to-blue-600',
    ribbonClass: 'bg-yellow-300',
    glowClass: 'from-sky-500/40 via-indigo-400/25 to-transparent',
    ringClass: 'border-sky-400',
  },
  {
    id: 'emerald',
    name: 'Emerald Crown',
    tagline: 'Golden Prize Chest',
    primaryClass: 'from-emerald-600 via-teal-500 to-emerald-700',
    lidClass: 'from-emerald-400 to-teal-600',
    ribbonClass: 'bg-amber-200',
    glowClass: 'from-emerald-400/40 via-amber-300/25 to-transparent',
    ringClass: 'border-emerald-400',
  },
];

/**
 * Configurable virtual-point reward table.
 * Probabilities sum strictly to 100%.
 */
export const LUCKY_BOX_REWARDS: LuckyBoxRewardEntry[] = [
  {
    id: 'common-coins',
    rarity: 'common',
    label: 'Virtual Coins',
    description: 'Common reward',
    points: 50,
    probabilityPct: 45,
    badgeColor: 'bg-slate-500/20 border-slate-400/40',
    textColor: 'text-slate-700 dark:text-slate-200',
  },
  {
    id: 'bonus-points',
    rarity: 'bonus',
    label: 'Bonus Points',
    description: 'Bonus reward',
    points: 90,
    probabilityPct: 30,
    badgeColor: 'bg-sky-500/20 border-sky-400/40',
    textColor: 'text-sky-700 dark:text-sky-300',
  },
  {
    id: 'rare-treasure',
    rarity: 'rare',
    label: 'Rare Bundle',
    description: 'Rare reward',
    points: 180,
    probabilityPct: 16,
    badgeColor: 'bg-violet-500/20 border-violet-400/40',
    textColor: 'text-violet-700 dark:text-violet-300',
  },
  {
    id: 'epic-gems',
    rarity: 'epic',
    label: 'Epic Pack',
    description: 'Very rare reward',
    points: 320,
    probabilityPct: 7,
    badgeColor: 'bg-fuchsia-500/20 border-fuchsia-400/40',
    textColor: 'text-fuchsia-700 dark:text-fuchsia-300',
  },
  {
    id: 'special-jackpot',
    rarity: 'special',
    label: 'Special Crown',
    description: 'Special top reward',
    points: 600,
    probabilityPct: 2,
    badgeColor: 'bg-amber-400/25 border-amber-400/60',
    textColor: 'text-amber-700 dark:text-amber-300',
  },
];

export type LuckyBoxState = 'READY' | 'OPENING' | 'REVEAL';

export function getTotalProbabilityPct(
  table: readonly LuckyBoxRewardEntry[] = LUCKY_BOX_REWARDS
): number {
  return table.reduce((sum, item) => sum + item.probabilityPct, 0);
}

export function isValidRewardTable(
  table: readonly LuckyBoxRewardEntry[] = LUCKY_BOX_REWARDS
): boolean {
  if (table.length === 0) return false;
  if (table.some((item) => !Number.isFinite(item.probabilityPct) || item.probabilityPct <= 0)) {
    return false;
  }
  return Math.abs(getTotalProbabilityPct(table) - 100) < 1e-6;
}

/**
 * Reliable cumulative probability selector that matches the displayed percentages.
 */
export function pickLuckyBoxRewardEntry(
  roll01: number,
  table: readonly LuckyBoxRewardEntry[] = LUCKY_BOX_REWARDS
): LuckyBoxRewardEntry {
  const total = getTotalProbabilityPct(table);
  const clamped = Math.max(0, Math.min(0.999999, Number.isFinite(roll01) ? roll01 : 0));
  const target = clamped * total;
  let cumulative = 0;

  for (const entry of table) {
    cumulative += entry.probabilityPct;
    if (target < cumulative) {
      return entry;
    }
  }
  return table[table.length - 1];
}
