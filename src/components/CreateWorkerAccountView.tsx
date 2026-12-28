import { ArrowLeft, Briefcase, CheckCircle2, Percent } from 'lucide-react';
import { useState } from 'react';
import { convertFromUsd, convertToUsd, getCurrencyOption, ugxToUsd } from '../services/currency';
import {
  calculateCommission,
  formatCurrency,
  LIMITS,
  NEIGHBORHOODS,
  PLATFORM_COMMISSION_PERCENT,
  TRADE_CATEGORIES,
  type TradeCategory,
} from '../types';
import { LegalTermsModal } from './LegalDocumentsView';

interface CreateWorkerAccountViewProps {
  defaultName: string;
  defaultNeighborhood: string;
  defaultTrade: TradeCategory;
  defaultRate: number;
  defaultYears: number;
  defaultQualifications: string;
  defaultBio: string;
  onActivate: (data: {
    displayName: string;
    primaryTrade: TradeCategory;
    neighborhood: string;
    hourlyRate: number;
    yearsExperience: number;
    qualifications: string;
    bio: string;
  }) => Promise<void>;
  onBack: () => void;
}

export function CreateWorkerAccountView({
  defaultName,
  defaultNeighborhood,
  defaultTrade,
  defaultRate,
  defaultYears,
  defaultQualifications,
  defaultBio,
  onActivate,
  onBack,
}: CreateWorkerAccountViewProps) {
  const activeCurrency = getCurrencyOption();
  const [displayName, setDisplayName] = useState(defaultName);
  const [primaryTrade, setPrimaryTrade] = useState<TradeCategory>(defaultTrade);
  const [neighborhood, setNeighborhood] = useState(defaultNeighborhood || NEIGHBORHOODS[0]);
  const [hourlyRate, setHourlyRate] = useState(() =>
    String(Math.round(convertFromUsd(defaultRate || ugxToUsd(10000))))
  );
  const [yearsExperience, setYearsExperience] = useState(String(defaultYears || 2));
  const [qualifications, setQualifications] = useState(defaultQualifications);
  const [bio, setBio] = useState(defaultBio);
  const [acceptedWorkerTerms, setAcceptedWorkerTerms] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hourlyRateUsd = convertToUsd(Number(hourlyRate) || 0);
  const sampleExample = calculateCommission(
    hourlyRateUsd > 0 ? hourlyRateUsd * 4 : ugxToUsd(35000)
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setError('Please enter your worker display name.');
      return;
    }
    if (!acceptedWorkerTerms) {
      setError(
        `Please accept the Worker Terms & ${PLATFORM_COMMISSION_PERCENT}% commission agreement to activate your worker account.`
      );
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onActivate({
        displayName: displayName.trim(),
        primaryTrade,
        neighborhood: neighborhood.trim() || NEIGHBORHOODS[0],
        hourlyRate: Math.max(0, Math.min(LIMITS.rateMax, Math.round(hourlyRateUsd * 100) / 100)),
        yearsExperience: Math.max(0, Math.min(60, Number(yearsExperience) || 0)),
        qualifications: qualifications.trim(),
        bio: bio.trim(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not activate worker account.');
    } finally {
      setBusy(false);
    }
  };

  const fieldCls =
    'w-full h-11 px-3.5 text-sm bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white placeholder:text-[#7A877E] focus:outline-none focus:ring-2 focus:ring-[#B43B1A]';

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

      <div className="ambient-moss-card border border-[#EED9CB] dark:border-[#3D2B22] rounded-2xl p-6 space-y-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#B43B1A] text-white flex items-center justify-center shrink-0">
            <Briefcase className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-[#14110F] dark:text-white">
              Create your worker account
            </h2>
            <p className="text-sm text-[#61564E] dark:text-[#C5B3A6] mt-1">
              Keep your client account and unlock worker mode in one login. Bid on jobs, claim instant tasks, and track payouts in Finance.
            </p>
          </div>
        </div>

        <ul className="grid sm:grid-cols-3 gap-2.5 text-xs text-[#14110F] dark:text-[#E5F2EC] pt-2">
          {[
            'Access open client jobs & reverse bids',
            'Bid lower before the countdown expires',
            'Track earnings & payouts in Finance',
          ].map((perk) => (
            <li key={perk} className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#B43B1A] dark:text-[#FB923C] shrink-0" />
              <span>{perk}</span>
            </li>
          ))}
        </ul>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-6 sm:p-8 space-y-5"
      >
        {error && (
          <div className="p-3 rounded-xl bg-[#FDF2F4] dark:bg-[#331820] border border-[#F0C8D2] dark:border-[#602C3B] text-sm text-[#9E2442] dark:text-[#F6A6B8]">
            {error}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1.5">
              Worker display name
            </label>
            <input
              type="text"
              required
              maxLength={LIMITS.displayNameMax}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className={fieldCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1.5">
              Primary trade
            </label>
            <select
              value={primaryTrade}
              onChange={(e) => setPrimaryTrade(e.target.value as TradeCategory)}
              className={fieldCls}
            >
              {TRADE_CATEGORIES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.workerLabel} ({t.label})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1.5">
              Base neighborhood
            </label>
            <input
              type="text"
              list="create-worker-hoods"
              required
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value)}
              className={fieldCls}
            />
            <datalist id="create-worker-hoods">
              {NEIGHBORHOODS.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1.5">
              Hourly rate ({activeCurrency.code})
            </label>
            <input
              type="number"
              min={0}
              max={Math.floor(convertFromUsd(LIMITS.rateMax))}
              step={activeCurrency.decimals === 0 ? '500' : '1'}
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
              className={`${fieldCls} font-mono tabular-nums`}
            />
            {hourlyRateUsd > 0 && (
              <p className="text-[11px] font-mono text-[#B43B1A] dark:text-[#FB923C] mt-1 tabular-nums">
                {formatCurrency(hourlyRateUsd)}/hr
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1.5">
              Years experience
            </label>
            <input
              type="number"
              min={0}
              max={60}
              value={yearsExperience}
              onChange={(e) => setYearsExperience(e.target.value)}
              className={`${fieldCls} font-mono tabular-nums`}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1.5">
            Qualifications &amp; tools
          </label>
          <input
            type="text"
            maxLength={LIMITS.qualificationsMax}
            value={qualifications}
            onChange={(e) => setQualifications(e.target.value)}
            placeholder="e.g. CPR certified, own ladder and brushes, licensed electrician..."
            className={fieldCls}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1.5">
            Short bio for clients
          </label>
          <textarea
            rows={3}
            maxLength={LIMITS.bioMax}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell local clients the types of jobs you do best..."
            className="w-full p-3.5 text-sm bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white placeholder:text-[#7A877E] focus:outline-none focus:ring-2 focus:ring-[#B43B1A]"
          />
        </div>

        {/* Mandatory Commission & Terms Notice */}
        <div className="p-4 rounded-2xl bg-[#FFF1E8] dark:bg-[#18241D] border border-[#CADAC9] dark:border-[#3D2B22] space-y-3">
          <div className="flex items-start gap-3">
            <Percent className="w-5 h-5 text-[#B43B1A] mt-0.5 shrink-0" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#14110F] dark:text-white">
                Worker commission agreement ({PLATFORM_COMMISSION_PERCENT}%)
              </p>
              <p className="text-xs text-[#455249] dark:text-[#C5D4C8] leading-relaxed">
                By activating your worker account, you acknowledge that Folio deducts a{' '}
                <span className="font-semibold text-[#B43B1A] dark:text-[#FB923C]">
                  {PLATFORM_COMMISSION_PERCENT}% platform commission
                </span>{' '}
                from your earnings on each completed job or winning bid. Example: on a{' '}
                <span className="font-semibold tabular-nums">{formatCurrency(sampleExample.gross)}</span>{' '}
                job, Folio takes{' '}
                <span className="font-semibold tabular-nums">{formatCurrency(sampleExample.commission)}</span>{' '}
                and you keep{' '}
                <span className="font-semibold tabular-nums text-[#B43B1A] dark:text-[#FB923C]">
                  {formatCurrency(sampleExample.net)}
                </span>
                .
              </p>
            </div>
          </div>

          <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1">
            <input
              type="checkbox"
              checked={acceptedWorkerTerms}
              onChange={(e) => {
                setAcceptedWorkerTerms(e.target.checked);
                if (e.target.checked) setError(null);
              }}
              className="mt-0.5 w-4 h-4 rounded accent-[#B43B1A] shrink-0"
            />
            <span className="text-xs text-[#14110F] dark:text-[#DCE3DC] leading-snug">
              I agree to Folio&apos;s{' '}
              <button
                type="button"
                onClick={() => setShowTermsModal(true)}
                className="font-semibold text-[#B43B1A] dark:text-[#FB923C] underline underline-offset-2 cursor-pointer"
              >
                Terms &amp; Conditions and {PLATFORM_COMMISSION_PERCENT}% commission policy
              </button>
              .
            </span>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onBack}
            className="h-11 px-4 rounded-xl text-sm font-medium text-[#61564E] dark:text-[#A99E95] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="h-11 px-6 rounded-xl bg-[#B43B1A] hover:bg-[#993014] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            {busy ? 'Activating...' : 'Activate worker account'}
          </button>
        </div>
      </form>

      <LegalTermsModal
        open={showTermsModal}
        onClose={() => setShowTermsModal(false)}
        initialDoc="commission"
      />
    </div>
  );
}
