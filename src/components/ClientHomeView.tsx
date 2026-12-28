import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  LayoutGrid,
  MapPin,
  Radar,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import heroInteriorImg from '../assets/images/folio_hero_interior.jpg';
import promoBidImg from '../assets/images/folio_promo_bid.jpg';
import ugGardenerImg from '../assets/images/ug_gardener.jpg';
import ugNannyImg from '../assets/images/ug_nanny.jpg';
import { t, type LanguageCode } from '../services/i18n';
import {
  getApproximateCoordsForItem,
  haversineDistanceKm,
  type UserLocation,
} from '../services/locationService';
import {
  formatCurrency,
  getTradeMeta,
  TRADE_CATEGORIES,
  type ActiveBookingTask,
  type ClaimMode,
  type Job,
  type PublicProfile,
  type Review,
  type TradeCategory,
  type Urgency,
} from '../types';
import { getTradeImage } from '../utils/tradeImages';
import { GoingRatesNewsSection } from './GoingRatesNewsSection';
import { JobSlip } from './JobSlip';
import { PageTutorialTip } from './PageTutorialTip';
import { WorkerCard } from './WorkerCard';

interface ClientHomeViewProps {
  userName: string | null;
  openJobs: Job[];
  workers: PublicProfile[];
  reviews: Review[];
  loading: boolean;
  seeding: boolean;
  userLocation: UserLocation;
  actionTasks?: ActiveBookingTask[];
  language?: LanguageCode;
  showTutorial?: boolean;
  onDismissTutorial?: () => void;
  onSkipAllTutorials?: () => void;
  onSelectJob: (job: Job) => void;
  onSelectWorker: (worker: PublicProfile) => void;
  onPostJob: (presetMode?: ClaimMode, presetCategory?: TradeCategory) => void;
  onOpenSearch: (query?: string, category?: TradeCategory) => void;
  onOpenNearbyMap: () => void;
  onOpenLocationPicker: () => void;
  onOpenRateGuide?: (initialCategory?: TradeCategory) => void;
  onOpenTodoList?: () => void;
  onOpenPaymentForTask?: (task: ActiveBookingTask) => void;
  onConfirmClientTask?: (taskId: string) => void;
  onOpenRateForTask?: (task: ActiveBookingTask) => void;
  onSeedSampleBoard: () => void;
}

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function ClientHomeView({
  userName,
  openJobs,
  workers,
  reviews,
  loading,
  seeding,
  userLocation,
  actionTasks = [],
  language = 'en',
  showTutorial = false,
  onDismissTutorial,
  onSkipAllTutorials,
  onSelectJob,
  onSelectWorker,
  onPostJob,
  onOpenSearch,
  onOpenNearbyMap,
  onOpenLocationPicker,
  onOpenRateGuide,
  onOpenTodoList,
  onOpenPaymentForTask,
  onConfirmClientTask,
  onOpenRateForTask,
  onSeedSampleBoard,
}: ClientHomeViewProps) {
  const [searchInput, setSearchInput] = useState('');
  const [selectedChip, setSelectedChip] = useState<'all' | TradeCategory>('all');
  const [modeFilter, setModeFilter] = useState<'all' | ClaimMode>('all');
  const [urgencyFilter, setUrgencyFilter] = useState<'all' | Urgency>('all');
  const [maxDistanceKm, setMaxDistanceKm] = useState<number>(0); // 0 = any distance
  const [activeSlide, setActiveSlide] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);

  const reviewStatsByUid = useMemo(() => {
    const map: Record<string, { count: number; avg: number }> = {};
    for (const r of reviews) {
      const cur = map[r.targetUserId] ?? { count: 0, avg: 0 };
      const sum = cur.avg * cur.count + r.rating;
      cur.count += 1;
      cur.avg = sum / cur.count;
      map[r.targetUserId] = cur;
    }
    return map;
  }, [reviews]);

  const workerDistanceMap = useMemo(() => {
    const dists: Record<string, number> = {};
    for (const w of workers) {
      const coords = getApproximateCoordsForItem(userLocation, w.neighborhood, w.uid, 0);
      dists[w.uid] = haversineDistanceKm(userLocation, coords);
    }
    return dists;
  }, [workers, userLocation]);

  const jobDistanceMap = useMemo(() => {
    const dists: Record<string, number> = {};
    for (const j of openJobs) {
      const coords = getApproximateCoordsForItem(userLocation, j.neighborhood, j.id, 0);
      dists[j.id] = haversineDistanceKm(userLocation, coords);
    }
    return dists;
  }, [openJobs, userLocation]);

  const heroSlides = useMemo(
    () => [
      {
        id: 'slide-interior',
        kicker: 'Trusted local pros',
        title: 'Find skilled help around the corner',
        subtitle:
          'Compare verified painters, handypeople, cleaners, and nannies by rating, distance, and hourly rate.',
        cta: 'Open nearby map',
        image: heroInteriorImg,
        onClick: onOpenNearbyMap,
      },
      {
        id: 'slide-bid',
        kicker: 'Reverse-price bids',
        title: 'Set your ceiling, get lower quotes',
        subtitle:
          'Post once with a live countdown timer — nearby specialists compete below your maximum budget.',
        cta: 'Create a bid',
        image: promoBidImg,
        onClick: () => onPostJob('bid'),
      },
      {
        id: 'slide-garden',
        kicker: 'Outdoor & seasonal',
        title: 'Gardens & yards, kept spotless',
        subtitle:
          'From compound slashing to hedge trimming, book available local gardeners in minutes.',
        cta: 'Browse gardeners',
        image: ugGardenerImg,
        onClick: () => setSelectedChip('gardener'),
      },
      {
        id: 'slide-care',
        kicker: 'Warm & ID-verified',
        title: 'After-school & evening childcare',
        subtitle:
          'Discover experienced Ugandan nannies listing first-aid skills, working hours, and reviews.',
        cta: 'Browse nannies',
        image: ugNannyImg,
        onClick: () => setSelectedChip('nanny'),
      },
    ],
    [onOpenNearbyMap, onPostJob]
  );

  useEffect(() => {
    if (carouselPaused) return;
    const id = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % heroSlides.length);
    }, 6800);
    return () => window.clearInterval(id);
  }, [carouselPaused, heroSlides.length]);

  const availableCount = useMemo(() => workers.filter((w) => w.available).length, [workers]);
  const liveBidCount = useMemo(
    () => openJobs.filter((j) => j.claimMode === 'bid' && j.status === 'open').length,
    [openJobs]
  );
  const avgMarketplaceRating = useMemo(() => {
    if (reviews.length === 0) return '4.9';
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  const chipWorkers = useMemo(() => {
    if (selectedChip === 'all') return workers;
    return workers.filter((w) => w.primaryTrade === selectedChip);
  }, [workers, selectedChip]);

  const mostRecentWorkers = useMemo(
    () =>
      [...workers]
        .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0))
        .slice(0, 8),
    [workers]
  );

  const highestRatedWorkers = useMemo(
    () =>
      [...workers]
        .sort((a, b) => {
          const sa = reviewStatsByUid[a.uid] ?? { count: 0, avg: 0 };
          const sb = reviewStatsByUid[b.uid] ?? { count: 0, avg: 0 };
          if (sb.avg !== sa.avg) return sb.avg - sa.avg;
          return sb.count - sa.count;
        })
        .slice(0, 8),
    [workers, reviewStatsByUid]
  );

  const mostCommonWorkers = useMemo(
    () =>
      [...workers]
        .sort((a, b) => {
          const ca = a.completedJobsCount ?? reviewStatsByUid[a.uid]?.count ?? 0;
          const cb = b.completedJobsCount ?? reviewStatsByUid[b.uid]?.count ?? 0;
          return cb - ca;
        })
        .slice(0, 8),
    [workers, reviewStatsByUid]
  );

  const filteredJobs = useMemo(() => {
    return openJobs.filter((job) => {
      if (selectedChip !== 'all' && job.category !== selectedChip) return false;
      if (modeFilter !== 'all' && job.claimMode !== modeFilter) return false;
      if (urgencyFilter !== 'all' && job.urgency !== urgencyFilter) return false;
      if (maxDistanceKm > 0 && (jobDistanceMap[job.id] ?? 999) > maxDistanceKm) return false;
      return true;
    });
  }, [openJobs, selectedChip, modeFilter, urgencyFilter, maxDistanceKm, jobDistanceMap]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onOpenSearch(searchInput.trim(), selectedChip === 'all' ? undefined : selectedChip);
  };

  const firstName = userName ? userName.split(' ')[0] : 'there';
  const greeting = getTimeGreeting();
  const currentSlide = heroSlides[activeSlide];

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-6 sm:py-9 pb-28 space-y-9 sm:space-y-12">
      <PageTutorialTip
        pageId="home"
        visible={showTutorial}
        language={language}
        onDismiss={() => onDismissTutorial?.()}
        onSkipAll={() => onSkipAllTutorials?.()}
      />
      {/* Action needed banner for client bookings */}
      {actionTasks.length > 0 && (
        <section className="space-y-2.5 animate-fade-up">
          {actionTasks.slice(0, 2).map((task) => {
            const needsPayment = task.paymentStatus === 'awaiting_payment';
            const needsConfirm =
              task.paymentStatus === 'escrow_held' &&
              task.workerConfirmedDone &&
              !task.clientConfirmedDone;
            const needsRating = task.paymentStatus === 'released' && !task.rated;

            return (
              <div
                key={task.id}
                className="ambient-forest-card border border-[#ECD3C4] dark:border-[#492A1E] rounded-[24px] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 folio-shadow"
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-full bg-[#8C2D19] dark:bg-[#F26522] text-white flex items-center justify-center shrink-0">
                    {needsPayment ? (
                      <CreditCard className="w-4 h-4" />
                    ) : needsConfirm ? (
                      <ShieldCheck className="w-4 h-4" />
                    ) : (
                      <Star className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-mono font-semibold text-[#8C2D19] dark:text-[#F29157]">
                      {needsPayment
                        ? 'Payment confirmation needed'
                        : needsConfirm
                          ? 'Worker finished — confirm to release payment'
                          : 'Rate your completed job'}
                    </p>
                    <p className="font-display text-base font-semibold text-[#181310] dark:text-[#FAF5EF] truncate">
                      {task.title}
                    </p>
                    <p className="text-xs text-[#61544B] dark:text-[#B4A69B]">
                      {task.workerName} · {formatCurrency(task.grossAmount)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {onOpenTodoList && (
                    <button
                      type="button"
                      onClick={onOpenTodoList}
                      className="h-9 px-4 rounded-full bg-white/90 dark:bg-white/10 border border-[#E7D8CC] dark:border-white/15 text-xs font-semibold text-[#181310] dark:text-white folio-press cursor-pointer"
                    >
                      View task
                    </button>
                  )}
                  {needsPayment && onOpenPaymentForTask && (
                    <button
                      type="button"
                      onClick={() => onOpenPaymentForTask(task)}
                      className="h-9 px-4 rounded-full bg-[#8C2D19] hover:bg-[#702212] text-white text-xs font-semibold folio-press cursor-pointer"
                    >
                      Pay now
                    </button>
                  )}
                  {needsConfirm && onConfirmClientTask && (
                    <button
                      type="button"
                      onClick={() => onConfirmClientTask(task.id)}
                      className="h-9 px-4 rounded-full bg-[#F26522] hover:bg-[#D85418] text-white text-xs font-semibold folio-press cursor-pointer"
                    >
                      Confirm &amp; release
                    </button>
                  )}
                  {needsRating && onOpenRateForTask && (
                    <button
                      type="button"
                      onClick={() => onOpenRateForTask(task)}
                      className="h-9 px-4 rounded-full bg-[#181310] dark:bg-[#F26522] text-white text-xs font-semibold folio-press cursor-pointer"
                    >
                      Rate worker
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Ember Grill Bold Greeting + Pill Search Row */}
      <section className="space-y-5 animate-fade-up stagger-1">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={onOpenLocationPicker}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8C2D19] dark:text-[#F27D3B] mb-2 hover:underline cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{userLocation.label}</span>
              <span className="text-[#8B7B70] dark:text-[#A99B90] font-normal">· Change</span>
            </button>
            <h1 className="font-display text-3xl sm:text-[44px] font-bold tracking-tight text-[#181310] dark:text-[#FAF5EF] leading-[1.06] balance-text">
              {greeting},{' '}
              <span className="italic font-medium text-[#8C2D19] dark:text-[#F26522]">
                {firstName}.
              </span>
            </h1>
            <p className="text-sm sm:text-[15px] text-[#61544B] dark:text-[#B4A69B] mt-1.5">
              {availableCount} local pros available nearby · {liveBidCount} live reverse bids open
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenRateGuide && (
              <button
                type="button"
                onClick={() => onOpenRateGuide()}
                className="inline-flex items-center gap-1.5 h-11 px-4 rounded-full bg-white dark:bg-[#1B1816] border border-[#E7DDD2] dark:border-[#2E2824] hover:border-[#B43B1A] dark:hover:border-[#F97316] text-xs sm:text-sm font-semibold text-[#181310] dark:text-[#FAF5EF] folio-press whitespace-nowrap cursor-pointer folio-shadow"
              >
                <TrendingUp className="w-4 h-4 text-[#B43B1A] dark:text-[#F97316]" />
                <span>Going rates</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onPostJob('bid')}
              className="hidden sm:inline-flex items-center gap-2.5 h-11 pl-5 pr-2 rounded-full bg-[#181310] dark:bg-[#FAF5EF] text-white dark:text-[#181310] text-sm font-semibold folio-press hover:bg-[#8C2D19] dark:hover:bg-[#F26522] dark:hover:text-white whitespace-nowrap cursor-pointer"
            >
              <span>Start a reverse bid</span>
              <span className="w-7 h-7 rounded-full bg-[#F26522] text-white flex items-center justify-center">
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2.5 max-w-2xl">
          <label className="relative flex-1 block">
            <span className="sr-only">Search workers</span>
            <Search className="w-4 h-4 text-[#7D6E63] dark:text-[#A99B90] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('search.placeholder', language)}
              className="w-full h-12 pl-11 pr-4 rounded-full bg-white dark:bg-[#1B1816] border border-[#E7DDD2] dark:border-[#2E2824] text-sm text-[#181310] dark:text-[#FAF5EF] placeholder:text-[#8E7F74] focus:outline-none focus:ring-2 focus:ring-[#8C2D19] dark:focus:ring-[#F26522] folio-shadow"
            />
          </label>
          <button
            type="button"
            onClick={() => onOpenSearch(searchInput.trim(), selectedChip === 'all' ? undefined : selectedChip)}
            aria-label="Open full filter search"
            className="w-12 h-12 rounded-full bg-white dark:bg-[#1B1816] border border-[#E7DDD2] dark:border-[#2E2824] text-[#8C2D19] dark:text-[#F27D3B] flex items-center justify-center hover:bg-[#FCECE4] dark:hover:bg-[#2F1A13] folio-press folio-shadow shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </form>
      </section>

      {/* Photo Hero Slider */}
      <section
        className="animate-fade-up stagger-2"
        onMouseEnter={() => setCarouselPaused(true)}
        onMouseLeave={() => setCarouselPaused(false)}
      >
        <div className="relative rounded-[28px] overflow-hidden bg-[#1D1512] folio-shadow min-h-[260px] sm:min-h-[325px] flex items-end sm:items-center">
          {heroSlides.map((slide, idx) => (
            <img
              key={slide.id}
              src={slide.image}
              alt={slide.title}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ease-out ${
                idx === activeSlide ? 'opacity-100 animate-hero-drift' : 'opacity-0 pointer-events-none'
              }`}
            />
          ))}

          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#140D0A]/92 via-[#140D0A]/68 to-[#140D0A]/18"
          />

          <div
            key={currentSlide.id}
            className="relative z-10 p-6 pb-12 sm:p-10 sm:pr-28 md:p-12 md:pr-32 max-w-xl animate-page-enter"
          >
            <p className="font-display italic text-sm sm:text-base text-[#F7C2A2] mb-1.5">
              {currentSlide.kicker}
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-white leading-[1.08] tracking-tight balance-text mb-3">
              {currentSlide.title}
            </h2>
            <p className="text-xs sm:text-sm text-white/85 leading-relaxed max-w-md mb-6">
              {currentSlide.subtitle}
            </p>

            <button
              type="button"
              onClick={currentSlide.onClick}
              className="group inline-flex items-center gap-2.5 h-11 pl-5 pr-2.5 rounded-full bg-[#F26522] hover:bg-[#FF7B3D] text-white text-xs sm:text-sm font-semibold folio-press cursor-pointer shadow-lg"
            >
              <span>{currentSlide.cta}</span>
              <span className="w-7 h-7 rounded-full bg-white text-[#8C2D19] flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5">
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.5} />
              </span>
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-2 absolute top-6 right-6 z-10">
            <button
              type="button"
              onClick={() => setActiveSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)}
              aria-label="Previous featured offer"
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-white flex items-center justify-center folio-press cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveSlide((prev) => (prev + 1) % heroSlides.length)}
              aria-label="Next featured offer"
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-white flex items-center justify-center folio-press cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div
            className="absolute bottom-5 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-8 sm:bottom-7 z-10 flex items-center gap-1.5"
            role="tablist"
            aria-label="Featured promotions"
          >
            {heroSlides.map((slide, idx) => {
              const isCurrent = idx === activeSlide;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`Show ${slide.title}`}
                  onClick={() => setActiveSlide(idx)}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                    isCurrent
                      ? 'w-6 bg-[#F26522] animate-dot-grow'
                      : 'w-1.5 bg-white/45 hover:bg-white/75'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* SafeBoda / FoodieGo Dark Live Nearby Map Launch Card */}
      <section className="animate-fade-up stagger-3">
        <div className="ambient-dark-map rounded-[26px] border border-[#2C2F35] p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5 text-white folio-shadow overflow-hidden relative">
          <div
            aria-hidden="true"
            className="hidden sm:block absolute -right-12 -top-12 w-56 h-56 rounded-full border border-[#F26522]/25 pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="hidden sm:block absolute -right-4 -top-4 w-36 h-36 rounded-full border border-[#F26522]/35 animate-radar-pulse pointer-events-none"
          />

          <div className="flex items-start gap-4 relative z-10">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#F26522] to-[#8C2D19] flex items-center justify-center shrink-0 shadow-lg">
              <Radar className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#F9B48A]">
                Live Google Map · {userLocation.label}
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight mt-0.5">
                Explore nearby workers on the map
              </h2>
              <p className="text-xs sm:text-sm text-white/70 mt-1 max-w-lg">
                Pin your area and tap Scan to discover available specialists across neighbouring zones in real time.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 relative z-10 shrink-0">
            <button
              type="button"
              onClick={onOpenLocationPicker}
              className="h-10 px-4 rounded-full bg-white/10 hover:bg-white/18 border border-white/15 text-white text-xs font-semibold inline-flex items-center gap-1.5 folio-press cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-[#F9B48A]" />
              <span>Set location</span>
            </button>
            <button
              type="button"
              onClick={onOpenNearbyMap}
              className="h-10 px-5 rounded-full bg-[#F26522] hover:bg-[#FF7B3D] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 folio-press cursor-pointer shadow-md"
            >
              <span>Open map</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Compact Overview Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 animate-fade-up stagger-3">
        {[
          { label: 'Available now', value: String(availableCount), tone: 'text-[#8C2D19] dark:text-[#F27D3B]' },
          { label: 'Live reverse bids', value: String(liveBidCount), tone: 'text-[#F26522] dark:text-[#F9A26B]' },
          { label: 'Avg rating', value: `${avgMarketplaceRating}★`, tone: 'text-[#A85F12] dark:text-[#F2C06B]' },
          { label: 'Open listings', value: String(openJobs.length), tone: 'text-[#181310] dark:text-[#FAF5EF]' },
        ].map((item) => (
          <div
            key={item.label}
            className="bg-white dark:bg-[#1B1816] border border-[#E8DFD5] dark:border-[#2E2824] rounded-[20px] px-4 py-3.5 flex flex-col gap-0.5"
          >
            <span className="text-[11px] font-medium text-[#786A5F] dark:text-[#A99B90]">
              {item.label}
            </span>
            <span className={`font-mono text-xl font-bold tabular-nums ${item.tone}`}>
              {item.value}
            </span>
          </div>
        ))}
      </section>

      {/* Kampala Rate Wire — short editorial news panels with inline 6m trend charts */}
      <GoingRatesNewsSection onOpenFullGuide={onOpenRateGuide} />

      {/* Photo Category Row + Worker Cards */}
      <section className="space-y-5 animate-fade-up stagger-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#181310] dark:text-[#FAF5EF]">
              Browse categories
            </h2>
            <p className="text-sm text-[#61544B] dark:text-[#B4A69B] mt-0.5">
              Tap a trade to preview matching specialists nearby.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenSearch(undefined, selectedChip === 'all' ? undefined : selectedChip)}
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#8C2D19] dark:text-[#F27D3B] hover:underline whitespace-nowrap cursor-pointer"
          >
            <span>View all</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Photo-thumbnail circular category selector */}
        <div
          role="tablist"
          aria-label="Browse worker categories"
          className="flex items-start gap-3.5 sm:gap-4 overflow-x-auto no-scrollbar pb-2 pt-1 -mx-4 px-4 sm:mx-0 sm:px-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedChip === 'all'}
            onClick={() => setSelectedChip('all')}
            className="flex flex-col items-center gap-2 shrink-0 group cursor-pointer focus-visible:outline-none"
          >
            <span
              className={`w-16 h-16 rounded-2xl flex items-center justify-center border-2 transition-all duration-200 folio-press ${
                selectedChip === 'all'
                  ? 'bg-[#8C2D19] dark:bg-[#F26522] border-[#8C2D19] dark:border-[#F26522] text-white scale-105 shadow-md'
                  : 'bg-white dark:bg-[#1B1816] border-[#E7DDD2] dark:border-[#2E2824] text-[#4C4038] dark:text-[#D5C7BC] group-hover:border-[#8C2D19] dark:group-hover:border-[#F26522]'
              }`}
            >
              <LayoutGrid className="w-6 h-6" strokeWidth={1.9} />
            </span>
            <span
              className={`text-xs whitespace-nowrap transition-colors ${
                selectedChip === 'all'
                  ? 'font-bold text-[#8C2D19] dark:text-[#F27D3B]'
                  : 'font-medium text-[#61544B] dark:text-[#B4A69B]'
              }`}
            >
              All
            </span>
          </button>

          {TRADE_CATEGORIES.map((trade) => {
            const active = selectedChip === trade.id;
            const thumb = getTradeImage(trade.id);
            return (
              <button
                key={trade.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedChip(trade.id)}
                className="flex flex-col items-center gap-2 shrink-0 group cursor-pointer focus-visible:outline-none"
              >
                <span
                  className={`w-16 h-16 rounded-2xl overflow-hidden border-2 transition-all duration-200 folio-press ${
                    active
                      ? 'border-[#F26522] ring-2 ring-[#F26522]/30 scale-105 shadow-md'
                      : 'border-[#E7DDD2] dark:border-[#2E2824] group-hover:border-[#8C2D19] dark:group-hover:border-[#F26522]'
                  }`}
                >
                  <img
                    src={thumb}
                    alt={trade.label}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                  />
                </span>
                <span
                  className={`text-xs whitespace-nowrap transition-colors ${
                    active
                      ? 'font-bold text-[#8C2D19] dark:text-[#F27D3B]'
                      : 'font-medium text-[#61544B] dark:text-[#B4A69B]'
                  }`}
                >
                  {trade.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Display row of clickable Worker Profile cards */}
        {chipWorkers.length > 0 ? (
          <div
            key={selectedChip}
            className="flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar pt-2 pb-4 -mx-4 px-4 sm:mx-0 sm:px-0"
          >
            {chipWorkers.map((worker, idx) => {
              const stats = reviewStatsByUid[worker.uid] ?? { count: 0, avg: 0 };
              return (
                <WorkerCard
                  key={`${selectedChip}-${worker.uid}`}
                  worker={worker}
                  ratingAvg={stats.avg}
                  reviewCount={stats.count}
                  onSelect={onSelectWorker}
                  compact
                  index={idx}
                  distanceKm={workerDistanceMap[worker.uid]}
                />
              );
            })}
          </div>
        ) : (
          <div className="bg-white dark:bg-[#1B1816] border border-[#E8DFD5] dark:border-[#2E2824] rounded-[24px] p-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-[#61544B] dark:text-[#B4A69B]">
              No {getTradeMeta(selectedChip as TradeCategory).label.toLowerCase()} workers found yet.
            </p>
            <button
              type="button"
              onClick={() => onPostJob('bid', selectedChip === 'all' ? undefined : selectedChip)}
              className="px-4 py-2 text-xs font-semibold bg-[#8C2D19] text-white rounded-full folio-press cursor-pointer"
            >
              Create a bid
            </button>
          </div>
        )}
      </section>

      {/* Warm Ember Callout Strip */}
      <section className="animate-fade-up">
        <div className="ambient-amber-card border border-[#F0D5BC] dark:border-[#492D1A] rounded-[26px] p-5 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 overflow-hidden">
          <div className="space-y-1.5 max-w-lg">
            <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#B84718] dark:text-[#F9A26B]">
              Smart bidding · Zero guesswork
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#181310] dark:text-[#FAF5EF] leading-tight">
              Pay less with reverse-price bids
            </h3>
            <p className="text-sm text-[#614F43] dark:text-[#C7B3A3]">
              Set your maximum budget and a countdown timer. Nearby specialists compete to offer the fairest price with escrow protection.
            </p>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => onPostJob('bid')}
              className="group inline-flex items-center gap-2.5 h-11 pl-5 pr-2.5 rounded-full bg-[#8C2D19] hover:bg-[#702212] dark:bg-[#F26522] dark:hover:bg-[#FF7B3D] text-white text-sm font-semibold folio-press cursor-pointer shadow-sm"
            >
              <span>Post a bid</span>
              <span className="w-7 h-7 rounded-full bg-white text-[#8C2D19] flex items-center justify-center transition-transform group-hover:translate-x-0.5">
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.5} />
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Curated Horizontal Worker Carousels */}
      <WorkerShelf
        title="Popular picks"
        subtitle="Highest-rated specialists across neighborhoods"
        workers={highestRatedWorkers}
        statsByUid={reviewStatsByUid}
        distanceByUid={workerDistanceMap}
        onSelectWorker={onSelectWorker}
        onViewAll={() => onOpenSearch()}
      />

      <WorkerShelf
        title="Recently active"
        subtitle="Newly joined local workers ready to book"
        workers={mostRecentWorkers}
        statsByUid={reviewStatsByUid}
        distanceByUid={workerDistanceMap}
        onSelectWorker={onSelectWorker}
        onViewAll={() => onOpenSearch()}
      />

      <WorkerShelf
        title="Most hired"
        subtitle="Most frequently booked trades in your area"
        workers={mostCommonWorkers}
        statsByUid={reviewStatsByUid}
        distanceByUid={workerDistanceMap}
        onSelectWorker={onSelectWorker}
        onViewAll={() => onOpenSearch()}
      />

      {/* Open Jobs & Active Reverse-Bid Requests (now with rich photo cards!) */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#181310] dark:text-[#FAF5EF]">
              Open jobs &amp; live bids
            </h2>
            <p className="text-sm text-[#61544B] dark:text-[#B4A69B] mt-0.5 tabular-nums">
              {filteredJobs.length} active {filteredJobs.length === 1 ? 'listing' : 'listings'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
                      : 'text-[#61544B] dark:text-[#B4A69B] hover:text-[#181310] dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {openJobs.length === 0 && (
              <button
                type="button"
                onClick={onSeedSampleBoard}
                disabled={seeding}
                className="px-4 py-2 text-xs font-semibold border border-[#8C2D19] text-[#8C2D19] dark:text-[#F27D3B] dark:border-[#F26522] rounded-full hover:bg-[#8C2D19] hover:text-white disabled:opacity-60 transition-colors cursor-pointer"
              >
                {seeding ? 'Adding...' : 'Load 6 sample jobs'}
              </button>
            )}
          </div>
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
                    : 'bg-[#FAF6F1] dark:bg-[#12100E] border-[#E4DAD0] dark:border-[#2F2A26] text-[#5B4E45] dark:text-[#C5B8AD] hover:border-[#B43B1A]/60'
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
                    : 'bg-[#FAF6F1] dark:bg-[#12100E] border-[#E4DAD0] dark:border-[#2F2A26] text-[#5B4E45] dark:text-[#C5B8AD] hover:border-[#B43B1A]/60'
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
                accountMode="client"
                distanceKm={jobDistanceMap[job.id]}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-[#1B1816] border border-[#E8DFD5] dark:border-[#2E2824] rounded-[24px] px-6 py-12 text-center">
            <h3 className="font-display text-2xl font-semibold text-[#181310] dark:text-[#FAF5EF] mb-2">
              No open jobs here yet
            </h3>
            <p className="text-sm text-[#61544B] dark:text-[#B4A69B] max-w-md mx-auto mb-6">
              Post a reverse-bid auction or load 6 sample jobs into your live database to test bidding.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onPostJob('bid')}
                className="px-5 py-2.5 text-sm font-semibold bg-[#8C2D19] hover:bg-[#702212] text-white rounded-full folio-press cursor-pointer"
              >
                Create a reverse bid
              </button>
              {openJobs.length === 0 && (
                <button
                  type="button"
                  onClick={onSeedSampleBoard}
                  disabled={seeding}
                  className="px-5 py-2.5 text-sm font-semibold border border-[#8C2D19] text-[#8C2D19] dark:text-[#F27D3B] rounded-full cursor-pointer"
                >
                  {seeding ? 'Adding...' : 'Load 6 sample jobs'}
                </button>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function WorkerShelf({
  title,
  subtitle,
  workers,
  statsByUid,
  distanceByUid,
  onSelectWorker,
  onViewAll,
}: {
  title: string;
  subtitle: string;
  workers: PublicProfile[];
  statsByUid: Record<string, { count: number; avg: number }>;
  distanceByUid: Record<string, number>;
  onSelectWorker: (w: PublicProfile) => void;
  onViewAll: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#181310] dark:text-[#FAF5EF]">
            {title}
          </h2>
          <p className="text-sm text-[#61544B] dark:text-[#B4A69B] mt-0.5">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onViewAll}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#8C2D19] dark:text-[#F27D3B] hover:underline whitespace-nowrap mr-1 cursor-pointer"
          >
            <span>View all</span>
            <ArrowRight className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => ref.current?.scrollBy({ left: -300, behavior: 'smooth' })}
            aria-label={`Scroll ${title} left`}
            className="hidden sm:flex w-8 h-8 rounded-full items-center justify-center bg-white dark:bg-[#1B1816] border border-[#E7DDD2] dark:border-[#2E2824] text-[#181310] dark:text-[#FAF5EF] hover:border-[#8C2D19] folio-press cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => ref.current?.scrollBy({ left: 300, behavior: 'smooth' })}
            aria-label={`Scroll ${title} right`}
            className="hidden sm:flex w-8 h-8 rounded-full items-center justify-center bg-white dark:bg-[#1B1816] border border-[#E7DDD2] dark:border-[#2E2824] text-[#181310] dark:text-[#FAF5EF] hover:border-[#8C2D19] folio-press cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={ref}
        className="flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar pt-2 pb-4 -mx-4 px-4 sm:mx-0 sm:px-0"
      >
        {workers.map((worker, idx) => {
          const stats = statsByUid[worker.uid] ?? { count: 0, avg: 0 };
          return (
            <WorkerCard
              key={worker.uid}
              worker={worker}
              ratingAvg={stats.avg}
              reviewCount={stats.count}
              onSelect={onSelectWorker}
              compact
              index={idx}
              distanceKm={distanceByUid[worker.uid]}
            />
          );
        })}
      </div>
    </section>
  );
}
