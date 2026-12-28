import { ArrowRight, MapPin } from 'lucide-react';
import { useState } from 'react';
import { formatDistance } from '../services/locationService';
import {
  formatCurrency,
  formatRelativeDate,
  getTradeMeta,
  urgencyLabel,
  type AccountMode,
  type Job,
} from '../types';
import { getTradeImage } from '../utils/tradeImages';
import { BidCountdown } from './BidCountdown';
import { TierBadge } from './TierBadge';

interface JobSlipProps {
  job: Job;
  onSelect: (job: Job) => void;
  showStatus?: boolean;
  accountMode?: AccountMode;
  participatedStatus?: 'claimed' | 'bid_pending' | 'applied' | 'completed';
  distanceKm?: number;
}

export function JobSlip({
  job,
  onSelect,
  showStatus = false,
  accountMode = 'client',
  participatedStatus,
  distanceKm,
}: JobSlipProps) {
  const [imgErr, setImgErr] = useState(false);
  const trade = getTradeMeta(job.category);
  const isBid = job.claimMode === 'bid';
  const coverUrl = getTradeImage(job.category);

  const actionLabel = participatedStatus
    ? participatedStatus === 'claimed'
      ? 'Claimed'
      : participatedStatus === 'bid_pending'
        ? 'Bid placed'
        : 'Applied'
    : accountMode === 'client'
      ? isBid
        ? 'View bid'
        : 'View job'
      : isBid
        ? 'Bid now'
        : job.claimMode === 'instant'
          ? 'Take job'
          : 'Apply';

  return (
    <article
      onClick={() => onSelect(job)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(job);
        }
      }}
      tabIndex={0}
      role="button"
      className="group folio-job-card bg-white dark:bg-[#1B1816] border border-[#E8DFD5] dark:border-[#2E2824] hover:border-[#8C2D19]/45 dark:hover:border-[#F26522]/45 rounded-[24px] overflow-hidden flex flex-col h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C2D19] dark:focus-visible:ring-[#F26522] cursor-pointer"
    >
      {/* Photo-top banner inspired by Ember Grill & FoodieGo */}
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#EFE6DC] dark:bg-[#26201D]">
        {!imgErr ? (
          <img
            src={coverUrl}
            alt={`${trade.label} — ${job.title}`}
            onError={() => setImgErr(true)}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-106"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#8C2D19] to-[#F26522]" />
        )}

        {/* Scrim for crisp floating badges */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#140F0C]/78 via-[#140F0C]/15 to-[#140F0C]/32 pointer-events-none"
        />

        {/* Top overlay row — non-overlapping */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#181310]/78 backdrop-blur-md text-[10px] font-semibold text-[#FAF5EF] tracking-wide uppercase whitespace-nowrap shrink-0">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                isBid ? 'bg-[#F26522]' : job.urgency === 'urgent' ? 'bg-[#EF4444]' : 'bg-[#6AC291]'
              }`}
              aria-hidden="true"
            />
            {trade.label}
          </span>

          {showStatus ? (
            <span className="px-2.5 py-1 rounded-full bg-white/92 dark:bg-[#181310]/85 backdrop-blur-md font-mono text-[10px] font-semibold whitespace-nowrap shrink-0 text-[#8C2D19] dark:text-[#F27D3B] capitalize">
              {job.status}
            </span>
          ) : isBid ? (
            <span className="px-2.5 py-1 rounded-full bg-[#F26522] text-white font-mono text-[10px] font-semibold whitespace-nowrap shrink-0 shadow-xs">
              Reverse bid
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-full bg-white/92 dark:bg-[#181310]/85 backdrop-blur-md whitespace-nowrap shrink-0">
              <TierBadge rank={job.rank} compact />
            </span>
          )}
        </div>

        {/* Bottom location & urgency strip */}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-[11px] font-medium text-white/95 pointer-events-none">
          <span className="inline-flex items-center gap-1 truncate drop-shadow-xs">
            <MapPin className="w-3 h-3 text-[#F9B48A] shrink-0" />
            <span className="truncate">
              {job.neighborhood}
              {typeof distanceKm === 'number' ? ` · ${formatDistance(distanceKm)}` : ''}
            </span>
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-white/85 shrink-0">
            {urgencyLabel(job.urgency)}
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 sm:p-5 flex flex-col flex-1">
        <h3 className="font-display text-[18px] font-semibold text-[#181310] dark:text-[#FAF5EF] leading-snug mb-1.5 group-hover:text-[#8C2D19] dark:group-hover:text-[#F27D3B] transition-colors line-clamp-2">
          {job.title}
        </h3>
        <p className="text-xs sm:text-[13px] text-[#61544B] dark:text-[#B4A69B] leading-relaxed line-clamp-2 mb-3.5">
          {job.description}
        </p>

        {isBid && job.status === 'open' && (
          <div className="mb-3.5 p-3 rounded-2xl bg-[#FBF4EC] dark:bg-[#14110F] border border-[#EDE0D3] dark:border-[#2E2722]">
            <BidCountdown job={job} compact />
          </div>
        )}

        <div className="mt-auto pt-3.5 border-t border-[#EAE5DF] dark:border-[#2B2A2E] flex items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <p className="text-[15px] sm:text-base font-bold text-[#171514] dark:text-[#FAF8F5] tabular-nums leading-tight break-words">
              {isBid ? `Max ${formatCurrency(job.budget)}` : formatCurrency(job.budget)}
              <span className="text-[11px] font-normal text-[#756D65] dark:text-[#9D9690] ml-1 whitespace-nowrap">
                {job.payType === 'hourly' ? '/ hr' : isBid ? 'ceiling' : 'fixed'}
              </span>
            </p>
            <p className="text-[11px] text-[#756D65] dark:text-[#9D9690] mt-0.5 tabular-nums truncate">
              {job.estimatedDuration}
              {job.createdAt ? (
                <>
                  <span aria-hidden="true"> · </span>
                  {formatRelativeDate(job.createdAt)}
                </>
              ) : null}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline text-[11px] font-semibold text-[#8C2D19] dark:text-[#F29157]">
              {actionLabel}
            </span>
            <span
              aria-hidden="true"
              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all duration-200 ${
                participatedStatus
                  ? 'bg-[#8C2D19] text-white'
                  : 'bg-[#181310] dark:bg-[#F26522] text-white group-hover:bg-[#8C2D19] dark:group-hover:bg-[#FF7B3D]'
              }`}
            >
              <ArrowRight className="w-4 h-4 folio-job-arrow" strokeWidth={2.3} />
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
