import { ArrowLeft, Delete, Lock, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { verifyWorkerPin } from '../services/workerPin';
import { getInitials } from '../types';
import { FolioLogo } from './FolioLogo';

interface WorkerLockScreenProps {
  uid: string;
  userName: string;
  avatarUrl?: string;
  pinLength: number;
  onUnlock: () => void;
  onSwitchToClient: () => void;
  onSignOut: () => void;
}

const MAX_ATTEMPTS = 5;
const COOLDOWN_SECONDS = 30;

export function WorkerLockScreen({
  uid,
  userName,
  avatarUrl,
  pinLength,
  onUnlock,
  onSwitchToClient,
  onSignOut,
}: WorkerLockScreenProps) {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [verifying, setVerifying] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldownLeft, setCooldownLeft] = useState(0);

  const safePinLen = Math.max(4, Math.min(6, pinLength || 4));

  useEffect(() => {
    if (cooldownLeft <= 0) return;
    const id = window.setInterval(() => {
      setCooldownLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldownLeft]);

  const attemptVerify = useCallback(
    async (candidate: string) => {
      if (verifying || cooldownLeft > 0) return;
      setVerifying(true);
      try {
        const ok = await verifyWorkerPin(uid, candidate);
        if (ok) {
          setError(null);
          setFailedAttempts(0);
          onUnlock();
          return;
        }
        const nextFails = failedAttempts + 1;
        setFailedAttempts(nextFails);
        setDigits('');
        setShakeKey((k) => k + 1);
        if (nextFails >= MAX_ATTEMPTS) {
          setCooldownLeft(COOLDOWN_SECONDS);
          setFailedAttempts(0);
          setError(`Too many attempts. Try again in ${COOLDOWN_SECONDS}s.`);
        } else {
          setError(`Incorrect PIN. ${MAX_ATTEMPTS - nextFails} ${MAX_ATTEMPTS - nextFails === 1 ? 'attempt' : 'attempts'} left.`);
        }
      } finally {
        setVerifying(false);
      }
    },
    [uid, verifying, cooldownLeft, failedAttempts, onUnlock]
  );

  const pressDigit = useCallback(
    (digit: string) => {
      if (verifying || cooldownLeft > 0) return;
      setError(null);
      setDigits((prev) => {
        if (prev.length >= safePinLen) return prev;
        const next = prev + digit;
        if (next.length === safePinLen) {
          window.setTimeout(() => void attemptVerify(next), 90);
        }
        return next;
      });
    },
    [safePinLen, verifying, cooldownLeft, attemptVerify]
  );

  const pressBackspace = useCallback(() => {
    if (verifying || cooldownLeft > 0) return;
    setDigits((prev) => prev.slice(0, -1));
    setError(null);
  }, [verifying, cooldownLeft]);

  // Full physical keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        pressDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        pressBackspace();
      } else if (e.key === 'Enter' && digits.length === safePinLen) {
        e.preventDefault();
        void attemptVerify(digits);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pressDigit, pressBackspace, digits, safePinLen, attemptVerify]);

  const keypadRows = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
  ];

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#F4F4EE] dark:bg-[#0E0E0F] flex flex-col items-center justify-center p-5 sm:p-8 overflow-y-auto animate-page-enter"
      role="dialog"
      aria-modal="true"
      aria-labelledby="worker-lock-title"
    >
      {/* Subtle botanical ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#B43B1A]/10 dark:bg-[#FB923C]/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-[#D49B45]/10 dark:bg-[#D49B45]/8 blur-3xl"
      />

      <div className="relative w-full max-w-sm flex flex-col items-center text-center space-y-6">
        {/* Brand chip */}
        <div className="inline-flex items-center gap-2">
          <FolioLogo size="sm" wordmarkClassName="text-lg" />
          <span className="text-[11px] font-medium text-[#6B5F57] dark:text-[#A0948B]">
            · Worker lock
          </span>
        </div>

        {/* Worker portrait + lock badge */}
        <div className="relative">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={userName}
              referrerPolicy="no-referrer"
              className="w-20 h-20 rounded-2xl object-cover object-top border-2 border-white dark:border-[#2B2825] folio-shadow"
            />
          ) : (
            <div className="w-20 h-20 rounded-2xl bg-[#B43B1A] text-white flex items-center justify-center font-display text-2xl font-semibold folio-shadow">
              {getInitials(userName)}
            </div>
          )}
          <span className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-[#14110F] dark:bg-[#FB923C] text-white dark:text-[#0E0E0F] border-2 border-[#F4F4EE] dark:border-[#0E0E0F] flex items-center justify-center shadow-sm">
            <Lock className="w-3.5 h-3.5" strokeWidth={2.4} />
          </span>
        </div>

        <div className="space-y-1">
          <h1
            id="worker-lock-title"
            className="font-display text-2xl font-semibold text-[#14110F] dark:text-[#F2F1EA]"
          >
            Worker space locked
          </h1>
          <p className="text-sm text-[#61564E] dark:text-[#A99E95]">
            Enter your {safePinLen}-digit PIN to access earnings, payouts, and jobs for{' '}
            <span className="font-semibold text-[#14110F] dark:text-white">{userName}</span>.
          </p>
        </div>

        {/* PIN Dot Indicators */}
        <div
          key={shakeKey}
          className={`flex items-center justify-center gap-4 py-1 ${error ? 'animate-shake' : ''}`}
          aria-label={`Entered ${digits.length} of ${safePinLen} digits`}
        >
          {Array.from({ length: safePinLen }).map((_, idx) => {
            const filled = idx < digits.length;
            return (
              <span
                key={idx}
                className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
                  error
                    ? 'border-[#C4533C] bg-[#C4533C]/20'
                    : filled
                      ? 'bg-[#B43B1A] dark:bg-[#FB923C] border-[#B43B1A] dark:border-[#FB923C] scale-110'
                      : 'border-[#BFC7B9] dark:border-[#34463C] bg-transparent'
                }`}
              />
            );
          })}
        </div>

        {/* Error / Status Line */}
        <div className="min-h-[20px]">
          {cooldownLeft > 0 ? (
            <p className="text-xs font-medium text-[#C4533C] dark:text-[#F6A6B8] tabular-nums">
              Locked temporarily — retry in {cooldownLeft}s
            </p>
          ) : error ? (
            <p className="text-xs font-medium text-[#C4533C] dark:text-[#F6A6B8]">{error}</p>
          ) : (
            <p className="text-xs text-[#6B5F57] dark:text-[#849288] inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#B43B1A] dark:text-[#FB923C]" />
              Protected with your private PIN
            </p>
          )}
        </div>

        {/* Numeric Keypad */}
        <div className="w-full max-w-[276px] grid grid-cols-3 gap-3 pt-1">
          {keypadRows.flat().map((num) => (
            <button
              key={num}
              type="button"
              disabled={cooldownLeft > 0 || verifying}
              onClick={() => pressDigit(num)}
              className="h-16 rounded-2xl bg-white dark:bg-[#171514] border border-[#E5DDD5] dark:border-[#2B2825] hover:border-[#B43B1A]/50 hover:bg-[#FFF1E8] dark:hover:bg-[#2A1B14] font-mono text-2xl font-semibold text-[#14110F] dark:text-[#F6F5F2] folio-press disabled:opacity-45 cursor-pointer shadow-xs"
            >
              {num}
            </button>
          ))}

          <button
            type="button"
            onClick={onSwitchToClient}
            title="Use Client mode without unlocking Worker space"
            className="h-16 rounded-2xl bg-transparent border border-transparent hover:bg-white/70 dark:hover:bg-white/5 text-xs font-semibold text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white inline-flex flex-col items-center justify-center gap-0.5 folio-press cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Client</span>
          </button>

          <button
            type="button"
            disabled={cooldownLeft > 0 || verifying}
            onClick={() => pressDigit('0')}
            className="h-16 rounded-2xl bg-white dark:bg-[#171514] border border-[#E5DDD5] dark:border-[#2B2825] hover:border-[#B43B1A]/50 hover:bg-[#FFF1E8] dark:hover:bg-[#2A1B14] font-mono text-2xl font-semibold text-[#14110F] dark:text-[#F6F5F2] folio-press disabled:opacity-45 cursor-pointer shadow-xs"
          >
            0
          </button>

          <button
            type="button"
            disabled={digits.length === 0 || cooldownLeft > 0 || verifying}
            onClick={pressBackspace}
            aria-label="Delete last digit"
            className="h-16 rounded-2xl bg-transparent border border-transparent hover:bg-white/70 dark:hover:bg-white/5 text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white inline-flex items-center justify-center folio-press disabled:opacity-35 cursor-pointer"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        {/* Forgot PIN escape */}
        <button
          type="button"
          onClick={onSignOut}
          className="text-xs font-medium text-[#6B5F57] dark:text-[#8FA094] hover:text-[#14110F] dark:hover:text-white hover:underline cursor-pointer pt-2"
        >
          Forgot PIN? Sign out to reset access
        </button>
      </div>
    </div>
  );
}
