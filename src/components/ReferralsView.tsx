import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Gift,
  Link2,
  Play,
  QrCode,
  Share2,
  Sparkles,
  Tag,
  UserPlus,
  Users,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useMemo, useState } from 'react';
import { ugxToUsd } from '../services/currency';
import {
  buildReferralShareUrl,
  calculateReferralBonus,
  type ReferralRecord,
  type ReferralState,
} from '../services/referralService';
import {
  formatCurrency,
  formatRelativeDate,
  getInitials,
  getTradeMeta,
  REFERRAL_BONUS_PERCENT,
  REFERRAL_MAX_JOBS,
  TRADE_CATEGORIES,
  type TradeCategory,
} from '../types';

interface ReferralsViewProps {
  referralState: ReferralState;
  onApplyCode: (code: string) => { ok: boolean; error?: string } | void;
  onSimulateJobCompletion: (referralId: string) => void;
  onAddDemoReferral: (name: string, trade: TradeCategory) => void;
  onNotifyToast: (msg: string) => void;
  onBack: () => void;
}

export function ReferralsView({
  referralState,
  onApplyCode,
  onSimulateJobCompletion,
  onAddDemoReferral,
  onNotifyToast,
  onBack,
}: ReferralsViewProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [avgJobValueUgx, setAvgJobValueUgx] = useState(85000);
  const avgJobValue = ugxToUsd(avgJobValueUgx);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [demoFriendName, setDemoFriendName] = useState('');
  const [demoFriendTrade, setDemoFriendTrade] = useState<TradeCategory>('painter');

  const shareUrl = useMemo(
    () => buildReferralShareUrl(referralState.myCode),
    [referralState.myCode]
  );

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(shareUrl, {
      width: 360,
      margin: 2,
      color: {
        dark: '#181310',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [shareUrl]);

  const totalBonusEarned = useMemo(
    () =>
      Math.round(
        referralState.referrals.reduce((sum, r) => sum + r.bonusEarned, 0) * 100
      ) / 100,
    [referralState.referrals]
  );

  const qualifyingJobsLeft = useMemo(
    () =>
      referralState.referrals.reduce(
        (sum, r) => sum + Math.max(0, REFERRAL_MAX_JOBS - r.jobsCompleted),
        0
      ),
    [referralState.referrals]
  );

  const activeReferralsCount = useMemo(
    () => referralState.referrals.filter((r) => r.jobsCompleted > 0).length,
    [referralState.referrals]
  );

  const estPerJob = calculateReferralBonus(avgJobValue);
  const estPerFriend = estPerJob * REFERRAL_MAX_JOBS;
  const estFiveFriends = estPerFriend * 5;

  const copyText = async (value: string, kind: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const temp = document.createElement('textarea');
      temp.value = value;
      temp.style.position = 'fixed';
      temp.style.opacity = '0';
      document.body.appendChild(temp);
      temp.select();
      try {
        document.execCommand('copy');
      } catch {
        // ignore fallback copy errors
      }
      document.body.removeChild(temp);
    }
    if (kind === 'code') {
      setCopiedCode(true);
      onNotifyToast(`Copied code ${value}`);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } else {
      setCopiedLink(true);
      onNotifyToast('Referral link copied to clipboard.');
      window.setTimeout(() => setCopiedLink(false), 1800);
    }
  };

  const handleNativeShare = async () => {
    const shareText = `Join me on Folio using code ${referralState.myCode} to find nearby jobs or hire trusted local pros.`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Join Folio',
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch {
        // user dismissed or share unsupported in frame — fall back to copy
      }
    }
    await copyText(`${shareText} ${shareUrl}`, 'link');
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `${referralState.myCode.toLowerCase()}-qr.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onNotifyToast('Referral QR code saved as PNG.');
  };

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = codeInput.trim().toUpperCase();
    if (cleaned.length < 4) {
      setCodeError('Enter a valid referral code (at least 4 characters).');
      return;
    }
    if (cleaned === referralState.myCode.toUpperCase()) {
      setCodeError('You cannot apply your own referral code.');
      return;
    }
    const res = onApplyCode(cleaned);
    if (res && !res.ok) {
      setCodeError(res.error || 'This referral code cannot be applied.');
      return;
    }
    setCodeError(null);
    setCodeInput('');
  };

  const handleAddFriendSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = demoFriendName.trim();
    if (cleaned.length < 2) return;
    onAddDemoReferral(cleaned, demoFriendTrade);
    setDemoFriendName('');
    setShowAddForm(false);
  };

  const getStatusMeta = (r: ReferralRecord) => {
    if (r.jobsCompleted >= REFERRAL_MAX_JOBS) {
      return {
        label: 'Maxed 2/2',
        cls: 'bg-[#FFF1E8] dark:bg-[#2A1B14] text-[#B43B1A] dark:text-[#FB923C]',
      };
    }
    if (r.jobsCompleted === 1) {
      return {
        label: '1 job left',
        cls: 'bg-[#FFF1E6] dark:bg-[#311E14] text-[#C2410C] dark:text-[#FDBA74]',
      };
    }
    return {
      label: 'Joined · 0/2',
      cls: 'bg-[#F0E8DE] dark:bg-[#2A231E] text-[#6E5E52] dark:text-[#CFC2B6]',
    };
  };

  return (
    <div className="space-y-6 animate-page-enter">
      {/* Back navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6B5B4E] dark:text-[#B9AA9D] hover:text-[#181310] dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to profile</span>
        </button>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF1E6] dark:bg-[#2C1B12] border border-[#F2C9A8] dark:border-[#63361F] text-[11px] font-semibold text-[#8C2D19] dark:text-[#F29B6B]">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Demo · {REFERRAL_BONUS_PERCENT}% on first {REFERRAL_MAX_JOBS} jobs</span>
        </span>
      </div>

      {/* Hero Share & Scannable QR Card */}
      <section className="relative overflow-hidden rounded-[28px] bg-[#181310] dark:bg-[#1A1412] text-[#FAF5EF] border border-[#322620] p-6 sm:p-8 folio-shadow">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-[#F26522]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-[#8C2D19]/35 blur-3xl"
        />

        <div className="relative z-10 grid lg:grid-cols-12 gap-7 items-center">
          {/* Copy & Actions */}
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F29B6B]">
                <Gift className="w-4 h-4 text-[#F26522]" />
                <span>Folio Referral Program</span>
              </div>
              <h2 className="font-display text-3xl sm:text-[38px] font-bold tracking-tight leading-[1.06] text-white">
                Earn {REFERRAL_BONUS_PERCENT}% from every friend&apos;s first {REFERRAL_MAX_JOBS} jobs.
              </h2>
              <p className="text-sm text-[#D6C8BC] max-w-[50ch] leading-relaxed">
                Share your code or let someone scan your QR code to sign up. You earn {REFERRAL_BONUS_PERCENT}% of their earnings on their first {REFERRAL_MAX_JOBS} completed jobs — paid out of Folio&apos;s platform margin so your friend keeps 100%.
              </p>
            </div>

            {/* Code Box */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-2xl bg-white/8 border border-white/15 backdrop-blur-xs">
              <div className="min-w-0 flex-1 px-2">
                <p className="text-[10px] uppercase tracking-widest text-[#C4B4A7]">
                  Your personal code
                </p>
                <p className="font-mono text-xl sm:text-2xl font-bold tracking-wider text-white truncate">
                  {referralState.myCode}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void copyText(referralState.myCode, 'code')}
                className="h-11 px-4 rounded-xl bg-[#F26522] hover:bg-[#DD5617] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 folio-press cursor-pointer shrink-0"
              >
                {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedCode ? 'Copied' : 'Copy code'}</span>
              </button>
            </div>

            {/* Secondary actions */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => void handleNativeShare()}
                className="h-10 px-4 rounded-full bg-white text-[#181310] hover:bg-[#F4EDE6] text-xs font-semibold inline-flex items-center gap-2 folio-press cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share invite</span>
              </button>

              <button
                type="button"
                onClick={() => void copyText(shareUrl, 'link')}
                className="h-10 px-4 rounded-full bg-white/10 hover:bg-white/18 border border-white/15 text-white text-xs font-semibold inline-flex items-center gap-2 folio-press cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-[#FB923C]" /> : <Link2 className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Link copied' : 'Copy link'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadQr}
                disabled={!qrDataUrl}
                className="h-10 px-4 rounded-full bg-white/10 hover:bg-white/18 border border-white/15 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-2 folio-press cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download QR</span>
              </button>
            </div>

            {/* Terms micro-strip */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-2 text-[11px] text-[#C8B9AC] border-t border-white/10">
              <span>{REFERRAL_BONUS_PERCENT}% bonus rate</span>
              <span>First {REFERRAL_MAX_JOBS} completed jobs</span>
              <span>Funded by Folio</span>
            </div>
          </div>

          {/* QR Frame */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <div className="bg-white rounded-[24px] p-4 shadow-xl w-full max-w-[248px] text-center space-y-2.5">
              <div className="aspect-square w-full rounded-2xl overflow-hidden bg-[#FAF7F2] flex items-center justify-center border border-[#EDE5DC]">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR code for referral code ${referralState.myCode}`}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <QrCode className="w-12 h-12 text-[#8C2D19]/40 animate-pulse" />
                )}
              </div>
              <div className="space-y-0.5">
                <p className="font-mono text-xs font-bold tracking-wider text-[#181310]">
                  {referralState.myCode}
                </p>
                <p className="text-[11px] text-[#756558]">
                  Scan to join with code auto-filled
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#18181A] border border-[#E6E2DC] dark:border-[#2B2A2E] rounded-2xl p-5 space-y-1 min-w-0">
          <p className="text-xs font-medium text-[#6B645C] dark:text-[#A9A39D]">
            Total bonus earned
          </p>
          <p className="text-xl sm:text-2xl font-bold text-[#B43B1A] dark:text-[#F97316] tabular-nums leading-tight break-words">
            {formatCurrency(totalBonusEarned)}
          </p>
          <p className="text-[11px] text-[#7D756D] dark:text-[#96908A]">
            From {activeReferralsCount} active referral{activeReferralsCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="bg-white dark:bg-[#18181A] border border-[#E6E2DC] dark:border-[#2B2A2E] rounded-2xl p-5 space-y-1 min-w-0">
          <p className="text-xs font-medium text-[#6B645C] dark:text-[#A9A39D]">
            Friends referred
          </p>
          <p className="text-xl sm:text-2xl font-bold text-[#171514] dark:text-[#FAF8F5] tabular-nums leading-tight">
            {referralState.referrals.length}
          </p>
          <p className="text-[11px] text-[#7D756D] dark:text-[#96908A]">
            Unlimited invites supported
          </p>
        </div>

        <div className="bg-white dark:bg-[#18181A] border border-[#E6E2DC] dark:border-[#2B2A2E] rounded-2xl p-5 space-y-1 min-w-0">
          <p className="text-xs font-medium text-[#6B645C] dark:text-[#A9A39D]">
            Qualifying jobs left
          </p>
          <p className="text-xl sm:text-2xl font-bold text-[#171514] dark:text-[#FAF8F5] tabular-nums leading-tight">
            {qualifyingJobsLeft}
          </p>
          <p className="text-[11px] text-[#7D756D] dark:text-[#96908A]">
            Pending bonuses from current invites
          </p>
        </div>
      </div>

      {/* Reward Estimator + Apply Friend's Code */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-[#191513] border border-[#E7DDD2] dark:border-[#2C2420] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#181310] dark:text-[#FAF5EF]">
                Bonus estimator
              </h3>
              <p className="text-xs text-[#756558] dark:text-[#A99B90]">
                Slide to see what {REFERRAL_BONUS_PERCENT}% across {REFERRAL_MAX_JOBS} jobs looks like.
              </p>
            </div>
            <span className="font-mono text-sm font-bold text-[#8C2D19] dark:text-[#F26522] tabular-nums">
              {formatCurrency(avgJobValue)} / job
            </span>
          </div>

          <input
            type="range"
            min={25000}
            max={400000}
            step={5000}
            value={avgJobValueUgx}
            onChange={(e) => setAvgJobValueUgx(Number(e.target.value))}
            aria-label="Average job value"
            className="w-full accent-[#F97316] cursor-pointer"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="rounded-xl bg-[#F6F5F2] dark:bg-[#232226] p-3 min-w-0">
              <p className="text-[11px] text-[#6B645C] dark:text-[#A9A39D]">Per job (5%)</p>
              <p className="text-sm sm:text-base font-bold text-[#171514] dark:text-white tabular-nums break-words mt-0.5">
                {formatCurrency(estPerJob)}
              </p>
            </div>
            <div className="rounded-xl bg-[#FEF0E7] dark:bg-[#2E1C13] p-3 min-w-0">
              <p className="text-[11px] text-[#8A3418] dark:text-[#FDBA74]">1 friend (2 jobs)</p>
              <p className="text-sm sm:text-base font-bold text-[#B43B1A] dark:text-[#F97316] tabular-nums break-words mt-0.5">
                {formatCurrency(estPerFriend)}
              </p>
            </div>
            <div className="rounded-xl bg-[#F6F5F2] dark:bg-[#232226] p-3 min-w-0">
              <p className="text-[11px] text-[#6B645C] dark:text-[#A9A39D]">5 friends</p>
              <p className="text-sm sm:text-base font-bold text-[#171514] dark:text-white tabular-nums break-words mt-0.5">
                {formatCurrency(estFiveFriends)}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#191513] border border-[#E7DDD2] dark:border-[#2C2420] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-[#181310] dark:text-[#FAF5EF] inline-flex items-center gap-2">
              <Tag className="w-4 h-4 text-[#F26522]" />
              <span>Have a friend&apos;s code?</span>
            </h3>
            <p className="text-xs text-[#756558] dark:text-[#A99B90] leading-relaxed">
              Apply a referral code so your inviter earns {REFERRAL_BONUS_PERCENT}% on your first {REFERRAL_MAX_JOBS} completed jobs.
            </p>
          </div>

          {referralState.appliedCode ? (
            <div className="p-4 rounded-2xl bg-[#FFF1E8] dark:bg-[#2A1B14] border border-[#F0D5BC] dark:border-[#4A3022] space-y-1">
              <p className="text-xs font-semibold text-[#B43B1A] dark:text-[#FB923C] inline-flex items-center gap-1.5">
                <Check className="w-4 h-4" />
                <span>Referral code applied</span>
              </p>
              <p className="font-mono text-lg font-bold tracking-wider text-[#18291E] dark:text-white">
                {referralState.appliedCode}
              </p>
              {referralState.appliedAt && (
                <p className="text-[11px] text-[#8A3418] dark:text-[#FDBA74]">
                  Linked {formatRelativeDate(referralState.appliedAt)} · Single-use per account
                </p>
              )}
            </div>
          ) : (
            <form onSubmit={handleApplySubmit} className="space-y-2.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => {
                    setCodeInput(e.target.value.toUpperCase());
                    setCodeError(null);
                  }}
                  placeholder="FOLIO-XXXX"
                  maxLength={20}
                  className="flex-1 min-w-0 h-11 px-3.5 rounded-xl bg-[#F7F3EE] dark:bg-[#11100F] border border-[#E2D6CA] dark:border-[#322924] font-mono text-sm text-[#181310] dark:text-white placeholder:text-[#9A8A7D] focus:outline-none focus:ring-2 focus:ring-[#F26522]"
                />
                <button
                  type="submit"
                  className="h-11 px-4 rounded-xl bg-[#181310] dark:bg-[#F26522] hover:opacity-90 text-white text-sm font-semibold folio-press cursor-pointer shrink-0"
                >
                  Apply
                </button>
              </div>
              {codeError && (
                <p className="text-xs text-[#9C3528] dark:text-[#F3ABA0]">{codeError}</p>
              )}
            </form>
          )}
        </div>
      </div>

      {/* Referred Friends Progress List */}
      <section className="bg-white dark:bg-[#191513] border border-[#E7DDD2] dark:border-[#2C2420] rounded-[24px] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#FFF1E6] dark:bg-[#2E1C13] text-[#8C2D19] dark:text-[#F26522] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#181310] dark:text-[#FAF5EF]">
                Invited friends ({referralState.referrals.length})
              </h3>
              <p className="text-xs text-[#756558] dark:text-[#A99B90]">
                Track each friend&apos;s first {REFERRAL_MAX_JOBS} qualifying jobs and test bonus payouts live.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="h-9 px-3.5 rounded-full bg-[#F7F3EE] dark:bg-[#261F1C] border border-[#E2D6CA] dark:border-[#382E28] hover:border-[#F26522] text-xs font-semibold text-[#181310] dark:text-[#FAF5EF] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5 text-[#F26522]" />
            <span>{showAddForm ? 'Close' : 'Add demo friend'}</span>
          </button>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleAddFriendSubmit}
            className="p-4 rounded-2xl bg-[#F7F3EE] dark:bg-[#141110] border border-[#E7DDD2] dark:border-[#2E2520] grid sm:grid-cols-12 gap-3 items-end"
          >
            <div className="sm:col-span-5">
              <label
                htmlFor="demo-ref-name"
                className="block text-[11px] font-medium text-[#6B5B4E] dark:text-[#B9AA9D] mb-1"
              >
                Friend&apos;s name
              </label>
              <input
                id="demo-ref-name"
                type="text"
                required
                value={demoFriendName}
                onChange={(e) => setDemoFriendName(e.target.value)}
                placeholder="e.g. Namugga Grace"
                className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#1C1714] border border-[#E2D6CA] dark:border-[#322924] text-sm text-[#181310] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F26522]"
              />
            </div>
            <div className="sm:col-span-4">
              <label
                htmlFor="demo-ref-trade"
                className="block text-[11px] font-medium text-[#6B5B4E] dark:text-[#B9AA9D] mb-1"
              >
                Primary trade
              </label>
              <select
                id="demo-ref-trade"
                value={demoFriendTrade}
                onChange={(e) => setDemoFriendTrade(e.target.value as TradeCategory)}
                className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#1C1714] border border-[#E2D6CA] dark:border-[#322924] text-sm text-[#181310] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F26522]"
              >
                {TRADE_CATEGORIES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                className="w-full h-10 px-4 rounded-xl bg-[#8C2D19] hover:bg-[#742414] dark:bg-[#F26522] dark:hover:bg-[#DD5617] text-white text-xs font-semibold cursor-pointer folio-press"
              >
                Simulate signup
              </button>
            </div>
          </form>
        )}

        {referralState.referrals.length === 0 ? (
          <div className="py-10 text-center space-y-2 border border-dashed border-[#E2D6CA] dark:border-[#322924] rounded-2xl">
            <QrCode className="w-8 h-8 text-[#9A8A7D] mx-auto" />
            <p className="text-sm font-medium text-[#181310] dark:text-white">
              No referrals yet
            </p>
            <p className="text-xs text-[#756558] dark:text-[#A99B90]">
              Share your code or QR code above to start earning {REFERRAL_BONUS_PERCENT}%.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#EDE4DA] dark:divide-[#2A221D]">
            {referralState.referrals.map((r) => {
              const trade = getTradeMeta(r.friendTrade);
              const status = getStatusMeta(r);
              const isExpanded = expandedId === r.id;
              const canSimulate = r.jobsCompleted < REFERRAL_MAX_JOBS;

              return (
                <div key={r.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-2xl bg-[#181310] dark:bg-[#2E221C] text-[#FAF5EF] flex items-center justify-center text-sm font-bold shrink-0">
                        {getInitials(r.friendName)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-[#181310] dark:text-[#FAF5EF] truncate">
                            {r.friendName}
                          </p>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${status.cls}`}>
                            {status.label}
                          </span>
                        </div>
                        <p className="text-xs text-[#756558] dark:text-[#A99B90]">
                          {trade.workerLabel} · Joined {formatRelativeDate(r.joinedAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 ml-auto">
                      <div className="text-right">
                        <p className="font-mono text-sm font-bold text-[#8C2D19] dark:text-[#F26522] tabular-nums">
                          +{formatCurrency(r.bonusEarned)}
                        </p>
                        <p className="text-[10px] text-[#8B7B6D] dark:text-[#908277]">
                          {r.jobsCompleted}/{REFERRAL_MAX_JOBS} jobs done
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : r.id)}
                        aria-label={isExpanded ? 'Hide job rewards' : 'Show job rewards'}
                        className="w-8 h-8 rounded-full bg-[#F7F3EE] dark:bg-[#261F1C] flex items-center justify-center text-[#6B5B4E] dark:text-[#C5B7AB] cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* 2-segment progress bar + demo simulate CTA */}
                  <div className="flex flex-wrap items-center gap-3 pl-0 sm:pl-14">
                    <div className="flex-1 min-w-[140px] grid grid-cols-2 gap-1.5">
                      {[0, 1].map((slot) => {
                        const done = r.jobsCompleted > slot;
                        return (
                          <div key={slot} className="space-y-1">
                            <div
                              className={`h-2 rounded-full transition-all duration-300 ${
                                done
                                  ? 'bg-[#F26522]'
                                  : 'bg-[#ECE3D8] dark:bg-[#2C2420]'
                              }`}
                            />
                            <p className="text-[10px] text-[#8B7B6D] dark:text-[#908277]">
                              Job {slot + 1} {done ? '· paid' : '· open'}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    {canSimulate && (
                      <button
                        type="button"
                        onClick={() => {
                          onSimulateJobCompletion(r.id);
                          setExpandedId(r.id);
                        }}
                        className="h-8 px-3 rounded-full bg-[#8C2D19] hover:bg-[#742414] dark:bg-[#F26522] dark:hover:bg-[#DD5617] text-white text-[11px] font-semibold inline-flex items-center gap-1.5 folio-press cursor-pointer shrink-0"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>Simulate job {r.jobsCompleted + 1} done</span>
                      </button>
                    )}
                  </div>

                  {/* Expanded reward breakdown */}
                  {isExpanded && (
                    <div className="ml-0 sm:ml-14 rounded-2xl bg-[#F7F3EE] dark:bg-[#13100E] border border-[#E7DDD2] dark:border-[#2A221D] p-3.5 space-y-2">
                      {r.rewards.length === 0 ? (
                        <p className="text-xs text-[#756558] dark:text-[#A99B90]">
                          Waiting for {r.friendName}&apos;s first completed job to credit your {REFERRAL_BONUS_PERCENT}% bonus.
                        </p>
                      ) : (
                        r.rewards.map((rew) => (
                          <div
                            key={rew.id}
                            className="flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-medium text-[#181310] dark:text-[#FAF5EF] truncate">
                                {rew.jobTitle}
                              </p>
                              <p className="text-[11px] text-[#756558] dark:text-[#A99B90]">
                                Job value {formatCurrency(rew.grossAmount)} · {formatRelativeDate(rew.completedAt)}
                              </p>
                            </div>
                            <span className="font-mono font-bold text-[#B43B1A] dark:text-[#FB923C] shrink-0 tabular-nums">
                              +{formatCurrency(rew.bonusAmount)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
