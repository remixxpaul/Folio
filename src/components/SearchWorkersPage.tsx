import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  formatCurrency,
  NEIGHBORHOODS,
  TRADE_CATEGORIES,
  type PublicProfile,
  type Review,
  type TradeCategory,
} from '../types';
import { ugxToUsd } from '../services/currency';
import { t, type LanguageCode } from '../services/i18n';
import { PageTutorialTip } from './PageTutorialTip';
import { WorkerCard } from './WorkerCard';

interface SearchWorkersPageProps {
  workers: PublicProfile[];
  reviews: Review[];
  currentUid?: string;
  language?: LanguageCode;
  showTutorial?: boolean;
  onDismissTutorial?: () => void;
  onSkipAllTutorials?: () => void;
  initialQuery?: string;
  initialCategory?: TradeCategory;
  onSelectWorker: (worker: PublicProfile) => void;
  onOpenProfile: () => void;
}

type SortOption = 'recent' | 'rating' | 'common' | 'rate_asc' | 'experience';
type AvailabilityFilter = 'all' | 'available' | 'unavailable';

const MAX_RATE_UGX_CAP = 40000;

export function SearchWorkersPage({
  workers,
  reviews,
  language = 'en',
  showTutorial = false,
  onDismissTutorial,
  onSkipAllTutorials,
  initialQuery = '',
  initialCategory,
  onSelectWorker,
  onOpenProfile,
}: SearchWorkersPageProps) {
  const [nameQuery, setNameQuery] = useState(initialQuery);
  const [occupation, setOccupation] = useState<'all' | TradeCategory>(initialCategory || 'all');
  const [location, setLocation] = useState('all');
  const [minYears, setMinYears] = useState('0');
  const [maxRateUgx, setMaxRateUgx] = useState(MAX_RATE_UGX_CAP);
  const [minRating, setMinRating] = useState('0');
  const [availability, setAvailability] = useState<AvailabilityFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('rating');
  const [filtersOpen, setFiltersOpen] = useState(true);

  useEffect(() => {
    setNameQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    setOccupation(initialCategory || 'all');
  }, [initialCategory]);

  const statsByUid = useMemo(() => {
    const map = new Map<string, { count: number; avg: number }>();
    for (const r of reviews) {
      const cur = map.get(r.targetUserId) ?? { count: 0, avg: 0 };
      const sum = cur.avg * cur.count + r.rating;
      cur.count += 1;
      cur.avg = sum / cur.count;
      map.set(r.targetUserId, cur);
    }
    return map;
  }, [reviews]);

  const locations = useMemo(() => {
    const set = new Set<string>(NEIGHBORHOODS);
    for (const w of workers) {
      if (w.neighborhood) set.add(w.neighborhood);
    }
    return Array.from(set).sort();
  }, [workers]);

  const results = useMemo(() => {
    const q = nameQuery.trim().toLowerCase();
    const minExp = Number(minYears) || 0;
    const rateCap = maxRateUgx >= MAX_RATE_UGX_CAP ? 9999 : ugxToUsd(maxRateUgx);
    const ratingFloor = Number(minRating) || 0;

    const filtered = workers.filter((w) => {
      if (occupation !== 'all' && w.primaryTrade !== occupation) return false;
      if (location !== 'all' && w.neighborhood !== location) return false;
      if (availability === 'available' && !w.available) return false;
      if (availability === 'unavailable' && w.available) return false;
      if ((w.yearsExperience ?? 0) < minExp) return false;
      if (w.hourlyRate > 0 && w.hourlyRate > rateCap) return false;
      const stats = statsByUid.get(w.uid) ?? { count: 0, avg: 0 };
      if (ratingFloor > 0 && stats.avg < ratingFloor) return false;
      if (q) {
        const hay = `${w.displayName} ${w.primaryTrade} ${w.neighborhood} ${w.qualifications} ${w.bio}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      const sa = statsByUid.get(a.uid) ?? { count: 0, avg: 0 };
      const sb = statsByUid.get(b.uid) ?? { count: 0, avg: 0 };
      if (sortBy === 'recent') {
        return (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0);
      }
      if (sortBy === 'common') {
        return (b.completedJobsCount ?? sb.count) - (a.completedJobsCount ?? sa.count);
      }
      if (sortBy === 'rate_asc') {
        return (a.hourlyRate || 9999) - (b.hourlyRate || 9999);
      }
      if (sortBy === 'experience') {
        return (b.yearsExperience ?? 0) - (a.yearsExperience ?? 0);
      }
      // default rating
      if (sb.avg !== sa.avg) return sb.avg - sa.avg;
      return (b.completedJobsCount ?? sb.count) - (a.completedJobsCount ?? sa.count);
    });
  }, [workers, nameQuery, occupation, location, minYears, maxRateUgx, minRating, availability, sortBy, statsByUid]);

  const resetFilters = () => {
    setNameQuery('');
    setOccupation('all');
    setLocation('all');
    setMinYears('0');
    setMaxRateUgx(MAX_RATE_UGX_CAP);
    setMinRating('0');
    setAvailability('all');
    setSortBy('rating');
  };

  const selectCls =
    'w-full h-10 px-3 text-sm bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#B43B1A]';

  return (
    <section className="max-w-[1200px] mx-auto px-5 sm:px-8 py-8 sm:py-10 pb-28 space-y-6">
      <PageTutorialTip
        pageId="search"
        visible={showTutorial}
        language={language}
        onDismiss={() => onDismissTutorial?.()}
        onSkipAll={() => onSkipAllTutorials?.()}
      />

      {/* Top heading + primary search */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-[#B43B1A] mb-1">Worker search</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#14110F] dark:text-white">
            {t('search.title', language)}
          </h1>
          <p className="text-sm text-[#61564E] dark:text-[#A99E95] mt-1">
            Filter by name, occupation, years of experience, hourly rate, location, rating, and availability.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenProfile}
          className="px-4 py-2.5 text-sm font-semibold border border-[#B43B1A] text-[#B43B1A] dark:text-[#FB923C] hover:bg-[#B43B1A] hover:text-white rounded-xl transition-colors whitespace-nowrap cursor-pointer"
        >
          List your profile
        </button>
      </div>

      {/* Search + Filter toggle bar */}
      <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <label className="relative flex-1 block">
            <span className="sr-only">Search by name or skill</span>
            <Search className="w-4 h-4 text-[#6B5F57] dark:text-[#A0948B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={nameQuery}
              onChange={(e) => setNameQuery(e.target.value)}
              placeholder={t('search.placeholder', language)}
              className="w-full h-11 pl-10 pr-4 text-sm bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white placeholder:text-[#7A877E] focus:outline-none focus:ring-2 focus:ring-[#B43B1A]"
            />
          </label>

          <button
            type="button"
            onClick={() => setFiltersOpen((o) => !o)}
            className="h-11 px-4 rounded-xl border border-[#E5DDD5] dark:border-[#2B2825] bg-[#F6F5F2] dark:bg-[#0E0E0F] text-sm font-medium text-[#14110F] dark:text-white inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>{filtersOpen ? 'Hide filters' : 'Show filters'}</span>
          </button>

          <button
            type="button"
            onClick={resetFilters}
            className="h-11 px-4 rounded-xl border border-[#E5DDD5] dark:border-[#2B2825] text-sm font-medium text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>

        {filtersOpen && (
          <div className="pt-4 border-t border-[#EFEAE4] dark:border-[#282421] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#61564E] dark:text-[#A99E95]">Occupation</span>
              <select
                value={occupation}
                onChange={(e) => setOccupation(e.target.value as 'all' | TradeCategory)}
                className={selectCls}
              >
                <option value="all">All occupations</option>
                {TRADE_CATEGORIES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.workerLabel} ({t.label})
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#61564E] dark:text-[#A99E95]">Location</span>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className={selectCls}
              >
                <option value="all">All neighborhoods</option>
                {locations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#61564E] dark:text-[#A99E95]">Years of experience</span>
              <select
                value={minYears}
                onChange={(e) => setMinYears(e.target.value)}
                className={selectCls}
              >
                <option value="0">Any experience</option>
                <option value="2">2+ years</option>
                <option value="4">4+ years</option>
                <option value="6">6+ years</option>
                <option value="8">8+ years</option>
                <option value="10">10+ years</option>
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#61564E] dark:text-[#A99E95] flex justify-between">
                <span>{t('search.maxRate', language)}</span>
                <span className="font-mono text-[#14110F] dark:text-white tabular-nums">
                  {maxRateUgx >= MAX_RATE_UGX_CAP ? 'Any' : `${formatCurrency(ugxToUsd(maxRateUgx))}/hr`}
                </span>
              </span>
              <input
                type="range"
                min={5000}
                max={MAX_RATE_UGX_CAP}
                step={2500}
                value={maxRateUgx}
                onChange={(e) => setMaxRateUgx(Number(e.target.value))}
                className="w-full h-10 accent-[#B43B1A] cursor-pointer"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#61564E] dark:text-[#A99E95]">Availability</span>
              <select
                value={availability}
                onChange={(e) => setAvailability(e.target.value as AvailabilityFilter)}
                className={selectCls}
              >
                <option value="all">All statuses</option>
                <option value="available">Available now</option>
                <option value="unavailable">Unavailable</option>
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#61564E] dark:text-[#A99E95]">Minimum rating</span>
              <select
                value={minRating}
                onChange={(e) => setMinRating(e.target.value)}
                className={selectCls}
              >
                <option value="0">Any rating</option>
                <option value="4">4.0+ stars</option>
                <option value="4.5">4.5+ stars</option>
                <option value="4.9">4.9+ stars</option>
              </select>
            </label>

            <label className="block space-y-1 sm:col-span-2">
              <span className="text-xs font-medium text-[#61564E] dark:text-[#A99E95]">Sort results</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className={selectCls}
              >
                <option value="rating">Highest rating</option>
                <option value="recent">Most recent</option>
                <option value="common">Most common (jobs completed)</option>
                <option value="rate_asc">Lowest pricing rate</option>
                <option value="experience">Most experienced</option>
              </select>
            </label>
          </div>
        )}
      </div>

      {/* Results count */}
      <div className="flex items-center justify-between text-sm">
        <p className="text-[#61564E] dark:text-[#A99E95] tabular-nums">
          {results.length} {results.length === 1 ? 'worker' : 'workers'} matched
        </p>
      </div>

      {/* Grid */}
      {results.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {results.map((worker, idx) => {
            const stats = statsByUid.get(worker.uid) ?? { count: 0, avg: 0 };
            return (
              <WorkerCard
                key={worker.uid}
                worker={worker}
                ratingAvg={stats.avg}
                reviewCount={stats.count}
                onSelect={onSelectWorker}
                index={idx}
              />
            );
          })}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl px-6 py-14 text-center">
          <h2 className="text-xl font-semibold text-[#14110F] dark:text-white mb-2">
            No workers match those filters
          </h2>
          <p className="text-sm text-[#61564E] dark:text-[#A99E95] mb-6">
            Try raising your max hourly rate or clearing one of the filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-5 py-2.5 text-sm font-semibold bg-[#B43B1A] hover:bg-[#993014] text-white rounded-xl cursor-pointer"
          >
            Reset all filters
          </button>
        </div>
      )}
    </section>
  );
}
