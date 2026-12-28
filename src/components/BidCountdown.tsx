import { Clock } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Job } from '../types';

interface BidCountdownProps {
  job: Pick<Job, 'bidEndsAt' | 'bidDurationHours' | 'createdAt' | 'claimMode'>;
  compact?: boolean;
  onStatusChange?: (ended: boolean) => void;
}

export function resolveBidDeadline(
  job: Pick<Job, 'bidEndsAt' | 'bidDurationHours' | 'createdAt'>
): { startsAtMs: number; endsAtMs: number; totalMs: number } {
  const durationHrs = job.bidDurationHours && job.bidDurationHours > 0 ? job.bidDurationHours : 24;
  const totalMs = durationHrs * 60 * 60 * 1000;
  if (job.bidEndsAt) {
    const endsAtMs = job.bidEndsAt.getTime();
    return { startsAtMs: endsAtMs - totalMs, endsAtMs, totalMs };
  }
  const startsAtMs = job.createdAt ? job.createdAt.getTime() : 0;
  if (startsAtMs > 0) {
    return { startsAtMs, endsAtMs: startsAtMs + totalMs, totalMs };
  }
  const fallbackEnd = Date.now() + totalMs;
  return { startsAtMs: fallbackEnd - totalMs, endsAtMs: fallbackEnd, totalMs };
}

function formatRemaining(ms: number): string {
  if (ms <= 0) return 'Auction ended';
  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) {
    return `${days}d ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
  }
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function BidCountdown({ job, compact = false, onStatusChange }: BidCountdownProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  const { endsAtMs, totalMs } = useMemo(
    () => resolveBidDeadline(job),
    [job.bidEndsAt?.getTime(), job.bidDurationHours, job.createdAt?.getTime()]
  );

  useEffect(() => {
    const tick = () => setNowMs(Date.now());
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const remainingMs = Math.max(0, endsAtMs - nowMs);
  const elapsedMs = Math.max(0, Math.min(totalMs, totalMs - remainingMs));
  const pctRemaining = Math.max(0, Math.min(100, (remainingMs / Math.max(1, totalMs)) * 100));
  const pctElapsed = Math.max(0, Math.min(100, (elapsedMs / Math.max(1, totalMs)) * 100));
  const ended = remainingMs <= 0;
  const urgent = !ended && pctRemaining <= 20;
  const warning = !ended && !urgent && pctRemaining <= 45;

  useEffect(() => {
    onStatusChange?.(ended);
  }, [ended, onStatusChange]);

  if (job.claimMode !== 'bid') return null;

  const barColor = ended
    ? 'bg-[#A0948B]'
    : urgent
      ? 'bg-[#DC2626] dark:bg-[#F87171]'
      : warning
        ? 'bg-[#D97706] dark:bg-[#D49B45]'
        : 'bg-[#B43B1A] dark:bg-[#FB923C]';

  const dotColor = ended
    ? 'bg-[#A0948B]'
    : urgent
      ? 'bg-[#DC2626]'
      : warning
        ? 'bg-[#D97706]'
        : 'bg-[#B43B1A]';

  const textColor = ended
    ? 'text-[#6B5F57] dark:text-[#A0948B]'
    : urgent
      ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
      : warning
        ? 'text-[#A86E18] dark:text-[#D49B45]'
        : 'text-[#B43B1A] dark:text-[#FB923C]';

  const endsClock = new Date(endsAtMs).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className={`inline-flex items-center gap-1.5 font-semibold ${textColor}`}>
          <span className="relative flex h-2 w-2 shrink-0">
            {!ended && (
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${dotColor}`}
              />
            )}
            <span className={`relative inline-flex rounded-full h-2 w-2 ${dotColor}`} />
          </span>
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span className="font-mono tabular-nums">{formatRemaining(remainingMs)}</span>
        </span>
        <span className="text-[11px] font-mono text-[#6B5F57] dark:text-[#A0948B] tabular-nums">
          {ended ? 'Closed' : `${pctRemaining.toFixed(pctRemaining < 10 ? 1 : 0)}% left`}
        </span>
      </div>

      {/* Smooth live depleting progress bar */}
      <div
        role="progressbar"
        aria-label="Time remaining for bid"
        aria-valuenow={Math.round(pctRemaining)}
        aria-valuemin={0}
        aria-valuemax={100}
        className={`relative w-full rounded-full bg-[#E9E3E6] dark:bg-white/10 overflow-hidden ${
          compact ? 'h-2' : 'h-2.5'
        }`}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-1000 ease-linear ${barColor}`}
          style={{ width: `${ended ? 0 : Math.max(2, pctRemaining)}%` }}
        />
      </div>

      {!compact && (
        <div className="flex items-center justify-between text-[11px] text-[#6B5F57] dark:text-[#A0948B] tabular-nums">
          <span>{Math.round(pctElapsed)}% elapsed</span>
          <span>Closes at {endsClock}</span>
        </div>
      )}
    </div>
  );
}
