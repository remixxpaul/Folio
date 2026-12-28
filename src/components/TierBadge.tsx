import { Award, Crown, Shield, Sparkles, Sprout, Star } from 'lucide-react';
import { getTierMeta, type GuildRank } from '../types';

interface TierBadgeProps {
  rank: GuildRank;
  compact?: boolean;
}

export function TierBadge({ rank, compact = false }: TierBadgeProps) {
  const meta = getTierMeta(rank);

  const Icon =
    rank === 'S'
      ? Crown
      : rank === 'A'
        ? Sparkles
        : rank === 'B'
          ? Award
          : rank === 'C'
            ? Shield
            : rank === 'D'
              ? Star
              : Sprout;

  return (
    <span
      className={`inline-flex items-center gap-1 font-medium whitespace-nowrap shrink-0 rounded-full ${
        compact ? 'text-[11px] px-2 py-0.5' : 'text-xs px-2.5 py-1'
      } ${meta.bgClass} ${meta.colorClass}`}
      title={`${meta.label} tier — ${meta.scope}`}
    >
      <Icon className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
      <span>{meta.label}</span>
    </span>
  );
}
