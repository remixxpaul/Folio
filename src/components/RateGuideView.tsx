import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  Check,
  ChevronDown,
  Copy,
  Info,
  Lightbulb,
  MapPin,
  Minus,
  Plus,
  RefreshCw,
  Search,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  AREA_TIERS,
  scaleUgx,
  type RateAreaTier,
  type UgandaTradeRateGuide,
} from '../data/ugandaRates';
import { ugxToUsd } from '../services/currency';
import {
  getRateSyncSnapshot,
  RATE_REFRESH_INTERVAL_DAYS,
  refreshGoingRatesNow,
  submitCommunityRateObservation,
} from '../services/rateSyncService';
import {
  calculateCommission,
  formatCompactCurrency,
  formatCurrency,
  PLATFORM_COMMISSION_PERCENT,
  TRADE_CATEGORIES,
  type TradeCategory,
} from '../types';
import { getTradeImage } from '../utils/tradeImages';
import type { LanguageCode } from '../services/i18n';
import { PageTutorialTip } from './PageTutorialTip';

interface RateGuideViewProps {
  accountMode?: 'client' | 'worker';
  initialExpandedCategory?: TradeCategory;
  language?: LanguageCode;
  tutorialVisible?: boolean;
  onDismissTutorial?: () => void;
  onSkipAllTutorials?: () => void;
  onBack?: () => void;
  onPostJobWithCategory?: (category: TradeCategory) => void;
  onBrowseCategory?: (category: TradeCategory) => void;
  onNotifyToast?: (msg: string) => void;
}

type QuoteScope = 'task' | 'day' | 'two_days' | 'monthly';

const TREND_MONTHS = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function Sparkline({
  id,
  points,
  pct,
  size = 'sm',
}: {
  id: string;
  points: number[];
  pct: number;
  size?: 'sm' | 'lg';
}) {
  const width = size === 'lg' ? 280 : 96;
  const height = size === 'lg' ? 78 : 34;
  const padX = size === 'lg' ? 10 : 4;
  const padY = size === 'lg' ? 10 : 5;

  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = Math.max(1, max - min);

  const coords = points.map((value, idx) => {
    const x =
      points.length <= 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y = padY + (1 - (value - min) / span) * (height - padY * 2);
    return { x, y, value };
  });

  const linePath = coords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height - 2} L ${coords[0].x.toFixed(1)} ${height - 2} Z`
      : '';

  const isUp = pct > 1.2;
  const isDown = pct < -0.5;
  const strokeColor = isUp
    ? 'var(--folio-glow, #F97316)'
    : isDown
      ? '#64748B'
      : 'var(--folio-accent, #B43B1A)';
  const gradId = `rg-spark-${size}-${id}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={
        size === 'lg'
          ? 'w-full h-20 overflow-visible'
          : 'w-20 sm:w-24 h-8 shrink-0 overflow-visible'
      }
      aria-label={`6-month trend ${pct >= 0 ? 'up' : 'down'} ${Math.abs(pct).toFixed(1)}%`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {size === 'lg' && (
        <>
          <line
            x1={padX}
            y1={height / 2}
            x2={width - padX}
            y2={height / 2}
            stroke="currentColor"
            strokeOpacity="0.1"
            strokeDasharray="3 4"
          />
        </>
      )}
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth={size === 'lg' ? 2.4 : 2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {size === 'lg'
        ? coords.map((pt, i) => (
            <circle
              key={i}
              cx={pt.x}
              cy={pt.y}
              r={i === coords.length - 1 ? 4 : 2.5}
              fill={strokeColor}
            />
          ))
        : coords.length > 0 && (
            <circle
              cx={coords[coords.length - 1].x}
              cy={coords[coords.length - 1].y}
              r="2.8"
              fill={strokeColor}
            />
          )}
    </svg>
  );
}

function getPrimaryBand(entry: UgandaTradeRateGuide, multiplier: number) {
  if (entry.dailyMinUgx && entry.dailyMaxUgx) {
    return {
      range: `${formatCompactCurrency(ugxToUsd(scaleUgx(entry.dailyMinUgx, multiplier)))}–${formatCompactCurrency(ugxToUsd(scaleUgx(entry.dailyMaxUgx, multiplier)))}`,
      unit: '/day',
    };
  }
  if (entry.sessionMinUgx && entry.sessionMaxUgx) {
    return {
      range: `${formatCompactCurrency(ugxToUsd(scaleUgx(entry.sessionMinUgx, multiplier)))}–${formatCompactCurrency(ugxToUsd(scaleUgx(entry.sessionMaxUgx, multiplier)))}`,
      unit: '/shift',
    };
  }
  return {
    range: `${formatCompactCurrency(ugxToUsd(scaleUgx(entry.taskMinUgx, multiplier)))}–${formatCompactCurrency(ugxToUsd(scaleUgx(entry.taskMaxUgx, multiplier)))}`,
    unit: '/job',
  };
}

export function RateGuideView({
  accountMode = 'client',
  initialExpandedCategory,
  language = 'en',
  tutorialVisible = false,
  onDismissTutorial,
  onSkipAllTutorials,
  onBack,
  onPostJobWithCategory,
  onBrowseCategory,
  onNotifyToast,
}: RateGuideViewProps) {
  const [areaTier, setAreaTier] = useState<RateAreaTier>('standard');
  const [selectedCategory, setSelectedCategory] = useState<'all' | TradeCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<TradeCategory>>(() =>
    initialExpandedCategory ? new Set([initialExpandedCategory]) : new Set()
  );
  const [calcOpen, setCalcOpen] = useState(false);

  // 3-day rolling rate sync & community rate submission state
  const [syncSnapshot, setSyncSnapshot] = useState(() => getRateSyncSnapshot());
  const [refreshingRates, setRefreshingRates] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [reportCat, setReportCat] = useState<TradeCategory>(initialExpandedCategory || 'electrician');
  const [reportArea, setReportArea] = useState('');
  const [reportAmount, setReportAmount] = useState('');
  const [reportNote, setReportNote] = useState('');
  const [reportError, setReportError] = useState<string | null>(null);

  // Fair quote calculator state
  const [calcCategory, setCalcCategory] = useState<TradeCategory>(
    initialExpandedCategory || 'electrician'
  );
  const [calcScope, setCalcScope] = useState<QuoteScope>('day');
  const [includeTransport, setIncludeTransport] = useState(true);
  const [copiedQuote, setCopiedQuote] = useState(false);

  useEffect(() => {
    if (initialExpandedCategory) {
      setExpandedIds(new Set([initialExpandedCategory]));
      setCalcCategory(initialExpandedCategory);
      setReportCat(initialExpandedCategory);
    }
  }, [initialExpandedCategory]);

  const handleRefreshRates = () => {
    setRefreshingRates(true);
    const updated = refreshGoingRatesNow();
    setSyncSnapshot(updated);
    onNotifyToast?.(`Going rates refreshed (${updated.changedCategories} trade updates checked)`);
    window.setTimeout(() => setRefreshingRates(false), 450);
  };

  const handleSubmitRateReport = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(reportAmount);
    const result = submitCommunityRateObservation({
      category: reportCat,
      areaLabel: reportArea,
      amountUgx: numeric,
      note: reportNote,
    });
    if (!result.ok || !result.snapshot) {
      setReportError(result.error || 'Could not save rate observation.');
      return;
    }
    setReportError(null);
    setSyncSnapshot(result.snapshot);
    setReportArea('');
    setReportAmount('');
    setReportNote('');
    setSubmitOpen(false);
    onNotifyToast?.('Rate observation added and going rates updated');
  };

  const activeArea = useMemo(
    () => AREA_TIERS.find((t) => t.id === areaTier) ?? AREA_TIERS[1],
    [areaTier]
  );

  const filteredGuides = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return syncSnapshot.rates.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (q) {
        const hay = `${item.title} ${item.headline} ${item.typicalBilling} ${item.pricingTip} ${item.examples
          .map((e) => e.label)
          .join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [syncSnapshot.rates, selectedCategory, searchQuery]);

  const calcGuide = useMemo(
    () => syncSnapshot.rates.find((r) => r.category === calcCategory) ?? syncSnapshot.rates[0],
    [syncSnapshot.rates, calcCategory]
  );

  const quoteEstimate = useMemo(() => {
    const mult = activeArea.multiplier;
    let baseMin = calcGuide.taskMinUgx;
    let baseMax = calcGuide.taskMaxUgx;

    if (calcScope === 'day') {
      baseMin = calcGuide.dailyMinUgx ?? calcGuide.sessionMinUgx ?? calcGuide.taskMinUgx;
      baseMax = calcGuide.dailyMaxUgx ?? calcGuide.sessionMaxUgx ?? calcGuide.taskMaxUgx;
    } else if (calcScope === 'two_days') {
      const dMin = calcGuide.dailyMinUgx ?? calcGuide.sessionMinUgx ?? calcGuide.taskMinUgx;
      const dMax = calcGuide.dailyMaxUgx ?? calcGuide.sessionMaxUgx ?? calcGuide.taskMaxUgx;
      baseMin = dMin * 2;
      baseMax = dMax * 2;
    } else if (calcScope === 'monthly' && calcGuide.monthlyMinUgx && calcGuide.monthlyMaxUgx) {
      baseMin = calcGuide.monthlyMinUgx;
      baseMax = calcGuide.monthlyMaxUgx;
    }

    const transport =
      includeTransport && calcScope !== 'monthly'
        ? calcGuide.transportAllowanceUgx * (calcScope === 'two_days' ? 2 : 1)
        : 0;

    const minUgx = scaleUgx(baseMin, mult) + transport;
    const maxUgx = scaleUgx(baseMax, mult) + transport;
    const midUsd = ugxToUsd(Math.round((minUgx + maxUgx) / 2 / 1000) * 1000);
    const midSplit = calculateCommission(midUsd);

    return {
      minUsd: ugxToUsd(minUgx),
      maxUsd: ugxToUsd(maxUgx),
      transportUsd: ugxToUsd(transport),
      midSplit,
      hasMonthly: Boolean(calcGuide.monthlyMinUgx && calcGuide.monthlyMaxUgx),
    };
  }, [calcGuide, calcScope, activeArea.multiplier, includeTransport]);

  const formatRange = (minUgx: number, maxUgx: number) => {
    const min = formatCurrency(ugxToUsd(scaleUgx(minUgx, activeArea.multiplier)));
    const max = formatCurrency(ugxToUsd(scaleUgx(maxUgx, activeArea.multiplier)));
    return `${min} – ${max}`;
  };

  const toggleExpanded = (cat: TradeCategory) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const allVisibleExpanded =
    filteredGuides.length > 0 && filteredGuides.every((g) => expandedIds.has(g.category));

  const handleToggleAll = () => {
    if (allVisibleExpanded) {
      setExpandedIds(new Set());
    } else {
      setExpandedIds(new Set(filteredGuides.map((g) => g.category)));
    }
  };

  const openCalculatorFor = (cat: TradeCategory) => {
    setCalcCategory(cat);
    const g = syncSnapshot.rates.find((r) => r.category === cat) ?? syncSnapshot.rates[0];
    if (calcScope === 'monthly' && !g.monthlyMinUgx) {
      setCalcScope('day');
    }
    setCalcOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCopyQuote = async () => {
    const scopeText =
      calcScope === 'task'
        ? 'Task / call-out'
        : calcScope === 'day'
          ? '1 day'
          : calcScope === 'two_days'
            ? '2 days'
            : 'Monthly plan';
    const text = `Folio Uganda Going Rates · ${calcGuide.title} (${activeArea.label}, ${scopeText}): ${formatCurrency(
      quoteEstimate.minUsd
    )} – ${formatCurrency(quoteEstimate.maxUsd)}${
      includeTransport && calcScope !== 'monthly' ? ' (incl. transport)' : ' (excl. materials)'
    }.`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore clipboard errors
    }
    setCopiedQuote(true);
    onNotifyToast?.('Fair quote range copied.');
    window.setTimeout(() => setCopiedQuote(false), 1800);
  };

  return (
    <section className="max-w-[1200px] mx-auto px-4 sm:px-8 py-6 sm:py-8 pb-28 space-y-5 animate-page-enter">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-white dark:bg-[#18181A] border border-[#E6E2DC] dark:border-[#2B2A2E] text-sm font-medium text-[#4C4640] dark:text-[#CFC8C1] hover:text-[#171514] dark:hover:text-white cursor-pointer folio-press"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        ) : (
          <span />
        )}

        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FEF0E7] dark:bg-[#2C1A12] border border-[#F2C9A8] dark:border-[#63361F] text-[11px] font-semibold text-[#B43B1A] dark:text-[#FDBA74]">
          <TrendingUp className="w-3.5 h-3.5" />
          <span>Kampala &amp; Uganda Market Rates</span>
        </div>
      </div>

      {tutorialVisible && onDismissTutorial && onSkipAllTutorials && (
        <PageTutorialTip
          pageId="rates"
          visible
          language={language}
          onDismiss={onDismissTutorial}
          onSkipAll={onSkipAllTutorials}
        />
      )}

      {/* Focused Editorial Masthead */}
      <header className="rounded-[24px] bg-[#171514] dark:bg-[#1B1917] border border-[#2C2825] text-[#FAF8F5] p-5 sm:p-7 folio-shadow relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full bg-[#F97316]/20 blur-3xl"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FDBA74] inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              <span>Going rates bulletin</span>
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight leading-[1.08] text-white">
              Going rates by trade.
            </h1>
            <p className="text-xs sm:text-sm text-[#CEC6BF] leading-relaxed">
              Tap any trade row below to expand full daily, task, and monthly benchmarks, local job examples, transport guidance, and a 6-month trend curve.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3 shrink-0">
            {/* Area Tier Toggle */}
            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white/10 border border-white/15">
              {AREA_TIERS.map((tier) => {
                const active = areaTier === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setAreaTier(tier.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                      active
                        ? 'bg-[#F97316] text-white shadow-xs'
                        : 'text-[#D6CEC7] hover:text-white'
                    }`}
                  >
                    {tier.shortLabel}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-[#B8AFA8] lg:text-right">{activeArea.examples}</p>
          </div>
        </div>
      </header>

      {/* Auto-Refresh Cycle Bar (Updates every 3 days) + Add Local Rate */}
      <section className="rounded-[20px] bg-white dark:bg-[#18181A] border border-[#E6E2DC] dark:border-[#2B2A2E] p-4 sm:px-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <p className="text-xs font-semibold text-[#171514] dark:text-[#FAF8F5] inline-flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#1D6B48] dark:bg-[#34D399]" />
              <span>
                {syncSnapshot.lastUpdatedLabel} · {syncSnapshot.nextUpdateInLabel}
              </span>
            </p>
            <p className="text-[11px] text-[#6B645C] dark:text-[#A9A39D]">
              Refreshes every {RATE_REFRESH_INTERVAL_DAYS} days · {syncSnapshot.changedCategories}{' '}
              trade benchmark{syncSnapshot.changedCategories === 1 ? '' : 's'} adjusted this cycle
              {syncSnapshot.submissions.length > 0
                ? ` · ${syncSnapshot.submissions.length} community report${syncSnapshot.submissions.length === 1 ? '' : 's'} included`
                : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRefreshRates}
              className="h-9 px-3.5 rounded-xl border border-[#E6E2DC] dark:border-[#2B2A2E] text-xs font-semibold text-[#171514] dark:text-white hover:border-[#B43B1A]/60 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshingRates ? 'animate-spin' : ''}`} />
              <span>Refresh now</span>
            </button>
            <button
              type="button"
              onClick={() => setSubmitOpen((prev) => !prev)}
              className="h-9 px-3.5 rounded-xl bg-[#B43B1A] hover:bg-[#993014] dark:bg-[#F97316] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{submitOpen ? 'Close form' : 'Add local rate'}</span>
            </button>
          </div>
        </div>

        {submitOpen && (
          <form
            onSubmit={handleSubmitRateReport}
            className="pt-3 border-t border-[#EFECE8] dark:border-[#27262A] grid sm:grid-cols-12 gap-2.5 items-end"
          >
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-medium text-[#5C554E] dark:text-[#B5AEA8] mb-1">
                Trade
              </label>
              <select
                value={reportCat}
                onChange={(e) => setReportCat(e.target.value as TradeCategory)}
                className="w-full h-9 px-2.5 rounded-xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] text-xs text-[#14110F] dark:text-white"
              >
                {TRADE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-medium text-[#5C554E] dark:text-[#B5AEA8] mb-1">
                Area / suburb
              </label>
              <input
                type="text"
                required
                value={reportArea}
                onChange={(e) => setReportArea(e.target.value)}
                placeholder="e.g. Ntinda"
                className="w-full h-9 px-3 rounded-xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] text-xs text-[#14110F] dark:text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-[#5C554E] dark:text-[#B5AEA8] mb-1">
                Rate (UGX)
              </label>
              <input
                type="number"
                required
                min={5000}
                max={500000}
                step={500}
                value={reportAmount}
                onChange={(e) => setReportAmount(e.target.value)}
                placeholder="30000"
                className="w-full h-9 px-3 rounded-xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] text-xs tabular-nums text-[#14110F] dark:text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-[#5C554E] dark:text-[#B5AEA8] mb-1">
                Short note
              </label>
              <input
                type="text"
                maxLength={100}
                value={reportNote}
                onChange={(e) => setReportNote(e.target.value)}
                placeholder="e.g. Quick tap fix"
                className="w-full h-9 px-3 rounded-xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] text-xs text-[#14110F] dark:text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="w-full h-9 rounded-xl bg-[#1D6B48] hover:bg-[#155237] text-white text-xs font-semibold cursor-pointer"
              >
                Save rate
              </button>
            </div>
            {reportError && (
              <p className="sm:col-span-12 text-[11px] text-[#B42318] dark:text-[#FCA5A5]">
                {reportError}
              </p>
            )}
          </form>
        )}
      </section>

      {/* Expandable Fair Quote Calculator Panel */}
      <div className="bg-white dark:bg-[#18181A] border border-[#E6E2DC] dark:border-[#2B2A2E] rounded-[22px] overflow-hidden">
        <button
          type="button"
          onClick={() => setCalcOpen((prev) => !prev)}
          aria-expanded={calcOpen}
          className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-[#FAF6F1] dark:hover:bg-[#1E1C1F] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#FEF0E7] dark:bg-[#2C1A12] text-[#B43B1A] dark:text-[#F97316] flex items-center justify-center shrink-0">
              <Calculator className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#171514] dark:text-[#FAF8F5]">
                Quick fair-quote calculator
              </p>
              <p className="text-xs text-[#6B645C] dark:text-[#A9A39D] truncate">
                {calcGuide.title} · {formatCurrency(quoteEstimate.minUsd)} –{' '}
                {formatCurrency(quoteEstimate.maxUsd)} ({activeArea.label})
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B43B1A] dark:text-[#FB923C] shrink-0">
            <span className="hidden sm:inline">{calcOpen ? 'Hide' : 'Expand'}</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-250 ${calcOpen ? 'rotate-180' : ''}`}
            />
          </span>
        </button>

        <div className="folio-accordion-panel" data-open={calcOpen ? 'true' : 'false'}>
          <div className="folio-accordion-inner">
            <div className="px-5 pb-5 pt-2 border-t border-[#EFECE8] dark:border-[#27262A] space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                <div className="md:col-span-4">
                  <label
                    htmlFor="rate-calc-cat"
                    className="block text-xs font-medium text-[#5C554E] dark:text-[#B5AEA8] mb-1.5"
                  >
                    Work category
                  </label>
                  <select
                    id="rate-calc-cat"
                    value={calcCategory}
                    onChange={(e) => {
                      const nextCat = e.target.value as TradeCategory;
                      setCalcCategory(nextCat);
                      const g = syncSnapshot.rates.find((r) => r.category === nextCat) ?? syncSnapshot.rates[0];
                      if (calcScope === 'monthly' && !g.monthlyMinUgx) {
                        setCalcScope('day');
                      }
                    }}
                    className="w-full h-10 px-3 rounded-xl bg-[#F6F5F2] dark:bg-[#111113] border border-[#E2DDD6] dark:border-[#2E2D32] text-sm font-medium text-[#171514] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#B43B1A] dark:focus:ring-[#F97316]"
                  >
                    {TRADE_CATEGORIES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-5">
                  <span className="block text-xs font-medium text-[#5C554E] dark:text-[#B5AEA8] mb-1.5">
                    Job scope
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {([
                      { id: 'task', label: 'Task' },
                      { id: 'day', label: calcGuide.sessionLabel ? 'Shift' : '1 day' },
                      { id: 'two_days', label: calcGuide.sessionLabel ? '2 shifts' : '2 days' },
                      ...(quoteEstimate.hasMonthly
                        ? [{ id: 'monthly' as const, label: 'Monthly' }]
                        : []),
                    ] as { id: QuoteScope; label: string }[]).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setCalcScope(opt.id)}
                        className={`h-10 px-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                          calcScope === opt.id
                            ? 'bg-[#B43B1A] dark:bg-[#F97316] border-[#B43B1A] dark:border-[#F97316] text-white'
                            : 'bg-[#F6F5F2] dark:bg-[#111113] border-[#E2DDD6] dark:border-[#2E2D32] text-[#4C4640] dark:text-[#CCC6C0]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="md:col-span-3 flex items-center gap-2">
                  <label className="flex-1 h-10 px-3 rounded-xl bg-[#F6F5F2] dark:bg-[#111113] border border-[#E2DDD6] dark:border-[#2E2D32] flex items-center gap-2 text-xs font-medium text-[#171514] dark:text-[#E7E2DC] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={includeTransport}
                      disabled={calcScope === 'monthly'}
                      onChange={(e) => setIncludeTransport(e.target.checked)}
                      className="w-4 h-4 accent-[#B43B1A] dark:accent-[#F97316] shrink-0"
                    />
                    <span className="truncate">Transport</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => void handleCopyQuote()}
                    title="Copy quote range"
                    className="h-10 px-3 rounded-xl bg-[#F6F5F2] dark:bg-[#232226] border border-[#E2DDD6] dark:border-[#343338] text-xs font-semibold text-[#171514] dark:text-[#FAF8F5] inline-flex items-center gap-1 cursor-pointer hover:border-[#F97316] shrink-0"
                  >
                    {copiedQuote ? (
                      <Check className="w-3.5 h-3.5 text-[#15803D]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span className="hidden sm:inline">{copiedQuote ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl bg-[#FEF0E7] dark:bg-[#2B1A12] border border-[#F2C9A8]/70 dark:border-[#5C341E] p-3.5 min-w-0">
                  <p className="text-[11px] font-medium text-[#8A3418] dark:text-[#FDBA74]">
                    Recommended fair range
                  </p>
                  <p className="text-base sm:text-lg font-bold text-[#171514] dark:text-white tabular-nums leading-tight break-words mt-1">
                    {formatCurrency(quoteEstimate.minUsd)} – {formatCurrency(quoteEstimate.maxUsd)}
                  </p>
                  <p className="text-[11px] text-[#7D5744] dark:text-[#C9A896] mt-0.5 tabular-nums">
                    {includeTransport && calcScope !== 'monthly'
                      ? `Incl. ${formatCurrency(quoteEstimate.transportUsd)} transport`
                      : 'Excl. materials'}
                  </p>
                </div>

                <div className="rounded-xl bg-[#F6F5F2] dark:bg-[#111113] border border-[#E6E2DC] dark:border-[#2B2A2E] p-3.5 min-w-0">
                  <p className="text-[11px] font-medium text-[#6B645C] dark:text-[#A9A39D]">
                    Worker keep ({100 - PLATFORM_COMMISSION_PERCENT}%)
                  </p>
                  <p className="text-base sm:text-lg font-bold text-[#15803D] dark:text-[#4ADE80] tabular-nums leading-tight break-words mt-1">
                    {formatCurrency(quoteEstimate.midSplit.net)}
                  </p>
                  <p className="text-[11px] text-[#6B645C] dark:text-[#96908A] mt-0.5 tabular-nums">
                    Fee {formatCurrency(quoteEstimate.midSplit.commission)} at midpoint
                  </p>
                </div>

                <div className="rounded-xl bg-[#F6F5F2] dark:bg-[#111113] border border-[#E6E2DC] dark:border-[#2B2A2E] p-3.5 min-w-0 flex flex-col justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-medium text-[#6B645C] dark:text-[#A9A39D]">
                      Typical billing
                    </p>
                    <p className="text-xs font-semibold text-[#171514] dark:text-white mt-0.5 leading-snug">
                      {calcGuide.typicalBilling}
                    </p>
                  </div>
                  {onPostJobWithCategory && accountMode === 'client' && (
                    <button
                      type="button"
                      onClick={() => onPostJobWithCategory(calcCategory)}
                      className="self-start text-xs font-semibold text-[#B43B1A] dark:text-[#FB923C] hover:underline cursor-pointer inline-flex items-center gap-1"
                    >
                      <span>Post job</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <label className="relative block flex-1 max-w-md">
          <span className="sr-only">Search rate guide</span>
          <Search className="w-4 h-4 text-[#857D75] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search TV mount, painting, nanny, deep clean..."
            className="w-full h-10 pl-10 pr-4 rounded-full bg-white dark:bg-[#18181A] border border-[#E6E2DC] dark:border-[#2B2A2E] text-sm text-[#171514] dark:text-white placeholder:text-[#8F8780] focus:outline-none focus:ring-2 focus:ring-[#B43B1A] dark:focus:ring-[#F97316]"
          />
        </label>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`h-8 px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#B43B1A] dark:bg-[#F97316] border-[#B43B1A] dark:border-[#F97316] text-white'
                : 'bg-white dark:bg-[#18181A] border-[#E6E2DC] dark:border-[#2B2A2E] text-[#5C554E] dark:text-[#C5BEB8]'
            }`}
          >
            All ({syncSnapshot.rates.length})
          </button>
          {TRADE_CATEGORIES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setSelectedCategory(t.id);
                setExpandedIds(new Set([t.id]));
              }}
              className={`h-8 px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border cursor-pointer ${
                selectedCategory === t.id
                  ? 'bg-[#B43B1A] dark:bg-[#F97316] border-[#B43B1A] dark:border-[#F97316] text-white'
                  : 'bg-white dark:bg-[#18181A] border-[#E6E2DC] dark:border-[#2B2A2E] text-[#5C554E] dark:text-[#C5BEB8]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Expandable Downward News Panels */}
      <div className="bg-white dark:bg-[#18181A] border border-[#E6E2DC] dark:border-[#2B2A2E] rounded-[24px] overflow-hidden folio-shadow">
        <div className="px-4 sm:px-6 py-3 border-b border-[#EFECE8] dark:border-[#27262A] flex items-center justify-between gap-2 bg-[#FAF7F3] dark:bg-[#141312]">
          <span className="text-xs font-medium text-[#6B645C] dark:text-[#A9A39D]">
            Showing {filteredGuides.length} trade{filteredGuides.length === 1 ? '' : 's'} · tap a row to expand details
          </span>
          {filteredGuides.length > 0 && (
            <button
              type="button"
              onClick={handleToggleAll}
              className="text-xs font-semibold text-[#B43B1A] dark:text-[#FB923C] hover:underline cursor-pointer whitespace-nowrap"
            >
              {allVisibleExpanded ? 'Collapse all' : 'Expand all'}
            </button>
          )}
        </div>

        {filteredGuides.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-[#171514] dark:text-white">
              No trades match &ldquo;{searchQuery}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="text-xs font-semibold text-[#B43B1A] dark:text-[#FB923C] hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#EFECE8] dark:divide-[#27262A]">
            {filteredGuides.map((guide) => {
              const isOpen = expandedIds.has(guide.category);
              const primaryBand = getPrimaryBand(guide, activeArea.multiplier);
              const scaledTrend = guide.trend6m.map((v) => scaleUgx(v, activeArea.multiplier));
              const isUp = guide.trendPct > 1.2;
              const isDown = guide.trendPct < -0.5;
              const TrendIcon = isUp ? TrendingUp : isDown ? TrendingDown : Minus;

              return (
                <article key={guide.category} className="min-w-0">
                  {/* Compact Summary Row (Click to Expand Downwards) */}
                  <button
                    type="button"
                    onClick={() => toggleExpanded(guide.category)}
                    aria-expanded={isOpen}
                    className={`w-full px-4 sm:px-6 py-4 text-left flex items-center justify-between gap-3 sm:gap-5 transition-colors cursor-pointer ${
                      isOpen
                        ? 'bg-[#FAF6F1] dark:bg-[#1F1C19]'
                        : 'hover:bg-[#FAF7F3] dark:hover:bg-[#1C1B1E]'
                    }`}
                  >
                    {/* Thumbnail + Title & News Brief */}
                    <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
                      <img
                        src={getTradeImage(guide.category)}
                        alt={guide.title}
                        className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl object-cover shrink-0 border border-[#E6E2DC] dark:border-[#2B2A2E]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <h2 className="text-sm sm:text-base font-bold text-[#171514] dark:text-white truncate">
                            {guide.title}
                          </h2>
                          <span className="hidden md:inline text-[11px] font-medium text-[#8C837A] shrink-0">
                            · {guide.trendNote}
                          </span>
                        </div>
                        <p className="text-xs text-[#6B645C] dark:text-[#A9A39D] line-clamp-1 mt-0.5">
                          {guide.headline}
                        </p>
                      </div>
                    </div>

                    {/* Rate Band + Delta */}
                    <div className="text-right shrink-0 min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-[#171514] dark:text-white tabular-nums whitespace-nowrap">
                        {primaryBand.range}
                        <span className="text-[11px] font-medium text-[#6B645C] dark:text-[#9E9790] ml-0.5">
                          {primaryBand.unit}
                        </span>
                      </p>
                      <p
                        className={`inline-flex items-center justify-end gap-0.5 text-[11px] font-semibold tabular-nums whitespace-nowrap mt-0.5 ${
                          isUp
                            ? 'text-[#B43B1A] dark:text-[#FB923C]'
                            : isDown
                              ? 'text-[#475569] dark:text-[#94A3B8]'
                              : 'text-[#6B645C] dark:text-[#A9A39D]'
                        }`}
                      >
                        <TrendIcon className="w-3 h-3" />
                        <span>
                          {guide.trendPct > 0 ? '+' : ''}
                          {guide.trendPct.toFixed(1)}%
                        </span>
                      </p>
                    </div>

                    {/* Compact 6m Sparkline */}
                    <div className="hidden sm:flex items-center pl-3 border-l border-[#EFECE8] dark:border-[#27262A] shrink-0">
                      <Sparkline
                        id={guide.category}
                        points={scaledTrend}
                        pct={guide.trendPct}
                        size="sm"
                      />
                    </div>

                    {/* Chevron */}
                    <ChevronDown
                      className={`w-4 h-4 sm:w-5 sm:h-5 text-[#7A7168] dark:text-[#9C948C] shrink-0 transition-transform duration-250 ${
                        isOpen ? 'rotate-180 text-[#B43B1A] dark:text-[#FB923C]' : ''
                      }`}
                    />
                  </button>

                  {/* Downward Expanding Detail Drawer */}
                  <div className="folio-accordion-panel" data-open={isOpen ? 'true' : 'false'}>
                    <div className="folio-accordion-inner">
                      <div className="px-4 sm:px-6 pb-6 pt-3 bg-[#FAF6F1] dark:bg-[#1C1917] border-t border-[#ECE6DF] dark:border-[#2A2623] space-y-5">
                        {/* Rate Bands Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {(guide.dailyMinUgx && guide.dailyMaxUgx) ||
                          (guide.sessionMinUgx && guide.sessionMaxUgx) ? (
                            <div className="rounded-xl bg-white dark:bg-[#141312] border border-[#E6E2DC] dark:border-[#2B2A2E] p-3.5 min-w-0">
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6B645C] dark:text-[#9C958E]">
                                {guide.sessionLabel || 'Daily fundi rate'}
                              </p>
                              <p className="text-sm font-bold text-[#171514] dark:text-white tabular-nums break-words mt-1">
                                {formatRange(
                                  guide.dailyMinUgx ?? guide.sessionMinUgx ?? 0,
                                  guide.dailyMaxUgx ?? guide.sessionMaxUgx ?? 0
                                )}
                              </p>
                            </div>
                          ) : null}

                          <div className="rounded-xl bg-[#FEF0E7] dark:bg-[#2B1A12] border border-[#F2C9A8]/70 dark:border-[#5C341E] p-3.5 min-w-0">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8A3418] dark:text-[#FDBA74]">
                              Typical task / job
                            </p>
                            <p className="text-sm font-bold text-[#B43B1A] dark:text-[#FDBA74] tabular-nums break-words mt-1">
                              {formatRange(guide.taskMinUgx, guide.taskMaxUgx)}
                            </p>
                          </div>

                          {guide.monthlyMinUgx && guide.monthlyMaxUgx ? (
                            <div className="rounded-xl bg-white dark:bg-[#141312] border border-[#E6E2DC] dark:border-[#2B2A2E] p-3.5 min-w-0">
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6B645C] dark:text-[#9C958E]">
                                Monthly retainer / full-time
                              </p>
                              <p className="text-sm font-bold text-[#171514] dark:text-white tabular-nums break-words mt-1">
                                {formatRange(guide.monthlyMinUgx, guide.monthlyMaxUgx)}
                              </p>
                            </div>
                          ) : (
                            <div className="rounded-xl bg-white dark:bg-[#141312] border border-[#E6E2DC] dark:border-[#2B2A2E] p-3.5 min-w-0">
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6B645C] dark:text-[#9C958E]">
                                Customary transport (enjavu)
                              </p>
                              <p className="text-sm font-bold text-[#171514] dark:text-white tabular-nums break-words mt-1">
                                ~{formatCurrency(ugxToUsd(guide.transportAllowanceUgx))}
                              </p>
                            </div>
                          )}
                        </div>

                        {/* Middle: Examples + Expanded 6-Month Chart */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                          <div className="lg:col-span-7 rounded-xl bg-white dark:bg-[#141312] border border-[#E6E2DC] dark:border-[#2B2A2E] p-4 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B645C] dark:text-[#9C958E]">
                                Typical Kampala job examples
                              </h3>
                              <span className="text-[11px] text-[#7A7168] dark:text-[#9C948C]">
                                {guide.typicalBilling}
                              </span>
                            </div>
                            <div className="divide-y divide-[#EFECE8] dark:divide-[#27262A]">
                              {guide.examples.map((ex) => (
                                <div
                                  key={ex.label}
                                  className="py-2.5 last:pb-0 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm"
                                >
                                  <span className="text-[#3F3934] dark:text-[#DAD3CC]">
                                    {ex.label}
                                  </span>
                                  <span className="font-semibold text-[#171514] dark:text-white tabular-nums whitespace-nowrap">
                                    {formatRange(ex.minUgx, ex.maxUgx)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="lg:col-span-5 rounded-xl bg-white dark:bg-[#141312] border border-[#E6E2DC] dark:border-[#2B2A2E] p-4 flex flex-col justify-between gap-3">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6B645C] dark:text-[#9C958E]">
                                  6-month midpoint trend
                                </p>
                                <p className="text-xs text-[#4C4640] dark:text-[#CFC8C1] mt-0.5">
                                  {guide.trendNote} ({activeArea.label})
                                </p>
                              </div>
                              <span
                                className={`text-xs font-bold tabular-nums px-2 py-0.5 rounded-full ${
                                  isUp
                                    ? 'bg-[#FEF0E7] dark:bg-[#2C1A12] text-[#B43B1A] dark:text-[#FB923C]'
                                    : isDown
                                      ? 'bg-[#F1F5F9] dark:bg-[#1E293B] text-[#475569] dark:text-[#CBD5E1]'
                                      : 'bg-[#F3EFEA] dark:bg-[#252220] text-[#5C554E] dark:text-[#CFC8C1]'
                                }`}
                              >
                                {guide.trendPct > 0 ? '+' : ''}
                                {guide.trendPct.toFixed(1)}%
                              </span>
                            </div>

                            <Sparkline
                              id={guide.category}
                              points={scaledTrend}
                              pct={guide.trendPct}
                              size="lg"
                            />

                            <div className="grid grid-cols-6 text-[10px] text-[#7D746B] dark:text-[#8E867E] tabular-nums text-center">
                              {TREND_MONTHS.map((m, i) => (
                                <span key={m} className={i === TREND_MONTHS.length - 1 ? 'font-bold text-[#171514] dark:text-white' : ''}>
                                  {m}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Pricing Tip + Action Row */}
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
                          <div className="flex-1 rounded-xl bg-white dark:bg-[#141312] border border-[#EAE5DF] dark:border-[#2B2A2E] p-3 flex items-start gap-2.5 text-xs text-[#544D46] dark:text-[#BBB4AD] leading-relaxed">
                            <Lightbulb className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                            <span>
                              {guide.pricingTip}{' '}
                              {guide.monthlyMinUgx && (
                                <span className="text-[#786F66] dark:text-[#9A928A]">
                                  Transport allowance: ~{formatCurrency(ugxToUsd(guide.transportAllowanceUgx))}.
                                </span>
                              )}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => openCalculatorFor(guide.category)}
                              className="h-9 px-3.5 rounded-full bg-white dark:bg-[#232226] border border-[#E2DDD6] dark:border-[#343338] text-xs font-semibold text-[#171514] dark:text-white inline-flex items-center gap-1.5 cursor-pointer hover:border-[#F97316] folio-press"
                            >
                              <Calculator className="w-3.5 h-3.5" />
                              <span>Estimate</span>
                            </button>

                            {accountMode === 'client' && onPostJobWithCategory && (
                              <button
                                type="button"
                                onClick={() => onPostJobWithCategory(guide.category)}
                                className="h-9 px-4 rounded-full bg-[#B43B1A] hover:bg-[#993014] dark:bg-[#F97316] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer folio-press"
                              >
                                <span>Post job</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {accountMode === 'worker' && onBrowseCategory && (
                              <button
                                type="button"
                                onClick={() => onBrowseCategory(guide.category)}
                                className="h-9 px-4 rounded-full bg-[#B43B1A] hover:bg-[#993014] dark:bg-[#F97316] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer folio-press"
                              >
                                <span>Find jobs</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Local Context Notice */}
      <div className="rounded-2xl bg-white dark:bg-[#161618] border border-[#E6E2DC] dark:border-[#2B2A2E] p-4 sm:p-5 flex items-start gap-3 text-xs text-[#5C554E] dark:text-[#B5AEA8] leading-relaxed">
        <Info className="w-4 h-4 text-[#B43B1A] dark:text-[#F97316] shrink-0 mt-0.5" />
        <p>
          <strong className="text-[#171514] dark:text-white">Good to know in Uganda:</strong>{' '}
          Figures reflect typical Greater Kampala labor benchmarks and exclude materials unless noted. Agree upfront on boda/taxi transport (<em>enjavu</em>, ~{formatCurrency(ugxToUsd(8000))}–{formatCurrency(ugxToUsd(15000))}) or lunch on full-day jobs. You can switch display currency or color theme anytime in <strong>Settings</strong>.
        </p>
      </div>
    </section>
  );
}
