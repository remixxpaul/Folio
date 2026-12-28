import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  fromFirestoreCategory,
  LIMITS,
  toFirestoreCategory,
  type ClaimMode,
  type GuildRank,
  type Job,
  type JobApplication,
  type JobContact,
  type JobMessage,
  type PayType,
  type PrivateUserInfo,
  type PublicProfile,
  type Review,
  type TradeCategory,
  type Urgency,
  type UserRole,
} from '../types';

function toDate(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

function clampText(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, LIMITS.idMax);
}

function mapJob(id: string, data: Record<string, unknown>): Job {
  return {
    id,
    title: String(data.title ?? ''),
    description: String(data.description ?? ''),
    category: fromFirestoreCategory(data.category),
    neighborhood: String(data.neighborhood ?? ''),
    budget: Number(data.budget ?? 0),
    payType: (data.payType as PayType) ?? 'fixed',
    estimatedDuration: String(data.estimatedDuration ?? ''),
    rank: (data.rank as GuildRank) ?? 'E',
    urgency: (data.urgency as Urgency) ?? 'flexible',
    claimMode: (data.claimMode as ClaimMode) ?? 'instant',
    status: (data.status as Job['status']) ?? 'open',
    customerId: String(data.customerId ?? ''),
    customerName: String(data.customerName ?? ''),
    workerId: String(data.workerId ?? ''),
    workerName: String(data.workerName ?? ''),
    isDemo: Boolean(data.isDemo),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function mapProfile(uid: string, data: Record<string, unknown>): PublicProfile {
  return {
    uid,
    displayName: String(data.displayName ?? ''),
    role: (data.role as UserRole) ?? 'both',
    primaryTrade: fromFirestoreCategory(data.primaryTrade),
    neighborhood: String(data.neighborhood ?? ''),
    bio: String(data.bio ?? ''),
    qualifications: String(data.qualifications ?? ''),
    yearsExperience: Number(data.yearsExperience ?? 0),
    hourlyRate: Number(data.hourlyRate ?? 0),
    available: Boolean(data.available),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function mapApplication(data: Record<string, unknown>): JobApplication {
  return {
    jobId: String(data.jobId ?? ''),
    workerId: String(data.workerId ?? ''),
    workerName: String(data.workerName ?? ''),
    workerTrade: String(data.workerTrade ?? ''),
    workerNeighborhood: String(data.workerNeighborhood ?? ''),
    message: String(data.message ?? ''),
    proposedRate: Number(data.proposedRate ?? 0),
    status: (data.status as JobApplication['status']) ?? 'pending',
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function mapReview(id: string, data: Record<string, unknown>): Review {
  return {
    id,
    jobId: String(data.jobId ?? ''),
    jobTitle: String(data.jobTitle ?? ''),
    reviewerId: String(data.reviewerId ?? ''),
    reviewerName: String(data.reviewerName ?? ''),
    targetUserId: String(data.targetUserId ?? ''),
    rating: Number(data.rating ?? 5),
    comment: String(data.comment ?? ''),
    createdAt: toDate(data.createdAt),
  };
}

function sortByCreatedDesc<T extends { createdAt: Date | null }>(items: T[]): T[] {
  return [...items].sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
}

// --- Public Profiles & Private User Info ---

export async function getPublicProfile(uid: string): Promise<PublicProfile | null> {
  const path = `publicProfiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'publicProfiles', uid));
    if (!snap.exists()) return null;
    return mapProfile(snap.id, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePublicProfile(
  input: {
    displayName: string;
    role: UserRole;
    primaryTrade: TradeCategory;
    neighborhood: string;
    bio: string;
    qualifications: string;
    yearsExperience: number;
    hourlyRate: number;
    available: boolean;
  },
  isExisting: boolean
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in to save a profile.');
  const path = `publicProfiles/${uid}`;
  const cleanPayload = {
    displayName: clampText(input.displayName, LIMITS.displayNameMax) || 'Member',
    role: input.role,
    primaryTrade: toFirestoreCategory(input.primaryTrade),
    neighborhood: clampText(input.neighborhood, LIMITS.neighborhoodMax) || 'Ntinda',
    bio: clampText(input.bio, LIMITS.bioMax),
    qualifications: clampText(input.qualifications, LIMITS.qualificationsMax),
    yearsExperience: Math.max(0, Math.min(60, Math.round(input.yearsExperience))),
    hourlyRate: Math.max(0, Math.min(LIMITS.rateMax, Math.round(input.hourlyRate * 100) / 100)),
    available: Boolean(input.available),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isExisting) {
      await updateDoc(doc(db, 'publicProfiles', uid), cleanPayload);
    } else {
      await setDoc(doc(db, 'publicProfiles', uid), {
        uid,
        ...cleanPayload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function getPrivateUserInfo(uid: string): Promise<PrivateUserInfo | null> {
  const path = `users/${uid}/private/info`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid ?? uid),
      email: String(data.email ?? ''),
      phone: String(data.phone ?? ''),
      streetAddress: String(data.streetAddress ?? ''),
      updatedAt: toDate(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePrivateUserInfo(
  input: { email: string; phone: string; streetAddress: string },
  isExisting: boolean
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in to save contact info.');
  const path = `users/${uid}/private/info`;
  const fields = {
    email: clampText(input.email, LIMITS.emailMax),
    phone: clampText(input.phone, LIMITS.phoneMax),
    streetAddress: clampText(input.streetAddress, LIMITS.addressMax),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isExisting) {
      await updateDoc(doc(db, 'users', uid, 'private', 'info'), fields);
    } else {
      await setDoc(doc(db, 'users', uid, 'private', 'info'), {
        uid,
        ...fields,
      });
    }
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

// --- Notice Board Reads ---

export async function fetchOpenJobs(): Promise<Job[]> {
  const path = 'jobs';
  try {
    const q = query(collection(db, path), where('status', '==', 'open'), limit(60));
    const snap = await getDocs(q);
    return sortByCreatedDesc(snap.docs.map((d) => mapJob(d.id, d.data())));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyPostedJobs(uid: string): Promise<Job[]> {
  const path = 'jobs';
  try {
    const q = query(collection(db, path), where('customerId', '==', uid), limit(60));
    const snap = await getDocs(q);
    return sortByCreatedDesc(snap.docs.map((d) => mapJob(d.id, d.data())));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyAssignedJobs(uid: string): Promise<Job[]> {
  const path = 'jobs';
  try {
    const q = query(collection(db, path), where('workerId', '==', uid), limit(60));
    const snap = await getDocs(q);
    return sortByCreatedDesc(snap.docs.map((d) => mapJob(d.id, d.data())));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchWorkers(): Promise<PublicProfile[]> {
  const path = 'publicProfiles';
  try {
    const q = query(collection(db, path), where('role', 'in', ['worker', 'both']), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapProfile(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchReviews(): Promise<Review[]> {
  const path = 'reviews';
  try {
    const q = query(collection(db, path), where('rating', 'in', [1, 2, 3, 4, 5]), limit(100));
    const snap = await getDocs(q);
    return sortByCreatedDesc(snap.docs.map((d) => mapReview(d.id, d.data())));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// --- Job Mutations ---

export interface JobDraftInput {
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
  streetAddress?: string;
  contactPhone?: string;
  accessNotes?: string;
}

export async function createJob(input: JobDraftInput, customerName: string, isDemo = false): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in to post a job.');
  const jobId = makeDocId('job');
  const jobRef = doc(db, 'jobs', jobId);

  const batch = writeBatch(db);
  batch.set(jobRef, {
    id: jobId,
    title: clampText(input.title, LIMITS.jobTitleMax),
    description: clampText(input.description, LIMITS.jobDescMax),
    category: toFirestoreCategory(input.category),
    neighborhood: clampText(input.neighborhood, LIMITS.neighborhoodMax),
    budget: Math.max(LIMITS.budgetMin, Math.min(LIMITS.budgetMax, Math.round(input.budget * 100) / 100)),
    payType: input.payType,
    estimatedDuration: clampText(input.estimatedDuration, LIMITS.durationMax),
    rank: input.rank,
    urgency: input.urgency,
    claimMode: input.claimMode,
    status: 'open',
    customerId: uid,
    customerName: clampText(customerName, LIMITS.displayNameMax) || 'Neighbor',
    workerId: '',
    workerName: '',
    isDemo,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const addr = clampText(input.streetAddress ?? '', LIMITS.addressMax);
  const phone = clampText(input.contactPhone ?? '', LIMITS.phoneMax);
  const notes = clampText(input.accessNotes ?? '', LIMITS.accessNotesMax);
  if (addr || phone || notes) {
    batch.set(doc(db, 'jobs', jobId, 'private', 'contact'), {
      jobId,
      streetAddress: addr,
      contactPhone: phone,
      accessNotes: notes,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return jobId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `jobs/${jobId}`);
  }
}

export async function updateJobDetails(jobId: string, input: JobDraftInput): Promise<void> {
  const path = `jobs/${jobId}`;
  try {
    await updateDoc(doc(db, 'jobs', jobId), {
      title: clampText(input.title, LIMITS.jobTitleMax),
      description: clampText(input.description, LIMITS.jobDescMax),
      category: toFirestoreCategory(input.category),
      neighborhood: clampText(input.neighborhood, LIMITS.neighborhoodMax),
      budget: Math.max(LIMITS.budgetMin, Math.min(LIMITS.budgetMax, Math.round(input.budget * 100) / 100)),
      payType: input.payType,
      estimatedDuration: clampText(input.estimatedDuration, LIMITS.durationMax),
      rank: input.rank,
      urgency: input.urgency,
      claimMode: input.claimMode,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function claimInstantJob(jobId: string, workerName: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in to claim a job.');
  const path = `jobs/${jobId}`;
  try {
    await updateDoc(doc(db, 'jobs', jobId), {
      status: 'assigned',
      workerId: uid,
      workerName: clampText(workerName, LIMITS.displayNameMax) || 'Worker',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function releaseJob(jobId: string): Promise<void> {
  const path = `jobs/${jobId}`;
  try {
    await updateDoc(doc(db, 'jobs', jobId), {
      status: 'open',
      workerId: '',
      workerName: '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function completeJob(jobId: string): Promise<void> {
  const path = `jobs/${jobId}`;
  try {
    await updateDoc(doc(db, 'jobs', jobId), {
      status: 'completed',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelJob(jobId: string): Promise<void> {
  const path = `jobs/${jobId}`;
  try {
    await updateDoc(doc(db, 'jobs', jobId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Job Private Contact ---

export async function fetchJobContact(jobId: string): Promise<JobContact | null> {
  const path = `jobs/${jobId}/private/contact`;
  try {
    const snap = await getDoc(doc(db, 'jobs', jobId, 'private', 'contact'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      jobId: String(data.jobId ?? jobId),
      streetAddress: String(data.streetAddress ?? ''),
      contactPhone: String(data.contactPhone ?? ''),
      accessNotes: String(data.accessNotes ?? ''),
      updatedAt: toDate(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveJobContact(
  jobId: string,
  input: { streetAddress: string; contactPhone: string; accessNotes: string },
  isExisting: boolean
): Promise<void> {
  const path = `jobs/${jobId}/private/contact`;
  const fields = {
    streetAddress: clampText(input.streetAddress, LIMITS.addressMax),
    contactPhone: clampText(input.contactPhone, LIMITS.phoneMax),
    accessNotes: clampText(input.accessNotes, LIMITS.accessNotesMax),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isExisting) {
      await updateDoc(doc(db, 'jobs', jobId, 'private', 'contact'), fields);
    } else {
      await setDoc(doc(db, 'jobs', jobId, 'private', 'contact'), {
        jobId,
        ...fields,
      });
    }
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

// --- Applications ---

export async function submitApplication(
  jobId: string,
  input: {
    workerName: string;
    workerTrade: string;
    workerNeighborhood: string;
    message: string;
    proposedRate: number;
  }
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in to apply.');
  const path = `jobs/${jobId}/applications/${uid}`;
  try {
    await setDoc(doc(db, 'jobs', jobId, 'applications', uid), {
      jobId,
      workerId: uid,
      workerName: clampText(input.workerName, LIMITS.displayNameMax) || 'Worker',
      workerTrade: clampText(input.workerTrade, 32),
      workerNeighborhood: clampText(input.workerNeighborhood, LIMITS.neighborhoodMax),
      message: clampText(input.message, LIMITS.appMsgMax),
      proposedRate: Math.max(0, Math.min(LIMITS.budgetMax, Math.round(input.proposedRate * 100) / 100)),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function withdrawApplication(jobId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in.');
  const path = `jobs/${jobId}/applications/${uid}`;
  try {
    await updateDoc(doc(db, 'jobs', jobId, 'applications', uid), {
      status: 'withdrawn',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchMyApplication(jobId: string, uid: string): Promise<JobApplication | null> {
  const path = `jobs/${jobId}/applications/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'jobs', jobId, 'applications', uid));
    if (!snap.exists()) return null;
    return mapApplication(snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchJobApplications(jobId: string): Promise<JobApplication[]> {
  const path = `jobs/${jobId}/applications`;
  try {
    const q = query(collection(db, 'jobs', jobId, 'applications'), limit(50));
    const snap = await getDocs(q);
    return sortByCreatedDesc(snap.docs.map((d) => mapApplication(d.data())));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function acceptApplication(
  jobId: string,
  app: JobApplication
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'jobs', jobId), {
    status: 'assigned',
    workerId: app.workerId,
    workerName: clampText(app.workerName, LIMITS.displayNameMax),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'jobs', jobId, 'applications', app.workerId), {
    status: 'accepted',
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `jobs/${jobId}/applications/${app.workerId}`);
  }
}

export async function declineApplication(jobId: string, workerId: string): Promise<void> {
  const path = `jobs/${jobId}/applications/${workerId}`;
  try {
    await updateDoc(doc(db, 'jobs', jobId, 'applications', workerId), {
      status: 'declined',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Messages (Live Sync strictly inside active participant job drawer) ---

export function subscribeJobMessages(
  jobId: string,
  onMessages: (messages: JobMessage[]) => void
): Unsubscribe {
  const path = `jobs/${jobId}/messages`;
  const q = query(collection(db, 'jobs', jobId, 'messages'), limit(80));
  return onSnapshot(
    q,
    (snap) => {
      const items: JobMessage[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          jobId: String(data.jobId ?? jobId),
          senderId: String(data.senderId ?? ''),
          senderName: String(data.senderName ?? ''),
          body: String(data.body ?? ''),
          createdAt: toDate(data.createdAt),
        };
      });
      items.sort((a, b) => (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0));
      onMessages(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function sendJobMessage(jobId: string, senderName: string, body: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in to send messages.');
  const msgId = makeDocId('msg');
  const path = `jobs/${jobId}/messages/${msgId}`;
  try {
    await setDoc(doc(db, 'jobs', jobId, 'messages', msgId), {
      jobId,
      senderId: uid,
      senderName: clampText(senderName, LIMITS.displayNameMax) || 'Member',
      body: clampText(body, LIMITS.messageMax),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Reviews ---

export async function submitReview(input: {
  jobId: string;
  jobTitle: string;
  reviewerName: string;
  targetUserId: string;
  rating: number;
  comment: string;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in to leave a review.');
  const reviewId = `${input.jobId}_${uid}`;
  const path = `reviews/${reviewId}`;
  try {
    await setDoc(doc(db, 'reviews', reviewId), {
      id: reviewId,
      jobId: input.jobId,
      jobTitle: clampText(input.jobTitle, LIMITS.jobTitleMax),
      reviewerId: uid,
      reviewerName: clampText(input.reviewerName, LIMITS.displayNameMax) || 'Member',
      targetUserId: input.targetUserId,
      rating: Math.max(1, Math.min(5, Math.round(input.rating))),
      comment: clampText(input.comment, LIMITS.reviewCommentMax),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Explicit One-Click Sample Board Seeding (idempotent deterministic IDs) ---

const SAMPLE_LISTINGS: Array<JobDraftInput & { key: string }> = [
  {
    key: 'sample-paint-01',
    title: 'Touch up living room wall & door trim',
    description:
      'Refresh our sitting room wall in cream emulsion and touch up the front door frame. Paint and brushes ready on site in Ntinda.',
    category: 'painter',
    neighborhood: 'Ntinda',
    budget: 12,
    payType: 'fixed',
    estimatedDuration: '4 hours',
    rank: 'D',
    urgency: 'this_week',
    claimMode: 'bid',
  },
  {
    key: 'sample-garden-02',
    title: 'Slash compound grass & trim hedge',
    description:
      'Front compound needs slashing and weeding around flower beds before the weekend. Slasher and rake provided on site.',
    category: 'gardener',
    neighborhood: 'Kira',
    budget: 7,
    payType: 'fixed',
    estimatedDuration: '3 hours',
    rank: 'E',
    urgency: 'this_week',
    claimMode: 'instant',
  },
  {
    key: 'sample-nanny-03',
    title: 'Evening babysitting for two kids',
    description:
      'Caring nanny needed from 4:00 PM to 8:00 PM for our 5- and 8-year-old. Homework help and light dinner warming.',
    category: 'nanny',
    neighborhood: 'Bukoto',
    budget: 8,
    payType: 'fixed',
    estimatedDuration: '4 hours',
    rank: 'D',
    urgency: 'flexible',
    claimMode: 'review',
  },
  {
    key: 'sample-handy-04',
    title: 'Mount curtain rods & fix loose lock',
    description:
      'Two steel curtain rods to drill into the wall plus one loose bedroom door lock. Rods and screws already bought.',
    category: 'handyman',
    neighborhood: 'Bugolobi',
    budget: 10,
    payType: 'fixed',
    estimatedDuration: '2 hours',
    rank: 'D',
    urgency: 'urgent',
    claimMode: 'bid',
  },
  {
    key: 'sample-move-05',
    title: 'Help carry sofa & mattress upstairs',
    description:
      'Need two strong hands to carry a sofa and queen mattress up one flight of stairs inside our apartment block in Kansanga.',
    category: 'labourer',
    neighborhood: 'Kansanga',
    budget: 7,
    payType: 'fixed',
    estimatedDuration: '1.5 hours',
    rank: 'E',
    urgency: 'this_week',
    claimMode: 'instant',
  },
  {
    key: 'sample-clean-06',
    title: '1-bedroom flat deep clean & laundry',
    description:
      'Thorough kitchen, bathroom, floor mopping, and light laundry for a tidy 1-bedroom apartment in Muyenga. Soap provided.',
    category: 'cleaner',
    neighborhood: 'Muyenga',
    budget: 9,
    payType: 'fixed',
    estimatedDuration: '4 hours',
    rank: 'E',
    urgency: 'urgent',
    claimMode: 'review',
  },
];

export async function seedSampleBoard(customerName: string): Promise<number> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in to add sample listings.');

  const batch = writeBatch(db);
  let added = 0;

  for (const item of SAMPLE_LISTINGS) {
    const jobRef = doc(db, 'jobs', item.key);
    const existingSnap = await getDoc(jobRef);
    if (!existingSnap.exists()) {
      batch.set(jobRef, {
        id: item.key,
        title: item.title,
        description: item.description,
        category: toFirestoreCategory(item.category),
        neighborhood: item.neighborhood,
        budget: item.budget,
        payType: item.payType,
        estimatedDuration: item.estimatedDuration,
        rank: item.rank,
        urgency: item.urgency,
        claimMode: item.claimMode,
        status: 'open',
        customerId: uid,
        customerName: clampText(customerName, LIMITS.displayNameMax) || 'Guild Member',
        workerId: '',
        workerName: '',
        isDemo: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      added += 1;
    }
  }

  if (added === 0) return 0;
  try {
    await batch.commit();
    return added;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'jobs');
  }
}
