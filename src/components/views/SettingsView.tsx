import React, { useState } from 'react';
import {
  Bell,
  ChevronRight,
  FileText,
  Globe,
  Mail,
  Moon,
  RotateCcw,
  Shield,
  Volume2,
  X,
} from 'lucide-react';
import type { AppSettings, LanguageCode, PageId } from '../../types';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onNavigate: (page: PageId) => void;
  onResetDemoData: () => void;
}

const LANGUAGES: { code: LanguageCode; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'ur', label: 'Urdu' },
  { code: 'es', label: 'Spanish' },
];

export function SettingsView({
  settings,
  onUpdateSettings,
  onNavigate,
  onResetDemoData,
}: SettingsViewProps) {
  const [langOpen, setLangOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const currentLangLabel =
    LANGUAGES.find((l) => l.code === settings.language)?.label || 'English';

  const renderToggle = (checked: boolean, onToggle: () => void, label: string) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer shrink-0 flex items-center ${
        checked ? 'bg-[#3e1699] justify-end' : 'bg-slate-300 justify-start'
      }`}
    >
      <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
    </button>
  );

  return (
    <div className="max-w-xl mx-auto space-y-5">
      {/* Crisp white settings panel matching attached PrimeLink mockup */}
      <div className="bg-white rounded-3xl shadow-xl overflow-hidden divide-y divide-violet-100 text-[#1f103d]">
        <div className="flex items-center justify-between gap-3 px-5 py-4 min-h-[60px]">
          <div className="flex items-center gap-3.5">
            <Bell className="w-5 h-5 text-[#2d1266]" />
            <span className="font-display text-base font-bold">Notifications</span>
          </div>
          {renderToggle(
            settings.notifications,
            () => onUpdateSettings({ notifications: !settings.notifications }),
            'Toggle notifications'
          )}
        </div>

        <div className="flex items-center justify-between gap-3 px-5 py-4 min-h-[60px]">
          <div className="flex items-center gap-3.5">
            <Volume2 className="w-5 h-5 text-[#2d1266]" />
            <span className="font-display text-base font-bold">Sound Effects</span>
          </div>
          {renderToggle(
            settings.soundEffects,
            () => onUpdateSettings({ soundEffects: !settings.soundEffects }),
            'Toggle sound effects'
          )}
        </div>

        <div className="flex items-center justify-between gap-3 px-5 py-4 min-h-[60px]">
          <div className="flex items-center gap-3.5">
            <Moon className="w-5 h-5 text-[#2d1266]" />
            <span className="font-display text-base font-bold">Dark Mode</span>
          </div>
          {renderToggle(
            settings.darkMode,
            () => onUpdateSettings({ darkMode: !settings.darkMode }),
            'Toggle dark mode'
          )}
        </div>

        <button
          type="button"
          onClick={() => setLangOpen(true)}
          className="w-full flex items-center justify-between gap-3 px-5 py-4 min-h-[60px] hover:bg-violet-50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <Globe className="w-5 h-5 text-[#2d1266]" />
            <span className="font-display text-base font-bold">Language</span>
          </div>
          <div className="flex items-center gap-1.5 text-sm font-semibold text-[#5a4185]">
            <span>{currentLangLabel}</span>
            <ChevronRight className="w-4 h-4" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('privacy')}
          className="w-full flex items-center justify-between gap-3 px-5 py-4 min-h-[60px] hover:bg-violet-50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <Shield className="w-5 h-5 text-[#2d1266]" />
            <span className="font-display text-base font-bold">Privacy Policy</span>
          </div>
          <ChevronRight className="w-4 h-4 text-[#755b9e]" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('terms')}
          className="w-full flex items-center justify-between gap-3 px-5 py-4 min-h-[60px] hover:bg-violet-50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <FileText className="w-5 h-5 text-[#2d1266]" />
            <span className="font-display text-base font-bold">Terms &amp; Conditions</span>
          </div>
          <ChevronRight className="w-4 h-4 text-[#755b9e]" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('support')}
          className="w-full flex items-center justify-between gap-3 px-5 py-4 min-h-[60px] hover:bg-violet-50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <Mail className="w-5 h-5 text-[#2d1266]" />
            <span className="font-display text-base font-bold">Contact Us</span>
          </div>
          <ChevronRight className="w-4 h-4 text-[#755b9e]" />
        </button>
      </div>

      {/* Reset Demo Data */}
      <button
        type="button"
        onClick={() => setResetConfirmOpen(true)}
        className="w-full py-3.5 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-700 dark:text-rose-200 font-display font-bold text-sm flex items-center justify-center gap-2 min-h-[48px] cursor-pointer transition-colors"
      >
        <RotateCcw className="w-4 h-4" />
        <span>Reset Demo Data</span>
      </button>

      {/* Language Selector Modal */}
      {langOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Choose Language"
          onClick={() => setLangOpen(false)}
        >
          <div
            className="w-full max-w-xs bg-white dark:bg-[#1f0d47] rounded-3xl p-5 shadow-2xl border border-violet-200 dark:border-white/15 animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-bold text-[#211042] dark:text-white">
                Select Language
              </h2>
              <button
                type="button"
                onClick={() => setLangOpen(false)}
                aria-label="Close language modal"
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-violet-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              {LANGUAGES.map((lang) => {
                const active = settings.language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => {
                      onUpdateSettings({ language: lang.code });
                      setLangOpen(false);
                    }}
                    className={`w-full px-4 py-3 rounded-2xl text-left text-sm font-bold transition-colors cursor-pointer min-h-[46px] ${
                      active
                        ? 'bg-violet-600 text-white'
                        : 'bg-violet-50 dark:bg-white/10 text-[#211042] dark:text-white hover:bg-violet-100 dark:hover:bg-white/20'
                    }`}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {/* Reset Confirmation Modal */}
      {resetConfirmOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Reset Demo Data"
          onClick={() => setResetConfirmOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-[#1f0d47] rounded-3xl p-6 shadow-2xl border border-violet-200 dark:border-white/15 animate-pop-in space-y-4 text-[#211042] dark:text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-xl font-bold">Reset Demo Data?</h2>
            <p className="text-sm text-[#594083] dark:text-violet-200">
              This resets your demo coin balance back to 1,250 and restores starter tasks, spins, and history.
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="flex-1 py-3 rounded-2xl bg-violet-100 dark:bg-white/10 font-bold text-sm cursor-pointer min-h-[46px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetDemoData();
                  setResetConfirmOpen(false);
                }}
                className="flex-1 py-3 rounded-2xl bg-rose-600 text-white font-bold text-sm hover:bg-rose-700 cursor-pointer min-h-[46px]"
              >
                Reset Now
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
