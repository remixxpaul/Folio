import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Percent,
  Smartphone,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  convertFromUsd,
  convertToUsd,
  getActiveCurrencyCode,
  getCurrencyOption,
  ugxToUsd,
} from '../services/currency';
import type { SummaryExportPayload } from '../services/exportSummary';
import {
  calculateCommission,
  formatCompactCurrency,
  formatCurrency,
  getPaymentMethodLabel,
  getTradeMeta,
  PAYMENT_METHODS,
  PLATFORM_COMMISSION_PERCENT,
  type TradeCategory,
  type UserAccountMeta,
  type WorkerEarningsEntry,
} from '../types';
import { ExportSummaryPanel } from './ExportSummaryPanel';

interface FinanceViewProps {
  earnings: WorkerEarningsEntry[];
  accountMeta: UserAccountMeta;
  exportPayload?: SummaryExportPayload;
  onUpdatePayoutMethod: (method: string, last4: string) => void;
  onOpenPayouts?: () => void;
  onExported?: (label: string) => void;
  onBack?: () => void;
}

export function FinanceView({
  earnings,
  accountMeta,
  exportPayload,
  onUpdatePayoutMethod,
  onOpenPayouts,
  onExported,
  onBack,
}: FinanceViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'pending'>('all');
  const activeCurrency = getCurrencyOption(getActiveCurrencyCode());
  const [calcInput, setCalcInput] = useState(() =>
    String(Math.round(convertFromUsd(ugxToUsd(40000), activeCurrency.code)))
  );
  const [editingPayout, setEditingPayout] = useState(false);
  const [methodDraft, setMethodDraft] = useState(accountMeta.payoutMethod);
  const [last4Draft, setLast4Draft] = useState(accountMeta.payoutAccountLast4);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const totals = useMemo(() => {
    let grossAll = 0;
    let commissionAll = 0;
    let netAll = 0;
    let paidNet = 0;
    let pendingNet = 0;

    for (const item of earnings) {
      grossAll += item.grossAmount;
      commissionAll += item.commissionAmount;
      netAll += item.netAmount;
      if (item.status === 'paid') paidNet += item.netAmount;
      else pendingNet += item.netAmount;
    }

    return { grossAll, commissionAll, netAll, paidNet, pendingNet };
  }, [earnings]);

  // Build chronological Earnings Trend series (last 6 entries or grouped weeks)
  const timelineSeries = useMemo(() => {
    const sorted = [...earnings].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    const items = sorted.slice(-6).map((e) => ({
      label: new Date(e.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      title: e.jobTitle,
      gross: e.grossAmount,
      net: e.netAmount,
      fee: e.commissionAmount,
      status: e.status,
    }));
    const maxVal = Math.max(10, ...items.map((i) => i.gross));
    return { items, maxVal };
  }, [earnings]);

  // Build cumulative Net curve points for SVG area chart
  const cumulativePoints = useMemo(() => {
    let running = 0;
    const pts = timelineSeries.items.map((item, i) => {
      running += item.net;
      return { label: item.label, total: Math.round(running * 100) / 100, index: i };
    });
    const maxTotal = Math.max(10, ...pts.map((p) => p.total));
    return { pts, maxTotal };
  }, [timelineSeries]);

  const byTrade = useMemo(() => {
    const map = new Map<TradeCategory, number>();
    for (const e of earnings) {
      map.set(e.category, (map.get(e.category) ?? 0) + e.netAmount);
    }
    const list = [...map.entries()]
      .map(([category, net]) => ({
        category,
        label: getTradeMeta(category).label,
        net,
        sharePct: totals.netAll > 0 ? Math.round((net / totals.netAll) * 100) : 0,
      }))
      .sort((a, b) => b.net - a.net);
    const max = Math.max(1, ...list.map((i) => i.net));
    return { list, max };
  }, [earnings, totals.netAll]);

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return earnings;
    if (statusFilter === 'paid') return earnings.filter((e) => e.status === 'paid');
    return earnings.filter((e) => e.status !== 'paid');
  }, [earnings, statusFilter]);

  const previewUsd = convertToUsd(Number(calcInput) || 0, activeCurrency.code);
  const previewCalc = calculateCommission(previewUsd);

  // SVG Donut math for Net (88%) vs Commission (12%)
  const donutRadius = 56;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const netRatio = totals.grossAll > 0 ? totals.netAll / totals.grossAll : 0.88;
  const netStroke = donutCircumference * netRatio;
  const feeStroke = donutCircumference - netStroke;

  // SVG Cumulative Area Chart coordinates
  const areaW = 520;
  const areaH = 150;
  const padX = 24;
  const padY = 18;
  const plotPoints = cumulativePoints.pts.map((p, i) => {
    const x =
      cumulativePoints.pts.length <= 1
        ? areaW / 2
        : padX + (i / (cumulativePoints.pts.length - 1)) * (areaW - padX * 2);
    const y = areaH - padY - (p.total / cumulativePoints.maxTotal) * (areaH - padY * 2);
    return { ...p, x, y };
  });
  const linePath = plotPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    plotPoints.length > 0
      ? `${linePath} L ${plotPoints[plotPoints.length - 1].x.toFixed(1)} ${areaH - padY} L ${plotPoints[0].x.toFixed(1)} ${areaH - padY} Z`
      : '';

  const handleSavePayout = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = last4Draft.trim() || '0000';
    onUpdatePayoutMethod(methodDraft.trim() || 'Mobile Money', cleaned);
    setEditingPayout(false);
  };

  return (
    <div className="space-y-6">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#B43B1A] dark:text-[#FB923C] mb-1">
            Worker finance &amp; analytics
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#14110F] dark:text-[#FAF7F3]">
            Earnings, charts &amp; payouts
          </h2>
          <p className="text-sm text-[#61564E] dark:text-[#A99E95] mt-0.5">
            Track escrow holds, Folio&apos;s {PLATFORM_COMMISSION_PERCENT}% commission fee, and net take-home pay across payment methods.
          </p>
        </div>

        {onOpenPayouts && (
          <button
            type="button"
            onClick={onOpenPayouts}
            className="h-10 px-4 rounded-xl bg-[#B43B1A] hover:bg-[#993014] dark:bg-[#F97316] dark:hover:bg-[#EA580C] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <ArrowUpRight className="w-4 h-4" />
            <span>Manage payouts</span>
          </button>
        )}
      </div>

      {/* KPI Row — Overflow-proof tabular-nums sizing for wide currencies like UGX */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="ambient-moss-card border border-[#EED9CB] dark:border-[#3D2B22] rounded-2xl p-4 sm:p-5 min-w-0">
          <div className="flex items-center justify-between gap-2 text-xs text-[#61564E] dark:text-[#C5B3A6] mb-1.5">
            <span className="truncate">Net earnings</span>
            <Wallet className="w-4 h-4 text-[#B43B1A] dark:text-[#FB923C] shrink-0" />
          </div>
          <p className="text-base sm:text-lg xl:text-xl font-bold text-[#14110F] dark:text-white tabular-nums leading-tight break-words">
            {formatCurrency(totals.netAll)}
          </p>
          <p className="text-[11px] text-[#B43B1A] dark:text-[#FB923C] mt-1 tabular-nums leading-snug break-words">
            {formatCurrency(totals.paidNet)} released
          </p>
        </div>

        <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-4 sm:p-5 min-w-0">
          <div className="flex items-center justify-between gap-2 text-xs text-[#6B5F57] dark:text-[#A0948B] mb-1.5">
            <span className="truncate">Gross job value</span>
            <TrendingUp className="w-4 h-4 text-[#B43B1A] dark:text-[#FB923C] shrink-0" />
          </div>
          <p className="text-base sm:text-lg xl:text-xl font-bold text-[#14110F] dark:text-white tabular-nums leading-tight break-words">
            {formatCurrency(totals.grossAll)}
          </p>
          <p className="text-[11px] text-[#6B5F57] dark:text-[#A0948B] mt-1">
            {earnings.length} recorded {earnings.length === 1 ? 'job' : 'jobs'}
          </p>
        </div>

        <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-4 sm:p-5 min-w-0">
          <div className="flex items-center justify-between gap-2 text-xs text-[#6B5F57] dark:text-[#A0948B] mb-1.5">
            <span className="truncate">Commission ({PLATFORM_COMMISSION_PERCENT}%)</span>
            <Percent className="w-4 h-4 text-[#14110F] dark:text-[#E5DAD0] shrink-0" />
          </div>
          <p className="text-base sm:text-lg xl:text-xl font-bold text-[#14110F] dark:text-[#E5DAD0] tabular-nums leading-tight break-words">
            -{formatCurrency(totals.commissionAll)}
          </p>
          <p className="text-[11px] text-[#6B5F57] dark:text-[#A0948B] mt-1">
            Flat service fee
          </p>
        </div>

        <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-4 sm:p-5 min-w-0">
          <div className="flex items-center justify-between gap-2 text-xs text-[#6B5F57] dark:text-[#A0948B] mb-1.5">
            <span className="truncate">Held in escrow</span>
            <Clock className="w-4 h-4 text-[#D97706] dark:text-[#FBBF24] shrink-0" />
          </div>
          <p className="text-base sm:text-lg xl:text-xl font-bold text-[#B45309] dark:text-[#FBBF24] tabular-nums leading-tight break-words">
            {formatCurrency(totals.pendingNet)}
          </p>
          <p className="text-[11px] text-[#6B5F57] dark:text-[#A0948B] mt-1">
            Releases on dual confirm
          </p>
        </div>
      </div>

      {/* Charts Row: Grouped Bar Chart + Income Split Donut */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* Interactive Grouped Bar Chart: Net vs Commission per Job */}
        <div className="lg:col-span-8 bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-5 sm:p-6 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-[#14110F] dark:text-white">
                Job revenue &amp; commission chart
              </h3>
              <p className="text-xs text-[#6B5F57] dark:text-[#A0948B]">
                Tap or hover a bar to inspect gross, net payout, and {PLATFORM_COMMISSION_PERCENT}% commission
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-[#61564E] dark:text-[#A99E95]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#F97316]" />
                Net keep
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#2B2523] dark:bg-[#5E524B]" />
                Fee ({PLATFORM_COMMISSION_PERCENT}%)
              </span>
            </div>
          </div>

          {timelineSeries.items.length === 0 ? (
            <p className="text-sm text-[#6B5F57] dark:text-[#A0948B] py-12 text-center">
              Complete jobs to populate your earnings chart.
            </p>
          ) : (
            <div className="space-y-3">
              <div className="h-48 flex items-end justify-around gap-2 sm:gap-3 pt-6 px-1 sm:px-2 border-b border-[#EFEAE4] dark:border-[#282421]">
                {timelineSeries.items.map((item, idx) => {
                  const netPct = Math.max(8, Math.round((item.net / timelineSeries.maxVal) * 100));
                  const feePct = Math.max(3, Math.round((item.fee / timelineSeries.maxVal) * 100));
                  const isActive = hoveredIdx === idx;
                  return (
                    <button
                      key={`${item.label}-${idx}`}
                      type="button"
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      onFocus={() => setHoveredIdx(idx)}
                      onClick={() => setHoveredIdx(idx)}
                      className="flex-1 min-w-0 max-w-[78px] h-full flex flex-col justify-end items-center gap-1 group cursor-pointer focus:outline-none"
                    >
                      <span
                        className={`text-[10px] font-semibold tabular-nums whitespace-nowrap transition-opacity ${
                          isActive
                            ? 'text-[#14110F] dark:text-white opacity-100'
                            : 'text-[#6B5F57] dark:text-[#A0948B] opacity-85'
                        }`}
                      >
                        {formatCompactCurrency(item.gross)}
                      </span>
                      <div className="w-full max-w-[38px] flex-1 flex flex-col justify-end">
                        <div
                          className={`w-full rounded-t-md bg-[#2B2523] dark:bg-[#5E524B] transition-all duration-300 ${
                            isActive ? 'brightness-110' : 'opacity-90'
                          }`}
                          style={{ height: `${feePct}%` }}
                        />
                        <div
                          className={`w-full bg-[#B43B1A] dark:bg-[#F97316] transition-all duration-300 ${
                            isActive ? 'brightness-110' : 'opacity-90'
                          }`}
                          style={{ height: `${netPct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-around gap-2 sm:gap-3 px-1 sm:px-2">
                {timelineSeries.items.map((item, idx) => (
                  <span
                    key={`lbl-${item.label}-${idx}`}
                    className="flex-1 min-w-0 max-w-[78px] text-center text-[10px] sm:text-[11px] text-[#6B5F57] dark:text-[#A0948B] truncate"
                  >
                    {item.label}
                  </span>
                ))}
              </div>

              {hoveredIdx !== null && timelineSeries.items[hoveredIdx] && (
                <div className="p-3 rounded-xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E8E2DC] dark:border-[#2B2825] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#14110F] dark:text-white truncate">
                    {timelineSeries.items[hoveredIdx].title}
                  </span>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
                    <span className="text-[#61564E] dark:text-[#A99E95]">
                      Gross {formatCurrency(timelineSeries.items[hoveredIdx].gross)}
                    </span>
                    <span className="text-[#14110F] dark:text-[#E5DAD0]">
                      -{formatCurrency(timelineSeries.items[hoveredIdx].fee)}
                    </span>
                    <span className="text-[#B43B1A] dark:text-[#FB923C] font-semibold">
                      Net {formatCurrency(timelineSeries.items[hoveredIdx].net)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Income Split Donut Chart (88% Net vs 12% Commission) */}
        <div className="lg:col-span-4 bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-5 sm:p-6 flex flex-col items-center justify-between gap-4 min-w-0">
          <div className="w-full text-left">
            <h3 className="text-base font-semibold text-[#14110F] dark:text-white">
              Earnings split
            </h3>
            <p className="text-xs text-[#6B5F57] dark:text-[#A0948B]">
              Keep {100 - PLATFORM_COMMISSION_PERCENT}% of every completed job
            </p>
          </div>

          <div className="relative w-40 h-40 flex items-center justify-center">
            <svg className="w-40 h-40 -rotate-90" viewBox="0 0 140 140" aria-label="Earnings split donut chart">
              <circle
                cx="70"
                cy="70"
                r={donutRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="16"
                className="text-[#EFEAE4] dark:text-white/10"
              />
              <circle
                cx="70"
                cy="70"
                r={donutRadius}
                fill="none"
                stroke="#F97316"
                strokeWidth="16"
                strokeDasharray={`${netStroke} ${donutCircumference}`}
                strokeLinecap="round"
              />
              <circle
                cx="70"
                cy="70"
                r={donutRadius}
                fill="none"
                stroke="#2B2523"
                strokeWidth="16"
                strokeDasharray={`${feeStroke} ${donutCircumference}`}
                strokeDashoffset={-netStroke}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xl font-bold text-[#14110F] dark:text-white tabular-nums">
                {Math.round(netRatio * 100)}%
              </span>
              <span className="text-[11px] text-[#6B5F57] dark:text-[#A0948B]">You keep</span>
            </div>
          </div>

          <div className="w-full space-y-2 text-xs pt-2 border-t border-[#EFEAE4] dark:border-[#282421]">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[#61564E] dark:text-[#A99E95] shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F97316]" />
                Net take-home
              </span>
              <span className="font-semibold text-[#14110F] dark:text-white tabular-nums text-right break-words">
                {formatCurrency(totals.netAll)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[#61564E] dark:text-[#A99E95] shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-[#2B2523] dark:bg-[#5E524B]" />
                Commission ({PLATFORM_COMMISSION_PERCENT}%)
              </span>
              <span className="font-semibold text-[#14110F] dark:text-[#E5DAD0] tabular-nums text-right break-words">
                {formatCurrency(totals.commissionAll)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Cumulative Net Growth Area Chart + Trade Breakdown */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-5 sm:p-6 space-y-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#14110F] dark:text-white">
                Cumulative net growth
              </h3>
              <p className="text-xs text-[#6B5F57] dark:text-[#A0948B]">
                Running net earnings total over recent jobs
              </p>
            </div>
            <span className="text-sm font-bold text-[#B43B1A] dark:text-[#FB923C] tabular-nums whitespace-nowrap">
              {formatCurrency(totals.netAll)}
            </span>
          </div>

          {plotPoints.length > 0 ? (
            <svg viewBox={`0 0 ${areaW} ${areaH}`} className="w-full h-40 overflow-visible" aria-label="Cumulative net earnings area chart">
              <defs>
                <linearGradient id="folioNetGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F97316" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#F97316" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {[0.25, 0.5, 0.75, 1].map((g) => (
                <line
                  key={g}
                  x1={padX}
                  x2={areaW - padX}
                  y1={padY + (1 - g) * (areaH - padY * 2)}
                  y2={padY + (1 - g) * (areaH - padY * 2)}
                  stroke="currentColor"
                  strokeDasharray="4 4"
                  className="text-[#E8E2DC] dark:text-white/10"
                />
              ))}
              <path d={areaPath} fill="url(#folioNetGrad)" />
              <path d={linePath} fill="none" stroke="#F97316" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              {plotPoints.map((p) => (
                <g key={`${p.label}-${p.index}`}>
                  <circle cx={p.x} cy={p.y} r="4.5" fill="#B43B1A" stroke="#fff" strokeWidth="2" />
                  <text
                    x={p.x}
                    y={areaH - 2}
                    textAnchor="middle"
                    className="fill-[#6B5F57] dark:fill-[#A0948B] text-[10px]"
                  >
                    {p.label}
                  </text>
                </g>
              ))}
            </svg>
          ) : (
            <p className="text-sm text-[#6B5F57] dark:text-[#A0948B] py-8 text-center">
              No cumulative trend yet.
            </p>
          )}
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-5 sm:p-6 space-y-4 min-w-0">
          <h3 className="text-base font-semibold text-[#14110F] dark:text-white">
            Earnings by category
          </h3>
          {byTrade.list.length > 0 ? (
            <div className="space-y-3.5">
              {byTrade.list.map((row) => (
                <div key={row.category} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#14110F] dark:text-white truncate">
                      {row.label}{' '}
                      <span className="text-[#6B5F57] dark:text-[#A0948B] tabular-nums">
                        ({row.sharePct}%)
                      </span>
                    </span>
                    <span className="font-semibold text-[#B43B1A] dark:text-[#FB923C] tabular-nums shrink-0">
                      {formatCurrency(row.net)}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#EFEAE4] dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#F97316]"
                      style={{ width: `${Math.max(8, Math.round((row.net / byTrade.max) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#61564E] dark:text-[#A99E95]">
              Complete your first job to see your category breakdown.
            </p>
          )}
        </div>
      </div>

      {/* Payout Account Options + Take-Home Estimator */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-5 space-y-3 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {accountMeta.payoutMethod.toLowerCase().includes('mobile') ? (
                <Smartphone className="w-4 h-4 text-[#B43B1A] dark:text-[#FB923C]" />
              ) : accountMeta.payoutMethod.toLowerCase().includes('card') ? (
                <CreditCard className="w-4 h-4 text-[#B43B1A] dark:text-[#FB923C]" />
              ) : (
                <Building2 className="w-4 h-4 text-[#B43B1A] dark:text-[#FB923C]" />
              )}
              <h3 className="text-sm font-semibold text-[#14110F] dark:text-white">
                Payout method
              </h3>
            </div>
            {!editingPayout && (
              <button
                type="button"
                onClick={() => setEditingPayout(true)}
                className="text-xs font-semibold text-[#B43B1A] dark:text-[#FB923C] hover:underline cursor-pointer"
              >
                Change method
              </button>
            )}
          </div>

          {editingPayout ? (
            <form onSubmit={handleSavePayout} className="space-y-3">
              <div className="grid sm:grid-cols-2 gap-2">
                {PAYMENT_METHODS.map((pm) => {
                  const active = methodDraft === pm.label;
                  return (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setMethodDraft(pm.label)}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FFF1E8] dark:bg-[#2A1B14] border-[#B43B1A] dark:border-[#F97316] text-[#14110F] dark:text-white'
                          : 'bg-[#F6F5F2] dark:bg-[#0E0E0F] border-[#E5DDD5] dark:border-[#2B2825] text-[#14110F] dark:text-[#E5DAD0]'
                      }`}
                    >
                      <p className="text-xs font-semibold">{pm.label}</p>
                      <p className="text-[10px] text-[#6B5F57] dark:text-[#A0948B]">{pm.shortDesc}</p>
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                value={last4Draft}
                onChange={(e) => setLast4Draft(e.target.value)}
                placeholder="MTN MoMo / Airtel Money number or account ending"
                className="w-full h-10 px-3 text-sm bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold bg-[#B43B1A] dark:bg-[#F97316] text-white rounded-xl cursor-pointer"
                >
                  Save payout method
                </button>
                <button
                  type="button"
                  onClick={() => setEditingPayout(false)}
                  className="px-3 py-1.5 text-xs text-[#61564E] dark:text-[#A99E95] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-[#14110F] dark:text-white">
                  {accountMeta.payoutMethod}
                </p>
                <p className="text-xs text-[#6B5F57] dark:text-[#A0948B] tabular-nums">
                  Destination: •••• {accountMeta.payoutAccountLast4}
                </p>
              </div>
              <span className="text-[11px] font-medium text-[#B43B1A] dark:text-[#FB923C]">
                MTN MoMo, Airtel Money, Card &amp; Bank
              </span>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-5 space-y-3 min-w-0">
          <h3 className="text-sm font-semibold text-[#14110F] dark:text-white">
            Take-home estimator
          </h3>
          <label className="block">
            <span className="text-xs text-[#6B5F57] dark:text-[#A0948B] tabular-nums">
              Job or bid amount ({activeCurrency.code})
            </span>
            <input
              type="number"
              min={0}
              max={100000000}
              step={activeCurrency.decimals === 0 ? '500' : '1'}
              value={calcInput}
              onChange={(e) => setCalcInput(e.target.value)}
              className="mt-1 w-full h-10 px-3 text-sm tabular-nums bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
            />
          </label>
          <div className="space-y-1.5 text-xs pt-2 border-t border-[#EFEAE4] dark:border-[#282421]">
            <div className="flex justify-between gap-2">
              <span className="text-[#61564E] dark:text-[#A99E95]">
                App commission ({PLATFORM_COMMISSION_PERCENT}%)
              </span>
              <span className="text-[#14110F] dark:text-[#E5DAD0] tabular-nums text-right">
                -{formatCurrency(previewCalc.commission)}
              </span>
            </div>
            <div className="flex justify-between gap-2 font-semibold text-sm pt-1">
              <span className="text-[#14110F] dark:text-white">You keep</span>
              <span className="text-[#B43B1A] dark:text-[#FB923C] tabular-nums text-right">
                {formatCurrency(previewCalc.net)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Export Finance & Task History Summary */}
      {exportPayload && (
        <ExportSummaryPanel payload={exportPayload} compact onExported={onExported} />
      )}

      {/* Transaction Ledger */}
      <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[#EFEAE4] dark:border-[#282421] flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-[#14110F] dark:text-white">
            Earnings ledger ({filtered.length})
          </h3>
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EFEAE4] dark:bg-[#0E0E0F]">
            {([
              { id: 'all', label: 'All' },
              { id: 'paid', label: 'Paid' },
              { id: 'pending', label: 'Pending / Escrow' },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setStatusFilter(t.id)}
                className={`px-3 py-1 text-xs font-medium rounded-lg cursor-pointer ${
                  statusFilter === t.id
                    ? 'bg-white dark:bg-[#2B2523] text-[#14110F] dark:text-white shadow-xs'
                    : 'text-[#61564E] dark:text-[#A99E95]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#61564E] dark:text-[#A99E95]">
            No transactions match this filter yet.
          </div>
        ) : (
          <div className="divide-y divide-[#EFEAE4] dark:divide-[#282421]">
            {filtered.map((entry) => (
              <div
                key={entry.id}
                className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#14110F] dark:text-white break-words">
                    {entry.jobTitle}
                  </p>
                  <p className="text-xs text-[#6B5F57] dark:text-[#A0948B] mt-0.5 break-words">
                    {entry.clientName} · {getTradeMeta(entry.category).label}
                    {entry.paymentMethod ? ` · ${getPaymentMethodLabel(entry.paymentMethod)}` : ''} ·{' '}
                    {new Date(entry.date).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                    {entry.isDemo ? ' · Sample' : ''}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <div className="text-left sm:text-right text-xs">
                    <p className="text-[#61564E] dark:text-[#A99E95] tabular-nums whitespace-nowrap">
                      Gross {formatCurrency(entry.grossAmount)}
                    </p>
                    <p className="text-[#6B5F57] dark:text-[#C5B3A6] tabular-nums whitespace-nowrap">
                      Fee -{formatCurrency(entry.commissionAmount)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[15px] sm:text-base font-bold text-[#B43B1A] dark:text-[#FB923C] tabular-nums whitespace-nowrap">
                      {formatCurrency(entry.netAmount)}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                        entry.status === 'paid'
                          ? 'text-[#15803D] dark:text-[#4ADE80]'
                          : 'text-[#B45309] dark:text-[#FBBF24]'
                      }`}
                    >
                      {entry.status === 'paid' ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      {entry.status === 'paid'
                        ? 'Paid'
                        : entry.status === 'escrow'
                          ? 'Escrow held'
                          : 'Pending'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
