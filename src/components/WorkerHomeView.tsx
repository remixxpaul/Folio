import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Clock,
  MapPin,
  Percent,
  Radar,
  Search,
  ShieldAlert,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import workerBannerImg from '../assets/images/folio_worker_banner.jpg';
import { ugxToUsd } from '../services/currency';
import {
  getApproximateCoordsForItem,
  haversineDistanceKm,
  type UserLocation,
} from '../services/locationService';
import {
  formatCurrency,
  PLATFORM_COMMISSION_PERCENT,
  TRADE_CATEGORIES,
  type ClaimMode,
  type Job,
  type LocalWorkerParticipation,
  type TradeCategory,
  type WorkerEarningsEntry,
} from '../types';
import { t, type LanguageCode } from '../services/i18n';
import { getTradeImage } from '../utils/tradeImages';
import { GoingRatesNewsSection } from './GoingRatesNewsSection';
import { JobSlip } from './JobSlip';
import { PageTutorialTip } from './PageTutorialTip';

interface WorkerHomeViewProps {
  userName: string | null;
  currentUid: string;
  openJobs: Job[];
  assignedJobs: Job[];
  participations: LocalWorkerParticipation[];
  earnings: WorkerEarningsEntry[];
  loading: boolean;
  userLocation: UserLocation;
  todoCount?: number;
  idVerified?: boolean;
  language?: LanguageCode;
  showTutorial?: boolean;
  onDismissTutorial?: () => void;
  onSkipAllTutorials?: () => void;
  onOpenVerification?: () => void;
  onSelectJob: (job: Job) => void;
  onOpenFinance: () => void;
  onOpenTodoList: () => void;
  onOpenNearbyMap: () => void;
  onOpenLocationPicker: () => void;
  onOpenRateGuide?: (initialCategory?: TradeCategory) => void;
  onSwitchToClient: () => void;
}

export function WorkerHomeView({
  userName,
  currentUid,
  openJobs,
  assignedJobs,
  participations,
  earnings,
  loading,
  userLocation,
  todoCount = 0,
  idVerified = true,
  language = 'en',
  showTutorial = false,
  onDismissTutorial,
  onSkipAllTutorials,
  onOpenVerification,
  onSelectJob,
  onOpenFinance,
  onOpenTodoList,
  onOpenNearbyMap,
  onOpenLocationPicker,
  onOpenRateGuide,
  onSwitchToClient,
}: WorkerHomeViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | TradeCategory>('all');
  const [modeFilter, setModeFilter] = useState<'all' | ClaimMode>('all');
  const [urgencyFilter, setUrgencyFilter] = useState<'all' | 'urgent' | 'this_week' | 'flexible'>('all');
  const [maxDistanceKm, setMaxDistanceKm] = useState<number>(0);

  const firstName = userName ? userName.split(' ')[0] : 'there';

  const availableJobs = useMemo(
    () => openJobs.filter((j) => j.customerId !== currentUid),
    [openJobs, currentUid]
  );

  const jobDistanceMap = useMemo(() => {
    const dists: Record<string, number> = {};
    for (const j of availableJobs) {
      const coords = getApproximateCoordsForItem(userLocation, j.neighborhood, j.id, 0);
      dists[j.id] = haversineDistanceKm(userLocation, coords);
    }
    return dists;
  }, [availableJobs, userLocation]);

  const participationMap = useMemo(() => {
    const map: Record<string, LocalWorkerParticipation> = {};
    for (const p of participations) {
      map[p.jobId] = p;
    }
    return map;
  }, [participations]);

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return availableJobs.filter((job) => {
      if (selectedCategory !== 'all' && job.category !== selectedCategory) return false;
      if (modeFilter !== 'all' && job.claimMode !== modeFilter) return false;
      if (urgencyFilter !== 'all' && job.urgency !== urgencyFilter) return false;
      if (maxDistanceKm > 0 && (jobDistanceMap[job.id] ?? 999) > maxDistanceKm) return false;
      if (q) {
        const hay = `${job.title} ${job.description} ${job.neighborhood} ${job.customerName} ${job.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [availableJobs, selectedCategory, modeFilter, urgencyFilter, maxDistanceKm, jobDistanceMap, searchQuery]);

  const netEarned = useMemo(
    () =>
      earnings
        .filter((e) => e.status === 'paid')
        .reduce((sum, e) => sum + e.netAmount, 0),
    [earnings]
  );

  const pendingNet = useMemo(
    () =>
      earnings
        .filter((e) => e.status !== 'paid')
        .reduce((sum, e) => sum + e.netAmount, 0),
    [earnings]
  );

  const bidCount = availableJobs.filter((j) => j.claimMode === 'bid').length;
  const activeWorkCount =
    assignedJobs.filter((j) => j.status === 'assigned').length +
    participations.filter((p) => p.status === 'claimed' || p.status === 'bid_pending').length;

  const totalGoal = ugxToUsd(1000000);
  const progressPct = Math.min(100, Math.round((netEarned / totalGoal) * 100));
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressPct / 100);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-6 sm:py-9 pb-28 space-y-9">
      <PageTutorialTip
        pageId="home"
        visible={showTutorial}
        language={language}
        onDismiss={() => onDismissTutorial?.()}
        onSkipAll={() => onSkipAllTutorials?.()}
      />

      {!idVerified && (
        <section className="rounded-2xl border border-[#F0C8B8] dark:border-[#4A2B1F] bg-[#FDF3EE] dark:bg-[#231814] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <ShieldAlert className="w-5 h-5 text-[#B43B1A] dark:text-[#F97316] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#181310] dark:text-[#FAF5EF]">
                {t('home.verifyBannerTitle', language)}
              </p>
              <p className="text-xs text-[#6B5F57] dark:text-[#B0A49B]">
                {t('home.verifyBannerDesc', language)}
              </p>
            </div>
          </div>
          {onOpenVerification && (
            <button
              type="button"
              onClick={onOpenVerification}
              className="px-4 py-2 rounded-xl bg-[#B43B1A] hover:bg-[#993014] text-white text-xs font-semibold shrink-0 cursor-pointer"
            >
              {t('home.verifyNow', language)}
            </button>
          )}
        </section>
      )}

      {/* Deep Ember Hero Banner with Summary Ring (Ember Grill & FoodieGo inspired) */}
      <section className="relative overflow-hidden rounded-[28px] bg-[#21110C] text-white folio-shadow animate-fade-up">
        <img
          src={workerBannerImg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-55 animate-hero-drift"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#1A0D09]/95 via-[#2A140D]/82 to-[#1A0D09]/58"
        />

        <div className="relative z-10 p-6 sm:p-8 lg:p-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-medium text-[#F7C2A2] inline-flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5" />
                <span>Worker workspace · Active job radar</span>
              </p>
              <h1 className="font-display text-3xl sm:text-[42px] font-bold leading-[1.08] tracking-tight text-white balance-text">
                Find your next job,{' '}
                <span className="italic font-medium text-[#F9A26B]">{firstName}.</span>
              </h1>
              <p className="text-sm text-white/82 leading-relaxed max-w-lg">
                Scan nearby client jobs visually on the map, claim instant tasks, or place your best reverse bid before the timer ends.
              </p>
            </div>

            {/* Monthly Goal Progress Ring */}
            <div className="flex items-center gap-4 bg-white/10 backdrop-blur-md border border-white/15 rounded-[22px] px-5 py-4 shrink-0">
              <div className="relative w-20 h-20 flex items-center justify-center">
                <svg viewBox="0 0 92 92" className="w-20 h-20 -rotate-90">
                  <circle
                    cx="46"
                    cy="46"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(255,255,255,0.18)"
                    strokeWidth="6"
                  />
                  <circle
                    cx="46"
                    cy="46"
                    r={ringRadius}
                    fill="none"
                    stroke="#F26522"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    style={{ transition: 'stroke-dashoffset 700ms cubic-bezier(0.16,1,0.3,1)' }}
                  />
                </svg>
                <span className="absolute font-mono text-sm font-bold text-white tabular-nums">
                  {progressPct}%
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-[#F7C2A2] font-medium">Monthly goal</p>
                <p className="text-base sm:text-lg font-bold text-white tabular-nums leading-tight break-words">
                  {formatCurrency(netEarned)}
                </p>
                <p className="text-[11px] text-white/70 tabular-nums">of {formatCurrency(totalGoal)}</p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenNearbyMap}
              className="h-10 px-4 rounded-full bg-[#F26522] hover:bg-[#FF7B3D] text-white text-sm font-semibold inline-flex items-center gap-2 folio-press cursor-pointer shadow-md"
            >
              <Radar className="w-4 h-4" />
              <span>Scan nearby jobs</span>
            </button>
            <button
              type="button"
              onClick={onOpenTodoList}
              className="h-10 px-4 rounded-full bg-[#FAF5EF] text-[#181310] text-sm font-semibold inline-flex items-center gap-2 folio-press cursor-pointer shadow-sm"
            >
              <ClipboardList className="w-4 h-4" />
              <span>Job to-do list</span>
              {todoCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#8C2D19] text-white text-[10px] font-bold tabular-nums">
                  {todoCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onOpenFinance}
              className="h-10 px-4 rounded-full bg-white/14 hover:bg-white/22 border border-white/20 text-white text-sm font-semibold inline-flex items-center gap-2 folio-press cursor-pointer"
            >
              <Wallet className="w-4 h-4" />
              <span>Finance &amp; payouts</span>
            </button>
            {onOpenRateGuide && (
              <button
                type="button"
                onClick={() => onOpenRateGuide()}
                className="h-10 px-4 rounded-full bg-white/14 hover:bg-white/22 border border-white/20 text-white text-sm font-semibold inline-flex items-center gap-2 folio-press cursor-pointer"
              >
                <TrendingUp className="w-4 h-4 text-[#FDBA74]" />
                <span>Going rates</span>
              </button>
            )}
            <button
              type="button"
              onClick={onSwitchToClient}
              className="h-10 px-4 rounded-full bg-white/10 hover:bg-white/18 border border-white/15 text-white/90 text-xs sm:text-sm font-medium folio-press cursor-pointer"
            >
              Switch to Client
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-white/15">
            <div className="bg-white/10 backdrop-blur-sm rounded-[18px] p-3.5 sm:p-4 min-w-0">
              <p className="text-[11px] text-[#F7C2A2]">Net paid out</p>
              <p className="text-base sm:text-lg xl:text-xl font-bold text-white tabular-nums leading-tight break-words mt-1">
                {formatCurrency(netEarned)}
              </p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-[18px] p-3.5 sm:p-4 min-w-0">
              <p className="text-[11px] text-[#F7C2A2]">Pending net</p>
              <p className="text-base sm:text-lg xl:text-xl font-bold text-[#F9C074] tabular-nums leading-tight break-words mt-1">
                {formatCurrency(pendingNet)}
              </p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-[18px] p-3.5 sm:p-4 min-w-0">
              <p className="text-[11px] text-[#F7C2A2]">Live reverse bids</p>
              <p className="text-base sm:text-lg xl:text-xl font-bold text-white tabular-nums leading-tight mt-1">
                {bidCount}
              </p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-[18px] p-3.5 sm:p-4 min-w-0">
              <p className="text-[11px] text-[#F7C2A2]">Your active work</p>
              <p className="text-base sm:text-lg xl:text-xl font-bold text-[#F9A26B] tabular-nums leading-tight mt-1">
                {activeWorkCount}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/80">
            <p className="inline-flex items-center gap-1.5">
              <Percent className="w-3.5 h-3.5 text-[#F9A26B] shrink-0" />
              <span>
                Folio deducts a flat {PLATFORM_COMMISSION_PERCENT}% commission on completed jobs — net take-home is previewed before every bid.
              </span>
            </p>
            <button
              type="button"
              onClick={onOpenLocationPicker}
              className="inline-flex items-center gap-1.5 font-semibold text-[#F7C2A2] hover:text-white cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{userLocation.label}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Active Bids & Claimed Work */}
      {participations.length > 0 && (
        <section className="space-y-3 animate-fade-up stagger-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-[#181310] dark:text-[#FAF5EF]">
              Your recent bids &amp; claimed jobs ({participations.length})
            </h2>
            <button
              type="button"
              onClick={onOpenFinance}
              className="text-xs font-semibold text-[#8C2D19] dark:text-[#F27D3B] inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              <span>View ledger</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {participations.slice(0, 6).map((p) => {
              const targetJob = openJobs.find((j) => j.id === p.jobId);
              return (
                <button
                  key={`${p.jobId}-${p.updatedAt}`}
                  type="button"
                  onClick={() => targetJob && onSelectJob(targetJob)}
                  className="folio-card bg-white dark:bg-[#1B1816] border border-[#E8DFD5] dark:border-[#2E2824] rounded-[20px] p-3.5 text-left cursor-pointer flex items-center gap-3"
                >
                  {targetJob && (
                    <img
                      src={getTradeImage(targetJob.category)}
                      alt=""
                      className="w-12 h-12 rounded-xl object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8C2D19] dark:text-[#F27D3B]">
                        {p.status === 'claimed' || p.status === 'completed' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                        {p.status === 'claimed'
                          ? 'Claimed'
                          : p.status === 'bid_pending'
                            ? 'Bid pending'
                            : p.status === 'applied'
                              ? 'Applied'
                              : 'Completed'}
                      </span>
                      <span className="font-mono text-sm font-bold text-[#181310] dark:text-[#FAF5EF] tabular-nums">
                        {formatCurrency(p.amount)}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-[#181310] dark:text-[#FAF5EF] line-clamp-1">
                      {p.jobTitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Kampala Rate Wire — short editorial news panels with inline 6m trend charts */}
      <GoingRatesNewsSection onOpenFullGuide={onOpenRateGuide} />

      {/* Open Client Jobs & Reverse Bids */}
      <section className="space-y-5 animate-fade-up stagger-3">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#181310] dark:text-[#FAF5EF]">
              Available jobs &amp; live bids
            </h2>
            <p className="text-sm text-[#61544B] dark:text-[#B4A69B] mt-0.5 tabular-nums">
              {filteredJobs.length} {filteredJobs.length === 1 ? 'opportunity' : 'opportunities'} near {userLocation.label}
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#EFE7DE] dark:bg-[#1B1816] border border-transparent dark:border-[#2E2824]">
            {([
              { id: 'all', label: 'All' },
              { id: 'bid', label: 'Bids' },
              { id: 'instant', label: 'Instant' },
              { id: 'review', label: 'Review' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setModeFilter(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-full whitespace-nowrap transition-all cursor-pointer ${
                  modeFilter === tab.id
                    ? 'bg-[#8C2D19] dark:bg-[#F26522] text-white shadow-xs'
                    : 'text-[#61544B] dark:text-[#B4A69B]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <label className="relative block flex-1 max-w-xl">
            <span className="sr-only">Search available jobs</span>
            <Search className="w-4 h-4 text-[#7D6E63] dark:text-[#A99B90] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by skill, neighborhood, or client..."
              className="w-full h-11 pl-11 pr-4 rounded-full bg-white dark:bg-[#1B1816] border border-[#E7DDD2] dark:border-[#2E2824] text-sm text-[#181310] dark:text-[#FAF5EF] placeholder:text-[#8E7F74] focus:outline-none focus:ring-2 focus:ring-[#8C2D19] dark:focus:ring-[#F26522]"
            />
          </label>
          <button
            type="button"
            onClick={onOpenNearbyMap}
            className="h-11 px-4 rounded-full bg-[#181310] hover:bg-[#8C2D19] dark:bg-[#231E1B] dark:hover:bg-[#F26522] border border-transparent dark:border-[#3A322C] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 folio-press shrink-0 cursor-pointer"
          >
            <Radar className="w-4 h-4 text-[#F26522] dark:text-[#F9B48A]" />
            <span>View on map</span>
          </button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`h-9 px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border folio-press cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#8C2D19] dark:bg-[#F26522] border-[#8C2D19] dark:border-[#F26522] text-white'
                : 'bg-white dark:bg-[#1B1816] border-[#E7DDD2] dark:border-[#2E2824] text-[#181310] dark:text-[#E8DBD0]'
            }`}
          >
            All categories ({availableJobs.length})
          </button>
          {TRADE_CATEGORIES.map((trade) => {
            const count = availableJobs.filter((j) => j.category === trade.id).length;
            const active = selectedCategory === trade.id;
            return (
              <button
                key={trade.id}
                type="button"
                onClick={() => setSelectedCategory(trade.id)}
                className={`h-9 px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border folio-press cursor-pointer ${
                  active
                    ? 'bg-[#8C2D19] dark:bg-[#F26522] border-[#8C2D19] dark:border-[#F26522] text-white'
                    : 'bg-white dark:bg-[#1B1816] border-[#E7DDD2] dark:border-[#2E2824] text-[#181310] dark:text-[#E8DBD0]'
                }`}
              >
                {trade.label} ({count})
              </button>
            );
          })}
        </div>

        {/* Quick-filter bar: Urgency & Distance radius */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 p-3.5 rounded-2xl bg-white dark:bg-[#1B1816] border border-[#E8DFD5] dark:border-[#2E2824]">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-[11px] font-semibold text-[#7A6B61] dark:text-[#A6998E] uppercase tracking-wider mr-1 shrink-0">
              {t('home.urgency', language)}:
            </span>
            {([
              { id: 'all', label: t('home.all', language) },
              { id: 'urgent', label: t('home.urgent', language) },
              { id: 'this_week', label: t('home.thisWeek', language) },
              { id: 'flexible', label: t('home.flexible', language) },
            ] as const).map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => setUrgencyFilter(u.id)}
                className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  urgencyFilter === u.id
                    ? 'bg-[#B43B1A] border-[#B43B1A] text-white'
                    : 'bg-[#FAF6F1] dark:bg-[#12100E] border-[#E4DAD0] dark:border-[#2F2A26] text-[#5B4E45] dark:text-[#C5B8AD]'
                }`}
              >
                {u.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-[11px] font-semibold text-[#7A6B61] dark:text-[#A6998E] uppercase tracking-wider mr-1 shrink-0">
              {t('home.distance', language)}:
            </span>
            {[0, 2, 5, 10, 20].map((km) => (
              <button
                key={km}
                type="button"
                onClick={() => setMaxDistanceKm(km)}
                className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer tabular-nums ${
                  maxDistanceKm === km
                    ? 'bg-[#181310] dark:bg-[#F26522] border-[#181310] dark:border-[#F26522] text-white'
                    : 'bg-[#FAF6F1] dark:bg-[#12100E] border-[#E4DAD0] dark:border-[#2F2A26] text-[#5B4E45] dark:text-[#C5B8AD]'
                }`}
              >
                {km === 0 ? t('home.anyDistance', language) : `≤ ${km} km`}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="h-72 rounded-[24px] bg-white dark:bg-[#1B1816] border border-[#E8DFD5] dark:border-[#2E2824] animate-pulse"
              />
            ))}
          </div>
        ) : filteredJobs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredJobs.map((job) => (
              <JobSlip
                key={job.id}
                job={job}
                onSelect={onSelectJob}
                accountMode="worker"
                participatedStatus={participationMap[job.id]?.status}
                distanceKm={jobDistanceMap[job.id]}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-[#1B1816] border border-[#E8DFD5] dark:border-[#2E2824] rounded-[24px] p-10 text-center space-y-2">
            <h3 className="font-display text-xl font-semibold text-[#181310] dark:text-[#FAF5EF]">
              No matching jobs right now
            </h3>
            <p className="text-sm text-[#61544B] dark:text-[#B4A69B]">
              Try clearing your category filter or scanning nearby areas on the map.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
