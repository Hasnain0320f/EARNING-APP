import React, { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Gift, Gamepad2, Users } from 'lucide-react';
import type { TransactionItem } from '../../types';
import { formatCoins } from '../../utils/rewardsLogic';

interface TransactionsViewProps {
  transactions: TransactionItem[];
}

type TxFilter = 'all' | 'earned' | 'withdrawals';

export function TransactionsView({ transactions }: TransactionsViewProps) {
  const [filter, setFilter] = useState<TxFilter>('all');

  const filtered = transactions.filter((tx) => {
    if (filter === 'all') return true;
    if (filter === 'withdrawals') return tx.type === 'withdraw';
    return tx.type !== 'withdraw';
  });

  const renderIcon = (type: TransactionItem['type']) => {
    switch (type) {
      case 'withdraw':
        return <ArrowUpRight className="w-5 h-5 text-rose-600" />;
      case 'bonus':
        return <Gift className="w-5 h-5 text-amber-600" />;
      case 'game':
        return <Gamepad2 className="w-5 h-5 text-violet-600" />;
      case 'referral':
        return <Users className="w-5 h-5 text-emerald-600" />;
      case 'deposit':
        return <ArrowDownLeft className="w-5 h-5 text-sky-600" />;
      default:
        return <ArrowDownLeft className="w-5 h-5 text-emerald-600" />;
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center gap-2">
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'earned', label: 'Earned' },
            { id: 'withdrawals', label: 'Withdrawals' },
          ] as { id: TxFilter; label: string }[]
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-4 py-2 rounded-full text-sm font-bold min-h-[40px] cursor-pointer transition-colors ${
                active
                  ? 'bg-gradient-to-r from-[#8c32ff] to-[#6520e3] text-white shadow-md'
                  : 'bg-white/80 dark:bg-white/10 text-[#3c2266] dark:text-violet-100 hover:bg-white dark:hover:bg-white/20'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="bg-white dark:bg-[#1f0d47] rounded-3xl p-3 sm:p-4 border border-violet-200 dark:border-white/15 shadow-lg divide-y divide-violet-100 dark:divide-white/10">
        {filtered.length === 0 ? (
          <p className="text-sm text-center py-10 text-[#69528f] dark:text-violet-200/70">
            No transactions match this filter yet.
          </p>
        ) : (
          filtered.map((tx) => {
            const positive = tx.amount >= 0;
            return (
              <div key={tx.id} className="flex items-center justify-between gap-3 py-3.5 px-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-violet-100 dark:bg-white/10 flex items-center justify-center shrink-0">
                    {renderIcon(tx.type)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate text-[#211042] dark:text-white">
                      {tx.title}
                    </div>
                    <div className="text-xs text-[#69528f] dark:text-violet-200/75 truncate">
                      {tx.subtitle} · {tx.timestamp}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div
                    className={`font-display text-sm sm:text-base font-extrabold tabular-nums ${
                      positive
                        ? 'text-emerald-600 dark:text-emerald-300'
                        : 'text-rose-600 dark:text-rose-300'
                    }`}
                  >
                    {positive ? '+' : '-'}
                    {formatCoins(Math.abs(tx.amount))}
                  </div>
                  <div className="text-[11px] font-semibold text-[#6d598a] dark:text-violet-200/70">
                    {tx.status}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
