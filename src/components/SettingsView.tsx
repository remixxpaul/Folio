import {
  ArrowLeft,
  Bell,
  Briefcase,
  Check,
  Coins,
  Globe2,
  KeyRound,
  Lock,
  LogOut,
  Moon,
  Palette,
  Percent,
  RotateCcw,
  Shield,
  ShieldCheck,
  Sun,
  Volume2,
} from 'lucide-react';
import { useState } from 'react';
import {
  COLOR_THEME_OPTIONS,
  getColorThemeOption,
  type ColorThemeId,
} from '../services/colorTheme';
import {
  CURRENCY_OPTIONS,
  formatCurrencyValue,
  getCurrencyOption,
  ugxToUsd,
  type CurrencyCode,
} from '../services/currency';
import { LANGUAGE_OPTIONS, t, type LanguageCode } from '../services/i18n';
import { playNotificationChime } from '../utils/notificationSound';
import { verifyWorkerPin } from '../services/workerPin';
import { PLATFORM_COMMISSION_PERCENT, type AccountMode, type UserAccountMeta } from '../types';

interface SettingsViewProps {
  uid: string;
  theme: 'dark' | 'light';
  colorTheme: ColorThemeId;
  currencyCode: CurrencyCode;
  language?: LanguageCode;
  notifSoundEnabled?: boolean;
  accountMeta: UserAccountMeta;
  browserAlertsEnabled: boolean;
  workerPinEnabled: boolean;
  workerPinLength: number;
  onToggleTheme: () => void;
  onChangeColorTheme: (id: ColorThemeId) => void;
  onChangeCurrency: (code: CurrencyCode) => void;
  onChangeLanguage?: (lang: LanguageCode) => void;
  onToggleNotifSound?: () => void;
  onReplayIntro?: () => void;
  onToggleBrowserAlerts: () => void;
  onUpdateAccountMeta: (patch: Partial<UserAccountMeta>) => void;
  onSwitchMode: (mode: AccountMode) => void;
  onSetWorkerPin: (pin: string) => Promise<void>;
  onDisableWorkerPin: () => void;
  onLockWorkerNow: () => void;
  onOpenCreateWorker: () => void;
  onOpenLegal: () => void;
  onSignOut: () => void;
  onBack: () => void;
}

const POPULAR_CURRENCIES: CurrencyCode[] = ['UGX', 'KES', 'TZS', 'RWF', 'NGN', 'ZAR', 'EUR', 'GBP'];

export function SettingsView({
  uid,
  theme,
  colorTheme,
  currencyCode,
  language = 'en',
  notifSoundEnabled = true,
  accountMeta,
  browserAlertsEnabled,
  workerPinEnabled,
  workerPinLength,
  onToggleTheme,
  onChangeColorTheme,
  onChangeCurrency,
  onChangeLanguage,
  onToggleNotifSound,
  onReplayIntro,
  onToggleBrowserAlerts,
  onUpdateAccountMeta,
  onSwitchMode,
  onSetWorkerPin,
  onDisableWorkerPin,
  onLockWorkerNow,
  onOpenCreateWorker,
  onOpenLegal,
  onSignOut,
  onBack,
}: SettingsViewProps) {
  const activeCurrency = getCurrencyOption(currencyCode);
  const activeColorTheme = getColorThemeOption(colorTheme);
  const [pinFlow, setPinFlow] = useState<'idle' | 'setup' | 'change' | 'disable'>('idle');
  const [currentPinDraft, setCurrentPinDraft] = useState('');
  const [newPinDraft, setNewPinDraft] = useState('');
  const [confirmPinDraft, setConfirmPinDraft] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinSuccess, setPinSuccess] = useState<string | null>(null);
  const [pinBusy, setPinBusy] = useState(false);

  const resetPinForm = () => {
    setPinFlow('idle');
    setCurrentPinDraft('');
    setNewPinDraft('');
    setConfirmPinDraft('');
    setPinError(null);
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    setPinSuccess(null);
    setPinBusy(true);
    try {
      if (pinFlow === 'change' || pinFlow === 'disable') {
        const ok = await verifyWorkerPin(uid, currentPinDraft);
        if (!ok) {
          setPinError('Current PIN is incorrect.');
          return;
        }
      }
      if (pinFlow === 'disable') {
        onDisableWorkerPin();
        resetPinForm();
        setPinSuccess('Worker PIN lock turned off.');
        return;
      }
      const cleaned = newPinDraft.replace(/\D/g, '');
      if (cleaned.length < 4 || cleaned.length > 6) {
        setPinError('Choose a 4 to 6 digit numeric PIN.');
        return;
      }
      if (cleaned !== confirmPinDraft.replace(/\D/g, '')) {
        setPinError('The new PINs do not match.');
        return;
      }
      await onSetWorkerPin(cleaned);
      resetPinForm();
      setPinSuccess(
        pinFlow === 'change'
          ? 'Worker PIN updated successfully.'
          : 'Worker lock screen activated.'
      );
    } finally {
      setPinBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to profile</span>
      </button>

      <div>
        <h2 className="font-display text-2xl font-bold text-[#14110F] dark:text-white">Settings</h2>
        <p className="text-sm text-[#61564E] dark:text-[#A99E95] mt-1">
          Manage appearance, currency display, notification alerts, and your account mode.
        </p>
      </div>

      {/* Appearance & Currency Display */}
      <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl divide-y divide-[#EFEAE4] dark:divide-[#282421]">
        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#FFF1E8] dark:bg-[#2A1B14] flex items-center justify-center shrink-0">
                {theme === 'dark' ? (
                  <Moon className="w-5 h-5 text-[#FB923C]" />
                ) : (
                  <Sun className="w-5 h-5 text-[#B43B1A]" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#14110F] dark:text-white">Appearance</p>
                <p className="text-xs text-[#6B5F57] dark:text-[#A0948B]">
                  {theme === 'dark' ? 'Dark' : 'Light'} mode · {activeColorTheme.name} accent
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="h-9 px-4 rounded-xl bg-[#F3EFF1] dark:bg-[#2B2523] text-xs font-semibold text-[#14110F] dark:text-white cursor-pointer hover:opacity-90 shrink-0"
            >
              Switch to {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
          </div>

          <div className="space-y-2.5 pt-1">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#61564E] dark:text-[#A99E95]">
              <Palette className="w-3.5 h-3.5 text-[#B43B1A] dark:text-[#FB923C]" />
              <span>Color theme</span>
            </div>
            <div
              role="radiogroup"
              aria-label="Choose app color theme"
              className="grid grid-cols-2 sm:grid-cols-5 gap-2"
            >
              {COLOR_THEME_OPTIONS.map((option) => {
                const selected = option.id === colorTheme;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onChangeColorTheme(option.id)}
                    className={`relative p-2.5 rounded-xl border text-left transition-all cursor-pointer folio-press ${
                      selected
                        ? 'border-[#14110F] dark:border-white bg-[#FAF7F3] dark:bg-[#23201E] shadow-xs'
                        : 'border-[#E8E2DC] dark:border-[#2B2825] bg-[#F6F5F2] dark:bg-[#0E0E0F] hover:border-[#B8AEA4] dark:hover:border-[#46403B]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 mb-2">
                      <span className="inline-flex items-center -space-x-1.5 shrink-0">
                        <span
                          className="w-5 h-5 rounded-full border-2 border-white dark:border-[#171514] shadow-xs"
                          style={{ backgroundColor: option.primary }}
                        />
                        <span
                          className="w-4 h-4 rounded-full border-2 border-white dark:border-[#171514]"
                          style={{ backgroundColor: option.glow }}
                        />
                      </span>
                      {selected && (
                        <span
                          className="w-4 h-4 rounded-full flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: option.primary }}
                        >
                          <Check className="w-2.5 h-2.5" strokeWidth={3} />
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-[#14110F] dark:text-white leading-tight truncate">
                      {option.name}
                    </p>
                    <p className="text-[10px] text-[#6B5F57] dark:text-[#A0948B] mt-0.5 truncate">
                      {option.tagline}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Currency display options */}
        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#FDF6E7] dark:bg-[#2B2114] flex items-center justify-center shrink-0">
                <Coins className="w-5 h-5 text-[#A86E18] dark:text-[#E8B85F]" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#14110F] dark:text-white">
                  Currency display
                </p>
                <p className="text-xs text-[#6B5F57] dark:text-[#A0948B]">
                  {activeCurrency.label} ({activeCurrency.code}) · updates prices everywhere
                </p>
              </div>
            </div>

            <select
              aria-label="Select display currency"
              value={currencyCode}
              onChange={(e) => onChangeCurrency(e.target.value as CurrencyCode)}
              className="h-9 px-3 rounded-xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] text-xs font-semibold text-[#14110F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#B43B1A] cursor-pointer"
            >
              {CURRENCY_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.code} — {opt.label} ({opt.symbol})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {POPULAR_CURRENCIES.map((code) => {
              const opt = getCurrencyOption(code);
              const active = currencyCode === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeCurrency(code)}
                  className={`h-8 px-3 rounded-full text-xs font-semibold border folio-press cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#B43B1A] dark:bg-[#F97316] border-[#B43B1A] dark:border-[#F97316] text-white'
                      : 'bg-[#F6F5F2] dark:bg-[#0E0E0F] border-[#E5DDD5] dark:border-[#2B2825] text-[#61564E] dark:text-[#C5B3A6] hover:border-[#B43B1A]/60'
                  }`}
                >
                  {opt.symbol} {opt.code}
                </button>
              );
            })}
          </div>

          <div className="rounded-xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E8E2DC] dark:border-[#2B2825] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#61564E] dark:text-[#A99E95]">
              Live preview (Kampala going rate conversion)
            </span>
            <span className="font-semibold text-[#14110F] dark:text-[#FAF7F3] tabular-nums">
              {formatCurrencyValue(ugxToUsd(25000), currencyCode)}/day ·{' '}
              {formatCurrencyValue(ugxToUsd(45000), currencyCode)} task
            </span>
          </div>
        </div>

        {/* Language Selection (EN, Luganda, Runyankole, Ateso, Lusoga) */}
        <div className="p-5 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F5EFE8] dark:bg-[#241E1B] flex items-center justify-center shrink-0">
              <Globe2 className="w-5 h-5 text-[#B43B1A] dark:text-[#FB923C]" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#14110F] dark:text-white">
                {t('settings.language', language)}
              </p>
              <p className="text-xs text-[#6B5F57] dark:text-[#A0948B]">
                {t('settings.languageDesc', language)}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {LANGUAGE_OPTIONS.map((opt) => {
              const selected = language === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => onChangeLanguage?.(opt.code)}
                  className={`px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    selected
                      ? 'border-[#B43B1A] bg-[#FDF2EC] dark:bg-[#2B1D17] text-[#B43B1A] dark:text-[#FB923C]'
                      : 'border-[#E8E2DC] dark:border-[#2B2825] bg-[#F6F5F2] dark:bg-[#0E0E0F] text-[#5C4E45] dark:text-[#C5B3A6]'
                  }`}
                >
                  <p className="text-xs font-semibold truncate">{opt.label}</p>
                  <p className="text-[10px] opacity-75 truncate">{opt.region}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Account Mode */}
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#FFF1E8] dark:bg-[#2A1B14] flex items-center justify-center shrink-0">
              <Briefcase className="w-5 h-5 text-[#B43B1A] dark:text-[#FB923C]" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#14110F] dark:text-white">Active account mode</p>
              <p className="text-xs text-[#6B5F57] dark:text-[#A0948B]">
                {accountMeta.hasWorkerAccount
                  ? 'Switch anytime between Client and Worker dashboards.'
                  : 'You currently have a Client account only.'}
              </p>
            </div>
          </div>

          {accountMeta.hasWorkerAccount ? (
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EFEAE4] dark:bg-[#0E0E0F] shrink-0">
              {(['client', 'worker'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onSwitchMode(m)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg capitalize cursor-pointer ${
                    accountMeta.activeMode === m
                      ? 'bg-white dark:bg-[#2B2523] text-[#14110F] dark:text-white shadow-xs'
                      : 'text-[#61564E] dark:text-[#A99E95]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenCreateWorker}
              className="h-9 px-4 rounded-xl bg-[#B43B1A] text-white text-xs font-semibold cursor-pointer hover:bg-[#993014] shrink-0"
            >
              Create worker account
            </button>
          )}
        </div>
      </div>

      {/* Worker Account Lock Screen (PIN Security) */}
      {accountMeta.hasWorkerAccount && (
        <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  workerPinEnabled
                    ? 'bg-[#FFF1E8] dark:bg-[#2A1B14] text-[#993014] dark:text-[#FB923C]'
                    : 'bg-[#FFF1E8] dark:bg-[#2A1B14] text-[#B43B1A] dark:text-[#A99E95]'
                }`}
              >
                {workerPinEnabled ? (
                  <ShieldCheck className="w-5 h-5" />
                ) : (
                  <Lock className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#14110F] dark:text-white flex items-center gap-2 flex-wrap">
                  <span>Worker lock screen (PIN)</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      workerPinEnabled
                        ? 'bg-[#FFF1E8] dark:bg-[#2A1B14] text-[#993014] dark:text-[#FB923C]'
                        : 'bg-[#EFF1EA] dark:bg-[#282421] text-[#6B5F57] dark:text-[#A99E95]'
                    }`}
                  >
                    {workerPinEnabled ? `Active · ${workerPinLength}-digit` : 'Off'}
                  </span>
                </p>
                <p className="text-xs text-[#6B5F57] dark:text-[#A0948B] mt-0.5">
                  Require a private PIN before anyone can enter your Worker workspace, earnings, or payouts.
                </p>
              </div>
            </div>

            {pinFlow === 'idle' && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {workerPinEnabled ? (
                  <>
                    <button
                      type="button"
                      onClick={onLockWorkerNow}
                      className="h-9 px-3.5 rounded-xl bg-[#B43B1A] hover:bg-[#993014] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Lock now</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPinSuccess(null);
                        setPinError(null);
                        setPinFlow('change');
                      }}
                      className="h-9 px-3.5 rounded-xl border border-[#E5DDD5] dark:border-[#2B2825] text-xs font-semibold text-[#14110F] dark:text-white hover:bg-[#F4F5EF] dark:hover:bg-[#1E2B24] cursor-pointer"
                    >
                      Change PIN
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPinSuccess(null);
                        setPinError(null);
                        setPinFlow('disable');
                      }}
                      className="h-9 px-3.5 rounded-xl border border-[#F0C8D2] dark:border-[#602C3B] text-xs font-semibold text-[#9E2442] dark:text-[#F6A6B8] hover:bg-[#FDF2F4] dark:hover:bg-[#2C171D] cursor-pointer"
                    >
                      Turn off
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setPinSuccess(null);
                      setPinError(null);
                      setPinFlow('setup');
                    }}
                    className="h-9 px-4 rounded-xl bg-[#B43B1A] hover:bg-[#993014] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Set up PIN</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {pinSuccess && (
            <div className="p-3 rounded-xl bg-[#FFF1E8] dark:bg-[#2A1B14] border border-[#F0D5BC] dark:border-[#4A3022] text-xs font-medium text-[#993014] dark:text-[#FB923C]">
              {pinSuccess}
            </div>
          )}

          {pinFlow !== 'idle' && (
            <form
              onSubmit={(e) => void handlePinSubmit(e)}
              className="rounded-xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E2E6DA] dark:border-[#223028] p-4 space-y-3"
            >
              <p className="text-xs font-semibold text-[#14110F] dark:text-white">
                {pinFlow === 'setup'
                  ? 'Create a 4–6 digit PIN for your Worker account'
                  : pinFlow === 'change'
                    ? 'Verify your current PIN and enter a new one'
                    : 'Enter your current PIN to turn off the lock screen'}
              </p>

              {pinError && (
                <p className="text-xs font-medium text-[#9E2442] dark:text-[#F6A6B8]">
                  {pinError}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(pinFlow === 'change' || pinFlow === 'disable') && (
                  <label className="block space-y-1">
                    <span className="text-[11px] text-[#61564E] dark:text-[#A99E95]">
                      Current PIN
                    </span>
                    <input
                      type="password"
                      inputMode="numeric"
                      pattern="\d*"
                      maxLength={6}
                      required
                      value={currentPinDraft}
                      onChange={(e) =>
                        setCurrentPinDraft(e.target.value.replace(/\D/g, '').slice(0, 6))
                      }
                      placeholder="••••"
                      className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#171514] border border-[#E5DDD5] dark:border-[#2B2825] font-mono text-sm tracking-widest text-[#14110F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#B43B1A]"
                    />
                  </label>
                )}

                {pinFlow !== 'disable' && (
                  <>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[#61564E] dark:text-[#A99E95]">
                        New PIN (4–6 digits)
                      </span>
                      <input
                        type="password"
                        inputMode="numeric"
                        pattern="\d*"
                        maxLength={6}
                        required
                        value={newPinDraft}
                        onChange={(e) =>
                          setNewPinDraft(e.target.value.replace(/\D/g, '').slice(0, 6))
                        }
                        placeholder="••••"
                        className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#171514] border border-[#E5DDD5] dark:border-[#2B2825] font-mono text-sm tracking-widest text-[#14110F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#B43B1A]"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[#61564E] dark:text-[#A99E95]">
                        Confirm new PIN
                      </span>
                      <input
                        type="password"
                        inputMode="numeric"
                        pattern="\d*"
                        maxLength={6}
                        required
                        value={confirmPinDraft}
                        onChange={(e) =>
                          setConfirmPinDraft(e.target.value.replace(/\D/g, '').slice(0, 6))
                        }
                        placeholder="••••"
                        className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#171514] border border-[#E5DDD5] dark:border-[#2B2825] font-mono text-sm tracking-widest text-[#14110F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#B43B1A]"
                      />
                    </label>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={pinBusy}
                  className={`h-9 px-4 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-60 ${
                    pinFlow === 'disable'
                      ? 'bg-[#9E2442] hover:bg-[#821C35]'
                      : 'bg-[#B43B1A] hover:bg-[#993014]'
                  }`}
                >
                  {pinBusy
                    ? 'Saving...'
                    : pinFlow === 'setup'
                      ? 'Activate lock screen'
                      : pinFlow === 'change'
                        ? 'Save new PIN'
                        : 'Disable lock screen'}
                </button>
                <button
                  type="button"
                  onClick={resetPinForm}
                  className="h-9 px-4 rounded-xl border border-[#E5DDD5] dark:border-[#2B2825] text-xs font-medium text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <p className="text-[11px] text-[#6B5F57] dark:text-[#A0948B]">
                Stored securely as a salted hash on this device. Switching to Client mode stays available if you forget your PIN.
              </p>
            </form>
          )}
        </div>
      )}

      {/* Notifications */}
      <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl divide-y divide-[#EFEAE4] dark:divide-[#282421]">
        <div className="px-5 py-3.5 flex items-center gap-2 text-xs font-semibold text-[#61564E] dark:text-[#A99E95]">
          <Bell className="w-4 h-4 text-[#B43B1A]" />
          <span>Notifications &amp; alerts</span>
        </div>

        <ToggleRow
          title="Device browser notifications"
          subtitle="Show local alerts when bids are accepted, rejected, or messaged."
          checked={browserAlertsEnabled}
          onChange={onToggleBrowserAlerts}
        />

        <ToggleRow
          title="Bid countdown alerts"
          subtitle="Remind me when reverse-bid auctions are close to ending."
          checked={accountMeta.bidAlertsEnabled}
          onChange={() =>
            onUpdateAccountMeta({ bidAlertsEnabled: !accountMeta.bidAlertsEnabled })
          }
        />

        <ToggleRow
          title={t('settings.sound', language)}
          subtitle={t('settings.soundDesc', language)}
          checked={notifSoundEnabled}
          onChange={() => onToggleNotifSound?.()}
        />

        <div className="px-5 py-3 flex items-center justify-between gap-3 bg-[#FAF7F3] dark:bg-[#131110]">
          <span className="text-xs text-[#6B5F57] dark:text-[#A0948B] inline-flex items-center gap-1.5">
            <Volume2 className="w-3.5 h-3.5" />
            Preview alert chime
          </span>
          <button
            type="button"
            onClick={() => playNotificationChime()}
            className="h-8 px-3 rounded-lg border border-[#DDD2C5] dark:border-[#342E2A] bg-white dark:bg-[#1D1A18] text-xs font-semibold text-[#B43B1A] dark:text-[#FB923C] cursor-pointer"
          >
            {t('settings.testSound', language)}
          </button>
        </div>

        <ToggleRow
          title="Job & booking reminders"
          subtitle="Local alerts for upcoming bookings and status updates."
          checked={accountMeta.jobRemindersEnabled}
          onChange={() =>
            onUpdateAccountMeta({ jobRemindersEnabled: !accountMeta.jobRemindersEnabled })
          }
        />

        {onReplayIntro && (
          <div className="p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#14110F] dark:text-white">
                {t('settings.tutorials', language)}
              </p>
              <p className="text-xs text-[#6B5F57] dark:text-[#A0948B]">
                Replay the 3 welcome cards and reset first-visit page tips.
              </p>
            </div>
            <button
              type="button"
              onClick={onReplayIntro}
              className="h-9 px-3.5 rounded-xl border border-[#E5DDD5] dark:border-[#2B2825] text-xs font-semibold text-[#14110F] dark:text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t('settings.replayIntro', language)}
            </button>
          </div>
        )}
      </div>

      {/* Commission & Legal Shortcuts */}
      <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl divide-y divide-[#EFEAE4] dark:divide-[#282421]">
        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Percent className="w-5 h-5 text-[#B43B1A] shrink-0" />
            <div>
              <p className="text-sm font-semibold text-[#14110F] dark:text-white">
                Platform commission rate
              </p>
              <p className="text-xs text-[#6B5F57] dark:text-[#A0948B]">
                {PLATFORM_COMMISSION_PERCENT}% of completed worker earnings
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenLegal}
            className="text-xs font-semibold text-[#B43B1A] dark:text-[#FB923C] hover:underline cursor-pointer"
          >
            View policy
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenLegal}
          className="w-full p-5 flex items-center justify-between gap-4 text-left hover:bg-[#FAF8F9] dark:hover:bg-[#1D171B] cursor-pointer transition-colors"
        >
          <span className="inline-flex items-center gap-3 text-sm font-medium text-[#14110F] dark:text-white">
            <Shield className="w-5 h-5 text-[#6B5F57] dark:text-[#A99E95]" />
            <span>Terms, Privacy &amp; Community Guidelines</span>
          </span>
          <span className="text-xs text-[#6B5F57] dark:text-[#A0948B]">Open</span>
        </button>

        <button
          type="button"
          onClick={onSignOut}
          className="w-full p-5 flex items-center gap-3 text-left text-sm font-semibold text-[#9E2442] dark:text-[#F6A6B8] hover:bg-[#FDF2F4] dark:hover:bg-[#2C171D] cursor-pointer transition-colors rounded-b-2xl"
        >
          <LogOut className="w-5 h-5" />
          <span>Sign out of Folio</span>
        </button>
      </div>
    </div>
  );
}

function ToggleRow({
  title,
  subtitle,
  checked,
  onChange,
}: {
  title: string;
  subtitle: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <div className="p-5 flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[#14110F] dark:text-white">{title}</p>
        <p className="text-xs text-[#6B5F57] dark:text-[#A0948B] mt-0.5">{subtitle}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onChange}
        className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
          checked ? 'bg-[#B43B1A] dark:bg-[#F97316]' : 'bg-[#D8D1C9] dark:bg-[#35312E]'
        }`}
      >
        <span
          className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
            checked ? 'left-6' : 'left-1'
          }`}
        />
      </button>
    </div>
  );
}
