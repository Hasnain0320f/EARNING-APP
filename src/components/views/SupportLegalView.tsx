import React, { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { PrimeLinkLogo } from '../Icons';

interface SupportLegalViewProps {
  mode: 'support' | 'privacy' | 'terms' | 'about';
}

export function SupportLegalView({ mode }: SupportLegalViewProps) {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (subject.trim().length < 3 || message.trim().length < 6) {
      setError('Please enter a subject and a short message.');
      return;
    }
    setError(null);
    setSent(true);
    setSubject('');
    setMessage('');
  };

  if (mode === 'about') {
    return (
      <div className="max-w-xl mx-auto bg-white dark:bg-[#1f0d47] rounded-3xl p-6 sm:p-8 border border-violet-200 dark:border-white/15 shadow-xl text-center space-y-4">
        <PrimeLinkLogo className="w-20 h-20 mx-auto" />
        <h2 className="font-display text-2xl font-extrabold text-[#211042] dark:text-white">
          Prime<span className="text-[#f59e0b] dark:text-[#ffcf35]">Link</span>
        </h2>
        <p className="text-sm text-[#594083] dark:text-violet-200 leading-relaxed">
          PrimeLink is an interactive demo rewards application featuring tasks, mini-games
          (Spin Wheel, Lucky Box, Crash Game, Memory Game, and Sliding Puzzle), daily streaks,
          leaderboard rankings, referral sharing, and a simulated wallet.
        </p>
        <div className="rounded-2xl bg-violet-50 dark:bg-white/10 p-4 text-xs text-[#4b3174] dark:text-violet-100">
          All coins, referrals, ads, and withdrawals operate strictly in local demo mode. No real money is collected or paid out.
        </div>
      </div>
    );
  }

  if (mode === 'privacy') {
    return (
      <div className="max-w-2xl mx-auto bg-white dark:bg-[#1f0d47] rounded-3xl p-6 sm:p-8 border border-violet-200 dark:border-white/15 shadow-xl space-y-4 text-sm leading-relaxed text-[#3a2263] dark:text-violet-100">
        <h2 className="font-display text-xl font-bold text-[#211042] dark:text-white">
          Privacy Policy
        </h2>
        <p>
          PrimeLink stores demo preferences, coin balance, completed tasks, and game history exclusively inside your browser&apos;s local storage so your progress remains available across reloads.
        </p>
        <p>
          No personal banking credentials, phone numbers, or payment requests are transmitted to any external server. You can clear all saved demo state at any time using Settings → Reset Demo Data.
        </p>
      </div>
    );
  }

  if (mode === 'terms') {
    return (
      <div className="max-w-2xl mx-auto bg-white dark:bg-[#1f0d47] rounded-3xl p-6 sm:p-8 border border-violet-200 dark:border-white/15 shadow-xl space-y-4 text-sm leading-relaxed text-[#3a2263] dark:text-violet-100">
        <h2 className="font-display text-xl font-bold text-[#211042] dark:text-white">
          Terms &amp; Conditions
        </h2>
        <p>
          This interface is provided as an interactive sample application. Demo coins have zero monetary value and cannot be exchanged for real currency, vouchers, or third-party services.
        </p>
        <p>
          Withdrawal forms (Easypaisa, JazzCash, Bank Transfer) simulate client-side validation and transaction history recording only.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="bg-white dark:bg-[#1f0d47] rounded-3xl p-5 sm:p-6 border border-violet-200 dark:border-white/15 shadow-lg space-y-4">
        <h2 className="font-display text-lg font-bold text-[#211042] dark:text-white">
          Frequently Asked Questions
        </h2>
        <div className="space-y-3 text-sm text-[#493072] dark:text-violet-100">
          <div>
            <h3 className="font-bold text-[#211042] dark:text-white">Are these real money rewards?</h3>
            <p className="mt-0.5 text-xs sm:text-sm opacity-90">
              No. PrimeLink is a demo rewards UI — all coins, ads, and withdrawals are simulated locally.
            </p>
          </div>
          <div>
            <h3 className="font-bold text-[#211042] dark:text-white">How do I get more spins?</h3>
            <p className="mt-0.5 text-xs sm:text-sm opacity-90">
              Use your daily free spins on the Spin Wheel or watch a short demo clip on the View Ads screen to unlock extra spins.
            </p>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSend}
        className="bg-white dark:bg-[#1f0d47] rounded-3xl p-5 sm:p-6 border border-violet-200 dark:border-white/15 shadow-lg space-y-4"
      >
        <h2 className="font-display text-lg font-bold text-[#211042] dark:text-white">
          Contact Support
        </h2>

        {sent ? (
          <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/40 p-3.5 flex items-center gap-2.5 text-sm font-semibold text-emerald-700 dark:text-emerald-200">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>Message recorded in demo mode. Thank you for reaching out!</span>
          </div>
        ) : null}

        <div>
          <label htmlFor="support-subject" className="block text-xs font-bold mb-1.5 text-[#3c2266] dark:text-violet-100">
            Subject
          </label>
          <input
            id="support-subject"
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g., Question about demo wallet"
            className="w-full px-4 py-3 rounded-xl bg-violet-50 dark:bg-white/10 border border-violet-200 dark:border-white/20 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 min-h-[46px]"
          />
        </div>

        <div>
          <label htmlFor="support-message" className="block text-xs font-bold mb-1.5 text-[#3c2266] dark:text-violet-100">
            Message
          </label>
          <textarea
            id="support-message"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe how we can help..."
            className="w-full px-4 py-3 rounded-xl bg-violet-50 dark:bg-white/10 border border-violet-200 dark:border-white/20 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>

        {error ? (
          <p className="text-xs font-semibold text-rose-600 dark:text-rose-300" role="alert">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          className="btn-gold w-full py-3.5 rounded-2xl font-display font-bold text-base flex items-center justify-center gap-2 min-h-[48px] cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span>Send Message</span>
        </button>
      </form>
    </div>
  );
}
