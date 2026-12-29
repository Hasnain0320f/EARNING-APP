import React, { useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import {
  COIN_STORE_PACKAGES,
  formatCoins,
  validateDeposit,
  type CoinPackage,
} from '../../utils/rewardsLogic';
import { CoinIcon } from '../Icons';

interface StoreViewProps {
  coins: number;
  onDepositCoins: (totalCoins: number, methodLabel: string, refNote: string) => void;
}

const DEPOSIT_METHODS = [
  { id: 'easypaisa', label: 'Easypaisa', hint: 'Demo mobile wallet (0300-XXXXXXX)' },
  { id: 'jazzcash', label: 'JazzCash', hint: 'Demo mobile wallet (0301-XXXXXXX)' },
  { id: 'sadapay', label: 'SadaPay / NayaPay', hint: 'Demo instant wallet (0345-XXXXXXX)' },
  { id: 'bank', label: 'Bank Transfer', hint: 'Demo bank / IBAN reference' },
  { id: 'card', label: 'Debit / Credit Card', hint: 'Demo card reference (no real charge)' },
];

export function StoreView({ coins, onDepositCoins }: StoreViewProps) {
  const [selectedPack, setSelectedPack] = useState<CoinPackage | null>(null);
  const [customCoinsStr, setCustomCoinsStr] = useState('1000');
  const [method, setMethod] = useState('easypaisa');
  const [reference, setReference] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const openPackModal = (pack: CoinPackage) => {
    setError(null);
    setSuccessMsg(null);
    setSelectedPack(pack);
    setReference('DEMO-8842');
  };

  const handleConfirmDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    const total = selectedPack
      ? selectedPack.coins + selectedPack.bonusCoins
      : Math.floor(Number(customCoinsStr));
    const check = validateDeposit(total, reference);
    if (!check.valid) {
      setError(check.error || 'Please check your deposit details.');
      return;
    }
    const label = DEPOSIT_METHODS.find((m) => m.id === method)?.label || method;
    onDepositCoins(total, label, reference.trim());
    setSuccessMsg(`+${formatCoins(total)} demo coins credited via ${label}!`);
    setSelectedPack(null);
    setError(null);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header Banner */}
      <section className="rounded-3xl bg-gradient-to-r from-[#5a17cc] via-[#8328e8] to-[#ec4899] p-6 text-white shadow-2xl border border-white/20 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#ffe05c]">
            <ShoppingBag className="w-4 h-4" />
            <span>Demo Coins Store &amp; Deposit</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold mt-1">
            Top Up Your Coin Balance
          </h2>
          <p className="text-xs sm:text-sm text-white/90 mt-1">
            Simulated store checkout only — no real money or payment card is charged.
          </p>
        </div>
        <div className="rounded-2xl bg-black/25 backdrop-blur-xs border border-white/20 px-4 py-3 text-right">
          <div className="text-[11px] font-semibold text-white/80">Current Balance</div>
          <div className="font-display text-2xl font-black tabular-nums flex items-center gap-2 justify-end">
            <CoinIcon className="w-6 h-6" />
            <span>{formatCoins(coins)}</span>
          </div>
        </div>
      </section>

      {successMsg ? (
        <div
          role="status"
          className="rounded-2xl bg-emerald-500/18 border border-emerald-400/50 px-4 py-3 flex items-center gap-2.5 text-emerald-700 dark:text-emerald-300 font-bold text-sm animate-pop-in"
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      ) : null}

      {/* Coin Packages Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {COIN_STORE_PACKAGES.map((pack) => (
          <div
            key={pack.id}
            className={`relative rounded-3xl p-5 bg-white dark:bg-[#1e0c46] border-2 shadow-xl flex flex-col justify-between gap-4 ${
              pack.popular
                ? 'border-[#ffcf35] shadow-amber-500/15'
                : 'border-violet-200 dark:border-white/15'
            }`}
          >
            {pack.badge ? (
              <span className="self-end text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-[#ffcf35] text-[#240f4a]">
                {pack.badge}
              </span>
            ) : (
              <span className="h-4" aria-hidden="true" />
            )}

            <div className="text-center space-y-2">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-violet-100 dark:bg-white/10 flex items-center justify-center">
                <CoinIcon className="w-9 h-9" />
              </div>
              <h3 className="font-display text-lg font-extrabold text-[#211042] dark:text-white">
                {pack.title}
              </h3>
              <div className="font-display text-3xl font-black tabular-nums text-amber-600 dark:text-[#ffcf35]">
                {formatCoins(pack.coins)}
              </div>
              {pack.bonusCoins > 0 ? (
                <div className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-600 dark:text-emerald-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>+{formatCoins(pack.bonusCoins)} Bonus Coins</span>
                </div>
              ) : (
                <div className="text-xs text-[#6d598a] dark:text-violet-300/70">Standard pack</div>
              )}
            </div>

            <button
              type="button"
              onClick={() => openPackModal(pack)}
              className={`${pack.popular ? 'btn-gold' : 'btn-violet'} w-full py-3 rounded-2xl font-display font-extrabold text-sm min-h-[46px] cursor-pointer`}
            >
              Deposit ({pack.priceLabel})
            </button>
          </div>
        ))}
      </section>

      {/* Custom Demo Deposit Form */}
      <form
        onSubmit={handleConfirmDeposit}
        className="bg-white dark:bg-[#1e0c46] rounded-3xl p-5 sm:p-6 border border-violet-200 dark:border-white/15 shadow-xl space-y-4"
      >
        <div className="flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-violet-600 dark:text-[#ffcf35]" />
          <h3 className="font-display text-lg font-extrabold text-[#211042] dark:text-white">
            Custom Demo Deposit
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div>
            <label className="text-xs font-bold text-[#4e347a] dark:text-violet-200 block mb-1.5">
              Coins Amount (min 100)
            </label>
            <input
              type="number"
              min="100"
              step="50"
              value={customCoinsStr}
              onChange={(e) => setCustomCoinsStr(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-violet-50 dark:bg-white/10 border border-violet-200 dark:border-white/15 text-sm font-bold tabular-nums text-[#211042] dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[#4e347a] dark:text-violet-200 block mb-1.5">
              Deposit Method
            </label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-violet-50 dark:bg-[#140730] border border-violet-200 dark:border-white/15 text-sm font-bold text-[#211042] dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              {DEPOSIT_METHODS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-[#4e347a] dark:text-violet-200 block mb-1.5">
              Demo Reference / Account
            </label>
            <input
              type="text"
              placeholder="e.g. DEMO-1234"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-violet-50 dark:bg-white/10 border border-violet-200 dark:border-white/15 text-sm font-bold text-[#211042] dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>
        </div>

        {error ? (
          <p className="text-xs font-semibold text-rose-600 dark:text-rose-300" role="alert">
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-1.5 text-xs text-[#6d598a] dark:text-violet-200/80">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>Demo mode · Credits virtual coins instantly</span>
          </div>
          <button
            type="submit"
            className="btn-gold px-6 py-3 rounded-2xl font-display font-extrabold text-sm min-h-[46px] cursor-pointer"
          >
            Confirm Demo Deposit
          </button>
        </div>
      </form>

      {/* Quick Pack Confirmation Modal */}
      {selectedPack ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm demo coin deposit"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onClick={() => setSelectedPack(null)}
        >
          <form
            onSubmit={handleConfirmDeposit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-[#1f0d47] text-[#211042] dark:text-white rounded-3xl p-6 shadow-2xl border border-violet-200 dark:border-white/15 space-y-4 animate-pop-in"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-extrabold">{selectedPack.title}</h3>
              <button
                type="button"
                onClick={() => setSelectedPack(null)}
                aria-label="Close deposit dialog"
                className="w-9 h-9 rounded-full hover:bg-violet-100 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-violet-50 dark:bg-white/10 p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CoinIcon className="w-9 h-9" />
                <div>
                  <div className="font-display text-2xl font-black tabular-nums">
                    +{formatCoins(selectedPack.coins + selectedPack.bonusCoins)}
                  </div>
                  <div className="text-xs text-[#6d598a] dark:text-violet-200">
                    Includes {formatCoins(selectedPack.bonusCoins)} bonus demo coins
                  </div>
                </div>
              </div>
              <span className="text-xs font-bold text-amber-600 dark:text-[#ffcf35]">
                {selectedPack.priceLabel}
              </span>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold block">Payment Method (Demo)</label>
              <div className="grid grid-cols-3 gap-2">
                {DEPOSIT_METHODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id)}
                    className={`py-2 px-2 rounded-xl text-[11px] font-bold border cursor-pointer ${
                      method === m.id
                        ? 'bg-violet-600 border-violet-500 text-white'
                        : 'bg-violet-50 dark:bg-white/8 border-violet-200 dark:border-white/15'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold block mb-1">Demo Reference ID</label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-violet-50 dark:bg-white/10 border border-violet-200 dark:border-white/15 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            {error ? (
              <p className="text-xs font-semibold text-rose-600 dark:text-rose-300" role="alert">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              className="btn-gold w-full py-3.5 rounded-2xl font-display font-extrabold text-base min-h-[50px] cursor-pointer"
            >
              Add {formatCoins(selectedPack.coins + selectedPack.bonusCoins)} Demo Coins
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
