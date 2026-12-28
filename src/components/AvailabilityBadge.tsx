import { CheckCircle2, XCircle } from 'lucide-react';

interface AvailabilityBadgeProps {
  available: boolean;
  compact?: boolean;
}

export function AvailabilityBadge({ available, compact = false }: AvailabilityBadgeProps) {
  if (available) {
    return (
      <span
        className={`inline-flex items-center gap-1 font-medium text-[#2E6F4E] dark:text-[#7CB890] whitespace-nowrap shrink-0 ${
          compact ? 'text-[11px]' : 'text-xs'
        }`}
      >
        <CheckCircle2 className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} aria-hidden="true" />
        <span>Available</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 font-medium text-[#B92E49] dark:text-[#F87171] whitespace-nowrap shrink-0 ${
        compact ? 'text-[11px]' : 'text-xs'
      }`}
    >
      <XCircle className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} aria-hidden="true" />
      <span>Unavailable</span>
    </span>
  );
}
