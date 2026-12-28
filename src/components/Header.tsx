import type { User } from 'firebase/auth';
import { Briefcase, Lock, MapPin, Moon, Plus, Sun, Wallet } from 'lucide-react';
import type { UserLocation } from '../services/locationService';
import type { AccountMode, AppTab } from '../types';
import { FolioLogo } from './FolioLogo';

interface HeaderProps {
  theme: 'dark' | 'light';
  accountMode: AccountMode;
  hasWorkerAccount: boolean;
  workerPinEnabled?: boolean;
  userLocation?: UserLocation;
  onOpenLocationPicker?: () => void;
  onTabChange: (tab: AppTab) => void;
  onToggleTheme: () => void;
  onSwitchMode: (mode: AccountMode) => void;
  onOpenFinance: () => void;
  onLockWorkerNow?: () => void;
  user: User | null;
  onPostJob: () => void;
}

export function Header({
  theme,
  accountMode,
  hasWorkerAccount,
  workerPinEnabled = false,
  userLocation,
  onOpenLocationPicker,
  onTabChange,
  onToggleTheme,
  onSwitchMode,
  onOpenFinance,
  onLockWorkerNow,
  user,
  onPostJob,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#F7F3EE]/94 dark:bg-[#11100F]/94 backdrop-blur-xl border-b border-[#E7DDD2]/85 dark:border-[#2A2420]/90 transition-colors">
      <div className="max-w-[1200px] mx-auto px-3 sm:px-8 h-16 flex items-center justify-between gap-2 overflow-hidden">
        {/* Left: Brand + Mode Toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => onTabChange('home')}
            className="inline-flex items-center whitespace-nowrap shrink-0 cursor-pointer folio-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C2D19] dark:focus-visible:ring-[#F26522] rounded-xl"
          >
            <FolioLogo size="md" wordmarkClassName="text-[17px] sm:text-[22px]" />
          </button>

          {user && hasWorkerAccount ? (
            <button
              type="button"
              onClick={() => onSwitchMode(accountMode === 'client' ? 'worker' : 'client')}
              title={`Switch to ${accountMode === 'client' ? 'Worker' : 'Client'} account`}
              className={`h-8 px-2 sm:px-3 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 border folio-press whitespace-nowrap shrink min-w-0 cursor-pointer ${
                accountMode === 'worker'
                  ? 'bg-[#FCECE4] dark:bg-[#2F1A13] border-[#F0C1AA] dark:border-[#63321F] text-[#8C2D19] dark:text-[#F6A16B]'
                  : 'bg-white dark:bg-[#1E1A17] border-[#E4D9CE] dark:border-[#322B26] text-[#4C4038] dark:text-[#D5C7BC]'
              }`}
            >
              <Briefcase className="w-3 h-3 shrink-0" />
              <span className="truncate">
                {accountMode === 'worker' ? 'Worker' : 'Client'}
                <span className="hidden md:inline"> mode</span>
              </span>
            </button>
          ) : null}
        </div>

        {/* Right: Location Point Icon Button + Lock (optional) + Theme + Primary CTA */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {user && onOpenLocationPicker && (
            <button
              type="button"
              onClick={onOpenLocationPicker}
              aria-label={`Set location: ${userLocation?.label || 'Choose area'}`}
              title={`Location: ${userLocation?.label || 'Set location'} — tap to change or scan nearby map`}
              className="h-8 sm:h-9 px-2 md:px-3 rounded-full flex items-center justify-center gap-1.5 bg-white dark:bg-[#1E1A17] border border-[#E4D9CE] dark:border-[#322B26] text-[#8C2D19] dark:text-[#F27D3B] hover:bg-[#FCECE4] dark:hover:bg-[#2B211C] folio-press shrink-0 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" strokeWidth={2.2} />
              <span className="hidden md:inline text-xs font-semibold text-[#181310] dark:text-[#FAF5EF] max-w-[115px] truncate">
                {userLocation?.label || 'Location'}
              </span>
            </button>
          )}

          {user && accountMode === 'worker' && workerPinEnabled && onLockWorkerNow && (
            <button
              type="button"
              onClick={onLockWorkerNow}
              aria-label="Lock worker workspace"
              title="Lock worker workspace"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center bg-white dark:bg-[#1E1A17] border border-[#E4D9CE] dark:border-[#322B26] text-[#8C2D19] dark:text-[#F27D3B] hover:bg-[#FCECE4] dark:hover:bg-[#2B211C] folio-press shrink-0 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center bg-white dark:bg-[#1E1A17] border border-[#E4D9CE] dark:border-[#322B26] text-[#4C4038] dark:text-[#E7D8CD] hover:bg-[#F1E7DD] dark:hover:bg-[#2A231E] folio-press shrink-0 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {user && accountMode === 'worker' ? (
            <button
              type="button"
              onClick={onOpenFinance}
              className="h-8 sm:h-9 px-2.5 sm:px-4 text-xs sm:text-sm font-semibold bg-[#8C2D19] hover:bg-[#702212] dark:bg-[#F26522] dark:hover:bg-[#FF7B3D] text-white rounded-full folio-press inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <Wallet className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Finance</span>
            </button>
          ) : user ? (
            <button
              type="button"
              onClick={onPostJob}
              className="h-8 sm:h-9 px-2.5 sm:px-4 text-xs sm:text-sm font-semibold bg-[#8C2D19] hover:bg-[#702212] dark:bg-[#F26522] dark:hover:bg-[#FF7B3D] text-white rounded-full folio-press inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
              <span className="sm:hidden">Post</span>
              <span className="hidden sm:inline">Post Job</span>
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
}
