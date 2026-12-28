import { ArrowRight, MapPin, Star } from 'lucide-react';
import { useState } from 'react';
import { formatDistance } from '../services/locationService';
import {
  computeGuildRank,
  formatCurrency,
  getInitials,
  getTradeMeta,
  type PublicProfile,
} from '../types';
import { getTradeImage } from '../utils/tradeImages';

interface WorkerCardProps {
  worker: PublicProfile;
  ratingAvg: number;
  reviewCount: number;
  onSelect: (worker: PublicProfile) => void;
  compact?: boolean;
  index?: number;
  distanceKm?: number;
}

export function WorkerCard({
  worker,
  ratingAvg,
  reviewCount,
  onSelect,
  compact = false,
  index = 0,
  distanceKm,
}: WorkerCardProps) {
  const [imgErr, setImgErr] = useState(false);
  const trade = getTradeMeta(worker.primaryTrade);
  const rank = computeGuildRank(
    reviewCount + Math.floor((worker.completedJobsCount ?? 0) / 5),
    ratingAvg
  );

  // Always show a rich photo: prefer portrait/avatar, fallback to gallery photo, then bundled trade photo
  const coverUrl = worker.avatarUrl || worker.gallery?.[0]?.url || getTradeImage(worker.primaryTrade);
  const entranceDelayMs = Math.min(Math.max(0, index), 8) * 65;

  return (
    <article
      onClick={() => onSelect(worker)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(worker);
        }
      }}
      tabIndex={0}
      role="button"
      style={{ animationDelay: `${entranceDelayMs}ms` }}
      className={`group folio-worker-card animate-card-enter bg-white dark:bg-[#1B1816] border border-[#E8DFD5] dark:border-[#2E2824] hover:border-[#8C2D19]/45 dark:hover:border-[#F26522]/45 rounded-[24px] overflow-hidden flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C2D19] dark:focus-visible:ring-[#F26522] cursor-pointer ${
        compact ? 'w-[264px] sm:w-[280px] shrink-0 snap-start' : 'h-full'
      }`}
    >
      {/* Photo-top frame inspired by Ember Grill & FoodieGo */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EFE6DC] dark:bg-[#26201D]">
        {coverUrl && !imgErr ? (
          <img
            src={coverUrl}
            alt={worker.displayName}
            referrerPolicy="no-referrer"
            onError={() => setImgErr(true)}
            className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-108"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#8C2D19] to-[#F26522] text-white font-display text-3xl font-semibold transition-transform duration-500 ease-out group-hover:scale-105">
            {getInitials(worker.displayName)}
          </div>
        )}

        {/* Warm dark gradient scrim for crisp overlay legibility */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#140F0C]/78 via-transparent to-[#140F0C]/30 pointer-events-none"
        />

        {/* Top overlay badges — non-overlapping */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#181310]/78 backdrop-blur-md text-[9.5px] font-semibold text-[#FAF5EF] tracking-wide uppercase whitespace-nowrap shrink-0">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                worker.available ? 'bg-[#6AC291]' : 'bg-[#F26522]'
              }`}
              aria-hidden="true"
            />
            {worker.available ? 'Available' : 'Busy'}
          </span>

          <span className="px-2 py-0.5 rounded-full bg-white/92 dark:bg-[#181310]/85 backdrop-blur-md text-[9.5px] font-mono font-semibold text-[#181310] dark:text-[#FAF5EF] whitespace-nowrap shrink-0">
            {rank.rank}-Rank
          </span>
        </div>

        {/* Bottom trade & location/distance badge */}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-[11px] font-medium text-white/95 pointer-events-none">
          <span className="inline-flex items-center gap-1 truncate drop-shadow-xs">
            <MapPin className="w-3 h-3 text-[#F9B48A] shrink-0" />
            <span className="truncate">
              {trade.workerLabel} · {worker.neighborhood}
            </span>
          </span>
          {typeof distanceKm === 'number' && (
            <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-[#181310]/70 backdrop-blur-sm text-white shrink-0">
              {formatDistance(distanceKm)}
            </span>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="p-4 flex flex-col flex-1">
        <h3 className="font-display text-[17px] font-semibold text-[#181310] dark:text-[#FAF5EF] leading-snug truncate group-hover:text-[#8C2D19] dark:group-hover:text-[#F27D3B] transition-colors mb-1">
          {worker.displayName}
        </h3>

        <p className="text-xs text-[#61544B] dark:text-[#B4A69B] line-clamp-2 leading-relaxed mb-3">
          {worker.qualifications ||
            worker.bio ||
            `Experienced ${trade.label.toLowerCase()} serving ${worker.neighborhood}.`}
        </p>

        {/* Rating row */}
        <div className="flex items-center gap-1.5 text-xs mb-3.5 min-w-0">
          <Star className="w-3.5 h-3.5 fill-[#F26522] text-[#F26522] shrink-0" />
          <span className="font-mono font-semibold text-[#181310] dark:text-[#FAF5EF] tabular-nums shrink-0">
            {reviewCount > 0 ? ratingAvg.toFixed(1) : 'New'}
          </span>
          <span className="text-[#85776C] dark:text-[#9D8F84] tabular-nums truncate">
            {reviewCount > 0 ? `(${reviewCount})` : '· Verified'} · {worker.yearsExperience}y exp
          </span>
        </div>

        {/* Bottom price + crisp circular dark action button */}
        <div className="mt-auto pt-3 border-t border-[#EAE5DF] dark:border-[#2B2A2E] flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-bold text-[#171514] dark:text-[#FAF8F5] tabular-nums leading-tight break-words">
              {worker.hourlyRate > 0 ? formatCurrency(worker.hourlyRate) : 'Bid'}
              {worker.hourlyRate > 0 && (
                <span className="text-[11px] font-normal text-[#756D65] dark:text-[#9D9690] ml-0.5 whitespace-nowrap">
                  /hr
                </span>
              )}
            </p>
          </div>

          <span
            aria-hidden="true"
            className="w-9 h-9 rounded-full bg-[#181310] dark:bg-[#F26522] text-white flex items-center justify-center shrink-0 folio-spring-arrow group-hover:bg-[#8C2D19] dark:group-hover:bg-[#FF7B3D]"
          >
            <ArrowRight className="w-4 h-4" strokeWidth={2.3} />
          </span>
        </div>
      </div>
    </article>
  );
}
