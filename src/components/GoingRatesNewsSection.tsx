import { ArrowRight, ChevronDown, ChevronUp, Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  AREA_TIERS,
  scaleUgx,
  type RateAreaTier,
  type UgandaTradeRateGuide,
} from '../data/ugandaRates';
import { ugxToUsd } from '../services/currency';
import { getRateSyncSnapshot } from '../services/rateSyncService';
import { formatCompactCurrency, type TradeCategory } from '../types';
import { getTradeImage } from '../utils/tradeImages';

interface GoingRatesNewsSectionProps {
  onOpenFullGuide?: (initialCategory?: TradeCategory) => void;
  defaultExpanded?: boolean;
}

function MiniTrendChart({
  id,
  points,
  pct,
}: {
  id: string;
  points: number[];
  pct: number;
}) {
  const width = 96;
  const height = 34;
  const padX = 4;
  const padY = 5;

  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = Math.max(1, max - min);

  const coords = points.map((value, idx) => {
    const x =
      points.length <= 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y = padY + (1 - (value - min) / span) * (height - padY * 2);
    return { x, y };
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
  const last = coords[coords.length - 1];
  const gradId = `rate-spark-${id}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-20 sm:w-24 h-8 shrink-0 overflow-visible"
      aria-label={`6-month trend ${pct >= 0 ? 'up' : 'down'} ${Math.abs(pct).toFixed(1)}%`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {last && (
        <circle cx={last.x} cy={last.y} r="2.8" fill={strokeColor} />
      )}
    </svg>
  );
}

function formatPrimaryBand(entry: UgandaTradeRateGuide, multiplier: number): {
  range: string;
  unit: string;
} {
  if (entry.dailyMinUgx && entry.dailyMaxUgx) {
    const min = formatCompactCurrency(ugxToUsd(scaleUgx(entry.dailyMinUgx, multiplier)));
    const max = formatCompactCurrency(ugxToUsd(scaleUgx(entry.dailyMaxUgx, multiplier)));
    return { range: `${min}–${max}`, unit: '/day' };
  }
  if (entry.sessionMinUgx && entry.sessionMaxUgx) {
    const min = formatCompactCurrency(ugxToUsd(scaleUgx(entry.sessionMinUgx, multiplier)));
    const max = formatCompactCurrency(ugxToUsd(scaleUgx(entry.sessionMaxUgx, multiplier)));
    return { range: `${min}–${max}`, unit: '/shift' };
  }
  const min = formatCompactCurrency(ugxToUsd(scaleUgx(entry.taskMinUgx, multiplier)));
  const max = formatCompactCurrency(ugxToUsd(scaleUgx(entry.taskMaxUgx, multiplier)));
  return { range: `${min}–${max}`, unit: '/job' };
}

export function GoingRatesNewsSection({
  onOpenFullGuide,
  defaultExpanded = false,
}: GoingRatesNewsSectionProps) {
  const [areaTier, setAreaTier] = useState<RateAreaTier>('standard');
  const [expanded, setExpanded] = useState(defaultExpanded);

  const syncSnapshot = useMemo(() => getRateSyncSnapshot(), []);

  const activeTier = useMemo(
    () => AREA_TIERS.find((t) => t.id === areaTier) ?? AREA_TIERS[1],
    [areaTier]
  );

  const visibleEntries = expanded ? syncSnapshot.rates : syncSnapshot.rates.slice(0, 5);

  return (
    <section
      aria-labelledby="going-rates-wire-title"
      className="animate-fade-up"
    >
      <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-[24px] overflow-hidden folio-shadow">
        {/* Editorial Wire Masthead */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#EFEAE4] dark:border-[#282421] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#B43B1A] dark:text-[#FB923C]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F97316] animate-pulse" />
              <span>Kampala Rate Wire</span>
              <span className="text-[#8E8177] dark:text-[#8E8177] font-normal normal-case tracking-normal">
                · {syncSnapshot.lastUpdatedLabel} · {syncSnapshot.nextUpdateInLabel}
              </span>
            </div>
            <h2
              id="going-rates-wire-title"
              className="font-display text-lg sm:text-xl font-bold text-[#14110F] dark:text-[#FAF7F3] leading-tight mt-0.5"
            >
              Today&apos;s going rates
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Compact Area Multiplier Toggle */}
            <div
              role="tablist"
              aria-label="Suburb pricing tier"
              className="inline-flex items-center p-0.5 rounded-full bg-[#F3EEE8] dark:bg-[#0E0E0F] border border-[#E8E2DC] dark:border-[#2B2825]"
            >
              {(
                [
                  { id: 'outer', label: 'Outer' },
                  { id: 'standard', label: 'Standard' },
                  { id: 'premium', label: 'Prime' },
                ] as const
              ).map((opt) => {
                const active = areaTier === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setAreaTier(opt.id)}
                    className={`h-7 px-2.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#B43B1A] dark:bg-[#F97316] text-white'
                        : 'text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {onOpenFullGuide && (
              <button
                type="button"
                onClick={() => onOpenFullGuide()}
                className="inline-flex items-center gap-1 h-8 px-3 rounded-full text-xs font-semibold text-[#B43B1A] dark:text-[#FB923C] hover:bg-[#FFF1E8] dark:hover:bg-[#2A1B14] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Full guide</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Hairline News Brief Rows */}
        <div className="divide-y divide-[#EFEAE4] dark:divide-[#282421]">
          {visibleEntries.map((entry) => {
            const band = formatPrimaryBand(entry, activeTier.multiplier);
            const scaledTrend = entry.trend6m.map((v) => scaleUgx(v, activeTier.multiplier));
            const isUp = entry.trendPct > 1.2;
            const isDown = entry.trendPct < -0.5;
            const TrendIcon = isUp ? TrendingUp : isDown ? TrendingDown : Minus;

            return (
              <button
                key={entry.category}
                type="button"
                onClick={() => onOpenFullGuide?.(entry.category)}
                className={`w-full px-4 sm:px-6 py-3 sm:py-3.5 text-left flex items-center justify-between gap-3 sm:gap-5 transition-colors ${
                  onOpenFullGuide
                    ? 'hover:bg-[#FAF6F1] dark:hover:bg-[#1E1A18] cursor-pointer'
                    : 'cursor-default'
                }`}
              >
                {/* Left: Thumbnail + News Headline */}
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <img
                    src={getTradeImage(entry.category)}
                    alt={entry.title}
                    className="w-10 h-10 rounded-lg object-cover shrink-0 border border-[#E8E2DC] dark:border-[#2B2825]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-sm font-bold text-[#14110F] dark:text-[#FAF7F3] truncate">
                        {entry.title}
                      </span>
                      <span className="hidden md:inline text-[11px] font-medium text-[#8E8177] dark:text-[#8F847B] shrink-0">
                        · {entry.trendNote}
                      </span>
                    </div>
                    <p className="text-xs text-[#61564E] dark:text-[#A99E95] line-clamp-1 mt-0.5">
                      {entry.headline}
                    </p>
                  </div>
                </div>

                {/* Middle: Current Band */}
                <div className="text-right shrink-0 min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-[#14110F] dark:text-white tabular-nums whitespace-nowrap">
                    {band.range}
                    <span className="text-[11px] font-medium text-[#6B5F57] dark:text-[#A0948B] ml-0.5">
                      {band.unit}
                    </span>
                  </p>
                  <p
                    className={`inline-flex items-center justify-end gap-0.5 text-[11px] font-semibold tabular-nums whitespace-nowrap mt-0.5 ${
                      isUp
                        ? 'text-[#B43B1A] dark:text-[#FB923C]'
                        : isDown
                          ? 'text-[#475569] dark:text-[#94A3B8]'
                          : 'text-[#61564E] dark:text-[#A99E95]'
                    }`}
                  >
                    <TrendIcon className="w-3 h-3" />
                    <span>
                      {entry.trendPct > 0 ? '+' : ''}
                      {entry.trendPct.toFixed(1)}%
                    </span>
                  </p>
                </div>

                {/* Right: Compact 6-Month Sparkline */}
                <div className="hidden sm:flex items-center pl-2 border-l border-[#EFEAE4] dark:border-[#282421] shrink-0">
                  <MiniTrendChart
                    id={entry.category}
                    points={scaledTrend}
                    pct={entry.trendPct}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Wire Footer */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#FAF7F3] dark:bg-[#131110] border-t border-[#EFEAE4] dark:border-[#282421] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B5F57] dark:text-[#A0948B]">
          <span className="truncate">
            {activeTier.label} ({activeTier.examples.split(',').slice(0, 2).join(',')}) · transport extra (~8k–15k UGX)
          </span>
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 font-semibold text-[#14110F] dark:text-[#FAF7F3] hover:text-[#B43B1A] dark:hover:text-[#FB923C] cursor-pointer whitespace-nowrap"
          >
            <span>{expanded ? 'Show fewer' : `All ${syncSnapshot.rates.length} trades`}</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </section>
  );
}
