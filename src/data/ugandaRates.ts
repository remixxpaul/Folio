import { ugxToUsd } from '../services/currency';
import type { TradeCategory } from '../types';

export type RateAreaTier = 'outer' | 'standard' | 'premium';

export interface AreaTierOption {
  id: RateAreaTier;
  label: string;
  shortLabel: string;
  examples: string;
  multiplier: number;
}

export const AREA_TIERS: AreaTierOption[] = [
  {
    id: 'outer',
    label: 'Outer areas',
    shortLabel: 'Outer (-10%)',
    examples: 'Kawempe, Kireka, Bweyogerere, Nansana',
    multiplier: 0.9,
  },
  {
    id: 'standard',
    label: 'Standard Kampala',
    shortLabel: 'Standard',
    examples: 'Ntinda, Bukoto, Bugolobi, Kisaasi, Kira',
    multiplier: 1.0,
  },
  {
    id: 'premium',
    label: 'Prime suburbs',
    shortLabel: 'Prime (+20%)',
    examples: 'Kololo, Nakasero, Muyenga, Naguru, Buziga',
    multiplier: 1.2,
  },
];

export interface TradeRateExample {
  label: string;
  minUgx: number;
  maxUgx: number;
}

export interface UgandaTradeRateGuide {
  category: TradeCategory;
  title: string;
  headline: string;
  trendPct: number;
  trendNote: string;
  trend6m: number[];
  typicalBilling: string;
  dailyMinUgx?: number;
  dailyMaxUgx?: number;
  taskMinUgx: number;
  taskMaxUgx: number;
  monthlyMinUgx?: number;
  monthlyMaxUgx?: number;
  sessionLabel?: string;
  sessionMinUgx?: number;
  sessionMaxUgx?: number;
  transportAllowanceUgx: number;
  examples: TradeRateExample[];
  pricingTip: string;
}

/**
 * Low, realistic going labor & service rates around Kampala / Uganda (UGX).
 * Most quick tasks range between 15,000 – 50,000 UGX.
 */
export const UGANDA_RATE_GUIDE: UgandaTradeRateGuide[] = [
  {
    category: 'electrician',
    title: 'Electrician',
    headline: 'Socket and lighting call-outs remain steady under 50k UGX.',
    trendPct: 3.4,
    trendNote: 'Steady demand',
    trend6m: [26000, 27000, 27500, 28000, 29000, 30000],
    typicalBilling: 'Per task or half-day (parts separate)',
    dailyMinUgx: 35000,
    dailyMaxUgx: 50000,
    taskMinUgx: 20000,
    taskMaxUgx: 45000,
    transportAllowanceUgx: 8000,
    examples: [
      { label: 'Socket, switch or bulb-holder fix', minUgx: 20000, maxUgx: 35000 },
      { label: 'Security light or pendant install', minUgx: 25000, maxUgx: 45000 },
      { label: 'Quick circuit inspection', minUgx: 20000, maxUgx: 30000 },
    ],
    pricingTip: 'Agree on inspection fee upfront and list bulbs, breakers, and wires as client-supplied items.',
  },
  {
    category: 'plumber',
    title: 'Plumber',
    headline: 'Tap repairs and unblocking jobs are among the quickest daily bookings.',
    trendPct: 4.1,
    trendNote: 'Rainy-season bump',
    trend6m: [24000, 24500, 25000, 25500, 26000, 27000],
    typicalBilling: 'Per repair or half-day (pipes/taps separate)',
    dailyMinUgx: 30000,
    dailyMaxUgx: 50000,
    taskMinUgx: 20000,
    taskMaxUgx: 48000,
    transportAllowanceUgx: 8000,
    examples: [
      { label: 'Leaking tap or shower head swap', minUgx: 20000, maxUgx: 35000 },
      { label: 'Blocked kitchen sink clearing', minUgx: 25000, maxUgx: 45000 },
      { label: 'Toilet flush kit replacement', minUgx: 30000, maxUgx: 50000 },
    ],
    pricingTip: 'Share a photo of the pipe or tap before arriving so the plumber brings the right wrench and sealant.',
  },
  {
    category: 'painter',
    title: 'Painter',
    headline: 'Day-rate painters quote fair labor separately from paint tins.',
    trendPct: 2.8,
    trendNote: 'Year-end repaints',
    trend6m: [28000, 28500, 29000, 29000, 29500, 30000],
    typicalBilling: 'Per day or single wall (paint excluded)',
    dailyMinUgx: 25000,
    dailyMaxUgx: 45000,
    taskMinUgx: 25000,
    taskMaxUgx: 50000,
    transportAllowanceUgx: 7000,
    examples: [
      { label: 'Single wall touch-up (labor)', minUgx: 25000, maxUgx: 40000 },
      { label: 'Door or window frame coat', minUgx: 20000, maxUgx: 35000 },
      { label: 'Small room day rate (labor)', minUgx: 30000, maxUgx: 48000 },
    ],
    pricingTip: 'Keep labor and paint tins separate so both sides know the exact budget.',
  },
  {
    category: 'cook',
    title: 'Cook',
    headline: 'Weekend home cooks and lunch prep shifts remain popular in Ntinda & Kololo.',
    trendPct: 2.1,
    trendNote: 'Weekend uptick',
    trend6m: [22000, 22500, 22500, 23000, 23500, 24000],
    typicalBilling: 'Per meal shift or monthly part-time',
    dailyMinUgx: 20000,
    dailyMaxUgx: 40000,
    taskMinUgx: 15000,
    taskMaxUgx: 45000,
    monthlyMinUgx: 250000,
    monthlyMaxUgx: 480000,
    transportAllowanceUgx: 6000,
    examples: [
      { label: 'Daily family lunch & dinner prep', minUgx: 20000, maxUgx: 35000 },
      { label: 'Small hosting meal (6–10 guests)', minUgx: 35000, maxUgx: 50000 },
      { label: 'Weekly meal-prep batch', minUgx: 25000, maxUgx: 40000 },
    ],
    pricingTip: 'List the menu and whether groceries are already bought before setting a fixed UGX rate.',
  },
  {
    category: 'cleaner',
    title: 'Cleaner',
    headline: 'Flat cleaning rates hold steady across Kampala apartments.',
    trendPct: 0.9,
    trendNote: 'Stable rates',
    trend6m: [20000, 20000, 20500, 20500, 21000, 21000],
    typicalBilling: 'Per visit or per apartment',
    dailyMinUgx: 18000,
    dailyMaxUgx: 35000,
    taskMinUgx: 20000,
    taskMaxUgx: 50000,
    transportAllowanceUgx: 6000,
    examples: [
      { label: 'Studio / 1BR apartment clean', minUgx: 20000, maxUgx: 35000 },
      { label: 'Kitchen & bathroom scrub', minUgx: 20000, maxUgx: 30000 },
      { label: '2BR deep clean (labor)', minUgx: 35000, maxUgx: 50000 },
    ],
    pricingTip: 'Confirm whether soap, mops, and bleach are provided at home.',
  },
  {
    category: 'maid',
    title: 'Maid (Mama Fua)',
    headline: 'Same-day laundry and ironing visits remain the most affordable home help.',
    trendPct: 1.2,
    trendNote: 'Flat & accessible',
    trend6m: [15000, 15000, 15500, 16000, 16000, 16500],
    typicalBilling: 'Per day or monthly',
    dailyMinUgx: 15000,
    dailyMaxUgx: 25000,
    taskMinUgx: 15000,
    taskMaxUgx: 30000,
    monthlyMinUgx: 180000,
    monthlyMaxUgx: 350000,
    transportAllowanceUgx: 5000,
    examples: [
      { label: 'Hand wash laundry & hang dry', minUgx: 15000, maxUgx: 22000 },
      { label: 'Laundry + ironing + sweeping', minUgx: 20000, maxUgx: 30000 },
      { label: 'Full-time monthly housemaid', minUgx: 180000, maxUgx: 350000 },
    ],
    pricingTip: 'Agree on laundry load size and lunch/transport allowance upfront.',
  },
  {
    category: 'nanny',
    title: 'Nanny',
    headline: 'Trusted evening sitters and weekend caregivers keep rates fair.',
    trendPct: 3.0,
    trendNote: 'Holiday uptick',
    trend6m: [18000, 18500, 19000, 19000, 19500, 20000],
    typicalBilling: 'Per shift or monthly',
    sessionLabel: 'Per shift (3–5 hrs)',
    sessionMinUgx: 15000,
    sessionMaxUgx: 30000,
    taskMinUgx: 15000,
    taskMaxUgx: 35000,
    monthlyMinUgx: 220000,
    monthlyMaxUgx: 450000,
    transportAllowanceUgx: 6000,
    examples: [
      { label: 'Evening babysitting (3–4 hrs)', minUgx: 15000, maxUgx: 28000 },
      { label: 'Weekend afternoon care', minUgx: 20000, maxUgx: 35000 },
      { label: 'Full-time monthly nanny', minUgx: 220000, maxUgx: 450000 },
    ],
    pricingTip: 'Always verify ID and agree on safe evening boda transport home.',
  },
  {
    category: 'gardener',
    title: 'Gardener',
    headline: 'Compound slashing and hedge shaping stay very budget-friendly.',
    trendPct: -1.5,
    trendNote: 'Good availability',
    trend6m: [19000, 18500, 18500, 18000, 18000, 17500],
    typicalBilling: 'Per day or weekly upkeep',
    dailyMinUgx: 15000,
    dailyMaxUgx: 28000,
    taskMinUgx: 15000,
    taskMaxUgx: 40000,
    monthlyMinUgx: 120000,
    monthlyMaxUgx: 250000,
    transportAllowanceUgx: 5000,
    examples: [
      { label: 'Compound slash & sweep', minUgx: 15000, maxUgx: 25000 },
      { label: 'Hedge trim & flower beds', minUgx: 20000, maxUgx: 38000 },
      { label: 'Weekly compound care (monthly)', minUgx: 120000, maxUgx: 250000 },
    ],
    pricingTip: 'Let the gardener know if slashers, shears, or wheelbarrows are available on site.',
  },
  {
    category: 'labourer',
    title: 'Labourer',
    headline: 'Single-day moving help and loading jobs stay under 40k UGX per worker.',
    trendPct: 2.0,
    trendNote: 'Month-end demand',
    trend6m: [18000, 18000, 18500, 19000, 19000, 19500],
    typicalBilling: 'Per half-day or full-day shift',
    dailyMinUgx: 18000,
    dailyMaxUgx: 35000,
    taskMinUgx: 15000,
    taskMaxUgx: 40000,
    transportAllowanceUgx: 6000,
    examples: [
      { label: 'Sofa / bed carry up stairs', minUgx: 15000, maxUgx: 25000 },
      { label: 'Loading/offloading helper (half day)', minUgx: 18000, maxUgx: 28000 },
      { label: 'Full day compound or site labour', minUgx: 25000, maxUgx: 38000 },
    ],
    pricingTip: 'Specify floor level, staircase count, and lifting weight before accepting.',
  },
  {
    category: 'handyman',
    title: 'Handyman',
    headline: 'Quick wall mounts, curtain rods, and door locks stay priced per task.',
    trendPct: 1.8,
    trendNote: 'Consistent demand',
    trend6m: [25000, 25500, 25500, 26000, 26500, 27000],
    typicalBilling: 'Per small task or half-day',
    dailyMinUgx: 25000,
    dailyMaxUgx: 45000,
    taskMinUgx: 20000,
    taskMaxUgx: 45000,
    transportAllowanceUgx: 7000,
    examples: [
      { label: 'Curtain rod or TV wall mount', minUgx: 20000, maxUgx: 40000 },
      { label: 'Door lock or hinge replacement', minUgx: 20000, maxUgx: 35000 },
      { label: 'Small shelf or mirror hang', minUgx: 18000, maxUgx: 32000 },
    ],
    pricingTip: 'Bundle 2–3 small home fixes into one visit to get better value on transport.',
  },
  {
    category: 'tutor',
    title: 'Tutor',
    headline: 'Primary & O-Level homework sessions keep rates affordable per visit.',
    trendPct: 2.6,
    trendNote: 'Exam prep cycle',
    trend6m: [18000, 18500, 19000, 19500, 20000, 20500],
    typicalBilling: 'Per 1–2 hour session',
    sessionLabel: 'Per session (1.5 hrs)',
    sessionMinUgx: 15000,
    sessionMaxUgx: 40000,
    taskMinUgx: 15000,
    taskMaxUgx: 45000,
    monthlyMinUgx: 180000,
    monthlyMaxUgx: 400000,
    transportAllowanceUgx: 5000,
    examples: [
      { label: 'Primary homework coaching', minUgx: 15000, maxUgx: 22000 },
      { label: 'O-Level math or science session', minUgx: 20000, maxUgx: 35000 },
      { label: 'A-Level exam revision session', minUgx: 30000, maxUgx: 45000 },
    ],
    pricingTip: 'Agree on days per week and past-paper materials ahead of the first lesson.',
  },
];

const RATE_MAP = new Map<TradeCategory, UgandaTradeRateGuide>(
  UGANDA_RATE_GUIDE.map((entry) => [entry.category, entry])
);

export function getRateGuideForCategory(category: TradeCategory): UgandaTradeRateGuide {
  return RATE_MAP.get(category) ?? UGANDA_RATE_GUIDE[0];
}

export function scaleUgx(amountUgx: number, multiplier: number): number {
  const raw = amountUgx * multiplier;
  return Math.round(raw / 1000) * 1000;
}

export function ugxRangeToUsd(minUgx: number, maxUgx: number): { minUsd: number; maxUsd: number } {
  return {
    minUsd: ugxToUsd(minUgx),
    maxUsd: ugxToUsd(maxUgx),
  };
}
