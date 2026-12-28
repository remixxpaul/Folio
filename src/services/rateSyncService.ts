import { UGANDA_RATE_GUIDE, type UgandaTradeRateGuide } from '../data/ugandaRates';
import type { TradeCategory } from '../types';

export const RATE_REFRESH_INTERVAL_DAYS = 3;
const INTERVAL_MS = RATE_REFRESH_INTERVAL_DAYS * 24 * 60 * 60 * 1000;
const STORAGE_KEY = 'folio-rate-sync-v1';

export interface CommunityRateSubmission {
  id: string;
  category: TradeCategory;
  areaLabel: string;
  amountUgx: number;
  note: string;
  submittedAt: string;
}

interface StoredRateSyncState {
  lastManualRefreshAt: string | null;
  lastCycleSeen: number;
  submissions: CommunityRateSubmission[];
}

export interface SyncedTradeRate extends UgandaTradeRateGuide {
  /** Change in UGX relative to the previous 3-day market cycle */
  cycleDeltaUgx: number;
  /** Number of community reports factored into this category */
  reportCount: number;
}

export interface RateSyncSnapshot {
  cycleNumber: number;
  lastUpdatedAt: string;
  lastUpdatedLabel: string;
  nextUpdateAt: string;
  nextUpdateInLabel: string;
  daysUntilNext: number;
  changedCategories: number;
  rates: SyncedTradeRate[];
  submissions: CommunityRateSubmission[];
}

function loadSyncState(): StoredRateSyncState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { lastManualRefreshAt: null, lastCycleSeen: 0, submissions: [] };
    }
    const parsed = JSON.parse(raw) as Partial<StoredRateSyncState>;
    return {
      lastManualRefreshAt: parsed.lastManualRefreshAt ?? null,
      lastCycleSeen: typeof parsed.lastCycleSeen === 'number' ? parsed.lastCycleSeen : 0,
      submissions: Array.isArray(parsed.submissions) ? parsed.submissions : [],
    };
  } catch {
    return { lastManualRefreshAt: null, lastCycleSeen: 0, submissions: [] };
  }
}

function saveSyncState(state: StoredRateSyncState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

/** Deterministic small market fluctuation per trade for each 3-day cycle */
function hashCycleShift(category: string, cycle: number): number {
  let h = 2166136261;
  const seed = `${category}:cycle:${cycle}`;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const normalized = ((h >>> 0) % 1000) / 1000; // 0..1
  // Gentle shift between -2,000 and +2,500 UGX in 500 UGX steps
  return Math.round(((normalized - 0.45) * 4500) / 500) * 500;
}

function clampTaskUgx(value: number, floor: number, ceil: number): number {
  return Math.max(floor, Math.min(ceil, Math.round(value / 500) * 500));
}

function formatRelativeDay(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const hours = Math.floor(diffMs / (60 * 60 * 1000));
  if (hours < 1) return 'Updated just now';
  if (hours < 24) return `Updated ${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `Updated ${days}d ago`;
}

function formatNextCountdown(nextMs: number): { label: string; daysLeft: number } {
  const remainingMs = Math.max(0, nextMs - Date.now());
  const hoursLeft = Math.ceil(remainingMs / (60 * 60 * 1000));
  const daysLeft = Math.max(1, Math.ceil(remainingMs / (24 * 60 * 60 * 1000)));
  if (hoursLeft <= 24) {
    return { label: `Next update in ${hoursLeft}h`, daysLeft: 1 };
  }
  return { label: `Next update in ${daysLeft}d`, daysLeft };
}

export function getRateSyncSnapshot(nowMs: number = Date.now()): RateSyncSnapshot {
  const cycleNumber = Math.floor(nowMs / INTERVAL_MS);
  const cycleStartMs = cycleNumber * INTERVAL_MS;
  const nextCycleMs = (cycleNumber + 1) * INTERVAL_MS;

  const state = loadSyncState();
  if (state.lastCycleSeen !== cycleNumber) {
    state.lastCycleSeen = cycleNumber;
    saveSyncState(state);
  }

  const lastUpdatedAt =
    state.lastManualRefreshAt &&
    new Date(state.lastManualRefreshAt).getTime() >= cycleStartMs
      ? state.lastManualRefreshAt
      : new Date(cycleStartMs).toISOString();

  let changedCategories = 0;

  const rates: SyncedTradeRate[] = UGANDA_RATE_GUIDE.map((entry) => {
    const rawShift = hashCycleShift(entry.category, cycleNumber);
    const prevShift = hashCycleShift(entry.category, cycleNumber - 1);

    // Factor in recent community rate reports for this category (gentle blend)
    const catReports = state.submissions.filter((s) => s.category === entry.category);
    const communityAvg =
      catReports.length > 0
        ? catReports.reduce((sum, s) => sum + s.amountUgx, 0) / catReports.length
        : null;
    const baseMid = (entry.taskMinUgx + entry.taskMaxUgx) / 2;
    const reportNudge =
      communityAvg !== null
        ? Math.round(((communityAvg - baseMid) * 0.25) / 500) * 500
        : 0;

    const totalShift = Math.max(-4000, Math.min(5000, rawShift + reportNudge));
    const taskMinUgx = clampTaskUgx(entry.taskMinUgx + totalShift, 12000, 45000);
    const taskMaxUgx = clampTaskUgx(
      Math.max(taskMinUgx + 8000, entry.taskMaxUgx + totalShift),
      22000,
      55000
    );

    const dailyMinUgx =
      entry.dailyMinUgx !== undefined
        ? clampTaskUgx(entry.dailyMinUgx + totalShift, 12000, 48000)
        : undefined;
    const dailyMaxUgx =
      entry.dailyMaxUgx !== undefined
        ? clampTaskUgx(Math.max((dailyMinUgx ?? 15000) + 8000, entry.dailyMaxUgx + totalShift), 22000, 55000)
        : undefined;

    const sessionMinUgx =
      entry.sessionMinUgx !== undefined
        ? clampTaskUgx(entry.sessionMinUgx + totalShift, 12000, 40000)
        : undefined;
    const sessionMaxUgx =
      entry.sessionMaxUgx !== undefined
        ? clampTaskUgx(Math.max((sessionMinUgx ?? 15000) + 8000, entry.sessionMaxUgx + totalShift), 22000, 48000)
        : undefined;

    const cycleDeltaUgx = rawShift - prevShift + reportNudge;
    if (Math.abs(cycleDeltaUgx) >= 500) changedCategories += 1;

    const trendShiftPct =
      Math.round((cycleDeltaUgx / Math.max(15000, baseMid)) * 1000) / 10;
    const trendPct = Math.round((entry.trendPct + trendShiftPct * 0.4) * 10) / 10;
    const latestPoint = Math.round((taskMinUgx + taskMaxUgx) / 2);
    const trend6m = [...entry.trend6m.slice(0, 5), latestPoint];

    return {
      ...entry,
      taskMinUgx,
      taskMaxUgx,
      dailyMinUgx,
      dailyMaxUgx,
      sessionMinUgx,
      sessionMaxUgx,
      trendPct,
      trend6m,
      cycleDeltaUgx,
      reportCount: catReports.length,
    };
  });

  const nextInfo = formatNextCountdown(nextCycleMs);

  return {
    cycleNumber,
    lastUpdatedAt,
    lastUpdatedLabel: formatRelativeDay(lastUpdatedAt),
    nextUpdateAt: new Date(nextCycleMs).toISOString(),
    nextUpdateInLabel: nextInfo.label,
    daysUntilNext: nextInfo.daysLeft,
    changedCategories,
    rates,
    submissions: state.submissions,
  };
}

export function refreshGoingRatesNow(): RateSyncSnapshot {
  const state = loadSyncState();
  state.lastManualRefreshAt = new Date().toISOString();
  state.lastCycleSeen = Math.floor(Date.now() / INTERVAL_MS);
  saveSyncState(state);
  return getRateSyncSnapshot();
}

export function submitCommunityRateObservation(input: {
  category: TradeCategory;
  areaLabel: string;
  amountUgx: number;
  note: string;
}): { ok: boolean; error?: string; snapshot?: RateSyncSnapshot } {
  const amount = Math.round(input.amountUgx);
  if (!Number.isFinite(amount) || amount < 5000 || amount > 500000) {
    return { ok: false, error: 'Enter a realistic Uganda rate between USh 5,000 and USh 500,000.' };
  }
  const area = input.areaLabel.trim();
  if (area.length < 3) {
    return { ok: false, error: 'Enter the Kampala area or district (e.g. Ntinda, Bukoto).' };
  }

  const state = loadSyncState();
  const entry: CommunityRateSubmission = {
    id: `rate-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    category: input.category,
    areaLabel: area,
    amountUgx: amount,
    note: input.note.trim().slice(0, 140),
    submittedAt: new Date().toISOString(),
  };
  state.submissions = [entry, ...state.submissions].slice(0, 40);
  state.lastManualRefreshAt = new Date().toISOString();
  saveSyncState(state);
  return { ok: true, snapshot: getRateSyncSnapshot() };
}
