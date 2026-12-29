import React, { useState } from 'react';
import { Check, Copy, Share2, UserPlus } from 'lucide-react';
import type { ReferralEntry } from '../../types';
import { CoinIcon, SafeImg } from '../Icons';
import { APP_ASSETS } from '../../utils/assets';
import { formatCoins, REFERRAL_REWARD_COINS } from '../../utils/rewardsLogic';

interface ReferEarnViewProps {
  referralCode: string;
  referrals: ReferralEntry[];
  onCopySuccess: (message: string) => void;
  onSimulateInvite: () => void;
}

export function ReferEarnView({
  referralCode,
  referrals,
  onCopySuccess,
  onSimulateInvite,
}: ReferEarnViewProps) {
  const [copied, setCopied] = useState(false);
  const totalEarned = referrals.reduce((sum, r) => sum + r.reward, 0);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(referralCode);
    } catch {
      // Clipboard API may be unavailable in restricted frames
    }
    setCopied(true);
    onCopySuccess(`Referral code ${referralCode} copied!`);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleShare = async () => {
    const shareText = `Join me on PrimeLink and use code ${referralCode} to start with bonus demo coins!`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'PrimeLink Invite', text: shareText });
        return;
      } catch {
        // User canceled share
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
    } catch {
      // Ignore clipboard error
    }
    onCopySuccess('Invite message copied — ready to share!');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Hero Banner matching Refer & Earn screen in mockup */}
      <div className="rounded-3xl overflow-hidden bg-gradient-to-b from-[#311170] to-[#1d0947] border border-white/15 shadow-2xl text-white">
        <div className="w-full h-48 sm:h-60 overflow-hidden">
          <SafeImg
            src={APP_ASSETS.referFriendsHero}
            alt="Three smiling friends sharing PrimeLink rewards"
            className="w-full h-full object-cover object-center"
          />
        </div>

        <div className="p-5 sm:p-6 -mt-4 relative z-10 text-center space-y-4">
          <div className="bg-gradient-to-r from-[#ff7e29] to-[#ff4769] rounded-2xl px-5 py-3.5 shadow-lg">
            <h2 className="font-display text-lg sm:text-2xl font-extrabold leading-snug">
              Invite Your Friends
              <br />
              &amp; Earn {REFERRAL_REWARD_COINS} Coins Each!
            </h2>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-violet-200">Your Referral Code</p>
            <div className="flex items-center gap-2 bg-[#140733] border border-white/20 rounded-2xl p-2 pl-4 max-w-sm mx-auto">
              <span className="flex-1 text-left font-display text-xl font-extrabold tracking-widest text-white select-all tabular-nums">
                {referralCode}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                aria-label="Copy referral code"
                className="btn-violet px-4 py-2.5 rounded-xl text-sm font-bold flex items-center gap-1.5 min-h-[42px] cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-md mx-auto">
            <button
              type="button"
              onClick={handleShare}
              className="btn-gold flex-1 py-3.5 rounded-2xl font-display font-extrabold text-base flex items-center justify-center gap-2 min-h-[50px] cursor-pointer"
            >
              <Share2 className="w-5 h-5" />
              <span>Share Now</span>
            </button>
            <button
              type="button"
              onClick={onSimulateInvite}
              className="px-4 py-3.5 rounded-2xl bg-white/12 hover:bg-white/20 border border-white/20 font-semibold text-sm flex items-center justify-center gap-2 min-h-[50px] cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Demo Invite</span>
            </button>
          </div>
        </div>
      </div>

      {/* Referral stats */}
      <div className="grid grid-cols-2 gap-3.5">
        <div className="bg-white dark:bg-[#1f0d47] rounded-2xl p-4 border border-violet-200 dark:border-white/10 text-center">
          <p className="text-xs font-semibold text-[#685090] dark:text-violet-200/80">
            Invited Friends
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#211042] dark:text-white">
            {referrals.length}
          </p>
        </div>
        <div className="bg-white dark:bg-[#1f0d47] rounded-2xl p-4 border border-violet-200 dark:border-white/10 text-center">
          <p className="text-xs font-semibold text-[#685090] dark:text-violet-200/80">
            Total Earned
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-amber-600 dark:text-[#ffcf35] flex items-center justify-center gap-1.5">
            <CoinIcon className="w-6 h-6" />
            <span>{formatCoins(totalEarned)}</span>
          </p>
        </div>
      </div>

      {/* Referral list */}
      <div className="bg-white dark:bg-[#1f0d47] rounded-3xl p-5 border border-violet-200 dark:border-white/10 space-y-3">
        <h3 className="font-display text-base font-bold text-[#211042] dark:text-white">
          Recent Referrals
        </h3>
        {referrals.length === 0 ? (
          <p className="text-sm text-[#685090] dark:text-violet-200/70 py-4 text-center">
            No referrals yet. Share your code to start earning demo coins.
          </p>
        ) : (
          <div className="divide-y divide-violet-100 dark:divide-white/10">
            {referrals.map((r) => (
              <div key={r.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-[#211042] dark:text-white">{r.name}</div>
                  <div className="text-xs text-[#685090] dark:text-violet-200/70">
                    {r.joinedAt} · {r.status}
                  </div>
                </div>
                <span className="text-sm font-bold text-emerald-600 dark:text-emerald-300 tabular-nums">
                  +{formatCoins(r.reward)} Coins
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
