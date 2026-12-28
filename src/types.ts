import { formatCompactCurrencyValue, formatCurrencyValue } from './services/currency';

export type TradeCategory =
  | 'electrician'
  | 'plumber'
  | 'painter'
  | 'cook'
  | 'cleaner'
  | 'maid'
  | 'nanny'
  | 'gardener'
  | 'labourer'
  | 'handyman'
  | 'tutor';

export type FirestoreTradeCategory =
  | 'painting'
  | 'gardening'
  | 'childcare'
  | 'handyman'
  | 'cleaning'
  | 'moving'
  | 'electrical'
  | 'tutoring'
  | 'other';

export function toFirestoreCategory(cat: TradeCategory): FirestoreTradeCategory {
  switch (cat) {
    case 'electrician':
      return 'electrical';
    case 'plumber':
      return 'handyman';
    case 'painter':
      return 'painting';
    case 'cook':
      return 'other';
    case 'cleaner':
      return 'cleaning';
    case 'maid':
      return 'cleaning';
    case 'nanny':
      return 'childcare';
    case 'gardener':
      return 'gardening';
    case 'labourer':
      return 'moving';
    case 'handyman':
      return 'handyman';
    case 'tutor':
      return 'tutoring';
    default:
      return 'handyman';
  }
}

export function fromFirestoreCategory(raw: unknown): TradeCategory {
  switch (String(raw || '')) {
    case 'electrician':
    case 'electrical':
      return 'electrician';
    case 'plumber':
      return 'plumber';
    case 'painter':
    case 'painting':
      return 'painter';
    case 'cook':
    case 'other':
      return 'cook';
    case 'cleaner':
    case 'cleaning':
      return 'cleaner';
    case 'maid':
      return 'maid';
    case 'nanny':
    case 'childcare':
      return 'nanny';
    case 'gardener':
    case 'gardening':
      return 'gardener';
    case 'labourer':
    case 'moving':
      return 'labourer';
    case 'tutor':
    case 'tutoring':
      return 'tutor';
    case 'handyman':
    default:
      return 'handyman';
  }
}

export type GuildRank = 'E' | 'D' | 'C' | 'B' | 'A' | 'S';
export type TierLabel = 'Starter' | 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | 'Top Pro';
export type UserRole = 'worker' | 'customer' | 'both';
export type JobStatus = 'open' | 'assigned' | 'completed' | 'cancelled';
export type PayType = 'fixed' | 'hourly';
export type Urgency = 'flexible' | 'this_week' | 'urgent';
export type ClaimMode = 'instant' | 'review' | 'bid';
export type ApplicationStatus = 'pending' | 'accepted' | 'declined' | 'withdrawn';
export type AppTab = 'home' | 'search' | 'chat' | 'notifications' | 'profile';
export type AuthMode = 'login' | 'signup';
export type AccountMode = 'client' | 'worker';
export type ProfileSubPage =
  | 'menu'
  | 'edit'
  | 'jobs'
  | 'todo'
  | 'finance'
  | 'payouts'
  | 'settings'
  | 'support'
  | 'legal'
  | 'posts'
  | 'referrals'
  | 'verification'
  | 'report_block'
  | 'create_worker';

export const REFERRAL_BONUS_PERCENT = 5;
export const REFERRAL_BONUS_RATE = REFERRAL_BONUS_PERCENT / 100;
export const REFERRAL_MAX_JOBS = 2;

export type PaymentMethod =
  | 'mobile_money'
  | 'bank_card'
  | 'bank_transfer'
  | 'digital_wallet'
  | 'cash_escrow';

export const PAYMENT_METHODS: {
  id: PaymentMethod;
  label: string;
  shortDesc: string;
  placeholder: string;
  inputLabel: string;
}[] = [
  {
    id: 'mobile_money',
    label: 'Mobile Money',
    shortDesc: 'MTN MoMo & Airtel Money Uganda',
    inputLabel: 'Uganda Mobile Money number',
    placeholder: 'e.g. +256 772 123 456',
  },
  {
    id: 'bank_card',
    label: 'Bank Card',
    shortDesc: 'Visa, Mastercard, Debit card',
    inputLabel: 'Card last 4 digits',
    placeholder: 'e.g. 4242',
  },
  {
    id: 'bank_transfer',
    label: 'Bank Transfer',
    shortDesc: 'Stanbic, Centenary, DFCU & local banks',
    inputLabel: 'Account ending / reference',
    placeholder: 'e.g. 8810',
  },
  {
    id: 'digital_wallet',
    label: 'Digital Wallet',
    shortDesc: 'Eversend, Chipper Cash, FlexiPay',
    inputLabel: 'Wallet phone or handle',
    placeholder: 'e.g. @okello',
  },
  {
    id: 'cash_escrow',
    label: 'Cash on Site',
    shortDesc: 'Verified cash confirmed by both',
    inputLabel: 'Confirmation note (optional)',
    placeholder: 'e.g. Exact UGX notes ready on arrival',
  },
];

export function getPaymentMethodLabel(method?: PaymentMethod | string): string {
  return PAYMENT_METHODS.find((m) => m.id === method)?.label || method || 'Mobile Money';
}

export const PLATFORM_COMMISSION_RATE = 0.12;
export const PLATFORM_COMMISSION_PERCENT = 12;

export function calculateCommission(grossAmount: number): {
  gross: number;
  commission: number;
  net: number;
} {
  const gross = Math.max(0, Math.round(grossAmount * 100) / 100);
  const commission = Math.round(gross * PLATFORM_COMMISSION_RATE * 100) / 100;
  const net = Math.round((gross - commission) * 100) / 100;
  return { gross, commission, net };
}

export type NotificationStatus = 'pending' | 'completed' | 'rejected' | 'info';
export type NotificationCategory =
  | 'bid_setup'
  | 'bid_finished'
  | 'request_sent'
  | 'request_rejected'
  | 'booking'
  | 'message'
  | 'job'
  | 'profile'
  | 'review';

export interface LocalNotification {
  id: string;
  title: string;
  body: string;
  category: NotificationCategory;
  status: NotificationStatus;
  read: boolean;
  createdAt: string; // ISO string
  actionTab?: AppTab;
  actionLabel?: string;
  actionWorkerId?: string;
  actionJobId?: string;
}

export interface GalleryItem {
  url: string;
  caption: string;
  kind: 'portrait' | 'work';
}

export interface WorkerPost {
  id: string;
  mediaType: 'image' | 'video';
  url: string;
  caption: string;
  category?: TradeCategory;
  createdAt: string; // ISO string
  likesCount?: number;
}

export interface PricingPackage {
  name: string;
  price: string;
  duration?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'me' | 'worker';
  text: string;
  timestamp: string; // ISO string
  status: 'sent' | 'delivered' | 'read';
  kind?: 'text' | 'booking_card' | 'call_log';
}

export interface ChatConversation {
  workerId: string;
  workerName: string;
  workerTrade: string;
  workerPrimaryTrade: TradeCategory;
  workerAvatarUrl?: string;
  workerPhone?: string;
  workerNeighborhood: string;
  workerHourlyRate: number;
  workerAvailable: boolean;
  unreadCount: number;
  lastUpdated: string; // ISO string
  messages: ChatMessage[];
}

export const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

export const LIMITS = {
  idMax: 128,
  displayNameMax: 60,
  neighborhoodMin: 2,
  neighborhoodMax: 60,
  bioMax: 400,
  qualificationsMax: 300,
  emailMax: 120,
  phoneMax: 32,
  addressMax: 160,
  accessNotesMax: 300,
  jobTitleMin: 4,
  jobTitleMax: 90,
  jobDescMin: 10,
  jobDescMax: 1200,
  durationMin: 2,
  durationMax: 40,
  budgetMin: 5,
  budgetMax: 100000,
  rateMax: 5000,
  appMsgMin: 4,
  appMsgMax: 400,
  messageMax: 600,
  reviewCommentMax: 400,
} as const;

export interface PublicProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  primaryTrade: TradeCategory;
  neighborhood: string;
  bio: string;
  qualifications: string;
  yearsExperience: number;
  hourlyRate: number;
  available: boolean;
  isDemo?: boolean;
  idVerified?: boolean;
  completedJobsCount?: number;
  avatarUrl?: string;
  gallery?: GalleryItem[];
  posts?: WorkerPost[];
  contactPhone?: string;
  contactEmail?: string;
  serviceAreas?: string[];
  responseTime?: string;
  workingHours?: string;
  languages?: string[];
  minimumHours?: number;
  callOutFee?: number;
  pricingPackages?: PricingPackage[];
  servicesOffered?: string[];
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface PrivateUserInfo {
  uid: string;
  email: string;
  phone: string;
  streetAddress: string;
  updatedAt: Date | null;
}

export interface Job {
  id: string;
  title: string;
  description: string;
  category: TradeCategory;
  neighborhood: string;
  budget: number;
  payType: PayType;
  estimatedDuration: string;
  rank: GuildRank;
  urgency: Urgency;
  claimMode: ClaimMode;
  status: JobStatus;
  customerId: string;
  customerName: string;
  workerId: string;
  workerName: string;
  isDemo: boolean;
  bidEndsAt?: Date | null;
  bidDurationHours?: number;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface SupportSubmission {
  id: string;
  kind: 'support' | 'feedback';
  category: string;
  subject: string;
  message: string;
  rating?: number;
  status: 'open' | 'received';
  createdAt: string;
}

export interface WorkerEarningsEntry {
  id: string;
  jobId: string;
  jobTitle: string;
  clientName: string;
  category: TradeCategory;
  grossAmount: number;
  commissionAmount: number;
  netAmount: number;
  status: 'paid' | 'pending' | 'escrow';
  paymentMethod?: PaymentMethod;
  date: string; // ISO string
  isDemo?: boolean;
}

export type PayoutStatus = 'processing' | 'completed' | 'failed';

export interface PayoutRecord {
  id: string;
  amount: number;
  method: PaymentMethod;
  methodLabel: string;
  destinationHint: string;
  reference: string;
  status: PayoutStatus;
  note?: string;
  createdAt: string; // ISO string
  completedAt?: string; // ISO string
  isDemo?: boolean;
}

export interface TodoChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface ActiveBookingTask {
  id: string;
  jobId: string;
  title: string;
  description: string;
  category: TradeCategory;
  neighborhood: string;
  workerId: string;
  workerName: string;
  clientId: string;
  clientName: string;
  grossAmount: number;
  commissionAmount: number;
  netAmount: number;
  paymentMethod: PaymentMethod;
  paymentAccountHint: string;
  paymentStatus: 'awaiting_payment' | 'escrow_held' | 'released';
  workerConfirmedDone: boolean;
  clientConfirmedDone: boolean;
  rated: boolean;
  ratingGiven?: number;
  checklist: TodoChecklistItem[];
  dueLabel: string;
  createdAt: string;
  updatedAt: string;
}

export interface LocalWorkerParticipation {
  jobId: string;
  jobTitle: string;
  mode: ClaimMode;
  amount: number;
  status: 'claimed' | 'bid_pending' | 'applied' | 'completed';
  message?: string;
  updatedAt: string; // ISO string
}

export interface UserAccountMeta {
  activeMode: AccountMode;
  hasWorkerAccount: boolean;
  acceptedTermsAt: string | null;
  workerTermsAcceptedAt: string | null;
  bidAlertsEnabled: boolean;
  jobRemindersEnabled: boolean;
  payoutMethod: string;
  payoutAccountLast4: string;
}

export interface JobContact {
  jobId: string;
  streetAddress: string;
  contactPhone: string;
  accessNotes: string;
  updatedAt: Date | null;
}

export interface JobApplication {
  jobId: string;
  workerId: string;
  workerName: string;
  workerTrade: string;
  workerNeighborhood: string;
  message: string;
  proposedRate: number;
  status: ApplicationStatus;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface JobMessage {
  id: string;
  jobId: string;
  senderId: string;
  senderName: string;
  body: string;
  createdAt: Date | null;
}

export interface Review {
  id: string;
  jobId: string;
  jobTitle: string;
  reviewerId: string;
  reviewerName: string;
  targetUserId: string;
  rating: number;
  comment: string;
  createdAt: Date | null;
}

export interface TradeMeta {
  id: TradeCategory;
  label: string;
  workerLabel: string;
  shortDesc: string;
  imageUrl?: string;
}

export const TRADE_CATEGORIES: TradeMeta[] = [
  {
    id: 'electrician',
    label: 'Electrician',
    workerLabel: 'Electrician',
    shortDesc: 'Sockets, switches, security lights, and inverter fixes.',
    imageUrl: '/src/assets/images/ug_electrician.jpg',
  },
  {
    id: 'plumber',
    label: 'Plumber',
    workerLabel: 'Plumber',
    shortDesc: 'Leaking taps, blocked drains, toilets, and tank lines.',
    imageUrl: '/src/assets/images/ug_plumber.jpg',
  },
  {
    id: 'painter',
    label: 'Painter',
    workerLabel: 'Painter',
    shortDesc: 'Room repaints, touch-ups, gates, and window trim.',
    imageUrl: '/src/assets/images/ug_painter.jpg',
  },
  {
    id: 'cook',
    label: 'Cook',
    workerLabel: 'Cook',
    shortDesc: 'Daily family meals, local dishes, and small gatherings.',
    imageUrl: '/src/assets/images/ug_cook.jpg',
  },
  {
    id: 'cleaner',
    label: 'Cleaner',
    workerLabel: 'Cleaner',
    shortDesc: 'Deep cleans, apartment turnovers, and window washing.',
    imageUrl: '/src/assets/images/ug_cleaner.jpg',
  },
  {
    id: 'maid',
    label: 'Maid',
    workerLabel: 'Housemaid',
    shortDesc: 'Mama fua laundry, ironing, dishes, and home upkeep.',
    imageUrl: '/src/assets/images/ug_maid.jpg',
  },
  {
    id: 'nanny',
    label: 'Nanny',
    workerLabel: 'Nanny',
    shortDesc: 'Safe after-school care, sitting, and toddler routines.',
    imageUrl: '/src/assets/images/ug_nanny.jpg',
  },
  {
    id: 'gardener',
    label: 'Gardener',
    workerLabel: 'Gardener',
    shortDesc: 'Compound slashing, hedge trimming, and planting.',
    imageUrl: '/src/assets/images/ug_gardener.jpg',
  },
  {
    id: 'labourer',
    label: 'Labourer',
    workerLabel: 'Labourer',
    shortDesc: 'Loading, moving furniture, digging, and compound work.',
    imageUrl: '/src/assets/images/ug_labourer.jpg',
  },
  {
    id: 'handyman',
    label: 'Handyman',
    workerLabel: 'Handyman',
    shortDesc: 'TV mounts, curtain rods, doors, locks, and small repairs.',
    imageUrl: '/src/assets/images/ug_handyman.jpg',
  },
  {
    id: 'tutor',
    label: 'Tutor',
    workerLabel: 'Tutor',
    shortDesc: 'PLE, O-Level, A-Level coaching, and homework help.',
    imageUrl: '/src/assets/images/ug_tutor.jpg',
  },
];

export const PRESET_AVATARS = [
  { label: 'Electrician', url: '/src/assets/images/ug_electrician.jpg' },
  { label: 'Plumber', url: '/src/assets/images/ug_plumber.jpg' },
  { label: 'Painter', url: '/src/assets/images/ug_painter.jpg' },
  { label: 'Cook', url: '/src/assets/images/ug_cook.jpg' },
  { label: 'Cleaner', url: '/src/assets/images/ug_cleaner.jpg' },
  { label: 'Nanny', url: '/src/assets/images/ug_nanny.jpg' },
  { label: 'Gardener', url: '/src/assets/images/ug_gardener.jpg' },
  { label: 'Handyman', url: '/src/assets/images/ug_handyman.jpg' },
  { label: 'Tutor', url: '/src/assets/images/ug_tutor.jpg' },
];

export const NEIGHBORHOODS = [
  'Ntinda',
  'Kololo',
  'Bukoto',
  'Bugolobi',
  'Muyenga',
  'Naguru',
  'Kisaasi',
  'Kansanga',
  'Nakasero',
  'Buziga',
  'Kira',
  'Bweyogerere',
];

export const RANK_GUIDE: Record<
  GuildRank,
  {
    label: TierLabel;
    scope: string;
    minJobs: number;
    nextThreshold: number | null;
    colorClass: string;
    bgClass: string;
  }
> = {
  E: {
    label: 'Starter',
    scope: 'Quick task under 2 hrs',
    minJobs: 0,
    nextThreshold: 1,
    colorClass: 'text-[#6E646A] dark:text-[#B5A9B0]',
    bgClass: 'bg-[#F0ECEE] dark:bg-[#261F24]',
  },
  D: {
    label: 'Bronze',
    scope: 'Everyday half-day task',
    minJobs: 1,
    nextThreshold: 3,
    colorClass: 'text-[#9A5B25] dark:text-[#E2A56B]',
    bgClass: 'bg-[#F9EFE6] dark:bg-[#312116]',
  },
  C: {
    label: 'Silver',
    scope: 'Skilled single-day job',
    minJobs: 3,
    nextThreshold: 6,
    colorClass: 'text-[#4F6272] dark:text-[#BAC8D6]',
    bgClass: 'bg-[#EEF2F6] dark:bg-[#1F272E]',
  },
  B: {
    label: 'Gold',
    scope: 'Multi-day or specialist work',
    minJobs: 6,
    nextThreshold: 10,
    colorClass: 'text-[#A87008] dark:text-[#FBBF24]',
    bgClass: 'bg-[#FDF6E7] dark:bg-[#2F2414]',
  },
  A: {
    label: 'Platinum',
    scope: 'Major home commission',
    minJobs: 10,
    nextThreshold: 15,
    colorClass: 'text-[#107A7A] dark:text-[#5EEAD4]',
    bgClass: 'bg-[#E7F6F6] dark:bg-[#142C2C]',
  },
  S: {
    label: 'Top Pro',
    scope: 'Master-grade project',
    minJobs: 15,
    nextThreshold: null,
    colorClass: 'text-[#2D4C3B] dark:text-[#86CFA0]',
    bgClass: 'bg-[#E2EFE5] dark:bg-[#193024]',
  },
};

export function getTierMeta(rank: GuildRank) {
  return RANK_GUIDE[rank] || RANK_GUIDE.E;
}

export function getTradeMeta(category: TradeCategory): TradeMeta {
  return TRADE_CATEGORIES.find((t) => t.id === category) || TRADE_CATEGORIES[0];
}

export function suggestRankFromBudget(budget: number, payType: PayType): GuildRank {
  // Calibrated to low, realistic Uganda pricing (internal units where ~1 = 3,700 UGX)
  const effective = payType === 'hourly' ? budget * 4 : budget;
  if (effective < 8) return 'E'; // < ~30k UGX
  if (effective < 14) return 'D'; // ~30k - 52k UGX
  if (effective < 25) return 'C'; // ~52k - 92k UGX
  if (effective < 45) return 'B'; // ~92k - 166k UGX
  if (effective < 90) return 'A'; // ~166k - 333k UGX
  return 'S';
}

export const MIN_RATING_FOR_TIER: Record<GuildRank, number> = {
  E: 0,
  D: 3.5,
  C: 3.8,
  B: 4.1,
  A: 4.4,
  S: 4.7,
};

export function computeGuildRank(completedJobs: number, avgRating: number): {
  rank: GuildRank;
  tierLabel: TierLabel;
  nextRank: GuildRank | null;
  nextTierLabel: TierLabel | null;
  progressPct: number;
  jobsProgressPct: number;
  ratingProgressPct: number;
  neededForNext: number;
  completedJobs: number;
  nextTierJobs: number | null;
  avgRating: number;
  minRatingForNext: number;
  ratingMet: boolean;
  ratingBonus: number;
} {
  const safeJobs = Math.max(0, Math.round(completedJobs));
  const safeRating = Math.max(0, Math.min(5, avgRating || 0));
  const order: GuildRank[] = ['E', 'D', 'C', 'B', 'A', 'S'];

  const ratingBonus = safeRating >= 4.7 ? 1.2 : safeRating >= 4.3 ? 1.1 : safeRating >= 3.8 ? 1.0 : safeJobs > 0 ? 0.85 : 1;
  const effectiveScore = safeJobs * ratingBonus;

  let rank: GuildRank = 'E';
  for (const r of order) {
    const meetsJobs = effectiveScore >= RANK_GUIDE[r].minJobs;
    const meetsRating = safeJobs === 0 ? r === 'E' : safeRating >= MIN_RATING_FOR_TIER[r] || safeRating === 0;
    if (meetsJobs && meetsRating) {
      rank = r;
    }
  }

  const idx = order.indexOf(rank);
  const nextRank = idx < order.length - 1 ? order[idx + 1] : null;
  const tierLabel = RANK_GUIDE[rank].label;
  if (!nextRank) {
    return {
      rank,
      tierLabel,
      nextRank: null,
      nextTierLabel: null,
      progressPct: 100,
      jobsProgressPct: 100,
      ratingProgressPct: 100,
      neededForNext: 0,
      completedJobs: safeJobs,
      nextTierJobs: null,
      avgRating: safeRating,
      minRatingForNext: MIN_RATING_FOR_TIER.S,
      ratingMet: true,
      ratingBonus,
    };
  }
  const currentMin = RANK_GUIDE[rank].minJobs;
  const nextMin = RANK_GUIDE[nextRank].minJobs;
  const span = Math.max(1, nextMin - currentMin);
  const jobsProgressPct = Math.max(0, Math.min(100, Math.round(((safeJobs - currentMin) / span) * 100)));
  const minRatingForNext = MIN_RATING_FOR_TIER[nextRank];
  const ratingProgressPct =
    minRatingForNext <= 0
      ? 100
      : Math.max(0, Math.min(100, Math.round((safeRating / minRatingForNext) * 100)));
  const ratingMet = safeRating >= minRatingForNext || safeRating === 0;
  const progressPct = Math.max(
    0,
    Math.min(100, Math.round(jobsProgressPct * 0.65 + ratingProgressPct * 0.35))
  );
  const neededForNext = Math.max(0, nextMin - safeJobs);
  return {
    rank,
    tierLabel,
    nextRank,
    nextTierLabel: RANK_GUIDE[nextRank].label,
    progressPct,
    jobsProgressPct,
    ratingProgressPct,
    neededForNext,
    completedJobs: safeJobs,
    nextTierJobs: nextMin,
    avgRating: safeRating,
    minRatingForNext,
    ratingMet,
    ratingBonus,
  };
}

export function formatCurrency(amount: number): string {
  return formatCurrencyValue(amount);
}

export function formatCompactCurrency(amount: number): string {
  return formatCompactCurrencyValue(amount);
}

export function formatRelativeDate(date: Date | string | null): string {
  if (!date) return 'Just now';
  const parsed = typeof date === 'string' ? new Date(date) : date;
  if (Number.isNaN(parsed.getTime())) return 'Just now';
  const diffMs = Date.now() - parsed.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 2) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatTimeShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'FL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function urgencyLabel(urgency: Urgency): string {
  if (urgency === 'urgent') return 'Urgent';
  if (urgency === 'this_week') return 'This week';
  return 'Flexible';
}

export function statusLabel(status: JobStatus): string {
  if (status === 'open') return 'Open';
  if (status === 'assigned') return 'In progress';
  if (status === 'completed') return 'Completed';
  return 'Cancelled';
}
