import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import type { PageId, PaymentMethodId } from '../../types';
import { CoinIcon, CoinStackArt } from '../Icons';
import {
  COIN_STORE_PACKAGES,
  formatCoins,
  MIN_WITHDRAWAL_COINS,
  validateDeposit,
  validateWithdrawal,
} from '../../utils/rewardsLogic';

interface WithdrawViewProps {
  coins: number;
  userName: string;
  onWithdraw: (method: PaymentMethodId, amount: number, accountNumber: string, holderName: string) => void;
  onDepositCoins: (totalCoins: number, methodLabel: string, refNote: string) => void;
  onNavigate: (page: PageId) => void;
}

const METHODS: {
  id: PaymentMethodId;
  label: string;
  shortLabel: string;
  subtitle: string;
  placeholder: string;
  badgeText: string;
  badgeBg: string;
}[] = [
  {
    id: 'easypaisa',
    label: 'Easypaisa',
    shortLabel: 'Easypaisa',
    subtitle: 'Mobile wallet · 11 digits',
    placeholder: '03001234567',
    badgeText: 'e',
    badgeBg: 'bg-emerald-500 text-white',
  },
  {
    id: 'jazzcash',
    label: 'JazzCash',
    shortLabel: 'JazzCash',
    subtitle: 'Mobile wallet · 11 digits',
    placeholder: '03011234567',
    badgeText: 'JC',
    badgeBg: 'bg-rose-600 text-white',
  },
  {
    id: 'sadapay',
    label: 'SadaPay / NayaPay',
    shortLabel: 'SadaPay',
    subtitle: 'Instant wallet · 11 digits',
    placeholder: '03451234567',
    badgeText: 'SP',
    badgeBg: 'bg-teal-500 text-white',
  },
  {
    id: 'bank',
    label: 'Bank Transfer',
    shortLabel: 'Bank',
    subtitle: 'Account / IBAN number',
    placeholder: '01234567890123',
    badgeText: 'BK',
    badgeBg: 'bg-blue-700 text-white',
  },
  {
    id: 'card',
    label: 'Debit / Credit Card',
    shortLabel: 'Card',
    subtitle: 'Demo card · 12–16 digits',
    placeholder: '4111111111111111',
    badgeText: 'CD',
    badgeBg: 'bg-indigo-600 text-white',
  },
];

export function WithdrawView({
  coins,
  userName,
  onWithdraw,
  onDepositCoins,
  onNavigate,
}: WithdrawViewProps) {
  const [tab, setTab] = useState<'withdraw' | 'deposit'>('withdraw');
  const [method, setMethod] = useState<PaymentMethodId>('easypaisa');
  const [amountStr, setAmountStr] = useState('500');
  const [accountNumber, setAccountNumber] = useState('');
  const [holderName, setHolderName] = useState(userName);

  // Deposit state
  const [depositMethod, setDepositMethod] = useState<PaymentMethodId>('easypaisa');
  const [depositAmountStr, setDepositAmountStr] = useState('1000');
  const [depositRef, setDepositRef] = useState('DEMO-8842');

  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{ text: string } | null>(null);

  const selectedMethod = METHODS.find((m) => m.id === method)!;
  const selectedDepositMethod = METHODS.find((m) => m.id === depositMethod)!;
  const numericAmount = Math.max(0, Math.floor(Number(amountStr) || 0));
  const numericDeposit = Math.max(0, Math.floor(Number(depositAmountStr) || 0));

  const handleWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitted(null);
    const amountNum = Number(amountStr);
    const check = validateWithdrawal(coins, amountNum, method, accountNumber, holderName);
    if (!check.valid) {
      setError(check.error || 'Please check your withdrawal details.');
      return;
    }
    const cleanAmount = Math.floor(amountNum);
    onWithdraw(method, cleanAmount, accountNumber.trim(), holderName.trim());
    setSubmitted({
      text: `Demo withdrawal of ${formatCoins(cleanAmount)} Coins via ${selectedMethod.label} recorded!`,
    });
    setAccountNumber('');
  };

  const handleDepositSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitted(null);
    const check = validateDeposit(numericDeposit, depositRef);
    if (!check.valid) {
      setError(check.error || 'Please check your deposit details.');
      return;
    }
    onDepositCoins(numericDeposit, selectedDepositMethod.label, depositRef.trim());
    setSubmitted({
      text: `+${formatCoins(numericDeposit)} demo coins deposited via ${selectedDepositMethod.label}!`,
    });
  };

  const handleQuickPackDeposit = (totalCoins: number, title: string) => {
    setError(null);
    setSubmitted(null);
    const refText = depositRef.trim().length >= 4 ? depositRef.trim() : 'DEMO-PACK';
    onDepositCoins(totalCoins, selectedDepositMethod.label, refText);
    setSubmitted({
      text: `${title}: +${formatCoins(totalCoins)} demo coins credited via ${selectedDepositMethod.label}!`,
    });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Balance Hero */}
      <div className="bg-balance-card rounded-3xl p-5 sm:p-6 text-white shadow-xl border border-white/15 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <CoinStackArt className="w-20 h-16 shrink-0" />
          <div>
            <p className="text-xs sm:text-sm font-medium text-violet-100">Your Demo Wallet</p>
            <div className="font-display text-3xl sm:text-4xl font-extrabold tabular-nums">
              {formatCoins(coins)}{' '}
              <span className="text-base sm:text-lg font-semibold text-violet-100">Coins</span>
            </div>
            <p className="text-xs text-violet-200/80 mt-0.5 tabular-nums">
              Min. Withdraw: {formatCoins(MIN_WITHDRAWAL_COINS)} · Min. Deposit: 100
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('transactions')}
          className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold flex items-center gap-1 cursor-pointer"
        >
          <span>History</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Unified Withdraw / Deposit Switcher */}
      <div
        role="tablist"
        aria-label="Wallet mode"
        className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-white/85 dark:bg-[#1b0a3e] border border-violet-200 dark:border-white/15 shadow-sm"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'withdraw'}
          onClick={() => {
            setTab('withdraw');
            setError(null);
          }}
          className={`py-2.5 rounded-xl font-display font-extrabold text-sm flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
            tab === 'withdraw'
              ? 'bg-[#ffcf35] text-[#240f4a] shadow'
              : 'text-[#5b4280] dark:text-violet-200 hover:bg-violet-100/70 dark:hover:bg-white/10'
          }`}
        >
          <ArrowUpRight className="w-4 h-4" />
          <span>Withdraw</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'deposit'}
          onClick={() => {
            setTab('deposit');
            setError(null);
          }}
          className={`py-2.5 rounded-xl font-display font-extrabold text-sm flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
            tab === 'deposit'
              ? 'bg-emerald-500 text-slate-950 shadow'
              : 'text-[#5b4280] dark:text-violet-200 hover:bg-violet-100/70 dark:hover:bg-white/10'
          }`}
        >
          <ArrowDownLeft className="w-4 h-4" />
          <span>Deposit</span>
        </button>
      </div>

      {submitted ? (
        <div
          role="status"
          className="rounded-2xl bg-emerald-500/15 border border-emerald-400/50 p-4 flex items-center justify-between gap-3 animate-pop-in"
        >
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0" />
            <div className="text-sm font-semibold text-emerald-800 dark:text-emerald-200">
              {submitted.text}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="text-xs font-bold underline whitespace-nowrap cursor-pointer text-emerald-800 dark:text-emerald-200"
          >
            View
          </button>
        </div>
      ) : null}

      {tab === 'withdraw' ? (
        <form onSubmit={handleWithdrawSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <h2 className="font-display text-sm font-bold text-[#211042] dark:text-white">
              Choose Payout Option
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {METHODS.map((m) => {
                const active = method === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setMethod(m.id);
                      setError(null);
                    }}
                    aria-pressed={active}
                    className={`bg-white rounded-2xl p-3.5 flex items-center justify-between gap-2.5 text-left transition-all cursor-pointer border-2 shadow-sm text-[#1f103d] ${
                      m.id === 'card' ? 'sm:col-span-2' : ''
                    } ${
                      active
                        ? 'border-[#ffcf35] shadow-md ring-2 ring-[#ffcf35]/30'
                        : 'border-transparent hover:border-violet-300'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl font-display font-extrabold text-sm flex items-center justify-center shrink-0 ${m.badgeBg}`}
                      >
                        {m.id === 'bank' ? (
                          <Building2 className="w-5 h-5" />
                        ) : m.id === 'card' ? (
                          <CreditCard className="w-5 h-5" />
                        ) : m.id === 'sadapay' ? (
                          <Smartphone className="w-5 h-5" />
                        ) : (
                          m.badgeText
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold truncate">{m.label}</div>
                        <div className="text-[11px] text-[#6d598a] truncate">{m.subtitle}</div>
                      </div>
                    </div>
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        active ? 'border-violet-600 bg-violet-600' : 'border-slate-300'
                      }`}
                    >
                      {active ? <span className="w-1.5 h-1.5 rounded-full bg-white" /> : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white dark:bg-[#1f0d47] rounded-3xl p-5 border border-violet-200 dark:border-white/15 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="withdraw-holder"
                  className="block text-xs font-bold text-[#3c2266] dark:text-violet-100 mb-1.5"
                >
                  Account Holder Name
                </label>
                <input
                  id="withdraw-holder"
                  type="text"
                  value={holderName}
                  onChange={(e) => setHolderName(e.target.value)}
                  placeholder="Full name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-violet-50 dark:bg-white/10 border border-violet-200 dark:border-white/20 text-sm font-medium text-[#211042] dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500 min-h-[44px]"
                />
              </div>

              <div>
                <label
                  htmlFor="withdraw-account"
                  className="block text-xs font-bold text-[#3c2266] dark:text-violet-100 mb-1.5"
                >
                  {selectedMethod.label} Number
                </label>
                <input
                  id="withdraw-account"
                  type="text"
                  inputMode="numeric"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder={selectedMethod.placeholder}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-violet-50 dark:bg-white/10 border border-violet-200 dark:border-white/20 text-sm font-medium tabular-nums text-[#211042] dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500 min-h-[44px]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="withdraw-amount"
                  className="block text-xs font-bold text-[#3c2266] dark:text-violet-100"
                >
                  Amount (Coins)
                </label>
                <div className="flex items-center gap-1.5">
                  {[500, 1000, 2500].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAmountStr(String(preset))}
                      className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-violet-100 dark:bg-white/10 text-violet-700 dark:text-amber-300 cursor-pointer tabular-nums"
                    >
                      {formatCoins(preset)}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setAmountStr(String(coins))}
                    className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-violet-100 dark:bg-white/10 text-violet-700 dark:text-amber-300 cursor-pointer"
                  >
                    Max
                  </button>
                </div>
              </div>
              <div className="relative">
                <CoinIcon className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="withdraw-amount"
                  type="number"
                  min={MIN_WITHDRAWAL_COINS}
                  step={50}
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-violet-50 dark:bg-white/10 border border-violet-200 dark:border-white/20 text-base font-bold tabular-nums text-[#211042] dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500 min-h-[46px]"
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] font-semibold text-[#69528f] dark:text-violet-200/80 tabular-nums">
                <span>Remaining after withdraw:</span>
                <span className="font-extrabold text-[#211042] dark:text-[#ffcf35]">
                  {formatCoins(Math.max(0, coins - numericAmount))} Coins
                </span>
              </div>
            </div>

            {error ? (
              <p className="text-xs font-semibold text-rose-600 dark:text-rose-300" role="alert">
                {error}
              </p>
            ) : null}
          </div>

          <button
            type="submit"
            className="btn-gold w-full py-3.5 rounded-2xl font-display font-extrabold text-base min-h-[52px] cursor-pointer"
          >
            Withdraw {formatCoins(numericAmount)} Coins ({selectedMethod.label})
          </button>
        </form>
      ) : (
        <div className="space-y-4">
          {/* Payment method selector */}
          <div className="space-y-2">
            <h2 className="font-display text-sm font-bold text-[#211042] dark:text-white">
              Choose Deposit Option
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {METHODS.map((m) => {
                const active = depositMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setDepositMethod(m.id);
                      setError(null);
                    }}
                    className={`rounded-xl p-2.5 text-center border-2 transition-all cursor-pointer ${
                      active
                        ? 'bg-emerald-500/20 border-emerald-400 text-[#134e4a] dark:text-emerald-200 font-extrabold shadow-sm'
                        : 'bg-white dark:bg-[#1f0d47] border-violet-200 dark:border-white/15 text-[#3c2266] dark:text-violet-200'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 mx-auto mb-1 rounded-lg font-display font-extrabold text-xs flex items-center justify-center ${m.badgeBg}`}
                    >
                      {m.id === 'bank' ? (
                        <Building2 className="w-4 h-4" />
                      ) : m.id === 'card' ? (
                        <CreditCard className="w-4 h-4" />
                      ) : m.id === 'sadapay' ? (
                        <Smartphone className="w-4 h-4" />
                      ) : (
                        m.badgeText
                      )}
                    </div>
                    <div className="text-[11px] leading-tight truncate">{m.shortLabel}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Bonus Coin Packs */}
          <div className="grid grid-cols-2 gap-2.5">
            {COIN_STORE_PACKAGES.map((pack) => {
              const total = pack.coins + pack.bonusCoins;
              return (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() => handleQuickPackDeposit(total, pack.title)}
                  className="bg-white dark:bg-[#1f0d47] hover:border-emerald-400 border border-violet-200 dark:border-white/15 rounded-2xl p-3.5 text-left transition-all cursor-pointer shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-extrabold text-[#211042] dark:text-white">
                      {pack.title}
                    </span>
                    <span className="text-[10px] font-bold text-amber-600 dark:text-[#ffcf35]">
                      {pack.priceLabel}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-1.5 font-display text-xl font-black tabular-nums text-emerald-600 dark:text-emerald-300">
                    <CoinIcon className="w-5 h-5" />
                    <span>+{formatCoins(total)}</span>
                  </div>
                  {pack.bonusCoins > 0 ? (
                    <div className="mt-0.5 flex items-center gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-300">
                      <Sparkles className="w-3 h-3" />
                      <span>Includes +{formatCoins(pack.bonusCoins)} bonus</span>
                    </div>
                  ) : (
                    <div className="mt-0.5 text-[10px] text-[#6d598a] dark:text-violet-300/70">
                      Instant demo credit
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Custom Deposit Form */}
          <form
            onSubmit={handleDepositSubmit}
            className="bg-white dark:bg-[#1f0d47] rounded-3xl p-5 border border-violet-200 dark:border-white/15 space-y-3.5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#3c2266] dark:text-violet-100 mb-1.5">
                  Custom Amount (min 100)
                </label>
                <div className="relative">
                  <CoinIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    min={100}
                    step={50}
                    value={depositAmountStr}
                    onChange={(e) => setDepositAmountStr(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-violet-50 dark:bg-white/10 border border-violet-200 dark:border-white/20 text-sm font-bold tabular-nums text-[#211042] dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[44px]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#3c2266] dark:text-violet-100 mb-1.5">
                  Demo Reference / Account
                </label>
                <input
                  type="text"
                  value={depositRef}
                  onChange={(e) => setDepositRef(e.target.value)}
                  placeholder="DEMO-1234"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-violet-50 dark:bg-white/10 border border-violet-200 dark:border-white/20 text-sm font-bold text-[#211042] dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[44px]"
                />
              </div>
            </div>

            {error ? (
              <p className="text-xs font-semibold text-rose-600 dark:text-rose-300" role="alert">
                {error}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6d598a] dark:text-violet-200/80">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                Demo mode · No real payment charged
              </span>
              <span className="font-bold tabular-nums">
                New balance: {formatCoins(coins + numericDeposit)} Coins
              </span>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-extrabold text-base min-h-[50px] cursor-pointer shadow-lg shadow-emerald-600/25"
            >
              Deposit +{formatCoins(numericDeposit)} Demo Coins ({selectedDepositMethod.label})
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
