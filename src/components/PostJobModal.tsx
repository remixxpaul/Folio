import { TrendingUp, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getRateGuideForCategory } from '../data/ugandaRates';
import { convertFromUsd, convertToUsd, getCurrencyOption, ugxToUsd } from '../services/currency';
import type { JobDraftInput } from '../services/guildService';
import {
  formatCurrency,
  LIMITS,
  NEIGHBORHOODS,
  RANK_GUIDE,
  suggestRankFromBudget,
  TRADE_CATEGORIES,
  type ClaimMode,
  type GuildRank,
  type Job,
  type PayType,
  type TradeCategory,
  type Urgency,
} from '../types';
import { formatUgandaPhone, validateUgandaPhone } from '../utils/phoneValidation';

interface PostJobModalProps {
  open: boolean;
  editingJob: Job | null;
  presetMode?: ClaimMode;
  presetCategory?: TradeCategory;
  defaultNeighborhood: string;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (
    draft: JobDraftInput,
    editingId?: string,
    bidDurationHours?: number
  ) => Promise<void>;
}

export function PostJobModal({
  open,
  editingJob,
  presetMode,
  presetCategory,
  defaultNeighborhood,
  submitting,
  onClose,
  onSubmit,
}: PostJobModalProps) {
  const activeCurrency = getCurrencyOption();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TradeCategory>('electrician');
  const [neighborhood, setNeighborhood] = useState(defaultNeighborhood || NEIGHBORHOODS[0]);
  const [budget, setBudget] = useState(() =>
    String(Math.round(convertFromUsd(ugxToUsd(35000))))
  );
  const [payType, setPayType] = useState<PayType>('fixed');
  const [estimatedDuration, setEstimatedDuration] = useState('1 day');
  const [rank, setRank] = useState<GuildRank>('C');
  const [rankTouched, setRankTouched] = useState(false);
  const [urgency, setUrgency] = useState<Urgency>('this_week');
  const [claimMode, setClaimMode] = useState<ClaimMode>('bid');
  const [bidDurationHours, setBidDurationHours] = useState('48');
  const [description, setDescription] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [accessNotes, setAccessNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingJob) {
      setTitle(editingJob.title);
      setCategory(editingJob.category);
      setNeighborhood(editingJob.neighborhood);
      setBudget(String(Math.round(convertFromUsd(editingJob.budget))));
      setPayType(editingJob.payType);
      setEstimatedDuration(editingJob.estimatedDuration);
      setRank(editingJob.rank);
      setRankTouched(true);
      setUrgency(editingJob.urgency);
      setClaimMode(editingJob.claimMode);
      setDescription(editingJob.description);
    } else {
      const cat = presetCategory || 'electrician';
      const guide = getRateGuideForCategory(cat);
      const midUgx = Math.round((guide.taskMinUgx + guide.taskMaxUgx) / 2 / 1000) * 1000;
      const defaultBudgetUsd = ugxToUsd(presetMode === 'bid' ? Math.max(midUgx, 30000) : guide.taskMinUgx);
      setTitle('');
      setCategory(cat);
      setNeighborhood(defaultNeighborhood || NEIGHBORHOODS[0]);
      setBudget(String(Math.round(convertFromUsd(defaultBudgetUsd))));
      setPayType('fixed');
      setEstimatedDuration('3 hours');
      setRank(presetMode === 'bid' ? 'D' : 'E');
      setRankTouched(false);
      setUrgency('this_week');
      setClaimMode(presetMode || 'bid');
      setDescription('');
      setStreetAddress('');
      setContactPhone('');
      setAccessNotes('');
    }
    setFormError(null);
  }, [open, editingJob, presetMode, presetCategory, defaultNeighborhood]);

  if (!open) return null;

  const handleBudgetChange = (val: string) => {
    setBudget(val);
    const numUsd = convertToUsd(Number(val) || 0);
    if (!rankTouched && Number.isFinite(numUsd) && numUsd >= LIMITS.budgetMin) {
      setRank(suggestRankFromBudget(numUsd, payType));
    }
  };

  const handlePayTypeChange = (next: PayType) => {
    setPayType(next);
    const numUsd = convertToUsd(Number(budget) || 0);
    if (!rankTouched && Number.isFinite(numUsd) && numUsd >= LIMITS.budgetMin) {
      setRank(suggestRankFromBudget(numUsd, next));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    const cleanHood = neighborhood.trim();
    const cleanDur = estimatedDuration.trim();
    const numericLocal = Number(budget);
    const numericBudgetUsd = Math.round(convertToUsd(numericLocal) * 100) / 100;

    if (cleanTitle.length < LIMITS.jobTitleMin) {
      setFormError(`Title must be at least ${LIMITS.jobTitleMin} characters.`);
      return;
    }
    if (cleanDesc.length < LIMITS.jobDescMin) {
      setFormError(`Description must be at least ${LIMITS.jobDescMin} characters.`);
      return;
    }
    if (cleanHood.length < LIMITS.neighborhoodMin) {
      setFormError('Please enter a neighborhood.');
      return;
    }
    if (cleanDur.length < LIMITS.durationMin) {
      setFormError('Please include an estimated duration.');
      return;
    }
    if (!Number.isFinite(numericLocal) || numericBudgetUsd < LIMITS.budgetMin || numericBudgetUsd > LIMITS.budgetMax) {
      setFormError(
        `Budget must be between ${formatCurrency(LIMITS.budgetMin)} and ${formatCurrency(LIMITS.budgetMax)}.`
      );
      return;
    }

    let formattedPhone = '';
    if (contactPhone.trim()) {
      const phoneCheck = validateUgandaPhone(contactPhone, false);
      if (!phoneCheck.valid) {
        setFormError(phoneCheck.error || 'Enter a valid Ugandan phone number (+256 7XX XXX XXX).');
        return;
      }
      formattedPhone = formatUgandaPhone(contactPhone);
    }

    setFormError(null);
    await onSubmit(
      {
        title: cleanTitle,
        description: cleanDesc,
        category,
        neighborhood: cleanHood,
        budget: numericBudgetUsd,
        payType,
        estimatedDuration: cleanDur,
        rank,
        urgency,
        claimMode,
        streetAddress,
        contactPhone: formattedPhone,
        accessNotes,
      },
      editingJob?.id,
      claimMode === 'bid' ? Number(bidDurationHours) || 48 : undefined
    );
  };

  const activeGuide = getRateGuideForCategory(category);
  const suggestedMidUgx =
    Math.round((activeGuide.taskMinUgx + activeGuide.taskMaxUgx) / 2 / 1000) * 1000;
  const budgetUsdPreview = convertToUsd(Number(budget) || 0);
  const fieldCls =
    'w-full h-11 px-3.5 text-sm bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white placeholder:text-[#8E8177] focus:outline-none focus:ring-2 focus:ring-[#B43B1A] dark:focus:ring-[#F97316]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-job-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-[26px] p-6 sm:p-8 shadow-xl relative animate-scale-in">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close post job form"
          className="absolute top-4 right-4 z-10 p-2 text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white rounded-lg hover:bg-[#ECEFE7] dark:hover:bg-[#24201E] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <p className="text-xs font-mono text-[#B43B1A] mb-1 pr-12">
          {editingJob ? 'Edit Job' : claimMode === 'bid' ? 'Reverse-Bid Auction' : 'New Job'}
        </p>
        <h2 id="post-job-title" className="text-2xl sm:text-3xl font-bold text-[#14110F] dark:text-white mb-6 pr-12">
          {editingJob ? 'Update your job posting' : 'Post a job or open bids'}
        </h2>

        {formError && (
          <div className="mb-5 p-3 rounded-xl bg-[#FDF2F4] dark:bg-[#331820] border border-[#F0C8D2] dark:border-[#602C3B] text-sm text-[#9E2442] dark:text-[#F6A6B8]">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Acceptance Mode Segmented Selector */}
          <div>
            <span className="block text-sm font-medium text-[#14110F] dark:text-white mb-2">
              How should workers take this job?
            </span>
            <div className="grid sm:grid-cols-3 gap-2.5">
              {([
                { id: 'bid', label: 'Reverse bid', desc: 'Lowest price under max' },
                { id: 'instant', label: 'Instant claim', desc: 'First worker takes it' },
                { id: 'review', label: 'Review pitches', desc: 'Pick best applicant' },
              ] as const).map((opt) => {
                const active = claimMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setClaimMode(opt.id)}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#2B1721] dark:bg-[#2E1924] border-[#B43B1A] text-white'
                        : 'bg-[#F6F5F2] dark:bg-[#0E0E0F] border-[#E5DDD5] dark:border-[#2B2825] text-[#14110F] dark:text-[#D5C9CF] hover:border-[#B43B1A]/60'
                    }`}
                  >
                    <p className="text-sm font-semibold">{opt.label}</p>
                    <p className={`text-[11px] mt-0.5 ${active ? 'text-[#E3C8D5]' : 'text-[#6B5F57] dark:text-[#A0948B]'}`}>
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#14110F] dark:text-white mb-1.5" htmlFor="job-title">
              Job title
            </label>
            <input
              id="job-title"
              type="text"
              maxLength={LIMITS.jobTitleMax}
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Fix loose kitchen socket in Ntinda"
              className={fieldCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#14110F] dark:text-white mb-1.5" htmlFor="job-category">
                Category
              </label>
              <select
                id="job-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as TradeCategory)}
                className={fieldCls}
              >
                {TRADE_CATEGORIES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#14110F] dark:text-white mb-1.5" htmlFor="job-neighborhood">
                Neighborhood
              </label>
              <input
                id="job-neighborhood"
                type="text"
                list="neighborhood-options"
                maxLength={LIMITS.neighborhoodMax}
                required
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                placeholder="e.g. Ntinda"
                className={fieldCls}
              />
              <datalist id="neighborhood-options">
                {NEIGHBORHOODS.map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
            </div>
          </div>

          {/* Uganda going rate hint */}
          <div className="rounded-xl bg-[#FFF6EE] dark:bg-[#231A15] border border-[#F0D5BC] dark:border-[#4A3022] p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              <TrendingUp className="w-4 h-4 text-[#B43B1A] dark:text-[#FB923C] shrink-0 mt-0.5" />
              <div className="min-w-0 text-xs">
                <p className="font-semibold text-[#14110F] dark:text-white">
                  Kampala going rate · {activeGuide.title}
                </p>
                <p className="text-[#61564E] dark:text-[#C5B3A6] mt-0.5 tabular-nums leading-snug">
                  Typical job:{' '}
                  <strong className="text-[#B43B1A] dark:text-[#FB923C]">
                    {formatCurrency(ugxToUsd(activeGuide.taskMinUgx))} –{' '}
                    {formatCurrency(ugxToUsd(activeGuide.taskMaxUgx))}
                  </strong>
                  {activeGuide.dailyMinUgx && activeGuide.dailyMaxUgx
                    ? ` · Day rate: ${formatCurrency(ugxToUsd(activeGuide.dailyMinUgx))}–${formatCurrency(ugxToUsd(activeGuide.dailyMaxUgx))}`
                    : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                handleBudgetChange(String(Math.round(convertFromUsd(ugxToUsd(suggestedMidUgx)))))
              }
              className="px-3 py-1.5 rounded-lg bg-[#B43B1A] hover:bg-[#993014] dark:bg-[#F97316] dark:hover:bg-[#EA580C] text-white text-[11px] font-semibold shrink-0 cursor-pointer tabular-nums"
            >
              Use {formatCurrency(ugxToUsd(suggestedMidUgx))}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#14110F] dark:text-white mb-1.5" htmlFor="job-budget">
                {claimMode === 'bid'
                  ? `Max ceiling (${activeCurrency.code})`
                  : `Budget (${activeCurrency.code})`}
              </label>
              <input
                id="job-budget"
                type="number"
                min={Math.ceil(convertFromUsd(LIMITS.budgetMin))}
                max={Math.floor(convertFromUsd(LIMITS.budgetMax))}
                step={activeCurrency.decimals === 0 ? '500' : '1'}
                required
                value={budget}
                onChange={(e) => handleBudgetChange(e.target.value)}
                className={`${fieldCls} tabular-nums`}
              />
              {Number(budget) > 0 && (
                <p className="text-[11px] font-semibold text-[#B43B1A] dark:text-[#FB923C] mt-1 tabular-nums">
                  {formatCurrency(budgetUsdPreview)}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[#14110F] dark:text-white mb-1.5" htmlFor="job-paytype">
                Pay type
              </label>
              <select
                id="job-paytype"
                value={payType}
                onChange={(e) => handlePayTypeChange(e.target.value as PayType)}
                className={fieldCls}
              >
                <option value="fixed">Fixed total</option>
                <option value="hourly">Hourly rate</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#14110F] dark:text-white mb-1.5" htmlFor="job-duration">
                Duration
              </label>
              <input
                id="job-duration"
                type="text"
                maxLength={LIMITS.durationMax}
                required
                value={estimatedDuration}
                onChange={(e) => setEstimatedDuration(e.target.value)}
                placeholder="e.g. 4 hours"
                className={fieldCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#14110F] dark:text-white mb-1.5" htmlFor="job-rank">
                Job tier
              </label>
              <select
                id="job-rank"
                value={rank}
                onChange={(e) => {
                  setRank(e.target.value as GuildRank);
                  setRankTouched(true);
                }}
                className={fieldCls}
              >
                {(['E', 'D', 'C', 'B', 'A', 'S'] as GuildRank[]).map((r) => (
                  <option key={r} value={r}>
                    {RANK_GUIDE[r].label} — {RANK_GUIDE[r].scope}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#14110F] dark:text-white mb-1.5" htmlFor="job-urgency">
                Timeline
              </label>
              <select
                id="job-urgency"
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as Urgency)}
                className={fieldCls}
              >
                <option value="flexible">Flexible</option>
                <option value="this_week">This week</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          {claimMode === 'bid' && (
            <div>
              <label
                className="block text-sm font-medium text-[#14110F] dark:text-white mb-1.5"
                htmlFor="job-bid-window"
              >
                Bid countdown window
              </label>
              <select
                id="job-bid-window"
                value={bidDurationHours}
                onChange={(e) => setBidDurationHours(e.target.value)}
                className={fieldCls}
              >
                <option value="12">12 hours (quick auction)</option>
                <option value="24">24 hours</option>
                <option value="48">48 hours (recommended)</option>
                <option value="72">72 hours</option>
                <option value="168">7 days</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-[#14110F] dark:text-white mb-1.5" htmlFor="job-description">
              Job details
            </label>
            <textarea
              id="job-description"
              rows={4}
              maxLength={LIMITS.jobDescMax}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the scope, supplies included, and qualifications preferred."
              className="w-full p-3.5 text-sm bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white placeholder:text-[#7A877E] focus:outline-none focus:ring-2 focus:ring-[#B43B1A] resize-y"
            />
          </div>

          {!editingJob && (
            <div className="pt-4 border-t border-[#EFEAE4] dark:border-[#282421] space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-[#14110F] dark:text-white">
                  Private address &amp; contact (optional)
                </h3>
                <p className="text-xs text-[#61564E] dark:text-[#A99E95] mt-0.5">
                  Hidden publicly. Unlocked only for the worker assigned to your job.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  maxLength={LIMITS.addressMax}
                  value={streetAddress}
                  onChange={(e) => setStreetAddress(e.target.value)}
                  placeholder="Street address or gate code"
                  className={fieldCls}
                />
                <input
                  type="tel"
                  maxLength={LIMITS.phoneMax}
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+256 772 123 456"
                  className={fieldCls}
                />
              </div>
              <input
                type="text"
                maxLength={LIMITS.accessNotesMax}
                value={accessNotes}
                onChange={(e) => setAccessNotes(e.target.value)}
                placeholder="Parking, pets, or entry notes"
                className={fieldCls}
              />
            </div>
          )}

          <div className="pt-4 border-t border-[#EFEAE4] dark:border-[#282421] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white rounded-xl cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 text-sm font-semibold bg-[#B43B1A] hover:bg-[#993014] dark:bg-[#F97316] dark:hover:bg-[#EA580C] text-white rounded-xl disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting
                ? 'Saving...'
                : editingJob
                  ? 'Save changes'
                  : claimMode === 'bid'
                    ? 'Open bidding'
                    : 'Post job'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
