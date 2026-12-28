import { Briefcase, Clock, Lock, Percent, Send, ShieldCheck, Star, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { convertFromUsd, convertToUsd, getCurrencyOption } from '../services/currency';
import {
  acceptApplication,
  cancelJob,
  claimInstantJob,
  completeJob,
  declineApplication,
  fetchJobApplications,
  fetchJobContact,
  fetchMyApplication,
  releaseJob,
  saveJobContact,
  sendJobMessage,
  submitApplication,
  submitReview,
  subscribeJobMessages,
  withdrawApplication,
} from '../services/guildService';
import {
  calculateCommission,
  formatCurrency,
  formatRelativeDate,
  getTradeMeta,
  LIMITS,
  PLATFORM_COMMISSION_PERCENT,
  RANK_GUIDE,
  statusLabel,
  urgencyLabel,
  type AccountMode,
  type ClaimMode,
  type Job,
  type JobApplication,
  type JobContact,
  type JobMessage,
  type NotificationCategory,
  type NotificationStatus,
  type PublicProfile,
  type Review,
} from '../types';
import { BidCountdown, resolveBidDeadline } from './BidCountdown';
import { formatUgandaPhone, validateUgandaPhone } from '../utils/phoneValidation';

export interface NotifyPayload {
  title: string;
  body: string;
  category: NotificationCategory;
  status: NotificationStatus;
  actionTab?: 'home' | 'search' | 'notifications' | 'profile' | 'chat';
  actionLabel?: string;
}

interface JobDetailModalProps {
  job: Job | null;
  currentUid: string | null;
  profile: PublicProfile | null;
  fallbackName: string;
  reviews: Review[];
  accountMode: AccountMode;
  hasWorkerAccount: boolean;
  idVerified?: boolean;
  onOpenVerification?: () => void;
  onSwitchToWorker: () => void;
  onOpenCreateWorker: () => void;
  onLocalParticipate?: (payload: {
    job: Job;
    mode: ClaimMode;
    amount: number;
    status: 'claimed' | 'bid_pending' | 'applied';
    message?: string;
  }) => void;
  onClose: () => void;
  onEdit: (job: Job) => void;
  onRequireAuth: (reason: string) => void;
  onNotify?: (payload: NotifyPayload) => void;
  onDataChanged: (toast?: string) => Promise<void>;
}

export function JobDetailModal({
  job,
  currentUid,
  profile,
  fallbackName,
  reviews,
  accountMode,
  hasWorkerAccount,
  idVerified = false,
  onOpenVerification,
  onSwitchToWorker,
  onOpenCreateWorker,
  onLocalParticipate,
  onClose,
  onEdit,
  onRequireAuth,
  onNotify,
  onDataChanged,
}: JobDetailModalProps) {
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [myApplication, setMyApplication] = useState<JobApplication | null>(null);
  const [contact, setContact] = useState<JobContact | null>(null);
  const [messages, setMessages] = useState<JobMessage[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const activeCurrency = getCurrencyOption();
  const [appMessage, setAppMessage] = useState('');
  const [appRate, setAppRate] = useState('');
  const [editContactOpen, setEditContactOpen] = useState(false);
  const [addrDraft, setAddrDraft] = useState('');
  const [phoneDraft, setPhoneDraft] = useState('');
  const [notesDraft, setNotesDraft] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bannerImgErr, setBannerImgErr] = useState(false);
  const [bidEnded, setBidEnded] = useState(false);

  const isSampleLocalJob = Boolean(job && job.isDemo && job.id.startsWith('demo-open-'));
  const isCustomer = Boolean(job && currentUid && job.customerId === currentUid);
  const isAssignedWorker = Boolean(job && currentUid && job.workerId === currentUid);
  const isParticipant = isCustomer || isAssignedWorker;
  const isBidMode = job?.claimMode === 'bid';
  const acceptsApps = job?.claimMode === 'review' || job?.claimMode === 'bid';
  const actorName = profile?.displayName || fallbackName || 'Member';

  const existingMyReview =
    job && currentUid
      ? reviews.find((r) => r.jobId === job.id && r.reviewerId === currentUid) ?? null
      : null;

  useEffect(() => {
    setBannerImgErr(false);
    setError(null);
    setEditContactOpen(false);
    setMessageInput('');
    setReviewRating(5);
    setReviewComment('');
    if (!job) {
      setBidEnded(false);
      return;
    }
    const alreadyEnded =
      job.claimMode === 'bid' && Date.now() >= resolveBidDeadline(job).endsAtMs;
    setBidEnded(alreadyEnded);
    setAppRate(
      job.claimMode === 'bid'
        ? String(Math.max(1, Math.round(convertFromUsd(job.budget * 0.9))))
        : String(Math.max(1, Math.round(convertFromUsd(job.budget))))
    );
    setAppMessage('');
  }, [job]);

  useEffect(() => {
    if (!job || job.claimMode !== 'bid' || job.status !== 'open') return;
    const check = () => {
      if (Date.now() >= resolveBidDeadline(job).endsAtMs) {
        setBidEnded(true);
      }
    };
    check();
    const id = window.setInterval(check, 1000);
    return () => window.clearInterval(id);
  }, [job]);

  useEffect(() => {
    if (!job || !currentUid || isSampleLocalJob) {
      setApplications([]);
      setMyApplication(null);
      setContact(null);
      setMessages([]);
      return;
    }

    let cancelled = false;
    const loadExtras = async () => {
      try {
        if (isCustomer && acceptsApps) {
          const apps = await fetchJobApplications(job.id);
          // Sort reverse bids lowest-price first!
          const sorted =
            job.claimMode === 'bid'
              ? [...apps].sort((a, b) => a.proposedRate - b.proposedRate)
              : apps;
          if (!cancelled) setApplications(sorted);
        } else if (!isCustomer && acceptsApps) {
          const mine = await fetchMyApplication(job.id, currentUid);
          if (!cancelled) setMyApplication(mine);
        } else if (!cancelled) {
          setApplications([]);
          setMyApplication(null);
        }

        if (isParticipant) {
          const privateInfo = await fetchJobContact(job.id);
          if (!cancelled) {
            setContact(privateInfo);
            setAddrDraft(privateInfo?.streetAddress ?? '');
            setPhoneDraft(privateInfo?.contactPhone ?? '');
            setNotesDraft(privateInfo?.accessNotes ?? '');
          }
        } else if (!cancelled) {
          setContact(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not load job details.');
        }
      }
    };
    void loadExtras();

    let unsub: (() => void) | undefined;
    if (isParticipant && job.workerId) {
      unsub = subscribeJobMessages(job.id, (items) => {
        if (!cancelled) setMessages(items);
      });
    } else {
      setMessages([]);
    }

    return () => {
      cancelled = true;
      if (unsub) unsub();
    };
  }, [job, currentUid, isCustomer, isParticipant, acceptsApps, isSampleLocalJob]);

  if (!job) return null;

  const trade = getTradeMeta(job.category);
  const rankMeta = RANK_GUIDE[job.rank];
  const pendingBids = applications.filter((a) => a.status === 'pending');
  const lowestBidId = isBidMode && pendingBids.length > 0 ? pendingBids[0].workerId : null;

  const runAction = async (fn: () => Promise<void>, successToast?: string) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await onDataChanged(successToast);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleInstantClaim = () => {
    if (!currentUid) {
      onRequireAuth('Log in to claim this job.');
      return;
    }
    if (!idVerified) {
      setError('Verify your national ID before claiming jobs.');
      return;
    }
    if (isSampleLocalJob) {
      onLocalParticipate?.({
        job,
        mode: 'instant',
        amount: job.budget,
        status: 'claimed',
      });
      onNotify?.({
        title: 'Job claimed (Worker mode)',
        body: `You claimed "${job.title}". A pending payout entry was added to your Finance ledger.`,
        category: 'job',
        status: 'completed',
        actionTab: 'profile',
        actionLabel: 'Open profile',
      });
      void onDataChanged('Job claimed! Added to your Worker board.');
      return;
    }
    void runAction(async () => {
      await claimInstantJob(job.id, actorName);
      onLocalParticipate?.({
        job,
        mode: 'instant',
        amount: job.budget,
        status: 'claimed',
      });
      onNotify?.({
        title: 'Job claimed',
        body: `You claimed "${job.title}". Check private contact details inside your jobs.`,
        category: 'job',
        status: 'completed',
        actionTab: 'profile',
        actionLabel: 'View job',
      });
    }, 'Job claimed. Coordinate details below.');
  };

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBidMode) {
      const { endsAtMs } = resolveBidDeadline(job);
      if (bidEnded || Date.now() >= endsAtMs || job.status !== 'open') {
        setBidEnded(true);
        setError('Bidding time has ended. New bids are no longer accepted.');
        return;
      }
    }
    if (!currentUid) {
      onRequireAuth(isBidMode ? 'Log in to place your bid.' : 'Log in to apply for this job.');
      return;
    }
    if (!idVerified) {
      setError('Verify your national ID before submitting bids or applications.');
      return;
    }
    if (appMessage.trim().length < LIMITS.appMsgMin) {
      setError(`Please include at least ${LIMITS.appMsgMin} characters with your qualifications or availability.`);
      return;
    }
    const parsedRate = Math.round(convertToUsd(Number(appRate)) * 100) / 100;
    if (!Number.isFinite(parsedRate) || parsedRate <= 0) {
      setError('Enter a valid positive bid amount.');
      return;
    }
    if (isBidMode && parsedRate > job.budget + 0.05) {
      setError(`Your bid must be at or below the client's ceiling of ${formatCurrency(job.budget)}.`);
      return;
    }
    if (isSampleLocalJob) {
      setMyApplication({
        jobId: job.id,
        workerId: currentUid,
        workerName: actorName,
        workerTrade: profile ? getTradeMeta(profile.primaryTrade).workerLabel : 'Worker',
        workerNeighborhood: profile?.neighborhood || job.neighborhood,
        message: appMessage,
        proposedRate: parsedRate,
        status: 'pending',
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      onLocalParticipate?.({
        job,
        mode: job.claimMode,
        amount: parsedRate,
        status: isBidMode ? 'bid_pending' : 'applied',
        message: appMessage,
      });
      onNotify?.({
        title: isBidMode ? 'Bid submitted' : 'Application sent',
        body: `Your offer of ${formatCurrency(parsedRate)} for "${job.title}" is pending review.`,
        category: 'request_sent',
        status: 'pending',
        actionTab: 'notifications',
        actionLabel: 'View alerts',
      });
      void onDataChanged(isBidMode ? 'Bid submitted!' : 'Application sent!');
      return;
    }
    await runAction(async () => {
      await submitApplication(job.id, {
        workerName: actorName,
        workerTrade: profile ? getTradeMeta(profile.primaryTrade).workerLabel : 'Worker',
        workerNeighborhood: profile?.neighborhood || job.neighborhood,
        message: appMessage,
        proposedRate: parsedRate,
      });
      const mine = await fetchMyApplication(job.id, currentUid);
      setMyApplication(mine);
      onLocalParticipate?.({
        job,
        mode: job.claimMode,
        amount: parsedRate,
        status: isBidMode ? 'bid_pending' : 'applied',
        message: appMessage,
      });
      onNotify?.({
        title: isBidMode ? 'Bid submitted' : 'Application sent',
        body: isBidMode
          ? `Your offer of ${formatCurrency(parsedRate)} for "${job.title}" is pending client review.`
          : `Your request for "${job.title}" was sent to ${job.customerName}.`,
        category: 'request_sent',
        status: 'pending',
        actionTab: 'home',
        actionLabel: 'View board',
      });
    }, isBidMode ? 'Bid submitted.' : 'Application sent.');
  };

  const handleWithdraw = () => {
    if (!currentUid) return;
    if (isBidMode && (bidEnded || Date.now() >= resolveBidDeadline(job).endsAtMs)) {
      setBidEnded(true);
      setError('Auction has ended — bids can no longer be withdrawn.');
      return;
    }
    void runAction(async () => {
      await withdrawApplication(job.id);
      const mine = await fetchMyApplication(job.id, currentUid);
      setMyApplication(mine);
      onNotify?.({
        title: isBidMode ? 'Bid withdrawn' : 'Application withdrawn',
        body: `You withdrew your offer on "${job.title}".`,
        category: 'job',
        status: 'info',
      });
    }, isBidMode ? 'Bid withdrawn.' : 'Application withdrawn.');
  };

  const handleAcceptApp = (app: JobApplication) => {
    void runAction(async () => {
      await acceptApplication(job.id, app);
      const apps = await fetchJobApplications(job.id);
      setApplications(
        isBidMode ? [...apps].sort((a, b) => a.proposedRate - b.proposedRate) : apps
      );
      onNotify?.({
        title: isBidMode ? 'Bid accepted' : 'Worker assigned',
        body: `${app.workerName} was selected for "${job.title}" at ${formatCurrency(app.proposedRate)}.`,
        category: 'bid_finished',
        status: 'completed',
        actionTab: 'profile',
        actionLabel: 'View job',
      });
    }, `${app.workerName} selected at ${formatCurrency(app.proposedRate)}.`);
  };

  const handleDeclineApp = (workerId: string) => {
    const declined = applications.find((a) => a.workerId === workerId);
    void runAction(async () => {
      await declineApplication(job.id, workerId);
      const apps = await fetchJobApplications(job.id);
      setApplications(
        isBidMode ? [...apps].sort((a, b) => a.proposedRate - b.proposedRate) : apps
      );
      onNotify?.({
        title: 'Offer rejected',
        body: `Declined ${declined?.workerName ? `${declined.workerName}'s` : 'the'} offer on "${job.title}".`,
        category: 'request_rejected',
        status: 'rejected',
      });
    }, 'Offer declined.');
  };

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    let formattedPhone = '';
    if (phoneDraft.trim()) {
      const check = validateUgandaPhone(phoneDraft, false);
      if (!check.valid) {
        setError(check.error || 'Enter a valid Ugandan phone number (+256 7XX XXX XXX).');
        return;
      }
      formattedPhone = formatUgandaPhone(phoneDraft);
    }
    void runAction(async () => {
      await saveJobContact(
        job.id,
        {
          streetAddress: addrDraft,
          contactPhone: formattedPhone,
          accessNotes: notesDraft,
        },
        Boolean(contact)
      );
      const fresh = await fetchJobContact(job.id);
      setContact(fresh);
      setEditContactOpen(false);
      onNotify?.({
        title: 'Contact details saved',
        body: `Private address details updated for "${job.title}".`,
        category: 'job',
        status: 'completed',
      });
    }, 'Private location details saved.');
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = messageInput.trim();
    if (!trimmed) return;
    setBusy(true);
    setError(null);
    try {
      await sendJobMessage(job.id, actorName, trimmed);
      setMessageInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send message.');
    } finally {
      setBusy(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUid) return;
    const targetUserId = isCustomer ? job.workerId : job.customerId;
    if (!targetUserId) return;
    await runAction(
      async () => {
        await submitReview({
          jobId: job.id,
          jobTitle: job.title,
          reviewerName: actorName,
          targetUserId,
          rating: reviewRating,
          comment: reviewComment,
        });
        onNotify?.({
          title: 'Review posted',
          body: `You left a ${reviewRating}-star review for "${job.title}".`,
          category: 'review',
          status: 'completed',
        });
      },
      'Review posted.'
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-black/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="job-detail-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl h-full bg-white dark:bg-[#171514] border-l border-[#E8E2DC] dark:border-[#2B2825] overflow-y-auto flex flex-col animate-drawer-slide folio-shadow"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-44 ambient-plum-card shrink-0 overflow-hidden border-b border-[#E8E2DC] dark:border-[#2B2825]">
          {trade.imageUrl && !bannerImgErr ? (
            <img
              src={trade.imageUrl}
              alt={`${trade.label} workspace`}
              referrerPolicy="no-referrer"
              onError={() => setBannerImgErr(true)}
              className="w-full h-full object-cover opacity-85"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0E0E0F]/85 via-[#0E0E0F]/35 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close job details"
            className="absolute top-4 right-4 z-10 p-2 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="absolute bottom-4 left-6 right-6 flex items-end justify-between gap-3 text-white">
            <p className="text-xs font-medium text-white/90 truncate min-w-0">
              {trade.label} · {job.neighborhood} · {statusLabel(job.status)}
            </p>
            <span className="font-mono text-xs font-semibold text-[#D49B45] whitespace-nowrap shrink-0">
              {isBidMode ? 'Reverse bid' : rankMeta.label}
            </span>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-7 flex-1">
          {error && (
            <div className="p-3 rounded-xl bg-[#FDF2F4] dark:bg-[#331820] border border-[#F0C8D2] dark:border-[#602C3B] text-xs text-[#9E2442] dark:text-[#F6A6B8] break-words">
              {error}
            </div>
          )}

          <div>
            <h2 id="job-detail-title" className="text-2xl sm:text-3xl font-bold text-[#14110F] dark:text-white mb-3 leading-tight">
              {job.title}
            </h2>
            <p className="text-sm text-[#61564E] dark:text-[#A99E95] leading-relaxed whitespace-pre-line">
              {job.description}
            </p>
          </div>

          {isBidMode && job.status === 'open' && (
            <div className="p-4 rounded-2xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E8E2DC] dark:border-[#2B2825] space-y-1.5">
              <p className="text-xs font-semibold text-[#14110F] dark:text-white">
                {bidEnded ? 'Bid auction closed' : 'Bid auction countdown'}
              </p>
              <BidCountdown job={job} onStatusChange={setBidEnded} />
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[#EFEAE4] dark:border-[#282421]">
            <div className="min-w-0">
              <p className="text-base sm:text-lg font-bold text-[#14110F] dark:text-white tabular-nums leading-tight break-words">
                {formatCurrency(job.budget)}
              </p>
              <p className="text-xs text-[#61564E] dark:text-[#A99E95] mt-0.5">
                {isBidMode ? 'Max ceiling' : job.payType === 'hourly' ? 'Per hour' : 'Fixed total'}
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#14110F] dark:text-white">{job.estimatedDuration}</p>
              <p className="text-xs text-[#61564E] dark:text-[#A99E95]">Duration</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#14110F] dark:text-white">{urgencyLabel(job.urgency)}</p>
              <p className="text-xs text-[#61564E] dark:text-[#A99E95]">Timeline</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#14110F] dark:text-white">
                {isBidMode ? 'Lowest bid' : job.claimMode === 'instant' ? 'Instant claim' : 'Review'}
              </p>
              <p className="text-xs text-[#61564E] dark:text-[#A99E95]">
                Posted {formatRelativeDate(job.createdAt)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 text-sm">
            <div>
              <span className="text-[#61564E] dark:text-[#A99E95]">Client </span>
              <span className="font-semibold text-[#14110F] dark:text-white">
                {isCustomer ? `${job.customerName} (You)` : job.customerName}
              </span>
            </div>
            {job.workerName && (
              <div>
                <span className="text-[#61564E] dark:text-[#A99E95]">Assigned to </span>
                <span className="font-semibold text-[#B43B1A] dark:text-[#FB923C]">
                  {isAssignedWorker ? `${job.workerName} (You)` : job.workerName}
                </span>
              </div>
            )}
          </div>

          {isCustomer && (job.status === 'open' || job.status === 'assigned') && (
            <div className="p-4 rounded-2xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E8E2DC] dark:border-[#2B2825] flex flex-wrap items-center gap-3">
              {job.status === 'open' && (
                <button
                  type="button"
                  onClick={() => onEdit(job)}
                  disabled={busy}
                  className="px-4 py-2 text-sm font-medium bg-white dark:bg-[#19231D] border border-[#E5DDD5] dark:border-[#2B2825] text-[#14110F] dark:text-white rounded-xl cursor-pointer"
                >
                  Edit job
                </button>
              )}
              {job.status === 'assigned' && (
                <button
                  type="button"
                  onClick={() =>
                    void runAction(async () => {
                      await completeJob(job.id);
                      onNotify?.({
                        title: isBidMode ? 'Bid finished' : 'Job completed',
                        body: `"${job.title}" is now marked completed.`,
                        category: 'bid_finished',
                        status: 'completed',
                        actionTab: 'profile',
                        actionLabel: 'Leave review',
                      });
                    }, 'Job marked complete.')
                  }
                  disabled={busy}
                  className="px-4 py-2 text-sm font-semibold bg-[#B43B1A] hover:bg-[#993014] text-white rounded-xl cursor-pointer"
                >
                  Mark complete
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  void runAction(async () => {
                    await cancelJob(job.id);
                    onNotify?.({
                      title: 'Job cancelled',
                      body: `"${job.title}" was cancelled.`,
                      category: 'request_rejected',
                      status: 'rejected',
                    });
                  }, 'Job cancelled.')
                }
                disabled={busy}
                className="px-4 py-2 text-sm font-medium text-[#9E2442] dark:text-[#F6A6B8] hover:bg-[#FDF2F4] dark:hover:bg-[#331820] rounded-xl cursor-pointer ml-auto"
              >
                Cancel job
              </button>
            </div>
          )}

          {/* Client Restriction vs Worker Bid / Apply / Instant Claim */}
          {!isCustomer && job.status === 'open' && accountMode === 'client' ? (
            <div className="p-5 rounded-2xl bg-[#FFF1E8] dark:bg-[#18241D] border border-[#CADAC9] dark:border-[#3D2B22] space-y-3">
              <div className="flex items-start gap-3">
                <Briefcase className="w-5 h-5 text-[#B43B1A] mt-0.5 shrink-0" />
                <div>
                  <h3 className="text-sm font-semibold text-[#14110F] dark:text-white">
                    Client accounts cannot take jobs or place bids
                  </h3>
                  <p className="text-xs text-[#61564E] dark:text-[#C5B3A6] mt-1 leading-relaxed">
                    In Client mode you can post jobs, open bids, and book workers directly.{' '}
                    {hasWorkerAccount
                      ? 'Switch to your Worker account to claim jobs or submit competing bids.'
                      : 'Create a Worker account inside your profile to unlock bidding and earnings tracking.'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {hasWorkerAccount ? (
                  <button
                    type="button"
                    onClick={() => {
                      onSwitchToWorker();
                    }}
                    className="px-4 py-2 text-xs font-semibold bg-[#B43B1A] hover:bg-[#993014] text-white rounded-xl cursor-pointer transition-colors"
                  >
                    Switch to Worker account
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCreateWorker();
                    }}
                    className="px-4 py-2 text-xs font-semibold bg-[#B43B1A] hover:bg-[#993014] text-white rounded-xl cursor-pointer transition-colors"
                  >
                    Create worker account
                  </button>
                )}
              </div>
            </div>
          ) : !isCustomer && job.status === 'open' && !idVerified ? (
            <div className="p-5 rounded-2xl bg-[#FFF6EE] dark:bg-[#2A1B14] border border-[#F0D5BC] dark:border-[#5C341E] space-y-3">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#B43B1A] dark:text-[#FB923C] mt-0.5 shrink-0" />
                <div>
                  <h3 className="text-sm font-semibold text-[#14110F] dark:text-white">
                    Verify your ID to work and get paid
                  </h3>
                  <p className="text-xs text-[#61564E] dark:text-[#C5B3A6] mt-1 leading-relaxed">
                    Upload a clear photo of your Ugandan National ID or Passport before claiming jobs, placing bids, or receiving payouts.
                  </p>
                </div>
              </div>
              {onOpenVerification && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenVerification();
                  }}
                  className="px-4 py-2 text-xs font-semibold bg-[#B43B1A] hover:bg-[#993014] text-white rounded-xl cursor-pointer transition-colors"
                >
                  Open ID verification
                </button>
              )}
            </div>
          ) : !isCustomer && job.status === 'open' && (
            <div className="p-5 rounded-2xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E8E2DC] dark:border-[#2B2825] space-y-4">
              {job.claimMode === 'instant' ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="text-sm font-semibold text-[#14110F] dark:text-white">
                        Ready to take this job?
                      </h3>
                      <p className="text-xs text-[#61564E] dark:text-[#A99E95] mt-0.5">
                        Claim instantly to lock in the task and add it to your Finance ledger.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleInstantClaim}
                      disabled={busy}
                      className="px-5 py-2.5 text-sm font-semibold bg-[#B43B1A] hover:bg-[#993014] text-white rounded-xl disabled:opacity-60 cursor-pointer whitespace-nowrap"
                    >
                      {busy ? 'Claiming...' : 'Take job'}
                    </button>
                  </div>
                  <p className="text-[11px] text-[#61564E] dark:text-[#A99E95] flex items-center gap-1.5 pt-2 border-t border-[#E8E2DC] dark:border-[#282421] tabular-nums">
                    <Percent className="w-3.5 h-3.5 text-[#B43B1A] shrink-0" />
                    <span>
                      Est. payout after {PLATFORM_COMMISSION_PERCENT}% commission:{' '}
                      <strong className="font-mono text-[#B43B1A] dark:text-[#FB923C]">
                        {formatCurrency(calculateCommission(job.budget).net)}
                      </strong>{' '}
                      (fee {formatCurrency(calculateCommission(job.budget).commission)})
                    </span>
                  </p>
                </div>
              ) : myApplication && myApplication.status === 'pending' ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#14110F] dark:text-white">
                      {isBidMode
                        ? bidEnded
                          ? 'Auction closed · bid submitted'
                          : 'Your bid is live'
                        : 'Application submitted'}
                    </h3>
                    <span className="text-xs font-mono text-[#A86E18] dark:text-[#D49B45]">
                      {isBidMode && bidEnded ? 'Closed' : 'Pending'}
                    </span>
                  </div>
                  <p className="text-sm text-[#61564E] dark:text-[#A99E95]">{myApplication.message}</p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-sm font-semibold text-[#14110F] dark:text-white tabular-nums">
                      {formatCurrency(myApplication.proposedRate)}{' '}
                      <span className="text-xs font-normal text-[#61564E] dark:text-[#A99E95]">
                        {job.payType === 'hourly' ? '/ hr' : 'total'}
                      </span>
                    </span>
                    {!(isBidMode && bidEnded) && (
                      <button
                        type="button"
                        onClick={handleWithdraw}
                        disabled={busy}
                        className="text-xs font-medium text-[#9E2442] dark:text-[#F6A6B8] hover:underline cursor-pointer"
                      >
                        Withdraw
                      </button>
                    )}
                  </div>
                </div>
              ) : myApplication ? (
                <p className="text-sm text-[#61564E] dark:text-[#A99E95]">
                  Status: {myApplication.status}.
                </p>
              ) : isBidMode && bidEnded ? (
                <div className="rounded-xl bg-[#EFEAE4] dark:bg-[#191716] border border-[#DDD4CA] dark:border-[#322C28] p-4 flex items-start gap-3">
                  <div className="w-9 h-9 rounded-full bg-white dark:bg-[#262220] border border-[#DDD4CA] dark:border-[#3A332F] flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4 text-[#6B5F57] dark:text-[#A0948B]" />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-sm font-semibold text-[#14110F] dark:text-white">
                      Bidding time has ended
                    </h3>
                    <p className="text-xs text-[#61564E] dark:text-[#A99E95] leading-relaxed">
                      This reverse-bid auction is closed. No new bids can be submitted after the countdown expires.
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleApplySubmit} className="space-y-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#14110F] dark:text-white">
                      {isBidMode ? 'Place a competing bid' : 'Apply for this job'}
                    </h3>
                    {isBidMode && (
                      <p className="text-xs text-[#61564E] dark:text-[#A99E95] mt-0.5 tabular-nums">
                        Offer your lowest fair price at or below {formatCurrency(job.budget)}.
                      </p>
                    )}
                  </div>
                  <textarea
                    rows={3}
                    maxLength={LIMITS.appMsgMax}
                    value={appMessage}
                    onChange={(e) => setAppMessage(e.target.value)}
                    placeholder="Share your qualifications, tools, and availability..."
                    className="w-full p-3 text-sm bg-white dark:bg-[#171514] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#B43B1A]"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="flex flex-wrap items-center gap-2 text-xs text-[#61564E] dark:text-[#A99E95]">
                      <span>
                        {isBidMode
                          ? `Your bid (${activeCurrency.code})`
                          : `Proposed rate (${activeCurrency.code})`}
                      </span>
                      <input
                        type="number"
                        min={1}
                        step={activeCurrency.decimals === 0 ? '500' : 'any'}
                        max={
                          isBidMode
                            ? Math.ceil(convertFromUsd(job.budget))
                            : Math.floor(convertFromUsd(LIMITS.budgetMax))
                        }
                        value={appRate}
                        onChange={(e) => setAppRate(e.target.value)}
                        className="w-32 h-10 px-3 text-sm tabular-nums bg-white dark:bg-[#171514] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                      />
                      {Number(appRate) > 0 && (
                        <span className="font-semibold text-[#14110F] dark:text-white tabular-nums">
                          = {formatCurrency(convertToUsd(Number(appRate)))}
                        </span>
                      )}
                    </label>
                    <button
                      type="submit"
                      disabled={busy || (isBidMode && bidEnded)}
                      className="px-5 py-2.5 text-sm font-semibold bg-[#B43B1A] hover:bg-[#993014] text-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {busy
                        ? 'Sending...'
                        : isBidMode && bidEnded
                          ? 'Auction ended'
                          : isBidMode
                            ? 'Submit bid'
                            : 'Apply'}
                    </button>
                  </div>
                  {Number(appRate) > 0 && (
                    <p className="text-[11px] text-[#61564E] dark:text-[#A99E95] flex items-center gap-1.5 pt-2 border-t border-[#E8E2DC] dark:border-[#282421] tabular-nums">
                      <Percent className="w-3.5 h-3.5 text-[#B43B1A] shrink-0" />
                      <span>
                        Net take-home after {PLATFORM_COMMISSION_PERCENT}% commission:{' '}
                        <strong className="text-[#B43B1A] dark:text-[#FB923C]">
                          {formatCurrency(calculateCommission(convertToUsd(Number(appRate))).net)}
                        </strong>{' '}
                        (fee {formatCurrency(calculateCommission(convertToUsd(Number(appRate))).commission)})
                      </span>
                    </p>
                  )}
                </form>
              )}
            </div>
          )}

          {isAssignedWorker && job.status === 'assigned' && (
            <div className="p-4 rounded-2xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E8E2DC] dark:border-[#2B2825] flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[#61564E] dark:text-[#A99E95]">
                You are assigned to this job. The client marks it complete once finished.
              </p>
              <button
                type="button"
                onClick={() =>
                  void runAction(async () => {
                    await releaseJob(job.id);
                    onNotify?.({
                      title: 'Job released',
                      body: `"${job.title}" was returned to the open board.`,
                      category: 'job',
                      status: 'info',
                    });
                  }, 'Job released.')
                }
                disabled={busy}
                className="px-4 py-2 text-xs font-medium text-[#9E2442] dark:text-[#F6A6B8] rounded-xl cursor-pointer"
              >
                Release job
              </button>
            </div>
          )}

          {/* Client Bid / Applicant Comparison Queue */}
          {isCustomer && acceptsApps && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#14110F] dark:text-white">
                  {isBidMode ? `Competing bids (${applications.length})` : `Applicants (${applications.length})`}
                </h3>
                {isBidMode && applications.length > 0 && (
                  <span className="text-xs text-[#B43B1A] dark:text-[#FB923C]">
                    Sorted lowest first
                  </span>
                )}
              </div>

              {applications.length === 0 ? (
                <p className="text-sm text-[#61564E] dark:text-[#A99E95]">
                  {isBidMode
                    ? 'No bids submitted yet. Workers will compete below your ceiling while the job is open.'
                    : 'No worker applications yet.'}
                </p>
              ) : (
                <div className="divide-y divide-[#EFEAE4] dark:divide-[#282421] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl bg-white dark:bg-[#0E0E0F]">
                  {applications.map((app) => {
                    const isLowest = lowestBidId === app.workerId;
                    const savings = isBidMode ? Math.max(0, job.budget - app.proposedRate) : 0;
                    return (
                      <div key={app.workerId} className="p-4 space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-[#14110F] dark:text-white">
                              {app.workerName}
                              {isLowest && (
                                <span className="ml-2 text-xs font-mono text-[#B43B1A] dark:text-[#FB923C]">
                                  Lowest bid
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-[#61564E] dark:text-[#A99E95]">
                              {app.workerTrade} · {app.workerNeighborhood}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-mono text-base font-semibold text-[#14110F] dark:text-white tabular-nums">
                              {formatCurrency(app.proposedRate)}
                            </p>
                            {isBidMode && savings > 0 && (
                              <p className="text-[11px] font-mono text-[#B43B1A] dark:text-[#FB923C] tabular-nums">
                                Save {formatCurrency(savings)}
                              </p>
                            )}
                          </div>
                        </div>
                        <p className="text-sm text-[#61564E] dark:text-[#A99E95]">{app.message}</p>
                        {job.status === 'open' && app.status === 'pending' ? (
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => handleAcceptApp(app)}
                              disabled={busy}
                              className="px-4 py-1.5 text-xs font-semibold bg-[#B43B1A] hover:bg-[#993014] text-white rounded-xl cursor-pointer"
                            >
                              {isBidMode ? 'Accept bid' : 'Assign worker'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeclineApp(app.workerId)}
                              disabled={busy}
                              className="px-3.5 py-1.5 text-xs font-medium text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white rounded-xl cursor-pointer"
                            >
                              Decline
                            </button>
                          </div>
                        ) : (
                          <p className="text-xs font-mono text-[#A86E18] dark:text-[#D49B45] capitalize">
                            {app.status}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Private Contact */}
          {isParticipant && (
            <div className="p-5 rounded-2xl ambient-plum-card border border-[#EED9CB] dark:border-[#3D2B22] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#B43B1A]" />
                  <h3 className="text-sm font-semibold text-[#14110F] dark:text-white">
                    Private address &amp; contact
                  </h3>
                </div>
                {isCustomer && !editContactOpen && (
                  <button
                    type="button"
                    onClick={() => setEditContactOpen(true)}
                    className="text-xs font-semibold text-[#B43B1A] dark:text-[#FB923C] hover:underline cursor-pointer"
                  >
                    {contact ? 'Edit' : 'Add details'}
                  </button>
                )}
              </div>

              {editContactOpen ? (
                <form onSubmit={handleSaveContact} className="space-y-3">
                  <input
                    type="text"
                    maxLength={LIMITS.addressMax}
                    value={addrDraft}
                    onChange={(e) => setAddrDraft(e.target.value)}
                    placeholder="Street address or gate code"
                    className="w-full h-10 px-3 text-sm bg-white dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                  />
                  <input
                    type="tel"
                    maxLength={LIMITS.phoneMax}
                    value={phoneDraft}
                    onChange={(e) => setPhoneDraft(e.target.value)}
                    placeholder="+256 772 123 456"
                    className="w-full h-10 px-3 text-sm bg-white dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                  />
                  <input
                    type="text"
                    maxLength={LIMITS.accessNotesMax}
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    placeholder="Parking, pets, or entry notes"
                    className="w-full h-10 px-3 text-sm bg-white dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={busy}
                      className="px-4 py-1.5 text-xs font-semibold bg-[#B43B1A] text-white rounded-xl cursor-pointer"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditContactOpen(false)}
                      className="px-3 py-1.5 text-xs font-medium text-[#61564E] dark:text-[#A99E95] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : contact && (contact.streetAddress || contact.contactPhone || contact.accessNotes) ? (
                <div className="text-sm text-[#14110F] dark:text-[#F2F1EA] space-y-1">
                  {contact.streetAddress && <p><span className="text-[#61564E] dark:text-[#C5B3A6]">Address: </span>{contact.streetAddress}</p>}
                  {contact.contactPhone && <p><span className="text-[#61564E] dark:text-[#C5B3A6]">Phone: </span>{contact.contactPhone}</p>}
                  {contact.accessNotes && <p><span className="text-[#61564E] dark:text-[#C5B3A6]">Notes: </span>{contact.accessNotes}</p>}
                </div>
              ) : (
                <p className="text-xs text-[#61564E] dark:text-[#C5B3A6]">
                  Visible only to you and the assigned worker.
                </p>
              )}
            </div>
          )}

          {/* Live Messages */}
          {isParticipant && job.workerId && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#14110F] dark:text-white">Messages</h3>
              <div className="border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl bg-[#F6F5F2] dark:bg-[#0E0E0F] p-4 max-h-60 overflow-y-auto space-y-3">
                {messages.length === 0 ? (
                  <p className="text-xs text-[#61564E] dark:text-[#A0948B] text-center py-4">
                    Share timing, supplies, or quick questions here.
                  </p>
                ) : (
                  messages.map((msg) => {
                    const mine = msg.senderId === currentUid;
                    return (
                      <div key={msg.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                        <span className="text-[11px] text-[#6B5F57] dark:text-[#A0948B] mb-0.5">
                          {mine ? 'You' : msg.senderName} · {formatRelativeDate(msg.createdAt)}
                        </span>
                        <div
                          className={`px-3.5 py-2 rounded-xl text-sm max-w-[85%] ${
                            mine
                              ? 'bg-[#B43B1A] text-white'
                              : 'bg-white dark:bg-[#1E181C] border border-[#E8E2DC] dark:border-[#2B2825] text-[#14110F] dark:text-white'
                          }`}
                        >
                          {msg.body}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              <form onSubmit={handleSendMessage} className="flex gap-2">
                <input
                  type="text"
                  maxLength={LIMITS.messageMax}
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 h-10 px-3.5 text-sm bg-white dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                />
                <button
                  type="submit"
                  disabled={busy || !messageInput.trim()}
                  className="px-4 h-10 bg-[#B43B1A] text-white rounded-xl hover:bg-[#993014] disabled:opacity-50 inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </div>
          )}

          {/* Review */}
          {isParticipant && job.status === 'completed' && job.workerId && (
            <div className="p-5 rounded-2xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E8E2DC] dark:border-[#2B2825] space-y-3">
              <h3 className="text-sm font-semibold text-[#14110F] dark:text-white">
                {existingMyReview ? 'Your review' : `Review ${isCustomer ? job.workerName : job.customerName}`}
              </h3>
              {existingMyReview ? (
                <div className="space-y-1">
                  <p className="flex items-center gap-1 font-mono text-sm text-[#A86E18] dark:text-[#D49B45]">
                    <Star className="w-4 h-4 fill-current" />
                    {existingMyReview.rating}.0 / 5
                  </p>
                  {existingMyReview.comment && (
                    <p className="text-sm text-[#61564E] dark:text-[#A99E95]">{existingMyReview.comment}</p>
                  )}
                </div>
              ) : (
                <form onSubmit={handleReviewSubmit} className="space-y-3">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        aria-label={`Rate ${star} out of 5`}
                        className="p-1 cursor-pointer"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= reviewRating
                              ? 'fill-[#D49B45] text-[#D49B45]'
                              : 'text-[#C8BFC4] dark:text-[#443A40]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={2}
                    maxLength={LIMITS.reviewCommentMax}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share a quick note about the job..."
                    className="w-full p-3 text-sm bg-white dark:bg-[#171514] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-5 py-2 text-sm font-semibold bg-[#B43B1A] text-white rounded-xl cursor-pointer"
                  >
                    Submit review
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
