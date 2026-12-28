import { ugxToUsd } from './currency';
import type {
  ActiveBookingTask,
  ChatConversation,
  GalleryItem,
  LocalNotification,
  LocalWorkerParticipation,
  PayoutRecord,
  Review,
  SupportSubmission,
  UserAccountMeta,
  WorkerEarningsEntry,
  WorkerPost,
} from '../types';

export interface ProfileMedia {
  avatarUrl: string;
  workerAvatarUrl: string;
  gallery: GalleryItem[];
  posts: WorkerPost[];
}

const MAX_NOTIFICATIONS = 80;

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

function notificationsKey(uid: string): string {
  return `folio-notifications-${uid}`;
}

function notificationsSeededKey(uid: string): string {
  return `folio-notifications-seeded-ug-v3-${uid}`;
}

function browserAlertsKey(uid: string): string {
  return `folio-browser-alerts-${uid}`;
}

function chatsKey(uid: string): string {
  return `folio-chats-${uid}`;
}

function profileMediaKey(uid: string): string {
  return `folio-profile-media-${uid}`;
}

function accountMetaKey(uid: string): string {
  return `folio-account-meta-${uid}`;
}

function bidDeadlinesKey(): string {
  return 'folio-bid-deadlines-v1';
}

function supportKey(uid: string): string {
  return `folio-support-${uid}`;
}

function participationsKey(uid: string): string {
  return `folio-worker-participations-${uid}`;
}

function earningsKey(uid: string): string {
  return `folio-worker-earnings-ug-v3-${uid}`;
}

function earningsSeededKey(uid: string): string {
  return `folio-worker-earnings-seeded-ug-v3-${uid}`;
}

function bookingTasksKey(uid: string): string {
  return `folio-booking-tasks-ug-v3-${uid}`;
}

function bookingTasksSeededKey(uid: string): string {
  return `folio-booking-tasks-seeded-ug-v3-${uid}`;
}

function localReviewsKey(uid: string): string {
  return `folio-local-reviews-${uid}`;
}

function payoutsKey(uid: string): string {
  return `folio-payouts-ug-v3-${uid}`;
}

function payoutsSeededKey(uid: string): string {
  return `folio-payouts-seeded-ug-v3-${uid}`;
}

function makeSeedNotifications(): LocalNotification[] {
  const now = Date.now();
  const minsAgo = (m: number) => new Date(now - m * 60 * 1000).toISOString();
  const hrsAgo = (h: number) => new Date(now - h * 60 * 60 * 1000).toISOString();
  return [
    {
      id: 'seed-notif-bid-open',
      title: 'Reverse bid is live',
      body: 'Repaint bedroom accent wall in Kololo is open under UGX 45,000.',
      category: 'bid_setup',
      status: 'pending',
      read: false,
      createdAt: minsAgo(22),
      actionTab: 'home',
      actionLabel: 'View board',
    },
    {
      id: 'seed-notif-request-sent',
      title: 'Booking inquiry sent',
      body: 'Your request for evening childcare details was sent to Atuhaire Ruth.',
      category: 'request_sent',
      status: 'pending',
      read: false,
      createdAt: hrsAgo(2),
      actionTab: 'chat',
      actionWorkerId: 'demo-worker-ruth',
      actionLabel: 'Open chat',
    },
    {
      id: 'seed-notif-bid-done',
      title: 'Bid finished',
      body: 'Kitchen socket repair in Ntinda was completed at UGX 30,000.',
      category: 'bid_finished',
      status: 'completed',
      read: false,
      createdAt: hrsAgo(6),
      actionTab: 'profile',
      actionLabel: 'View history',
    },
    {
      id: 'seed-notif-declined',
      title: 'Offer declined',
      body: 'A proposed bid on Compound hedge trim in Muyenga was declined because the worker was booked.',
      category: 'request_rejected',
      status: 'rejected',
      read: true,
      createdAt: hrsAgo(20),
      actionTab: 'search',
      actionLabel: 'Find workers',
    },
  ];
}

export function loadNotifications(uid: string): LocalNotification[] {
  const seeded = safeReadJson<boolean>(notificationsSeededKey(uid), false);
  if (!seeded) {
    const initial = makeSeedNotifications();
    safeWriteJson(notificationsKey(uid), initial);
    safeWriteJson(notificationsSeededKey(uid), true);
    return initial;
  }
  const items = safeReadJson<LocalNotification[]>(notificationsKey(uid), []);
  return Array.isArray(items) ? items : [];
}

export function saveNotifications(uid: string, items: LocalNotification[]): void {
  safeWriteJson(notificationsKey(uid), items.slice(0, MAX_NOTIFICATIONS));
}

export function loadBrowserAlertsEnabled(uid: string): boolean {
  return safeReadJson<boolean>(browserAlertsKey(uid), false);
}

export function saveBrowserAlertsEnabled(uid: string, enabled: boolean): void {
  safeWriteJson(browserAlertsKey(uid), enabled);
}

export function maybeTriggerBrowserNotification(
  enabled: boolean,
  title: string,
  body: string
): void {
  if (!enabled) return;
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  try {
    new Notification(title, { body });
  } catch {
    // Ignore restricted iframe notification errors
  }
}

export function loadConversations(uid: string): ChatConversation[] {
  const data = safeReadJson<ChatConversation[]>(chatsKey(uid), []);
  return Array.isArray(data) ? data : [];
}

export function saveConversations(uid: string, conversations: ChatConversation[]): void {
  safeWriteJson(chatsKey(uid), conversations);
}

export function loadProfileMedia(uid: string): ProfileMedia {
  const data = safeReadJson<Partial<ProfileMedia>>(profileMediaKey(uid), {});
  return {
    avatarUrl: typeof data.avatarUrl === 'string' ? data.avatarUrl : '',
    workerAvatarUrl: typeof data.workerAvatarUrl === 'string' ? data.workerAvatarUrl : '',
    gallery: Array.isArray(data.gallery) ? data.gallery : [],
    posts: Array.isArray(data.posts) ? data.posts : [],
  };
}

export function saveProfileMedia(uid: string, media: ProfileMedia): void {
  safeWriteJson(profileMediaKey(uid), media);
}

export const DEFAULT_ACCOUNT_META: UserAccountMeta = {
  activeMode: 'client',
  hasWorkerAccount: false,
  acceptedTermsAt: null,
  workerTermsAcceptedAt: null,
  bidAlertsEnabled: true,
  jobRemindersEnabled: true,
  payoutMethod: 'Mobile Money',
  payoutAccountLast4: '772 ••• 456',
};

export function loadAccountMeta(uid: string): UserAccountMeta {
  const stored = safeReadJson<Partial<UserAccountMeta>>(accountMetaKey(uid), {});
  return {
    activeMode: stored.activeMode === 'worker' ? 'worker' : 'client',
    hasWorkerAccount: Boolean(stored.hasWorkerAccount),
    acceptedTermsAt: typeof stored.acceptedTermsAt === 'string' ? stored.acceptedTermsAt : null,
    workerTermsAcceptedAt:
      typeof stored.workerTermsAcceptedAt === 'string' ? stored.workerTermsAcceptedAt : null,
    bidAlertsEnabled: stored.bidAlertsEnabled ?? true,
    jobRemindersEnabled: stored.jobRemindersEnabled ?? true,
    payoutMethod: typeof stored.payoutMethod === 'string' ? stored.payoutMethod : 'Mobile Money',
    payoutAccountLast4:
      typeof stored.payoutAccountLast4 === 'string' ? stored.payoutAccountLast4 : '+256 772 341 456',
  };
}

export function saveAccountMeta(uid: string, meta: UserAccountMeta): void {
  safeWriteJson(accountMetaKey(uid), meta);
}

export interface StoredBidDeadline {
  endsAtIso: string;
  durationHours: number;
}

export function loadBidDeadlines(): Record<string, StoredBidDeadline> {
  return safeReadJson<Record<string, StoredBidDeadline>>(bidDeadlinesKey(), {});
}

export function saveBidDeadline(jobId: string, durationHours: number): StoredBidDeadline {
  const all = loadBidDeadlines();
  const entry: StoredBidDeadline = {
    endsAtIso: new Date(Date.now() + durationHours * 60 * 60 * 1000).toISOString(),
    durationHours,
  };
  all[jobId] = entry;
  safeWriteJson(bidDeadlinesKey(), all);
  return entry;
}

export function loadSupportSubmissions(uid: string): SupportSubmission[] {
  const data = safeReadJson<SupportSubmission[]>(supportKey(uid), []);
  return Array.isArray(data) ? data : [];
}

export function saveSupportSubmissions(uid: string, items: SupportSubmission[]): void {
  safeWriteJson(supportKey(uid), items.slice(0, 40));
}

export function loadWorkerParticipations(uid: string): LocalWorkerParticipation[] {
  const data = safeReadJson<LocalWorkerParticipation[]>(participationsKey(uid), []);
  return Array.isArray(data) ? data : [];
}

export function saveWorkerParticipations(uid: string, items: LocalWorkerParticipation[]): void {
  safeWriteJson(participationsKey(uid), items.slice(0, 60));
}

function makeSeedEarnings(): WorkerEarningsEntry[] {
  const daysAgo = (d: number) => new Date(Date.now() - d * 24 * 60 * 60 * 1000).toISOString();
  const row = (
    id: string,
    jobId: string,
    jobTitle: string,
    clientName: string,
    category: WorkerEarningsEntry['category'],
    gross: number,
    status: WorkerEarningsEntry['status'],
    days: number
  ): WorkerEarningsEntry => {
    const commission = Math.round(gross * 0.12 * 100) / 100;
    return {
      id,
      jobId,
      jobTitle,
      clientName,
      category,
      grossAmount: gross,
      commissionAmount: commission,
      netAmount: Math.round((gross - commission) * 100) / 100,
      status,
      date: daysAgo(days),
      isDemo: true,
    };
  };

  return [
    row('seed-earn-1', 'demo-earn-1', 'Bedroom accent wall & trim (Kololo)', 'Namazzi Harriet', 'painter', ugxToUsd(45000), 'paid', 3),
    row('seed-earn-2', 'demo-earn-2', 'Mount bookshelf & hinges (Ntinda)', 'Wasswa Peter', 'handyman', ugxToUsd(30000), 'paid', 9),
    row('seed-earn-3', 'demo-earn-3', 'Compound weeding & hedge trim (Muyenga)', 'Byaruhanga Moses', 'gardener', ugxToUsd(25000), 'paid', 17),
    row('seed-earn-4', 'demo-earn-4', '1BR apartment deep clean (Bugolobi)', 'Nambi Claire', 'cleaner', ugxToUsd(35000), 'pending', 1),
  ];
}

export function loadWorkerEarnings(uid: string): WorkerEarningsEntry[] {
  const seeded = safeReadJson<boolean>(earningsSeededKey(uid), false);
  if (!seeded) {
    const initial = makeSeedEarnings();
    safeWriteJson(earningsKey(uid), initial);
    safeWriteJson(earningsSeededKey(uid), true);
    return initial;
  }
  const data = safeReadJson<WorkerEarningsEntry[]>(earningsKey(uid), []);
  return Array.isArray(data) ? data : [];
}

export function saveWorkerEarnings(uid: string, items: WorkerEarningsEntry[]): void {
  safeWriteJson(earningsKey(uid), items.slice(0, 120));
}

function makeSeedBookingTasks(uid: string): ActiveBookingTask[] {
  const hrsAgo = (h: number) => new Date(Date.now() - h * 60 * 60 * 1000).toISOString();
  return [
    {
      id: 'seed-task-1',
      jobId: 'demo-open-clean-5',
      title: '1BR apartment move-out deep clean',
      description:
        'Empty apartment in Bugolobi needs kitchen, bathroom, baseboard, and interior window cleaning before handover.',
      category: 'cleaner',
      neighborhood: 'Bugolobi',
      workerId: uid,
      workerName: 'You',
      clientId: 'demo-client-claire',
      clientName: 'Nambi Claire',
      grossAmount: ugxToUsd(35000),
      commissionAmount: ugxToUsd(4200),
      netAmount: ugxToUsd(30800),
      paymentMethod: 'mobile_money',
      paymentAccountHint: '+256 772 341 456',
      paymentStatus: 'escrow_held',
      workerConfirmedDone: false,
      clientConfirmedDone: false,
      rated: false,
      dueLabel: 'Today, 5:00 PM',
      createdAt: hrsAgo(6),
      updatedAt: hrsAgo(4),
      checklist: [
        { id: 'c1', label: 'Confirm arrival & inspect apartment keys', done: true },
        { id: 'c2', label: 'Deep clean kitchen stove, sink & counters', done: true },
        { id: 'c3', label: 'Scrub bathroom tile, mirror & fixtures', done: false },
        { id: 'c4', label: 'Wipe baseboards & interior windows', done: false },
        { id: 'c5', label: 'Final walkthrough photo before handover', done: false },
      ],
    },
    {
      id: 'seed-task-2',
      jobId: 'demo-task-garden',
      title: 'Compound hedge trim & compost spread',
      description:
        'Shaping front compound hedges and refreshing two herb beds in Muyenga.',
      category: 'gardener',
      neighborhood: 'Muyenga',
      workerId: 'demo-worker-moses',
      workerName: 'Byaruhanga Moses',
      clientId: uid,
      clientName: 'You',
      grossAmount: ugxToUsd(25000),
      commissionAmount: ugxToUsd(3000),
      netAmount: ugxToUsd(22000),
      paymentMethod: 'mobile_money',
      paymentAccountHint: '+256 701 445 219',
      paymentStatus: 'escrow_held',
      workerConfirmedDone: true,
      clientConfirmedDone: false,
      rated: false,
      dueLabel: 'Finished today',
      createdAt: hrsAgo(20),
      updatedAt: hrsAgo(1),
      checklist: [
        { id: 'g1', label: 'Trim front compound hedges neatly', done: true },
        { id: 'g2', label: 'Weed both raised herb beds', done: true },
        { id: 'g3', label: 'Spread compost and sweep walkway', done: true },
      ],
    },
  ];
}

export function loadBookingTasks(uid: string): ActiveBookingTask[] {
  const seeded = safeReadJson<boolean>(bookingTasksSeededKey(uid), false);
  if (!seeded) {
    const initial = makeSeedBookingTasks(uid);
    safeWriteJson(bookingTasksKey(uid), initial);
    safeWriteJson(bookingTasksSeededKey(uid), true);
    return initial;
  }
  const data = safeReadJson<ActiveBookingTask[]>(bookingTasksKey(uid), []);
  return Array.isArray(data) ? data : [];
}

export function saveBookingTasks(uid: string, items: ActiveBookingTask[]): void {
  safeWriteJson(bookingTasksKey(uid), items.slice(0, 80));
}

export function loadLocalReviews(uid: string): Review[] {
  const data = safeReadJson<Review[]>(localReviewsKey(uid), []);
  if (!Array.isArray(data)) return [];
  return data.map((r) => ({
    ...r,
    createdAt: r.createdAt ? new Date(r.createdAt) : new Date(),
  }));
}

export function saveLocalReviews(uid: string, items: Review[]): void {
  safeWriteJson(localReviewsKey(uid), items.slice(0, 120));
}

function makeSeedPayouts(): PayoutRecord[] {
  const daysAgo = (d: number) => new Date(Date.now() - d * 24 * 60 * 60 * 1000).toISOString();
  return [
    {
      id: 'seed-payout-1',
      amount: ugxToUsd(35000),
      method: 'mobile_money',
      methodLabel: 'Mobile Money',
      destinationHint: '+256 772 341 456',
      reference: 'FL-PAY-84021',
      status: 'completed',
      note: 'MTN MoMo weekly withdrawal',
      createdAt: daysAgo(7),
      completedAt: daysAgo(7),
      isDemo: true,
    },
    {
      id: 'seed-payout-2',
      amount: ugxToUsd(20000),
      method: 'mobile_money',
      methodLabel: 'Mobile Money',
      destinationHint: '+256 701 445 219',
      reference: 'FL-PAY-83109',
      status: 'completed',
      note: 'Airtel Money payout',
      createdAt: daysAgo(15),
      completedAt: daysAgo(14),
      isDemo: true,
    },
  ];
}

export function loadPayoutRecords(uid: string): PayoutRecord[] {
  const seeded = safeReadJson<boolean>(payoutsSeededKey(uid), false);
  if (!seeded) {
    const initial = makeSeedPayouts();
    safeWriteJson(payoutsKey(uid), initial);
    safeWriteJson(payoutsSeededKey(uid), true);
    return initial;
  }
  const data = safeReadJson<PayoutRecord[]>(payoutsKey(uid), []);
  return Array.isArray(data) ? data : [];
}

export function savePayoutRecords(uid: string, items: PayoutRecord[]): void {
  safeWriteJson(payoutsKey(uid), items.slice(0, 120));
}

export function resizeImageFileToDataUrl(
  file: File,
  maxDimension = 420,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function readVideoFileToDataUrl(file: File, maxBytes = 3.5 * 1024 * 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('video/')) {
      reject(new Error('Please select a valid video file (MP4, WebM, MOV).'));
      return;
    }
    if (file.size > maxBytes) {
      reject(
        new Error(
          'Video is over 3.5 MB for local preview storage. Upload a shorter clip or paste a direct video URL.'
        )
      );
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read video file.'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}

