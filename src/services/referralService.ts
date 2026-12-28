import { ugxToUsd } from './currency';
import { REFERRAL_BONUS_RATE, REFERRAL_MAX_JOBS, type TradeCategory } from '../types';

export interface ReferralJobReward {
  id: string;
  jobTitle: string;
  grossAmount: number;
  bonusAmount: number;
  completedAt: string; // ISO string
}

export interface ReferralRecord {
  id: string;
  friendName: string;
  friendTrade: TradeCategory;
  joinedAt: string; // ISO string
  jobsCompleted: number; // 0..REFERRAL_MAX_JOBS
  bonusEarned: number;
  rewards: ReferralJobReward[];
  isDemo?: boolean;
}

export interface ReferralState {
  myCode: string;
  appliedCode: string | null;
  appliedAt: string | null;
  referrals: ReferralRecord[];
}

interface UsedReferralEntry {
  code: string;
  uid: string;
  email: string;
  deviceToken: string;
  usedAt: string;
}

const PENDING_REF_KEY = 'folio-pending-ref-code';
const USED_REFERRALS_KEY = 'folio-used-referrals-v1';
const DEVICE_TOKEN_KEY = 'folio-device-token-v1';

function stateKey(uid: string): string {
  return `folio-referrals-ug-v3-${uid}`;
}

function getDeviceToken(): string {
  if (typeof window === 'undefined') return 'server';
  try {
    let token = localStorage.getItem(DEVICE_TOKEN_KEY);
    if (!token) {
      token = `dev-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
      localStorage.setItem(DEVICE_TOKEN_KEY, token);
    }
    return token;
  } catch {
    return 'unknown';
  }
}

function loadUsedReferrals(): UsedReferralEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(USED_REFERRALS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveUsedReferrals(entries: UsedReferralEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(USED_REFERRALS_KEY, JSON.stringify(entries));
  } catch {
    // ignore storage errors
  }
}

function hashCode(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h).toString(36).toUpperCase().slice(0, 4).padEnd(4, 'X');
}

export function generateReferralCode(uid: string, displayName?: string | null): string {
  const cleanName = (displayName || 'PRO')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 4)
    .padEnd(3, 'X');
  return `FOLIO-${cleanName}${hashCode(uid)}`;
}

export function buildReferralShareUrl(code: string): string {
  if (typeof window === 'undefined') return `https://folio.app/?ref=${encodeURIComponent(code)}`;
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('ref', code);
  return url.toString();
}

export function readUrlReferralCode(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('ref');
    if (raw && raw.trim().length >= 4) {
      const normalized = raw.trim().toUpperCase().slice(0, 20);
      localStorage.setItem(PENDING_REF_KEY, normalized);
      return normalized;
    }
    const stored = localStorage.getItem(PENDING_REF_KEY);
    return stored ? stored.trim().toUpperCase() : null;
  } catch {
    return null;
  }
}

export function clearPendingReferralCode(): void {
  try {
    localStorage.removeItem(PENDING_REF_KEY);
  } catch {
    // ignore storage errors
  }
}

export function calculateReferralBonus(grossAmount: number): number {
  if (!Number.isFinite(grossAmount) || grossAmount <= 0) return 0;
  return Math.round(grossAmount * REFERRAL_BONUS_RATE * 100) / 100;
}

export function applyReferralCode(
  uid: string,
  email: string | null | undefined,
  state: ReferralState,
  rawCode: string
): { ok: boolean; error?: string; nextState: ReferralState } {
  const code = rawCode.trim().toUpperCase();
  if (code.length < 4) {
    return { ok: false, error: 'Enter a valid invite code.', nextState: state };
  }
  if (code === state.myCode.toUpperCase()) {
    return { ok: false, error: 'You cannot use your own referral code.', nextState: state };
  }
  if (state.appliedCode) {
    return {
      ok: false,
      error: `This account has already claimed referral code ${state.appliedCode}.`,
      nextState: state,
    };
  }

  const normalizedEmail = (email || '').trim().toLowerCase();
  const deviceToken = getDeviceToken();
  const registry = loadUsedReferrals();

  const alreadyClaimedByUid = registry.some((r) => r.uid === uid);
  if (alreadyClaimedByUid) {
    return {
      ok: false,
      error: 'Each account can only claim a referral link once.',
      nextState: state,
    };
  }
  if (normalizedEmail && registry.some((r) => r.email && r.email === normalizedEmail)) {
    return {
      ok: false,
      error: 'This email address has already used a referral code.',
      nextState: state,
    };
  }
  if (registry.some((r) => r.code === code && r.deviceToken === deviceToken)) {
    return {
      ok: false,
      error: 'This referral link has already been used on this device.',
      nextState: state,
    };
  }

  const nowIso = new Date().toISOString();
  const nextState: ReferralState = {
    ...state,
    appliedCode: code,
    appliedAt: nowIso,
  };
  saveReferralState(uid, nextState);
  saveUsedReferrals([
    ...registry,
    { code, uid, email: normalizedEmail, deviceToken, usedAt: nowIso },
  ]);
  clearPendingReferralCode();
  return { ok: true, nextState };
}

function makeSeedReferrals(): ReferralRecord[] {
  const daysAgo = (d: number) => new Date(Date.now() - d * 24 * 60 * 60 * 1000).toISOString();
  const r1Job1 = ugxToUsd(45000);
  const r1Job2 = ugxToUsd(35000);
  const r2Job1 = ugxToUsd(25000);

  return [
    {
      id: 'seed-ref-1',
      friendName: 'Okello Daniel',
      friendTrade: 'painter',
      joinedAt: daysAgo(18),
      jobsCompleted: 2,
      bonusEarned: calculateReferralBonus(r1Job1) + calculateReferralBonus(r1Job2),
      rewards: [
        {
          id: 'seed-rew-1',
          jobTitle: 'Bedroom accent wall repaint',
          grossAmount: r1Job1,
          bonusAmount: calculateReferralBonus(r1Job1),
          completedAt: daysAgo(12),
        },
        {
          id: 'seed-rew-2',
          jobTitle: 'Door frame touch-up in Ntinda',
          grossAmount: r1Job2,
          bonusAmount: calculateReferralBonus(r1Job2),
          completedAt: daysAgo(5),
        },
      ],
      isDemo: true,
    },
    {
      id: 'seed-ref-2',
      friendName: 'Namugga Grace',
      friendTrade: 'cleaner',
      joinedAt: daysAgo(9),
      jobsCompleted: 1,
      bonusEarned: calculateReferralBonus(r2Job1),
      rewards: [
        {
          id: 'seed-rew-3',
          jobTitle: '1BR flat clean in Bukoto',
          grossAmount: r2Job1,
          bonusAmount: calculateReferralBonus(r2Job1),
          completedAt: daysAgo(3),
        },
      ],
      isDemo: true,
    },
    {
      id: 'seed-ref-3',
      friendName: 'Kato Samuel',
      friendTrade: 'electrician',
      joinedAt: daysAgo(2),
      jobsCompleted: 0,
      bonusEarned: 0,
      rewards: [],
      isDemo: true,
    },
  ];
}

export function loadReferralState(uid: string, displayName?: string | null): ReferralState {
  const defaultCode = generateReferralCode(uid, displayName);
  try {
    const raw = localStorage.getItem(stateKey(uid));
    if (!raw) {
      const initial: ReferralState = {
        myCode: defaultCode,
        appliedCode: null,
        appliedAt: null,
        referrals: makeSeedReferrals(),
      };
      saveReferralState(uid, initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<ReferralState>;
    return {
      myCode: typeof parsed.myCode === 'string' && parsed.myCode.trim() ? parsed.myCode : defaultCode,
      appliedCode: typeof parsed.appliedCode === 'string' ? parsed.appliedCode : null,
      appliedAt: typeof parsed.appliedAt === 'string' ? parsed.appliedAt : null,
      referrals: Array.isArray(parsed.referrals) ? parsed.referrals : [],
    };
  } catch {
    return {
      myCode: defaultCode,
      appliedCode: null,
      appliedAt: null,
      referrals: makeSeedReferrals(),
    };
  }
}

export function saveReferralState(uid: string, state: ReferralState): void {
  try {
    localStorage.setItem(stateKey(uid), JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

const SAMPLE_DEMO_JOB_TITLES: Record<TradeCategory, string[]> = {
  electrician: ['Socket & switch replacement', 'Security bulb fixture install'],
  plumber: ['Kitchen sink leak repair', 'Bathroom tap replacement'],
  painter: ['Kitchen wall touch-up', 'Veranda trim repaint'],
  cook: ['Weekend family dinner prep', 'Weekday home cooking shift'],
  cleaner: ['Apartment kitchen & bath clean', 'Window & floor wash'],
  maid: ['Day laundry & ironing shift', 'Full house housekeeping'],
  nanny: ['Evening babysitting shift', 'After-school homework care'],
  gardener: ['Compound slash & sweep', 'Hedge trimming & weeding'],
  labourer: ['Sofa & bed loading help', 'Compound brick moving'],
  handyman: ['Curtain rod & TV mount', 'Door lock & hinge repair'],
  tutor: ['Primary math coaching', 'O-Level revision session'],
};

export function applyDemoReferredJobCompletion(
  state: ReferralState,
  referralId: string
): { nextState: ReferralState; bonusAdded: number; jobTitle: string; friendName: string } | null {
  const target = state.referrals.find((r) => r.id === referralId);
  if (!target || target.jobsCompleted >= REFERRAL_MAX_JOBS) return null;

  const jobIndex = target.jobsCompleted;
  const titles = SAMPLE_DEMO_JOB_TITLES[target.friendTrade] || SAMPLE_DEMO_JOB_TITLES.handyman;
  const jobTitle = titles[jobIndex] || `Completed job #${jobIndex + 1}`;
  const grossAmount = jobIndex === 0 ? ugxToUsd(30000) : ugxToUsd(45000);
  const bonusAdded = calculateReferralBonus(grossAmount);
  const nowIso = new Date().toISOString();

  const reward: ReferralJobReward = {
    id: `rew-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    jobTitle,
    grossAmount,
    bonusAmount: bonusAdded,
    completedAt: nowIso,
  };

  const nextState: ReferralState = {
    ...state,
    referrals: state.referrals.map((r) =>
      r.id === referralId
        ? {
            ...r,
            jobsCompleted: r.jobsCompleted + 1,
            bonusEarned: Math.round((r.bonusEarned + bonusAdded) * 100) / 100,
            rewards: [reward, ...r.rewards],
          }
        : r
    ),
  };

  return { nextState, bonusAdded, jobTitle, friendName: target.friendName };
}
