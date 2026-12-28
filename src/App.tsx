import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { BottomNav } from './components/BottomNav';
import { ChatPage } from './components/ChatPage';
import { ClientHomeView } from './components/ClientHomeView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FolioLogo } from './components/FolioLogo';
import { Header } from './components/Header';
import { JobDetailModal, type NotifyPayload } from './components/JobDetailModal';
import { LocationPickerModal } from './components/LocationPickerModal';
import { NearbyMapView } from './components/NearbyMapView';
import { NotificationsPage } from './components/NotificationsPage';
import { OnboardingSplash } from './components/OnboardingSplash';
import { PaymentConfirmModal, type PaymentDraft } from './components/PaymentConfirmModal';
import { PermissionPromptModal } from './components/PermissionPromptModal';
import { PostJobModal } from './components/PostJobModal';
import { ProfileView } from './components/ProfileView';
import { RateGuideView } from './components/RateGuideView';
import { RateWorkerModal } from './components/RateWorkerModal';
import { SearchWorkersPage } from './components/SearchWorkersPage';
import {
  TransactionConfirmModal,
  type TransactionConfirmRequest,
} from './components/TransactionConfirmModal';
import { WorkerHomeView } from './components/WorkerHomeView';
import { WorkerLockScreen } from './components/WorkerLockScreen';
import { WorkerProfileDrawer } from './components/WorkerProfileDrawer';
import { DEMO_JOBS, DEMO_REVIEWS, DEMO_WORKERS } from './data/demoDatabase';
import { auth, googleProvider } from './firebase';
import {
  applyColorTheme,
  loadColorTheme,
  saveColorTheme,
  type ColorThemeId,
} from './services/colorTheme';
import {
  loadCurrencyCode,
  saveCurrencyCode,
  setActiveCurrencyCode,
  ugxToUsd,
  type CurrencyCode,
} from './services/currency';
import {
  loadLanguage,
  saveLanguage,
  type LanguageCode,
} from './services/i18n';
import {
  approveDemoIdVerification,
  loadIdVerification,
  submitIdVerification,
  type CountryIdType,
  type IdVerificationRecord,
} from './services/idVerification';
import {
  loadUserLocation,
  saveUserLocation,
  type UserLocation,
} from './services/locationService';
import {
  savePermissionDecision,
  type AppPermissionKind,
} from './services/permissionsService';
import {
  applyDemoReferredJobCompletion,
  applyReferralCode,
  clearPendingReferralCode,
  loadReferralState,
  readUrlReferralCode,
  saveReferralState,
  type ReferralRecord,
  type ReferralState,
} from './services/referralService';
import {
  loadReportBlockState,
  submitFraudReport,
  unblockWorker,
  type FraudReason,
  type ReportBlockState,
} from './services/reportBlockService';
import {
  loadTutorialState,
  markOnboardingSeen,
  markTutorialPageSeen,
  resetAllTutorials,
  skipAllTutorials,
  type TutorialPageId,
  type TutorialState,
} from './services/tutorialService';
import {
  clearWorkerPin,
  loadWorkerPinConfig,
  saveWorkerPin,
  type WorkerPinConfig,
} from './services/workerPin';
import {
  loadNotificationSoundEnabled,
  playNotificationChime,
  saveNotificationSoundEnabled,
} from './utils/notificationSound';
import {
  createJob,
  fetchMyAssignedJobs,
  fetchMyPostedJobs,
  fetchOpenJobs,
  fetchReviews,
  fetchWorkers,
  getPrivateUserInfo,
  getPublicProfile,
  savePublicProfile,
  seedSampleBoard,
  updateJobDetails,
  type JobDraftInput,
} from './services/guildService';
import {
  DEFAULT_ACCOUNT_META,
  loadAccountMeta,
  loadBidDeadlines,
  loadBookingTasks,
  loadBrowserAlertsEnabled,
  loadConversations,
  loadLocalReviews,
  loadNotifications,
  loadPayoutRecords,
  loadProfileMedia,
  loadSupportSubmissions,
  loadWorkerEarnings,
  loadWorkerParticipations,
  maybeTriggerBrowserNotification,
  saveAccountMeta,
  saveBidDeadline,
  saveBookingTasks,
  saveBrowserAlertsEnabled,
  saveConversations,
  saveLocalReviews,
  saveNotifications,
  savePayoutRecords,
  saveProfileMedia,
  saveSupportSubmissions,
  saveWorkerEarnings,
  saveWorkerParticipations,
  type ProfileMedia,
  type StoredBidDeadline,
} from './services/localAppStorage';
import {
  calculateCommission,
  formatCurrency,
  getPaymentMethodLabel,
  getTradeMeta,
  REFERRAL_BONUS_PERCENT,
  type AccountMode,
  type ActiveBookingTask,
  type AppTab,
  type AuthMode,
  type ChatConversation,
  type ChatMessage,
  type ClaimMode,
  type Job,
  type LocalNotification,
  type LocalWorkerParticipation,
  type PaymentMethod,
  type PayoutRecord,
  type PrivateUserInfo,
  type ProfileSubPage,
  type PublicProfile,
  type Review,
  type SupportSubmission,
  type TodoChecklistItem,
  type TradeCategory,
  type UserAccountMeta,
  type WorkerEarningsEntry,
} from './types';

function readInitialTheme(): 'dark' | 'light' {
  try {
    return localStorage.getItem('folio-theme') === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function parsePriceFromNote(note?: string): number | null {
  if (!note) return null;
  const ugxMatch = note.match(/(?:UGX|USh)\s*([\d,]+(?:\.\d+)?)/i);
  if (ugxMatch) {
    const val = Number(ugxMatch[1].replace(/,/g, ''));
    return Number.isFinite(val) && val > 0 ? ugxToUsd(val) : null;
  }
  const legacyMatch = note.match(/\$\s*(\d+(?:\.\d{1,2})?)/);
  if (!legacyMatch) return null;
  const val = Number(legacyMatch[1]);
  return Number.isFinite(val) && val > 0 ? val : null;
}

function buildDefaultChecklist(category: TradeCategory, title: string): TodoChecklistItem[] {
  const base: Record<TradeCategory, string[]> = {
    electrician: ['Switch off breaker & test line', 'Repair socket or install fixture', 'Restore power & test safety'],
    plumber: ['Shut off water valve', 'Fix leak, tap, or pipe fitting', 'Test pressure & clean work area'],
    painter: ['Protect floors and tape trim', 'Apply primer & first coat', 'Finish second coat & touch-ups', 'Final walkthrough & cleanup'],
    cook: ['Confirm menu & ingredients', 'Prep and cook meals cleanly', 'Pack dishes & tidy kitchen'],
    cleaner: ['Confirm rooms & priorities', 'Kitchen & bathroom deep clean', 'Dust, wipe surfaces & floors', 'Final walkthrough before handover'],
    maid: ['Review home chores & laundry', 'Sweep, mop & tidy living rooms', 'Wash dishes & finish check'],
    nanny: ['Review child schedule & contacts', 'Meals, homework & planned play', 'Tidy play area before wrap-up'],
    gardener: ['Inspect compound & confirm scope', 'Slash, trim hedges & weed beds', 'Collect cuttings & sweep paths'],
    labourer: ['Confirm load or site task', 'Complete lifting, digging or haulage', 'Clear debris & confirm completion'],
    handyman: ['Inspect mounting surface & tools', 'Complete core repair / installation', 'Test stability & alignment', 'Clean dust & final check'],
    tutor: ['Review goals & practice material', 'Work through guided exercises', 'Share summary notes & next steps'],
  };
  const steps = base[category] || base.handyman;
  return steps.map((label, idx) => ({
    id: `${makeId('chk')}-${idx}`,
    label: idx === 0 && title ? `Start: ${label}` : label,
    done: false,
  }));
}

function buildDemoReply(worker: PublicProfile, incomingText: string, kind?: 'text' | 'booking_card'): string {
  const first = worker.displayName.split(' ')[0];
  const trade = getTradeMeta(worker.primaryTrade).label.toLowerCase();
  const lower = incomingText.toLowerCase();
  if (kind === 'booking_card') {
    return worker.available
      ? `Thanks for the booking request! I'm available in ${worker.neighborhood} around ${worker.hourlyRate > 0 ? `${formatCurrency(worker.hourlyRate)}/hr` : 'a custom quote'}. What day and time works best for you?`
      : `Thanks for reaching out! I'm currently booked up right now, though I can check my next open slot for ${trade} help or give you a quick call to plan ahead.`;
  }
  if (lower.includes('quote') || lower.includes('price') || lower.includes('rate')) {
    return `My typical rate is ${worker.hourlyRate > 0 ? `${formatCurrency(worker.hourlyRate)}/hr` : 'quoted per job'}. Send a quick photo or rough size of the task and I can give you a firm estimate!`;
  }
  if (lower.includes('call') || lower.includes('phone')) {
    return `Sure thing — feel free to tap the call button at the top of this chat anytime during ${worker.workingHours || 'my working hours'}.`;
  }
  if (lower.includes('available') || lower.includes('book') || lower.includes('week')) {
    return worker.available
      ? `Yes, I have openings this week! I serve ${worker.serviceAreas?.join(', ') || worker.neighborhood}. Want to lock in a morning or afternoon slot?`
      : `I'm temporarily unavailable for same-week bookings, but happy to reserve a slot next week. Feel free to send details!`;
  }
  return `Got it, thanks! This is ${first} — let me know your preferred date and neighborhood address details once we confirm the scope.`;
}

function FolioApp() {
  const [theme, setTheme] = useState<'dark' | 'light'>(readInitialTheme);
  const [colorTheme, setColorTheme] = useState<ColorThemeId>(() => {
    const initial = loadColorTheme();
    applyColorTheme(initial);
    return initial;
  });
  const [currencyCode, setCurrencyCode] = useState<CurrencyCode>(() => {
    const initial = loadCurrencyCode();
    setActiveCurrencyCode(initial);
    return initial;
  });
  const [language, setLanguage] = useState<LanguageCode>(() => loadLanguage());
  const [notifSoundEnabled, setNotifSoundEnabled] = useState<boolean>(() =>
    loadNotificationSoundEnabled()
  );
  const [tutorialState, setTutorialState] = useState<TutorialState>(() => loadTutorialState());
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [pendingPermission, setPendingPermission] = useState<AppPermissionKind | null>(null);
  const pendingPermissionCallbackRef = useRef<(() => void) | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [profileSection, setProfileSection] = useState<ProfileSubPage>('menu');
  const [searchPresetQuery, setSearchPresetQuery] = useState('');
  const [searchPresetCategory, setSearchPresetCategory] = useState<TradeCategory | undefined>(undefined);
  const [activeChatWorkerId, setActiveChatWorkerId] = useState<string | null>(null);
  const [previousTab, setPreviousTab] = useState<AppTab>('home');

  const [pendingReferralCode, setPendingReferralCode] = useState<string | null>(() =>
    readUrlReferralCode()
  );
  const [authMode, setAuthMode] = useState<AuthMode>(() =>
    readUrlReferralCode() ? 'signup' : 'login'
  );
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<PrivateUserInfo | null>(null);
  const [profileMedia, setProfileMedia] = useState<ProfileMedia>({
    avatarUrl: '',
    workerAvatarUrl: '',
    gallery: [],
    posts: [],
  });
  const [accountMeta, setAccountMeta] = useState<UserAccountMeta>(DEFAULT_ACCOUNT_META);
  const [workerPinConfig, setWorkerPinConfig] = useState<WorkerPinConfig | null>(null);
  const [isWorkerLocked, setIsWorkerLocked] = useState(false);
  const [bidDeadlines, setBidDeadlines] = useState<Record<string, StoredBidDeadline>>(() =>
    loadBidDeadlines()
  );
  const [supportSubmissions, setSupportSubmissions] = useState<SupportSubmission[]>([]);
  const [referralState, setReferralState] = useState<ReferralState>({
    myCode: 'FOLIO-GUEST',
    appliedCode: null,
    appliedAt: null,
    referrals: [],
  });
  const [idVerification, setIdVerification] = useState<IdVerificationRecord>(() =>
    loadIdVerification('guest')
  );
  const [reportBlockState, setReportBlockState] = useState<ReportBlockState>(() =>
    loadReportBlockState('guest')
  );
  const [preselectedReportWorkerId, setPreselectedReportWorkerId] = useState<string | null>(null);
  const [participations, setParticipations] = useState<LocalWorkerParticipation[]>([]);
  const [earnings, setEarnings] = useState<WorkerEarningsEntry[]>([]);
  const [payouts, setPayouts] = useState<PayoutRecord[]>([]);
  const [bookingTasks, setBookingTasks] = useState<ActiveBookingTask[]>([]);
  const [localReviews, setLocalReviews] = useState<Review[]>([]);
  const [openJobs, setOpenJobs] = useState<Job[]>([]);
  const [postedJobs, setPostedJobs] = useState<Job[]>([]);
  const [assignedJobs, setAssignedJobs] = useState<Job[]>([]);
  const [liveWorkers, setLiveWorkers] = useState<PublicProfile[]>([]);
  const [liveReviews, setLiveReviews] = useState<Review[]>([]);

  const [notifications, setNotifications] = useState<LocalNotification[]>([]);
  const [browserAlertsEnabled, setBrowserAlertsEnabled] = useState(false);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);

  const [publicLoading, setPublicLoading] = useState(false);
  const [userDataLoading, setUserDataLoading] = useState(false);
  const [boardError, setBoardError] = useState<string | null>(null);

  const [postModalOpen, setPostModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [presetMode, setPresetMode] = useState<ClaimMode | undefined>(undefined);
  const [presetCategory, setPresetCategory] = useState<TradeCategory | undefined>(undefined);
  const [submittingJob, setSubmittingJob] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [selectedWorker, setSelectedWorker] = useState<PublicProfile | null>(null);
  const [pendingPaymentDraft, setPendingPaymentDraft] = useState<PaymentDraft | null>(null);
  const [pendingTxConfirm, setPendingTxConfirm] = useState<TransactionConfirmRequest | null>(null);
  const [ratingTask, setRatingTask] = useState<ActiveBookingTask | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<{ message: string; canViewNotifs?: boolean } | null>(null);
  const [userLocation, setUserLocation] = useState<UserLocation>(() => loadUserLocation());
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const [mapViewOpen, setMapViewOpen] = useState(false);
  const [ratesViewOpen, setRatesViewOpen] = useState(false);
  const [ratesInitialCategory, setRatesInitialCategory] = useState<TradeCategory | undefined>(
    undefined
  );
  const [gmpIssue, setGmpIssue] = useState<'quota' | 'auth' | null>(() => {
    if (typeof window !== 'undefined' && window.__folioGmpIssue) {
      return window.__folioGmpIssue;
    }
    return null;
  });

  useEffect(() => {
    const handler = (ev: Event) => {
      const custom = ev as CustomEvent<{ kind: 'quota' | 'auth' }>;
      if (custom.detail?.kind) {
        setGmpIssue(custom.detail.kind);
      }
    };
    window.addEventListener('folio-gmp-issue', handler);
    return () => window.removeEventListener('folio-gmp-issue', handler);
  }, []);

  const activeTabRef = useRef<AppTab>(activeTab);
  const activeChatRef = useRef<string | null>(activeChatWorkerId);
  const browserAlertsRef = useRef<boolean>(browserAlertsEnabled);
  const notifSoundRef = useRef<boolean>(notifSoundEnabled);
  const toastTimerRef = useRef<number | null>(null);
  const replyTimersRef = useRef<number[]>([]);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);
  useEffect(() => {
    activeChatRef.current = activeChatWorkerId;
  }, [activeChatWorkerId]);
  useEffect(() => {
    browserAlertsRef.current = browserAlertsEnabled;
  }, [browserAlertsEnabled]);
  useEffect(() => {
    notifSoundRef.current = notifSoundEnabled;
  }, [notifSoundEnabled]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      replyTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('folio-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    applyColorTheme(colorTheme);
    saveColorTheme(colorTheme);
  }, [colorTheme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleChangeColorTheme = useCallback((id: ColorThemeId) => {
    setColorTheme(id);
  }, []);

  const handleOpenRateGuide = useCallback((initialCategory?: TradeCategory) => {
    setMapViewOpen(false);
    setRatesInitialCategory(initialCategory);
    setRatesViewOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleChangeCurrency = useCallback((code: CurrencyCode) => {
    saveCurrencyCode(code);
    setCurrencyCode(code);
  }, []);

  const handleChangeLanguage = useCallback((next: LanguageCode) => {
    saveLanguage(next);
    setLanguage(next);
  }, []);

  const handleToggleNotifSound = useCallback(() => {
    setNotifSoundEnabled((prev) => {
      const next = !prev;
      saveNotificationSoundEnabled(next);
      if (next) playNotificationChime();
      return next;
    });
  }, []);

  const requestPermissionPrompt = useCallback((kind: AppPermissionKind, onAllow: () => void) => {
    pendingPermissionCallbackRef.current = onAllow;
    setPendingPermission(kind);
  }, []);

  const handleDismissTutorial = useCallback((pageId: TutorialPageId) => {
    setTutorialState(markTutorialPageSeen(pageId));
  }, []);

  const handleSkipAllTutorials = useCallback(() => {
    setTutorialState(skipAllTutorials());
  }, []);

  const handleReplayIntro = useCallback(() => {
    setTutorialState(resetAllTutorials());
    setShowOnboarding(true);
  }, []);

  const handleFinishOnboarding = useCallback(() => {
    setTutorialState(markOnboardingSeen());
    setShowOnboarding(false);
  }, []);

  const handleSaveLocation = useCallback((loc: UserLocation, openMapAfter: boolean) => {
    saveUserLocation(loc);
    setUserLocation(loc);
    setLocationPickerOpen(false);
    if (openMapAfter) {
      setRatesViewOpen(false);
      setMapViewOpen(true);
      setActiveTab('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const showToast = useCallback((message: string, canViewNotifs = false) => {
    setToast({ message, canViewNotifs });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3600);
  }, []);

  const pushNotification = useCallback(
    (payload: NotifyPayload & { actionWorkerId?: string; actionJobId?: string; silentToast?: boolean }) => {
      if (!user) return;
      const entry: LocalNotification = {
        id: makeId('notif'),
        title: payload.title,
        body: payload.body,
        category: payload.category,
        status: payload.status,
        read: false,
        createdAt: new Date().toISOString(),
        actionTab: payload.actionTab,
        actionLabel: payload.actionLabel,
        actionWorkerId: payload.actionWorkerId,
        actionJobId: payload.actionJobId,
      };
      setNotifications((prev) => {
        const next = [entry, ...prev].slice(0, 80);
        saveNotifications(user.uid, next);
        return next;
      });
      maybeTriggerBrowserNotification(browserAlertsRef.current, payload.title, payload.body);
      if (notifSoundRef.current) {
        playNotificationChime();
      }
      if (!payload.silentToast) {
        showToast(payload.title, true);
      }
    },
    [user, showToast]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshPublic = useCallback(async () => {
    setPublicLoading(true);
    setBoardError(null);
    try {
      const [jobsData, workersData, reviewsData] = await Promise.all([
        fetchOpenJobs(),
        fetchWorkers(),
        fetchReviews(),
      ]);
      setOpenJobs(jobsData);
      setLiveWorkers(workersData);
      setLiveReviews(reviewsData);
    } catch (err) {
      setBoardError(err instanceof Error ? err.message : 'Could not load Folio listings.');
    } finally {
      setPublicLoading(false);
    }
  }, []);

  const refreshUserData = useCallback(async (uid: string) => {
    setUserDataLoading(true);
    try {
      const [prof, priv, posted, assigned] = await Promise.all([
        getPublicProfile(uid),
        getPrivateUserInfo(uid),
        fetchMyPostedJobs(uid),
        fetchMyAssignedJobs(uid),
      ]);
      setProfile(prof);
      setPrivateInfo(priv);
      setPostedJobs(posted);
      setAssignedJobs(assigned);
    } catch (err) {
      console.error('Failed loading user data:', err);
    } finally {
      setUserDataLoading(false);
    }
  }, []);

  // Load Firestore & per-user local data strictly after login
  useEffect(() => {
    if (!authReady) return;
    if (user) {
      void refreshPublic();
      void refreshUserData(user.uid);
      setNotifications(loadNotifications(user.uid));
      setBrowserAlertsEnabled(loadBrowserAlertsEnabled(user.uid));
      setConversations(loadConversations(user.uid));
      setProfileMedia(loadProfileMedia(user.uid));
      const loadedMeta = loadAccountMeta(user.uid);
      setAccountMeta(loadedMeta);
      const loadedPin = loadWorkerPinConfig(user.uid);
      setWorkerPinConfig(loadedPin);
      setIsWorkerLocked(
        Boolean(loadedPin?.enabled && loadedMeta.hasWorkerAccount && loadedMeta.activeMode === 'worker')
      );
      setIdVerification(loadIdVerification(user.uid));
      setReportBlockState(loadReportBlockState(user.uid));
      setSupportSubmissions(loadSupportSubmissions(user.uid));
      let loadedRef = loadReferralState(user.uid, user.displayName);
      const pendingRef = readUrlReferralCode();
      if (pendingRef && !loadedRef.appliedCode) {
        const res = applyReferralCode(user.uid, user.email, loadedRef, pendingRef);
        if (res.ok) {
          loadedRef = res.nextState;
          clearPendingReferralCode();
          setPendingReferralCode(null);
        }
      }
      setReferralState(loadedRef);
      setParticipations(loadWorkerParticipations(user.uid));
      setEarnings(loadWorkerEarnings(user.uid));
      setPayouts(loadPayoutRecords(user.uid));
      setBookingTasks(loadBookingTasks(user.uid));
      setLocalReviews(loadLocalReviews(user.uid));
      setBidDeadlines(loadBidDeadlines());
    } else {
      setProfile(null);
      setPrivateInfo(null);
      setProfileMedia({ avatarUrl: '', workerAvatarUrl: '', gallery: [], posts: [] });
      setAccountMeta(DEFAULT_ACCOUNT_META);
      setWorkerPinConfig(null);
      setIsWorkerLocked(false);
      setIdVerification(loadIdVerification('guest'));
      setReportBlockState(loadReportBlockState('guest'));
      setSupportSubmissions([]);
      setReferralState({
        myCode: 'FOLIO-GUEST',
        appliedCode: null,
        appliedAt: null,
        referrals: [],
      });
      setParticipations([]);
      setEarnings([]);
      setPayouts([]);
      setBookingTasks([]);
      setLocalReviews([]);
      setOpenJobs([]);
      setPostedJobs([]);
      setAssignedJobs([]);
      setLiveWorkers([]);
      setLiveReviews([]);
      setNotifications([]);
      setConversations([]);
      setActiveChatWorkerId(null);
    }
  }, [authReady, user, refreshPublic, refreshUserData]);

  const refreshAll = useCallback(
    async (message?: string) => {
      if (!user) return;
      await Promise.all([refreshPublic(), refreshUserData(user.uid)]);
      if (message) showToast(message);
    },
    [refreshPublic, refreshUserData, user, showToast]
  );

  // Merge live Firestore records first with sample demo workers + enrich own profile with local media
  const allWorkers = useMemo(() => {
    const enrichedLive = liveWorkers.map((w) => {
      if (user && w.uid === user.uid) {
        const workerPhoto =
          profileMedia.workerAvatarUrl || profileMedia.avatarUrl || user.photoURL || w.avatarUrl;
        return {
          ...w,
          avatarUrl: workerPhoto,
          posts: profileMedia.posts,
          gallery:
            profileMedia.gallery.length > 0
              ? [
                  ...(workerPhoto
                    ? [
                        {
                          url: workerPhoto,
                          caption: w.displayName,
                          kind: 'portrait' as const,
                        },
                      ]
                    : []),
                  ...profileMedia.gallery,
                ]
              : w.gallery,
        };
      }
      return w;
    });
    const liveIds = new Set(enrichedLive.map((w) => w.uid));
    const merged = [...enrichedLive, ...DEMO_WORKERS.filter((d) => !liveIds.has(d.uid))];
    // Reflect locally released tasks in each worker's completed job count
    const extraDoneByWorker = new Map<string, number>();
    for (const t of bookingTasks) {
      if (t.paymentStatus === 'released') {
        extraDoneByWorker.set(t.workerId, (extraDoneByWorker.get(t.workerId) ?? 0) + 1);
      }
    }
    if (extraDoneByWorker.size === 0) return merged;
    return merged.map((w) => {
      const extra = extraDoneByWorker.get(w.uid) ?? 0;
      return extra > 0
        ? { ...w, completedJobsCount: (w.completedJobsCount ?? 0) + extra }
        : w;
    });
  }, [liveWorkers, user, profileMedia, bookingTasks]);

  const blockedWorkerSet = useMemo(
    () => new Set(reportBlockState.blockedWorkers.map((b) => b.workerId)),
    [reportBlockState.blockedWorkers]
  );

  const visibleWorkers = useMemo(
    () => allWorkers.filter((w) => !blockedWorkerSet.has(w.uid)),
    [allWorkers, blockedWorkerSet]
  );

  const allReviews = useMemo(() => {
    const merged = [...localReviews, ...liveReviews];
    const seen = new Set(merged.map((r) => r.id));
    return [...merged, ...DEMO_REVIEWS.filter((d) => !seen.has(d.id))];
  }, [localReviews, liveReviews]);

  const allOpenJobs = useMemo(() => {
    const withDeadlines = openJobs.map((j) => {
      const stored = bidDeadlines[j.id];
      if (stored) {
        return {
          ...j,
          bidEndsAt: new Date(stored.endsAtIso),
          bidDurationHours: stored.durationHours,
        };
      }
      if (j.claimMode === 'bid' && !j.bidEndsAt) {
        return {
          ...j,
          bidDurationHours: 48,
        };
      }
      return j;
    });
    const liveIds = new Set(withDeadlines.map((j) => j.id));
    return [...withDeadlines, ...DEMO_JOBS.filter((d) => !liveIds.has(d.id))].filter(
      (j) => !blockedWorkerSet.has(j.customerId)
    );
  }, [openJobs, bidDeadlines, blockedWorkerSet]);

  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const unreadChats = useMemo(
    () => conversations.reduce((acc, c) => acc + c.unreadCount, 0),
    [conversations]
  );

  const updateAccountMeta = useCallback(
    (patch: Partial<UserAccountMeta>) => {
      if (!user) return;
      setAccountMeta((prev) => {
        const next = { ...prev, ...patch };
        saveAccountMeta(user.uid, next);
        return next;
      });
    },
    [user]
  );

  const handleSwitchMode = useCallback(
    (nextMode: AccountMode) => {
      if (!user) return;
      if (nextMode === 'worker' && !accountMeta.hasWorkerAccount) {
        setProfileSection('create_worker');
        setActiveTab('profile');
        return;
      }
      updateAccountMeta({ activeMode: nextMode });
      if (nextMode === 'worker' && workerPinConfig?.enabled) {
        setIsWorkerLocked(true);
      } else {
        setIsWorkerLocked(false);
      }
      showToast(
        nextMode === 'worker'
          ? 'Switched to Worker account.'
          : 'Switched to Client account.'
      );
      setActiveTab('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [user, accountMeta.hasWorkerAccount, workerPinConfig, updateAccountMeta, showToast]
  );

  const handleSetWorkerPin = useCallback(
    async (pin: string) => {
      if (!user) return;
      const saved = await saveWorkerPin(user.uid, pin);
      setWorkerPinConfig(saved);
      setIsWorkerLocked(false);
      showToast('Worker lock screen PIN saved.');
    },
    [user, showToast]
  );

  const handleDisableWorkerPin = useCallback(() => {
    if (!user) return;
    clearWorkerPin(user.uid);
    setWorkerPinConfig(null);
    setIsWorkerLocked(false);
    showToast('Worker lock screen disabled.');
  }, [user, showToast]);

  const handleLockWorkerNow = useCallback(() => {
    if (!workerPinConfig?.enabled) return;
    if (accountMeta.activeMode !== 'worker') {
      updateAccountMeta({ activeMode: 'worker' });
    }
    setIsWorkerLocked(true);
  }, [workerPinConfig, accountMeta.activeMode, updateAccountMeta]);

  const handleActivateWorkerAccount = useCallback(
    async (data: {
      displayName: string;
      primaryTrade: TradeCategory;
      neighborhood: string;
      hourlyRate: number;
      yearsExperience: number;
      qualifications: string;
      bio: string;
    }) => {
      if (!user) return;
      try {
        await savePublicProfile(
          {
            displayName: data.displayName,
            role: 'both',
            primaryTrade: data.primaryTrade,
            neighborhood: data.neighborhood,
            bio: data.bio,
            qualifications: data.qualifications,
            yearsExperience: data.yearsExperience,
            hourlyRate: data.hourlyRate,
            available: true,
          },
          Boolean(profile)
        );
      } catch (err) {
        console.warn('Could not sync worker role to Firestore:', err);
      }
      const nowIso = new Date().toISOString();
      updateAccountMeta({
        hasWorkerAccount: true,
        activeMode: 'worker',
        workerTermsAcceptedAt: nowIso,
      });
      await refreshAll();
      pushNotification({
        title: 'Worker account activated',
        body: 'You can now bid on open jobs, claim instant tasks, and track payouts in Finance.',
        category: 'profile',
        status: 'completed',
        actionTab: 'home',
        actionLabel: 'Browse jobs',
      });
    },
    [user, profile, updateAccountMeta, refreshAll, pushNotification]
  );

  const handleLocalParticipate = useCallback(
    (payload: {
      job: Job;
      mode: ClaimMode;
      amount: number;
      status: 'claimed' | 'bid_pending' | 'applied';
      message?: string;
    }) => {
      if (!user) return;
      const nowIso = new Date().toISOString();
      const entry: LocalWorkerParticipation = {
        jobId: payload.job.id,
        jobTitle: payload.job.title,
        mode: payload.mode,
        amount: payload.amount,
        status: payload.status,
        message: payload.message,
        updatedAt: nowIso,
      };
      setParticipations((prev) => {
        const filtered = prev.filter((p) => p.jobId !== payload.job.id);
        const next = [entry, ...filtered];
        saveWorkerParticipations(user.uid, next);
        return next;
      });

      if (payload.status === 'claimed') {
        const calc = calculateCommission(payload.amount);
        const ledgerRow: WorkerEarningsEntry = {
          id: makeId('earn'),
          jobId: payload.job.id,
          jobTitle: payload.job.title,
          clientName: payload.job.customerName,
          category: payload.job.category,
          grossAmount: calc.gross,
          commissionAmount: calc.commission,
          netAmount: calc.net,
          status: 'pending',
          paymentMethod: 'mobile_money',
          date: nowIso,
          isDemo: payload.job.isDemo,
        };
        setEarnings((prev) => {
          const next = [ledgerRow, ...prev.filter((e) => e.jobId !== payload.job.id)];
          saveWorkerEarnings(user.uid, next);
          return next;
        });

        // Also add to Worker Job To-Do list immediately
        const newTask: ActiveBookingTask = {
          id: makeId('task'),
          jobId: payload.job.id,
          title: payload.job.title,
          description: payload.job.description,
          category: payload.job.category,
          neighborhood: payload.job.neighborhood,
          workerId: user.uid,
          workerName: profile?.displayName || user.displayName || 'You',
          clientId: payload.job.customerId,
          clientName: payload.job.customerName,
          grossAmount: calc.gross,
          commissionAmount: calc.commission,
          netAmount: calc.net,
          paymentMethod: 'mobile_money',
          paymentAccountHint: 'Escrow pending client confirmation',
          paymentStatus: 'escrow_held',
          workerConfirmedDone: false,
          clientConfirmedDone: false,
          rated: false,
          dueLabel: payload.job.urgency === 'urgent' ? 'Due ASAP' : 'This week',
          createdAt: nowIso,
          updatedAt: nowIso,
          checklist: buildDefaultChecklist(payload.job.category, payload.job.title),
        };
        setBookingTasks((prev) => {
          if (prev.some((t) => t.jobId === payload.job.id)) return prev;
          const next = [newTask, ...prev];
          saveBookingTasks(user.uid, next);
          return next;
        });
      }
    },
    [user, profile]
  );

  // --- Booking Payment, Worker To-Do Checklist, Dual Confirmation & Rating Handlers ---
  const persistBookingTasks = useCallback(
    (updater: (prev: ActiveBookingTask[]) => ActiveBookingTask[]) => {
      if (!user) return;
      setBookingTasks((prev) => {
        const next = updater(prev);
        saveBookingTasks(user.uid, next);
        return next;
      });
    },
    [user]
  );

  const handleToggleChecklistItem = useCallback(
    (taskId: string, itemId: string) => {
      const nowIso = new Date().toISOString();
      persistBookingTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                updatedAt: nowIso,
                checklist: t.checklist.map((c) =>
                  c.id === itemId ? { ...c, done: !c.done } : c
                ),
              }
            : t
        )
      );
    },
    [persistBookingTasks]
  );

  const handleAddChecklistItem = useCallback(
    (taskId: string, label: string) => {
      const nowIso = new Date().toISOString();
      persistBookingTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                updatedAt: nowIso,
                checklist: [
                  ...t.checklist,
                  { id: makeId('chk'), label, done: false },
                ],
              }
            : t
        )
      );
    },
    [persistBookingTasks]
  );

  const handleWorkerConfirmDone = useCallback(
    (taskId: string) => {
      const task = bookingTasks.find((t) => t.id === taskId);
      if (!task) return;
      const nowIso = new Date().toISOString();
      persistBookingTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? { ...t, workerConfirmedDone: true, updatedAt: nowIso }
            : t
        )
      );
      pushNotification({
        title: 'Task marked done — awaiting client',
        body: `${task.clientName} was notified that "${task.title}" is finished. Payment releases once both confirm.`,
        category: 'job',
        status: 'pending',
        actionTab: 'profile',
        actionLabel: 'Open to-do list',
      });
    },
    [bookingTasks, persistBookingTasks, pushNotification]
  );

  const handleClientConfirmDone = useCallback(
    (taskId: string) => {
      if (!user) return;
      const task = bookingTasks.find((t) => t.id === taskId);
      if (!task) return;
      const nowIso = new Date().toISOString();
      const updatedTask: ActiveBookingTask = {
        ...task,
        workerConfirmedDone: true,
        clientConfirmedDone: true,
        paymentStatus: 'released',
        updatedAt: nowIso,
      };
      persistBookingTasks((prev) =>
        prev.map((t) => (t.id === taskId ? updatedTask : t))
      );

      // Update earnings row to 'paid' if it belongs to this user's worker ledger
      setEarnings((prev) => {
        const next = prev.map((e) =>
          e.jobId === task.jobId
            ? { ...e, status: 'paid' as const, paymentMethod: task.paymentMethod }
            : e
        );
        saveWorkerEarnings(user.uid, next);
        return next;
      });

      // Mark participation completed if present
      setParticipations((prev) => {
        const next = prev.map((p) =>
          p.jobId === task.jobId ? { ...p, status: 'completed' as const, updatedAt: nowIso } : p
        );
        saveWorkerParticipations(user.uid, next);
        return next;
      });

      pushNotification({
        title: 'Payment released & job completed',
        body: `Both sides confirmed "${task.title}". ${formatCurrency(task.netAmount)} released via ${getPaymentMethodLabel(task.paymentMethod)}.`,
        category: 'bid_finished',
        status: 'completed',
        actionTab: 'profile',
        actionLabel: 'View tasks',
      });

      // Trigger the client rating pop-up after the spring celebration checkmark plays
      if (task.clientId === user.uid || task.workerId !== user.uid) {
        window.setTimeout(() => {
          setRatingTask(updatedTask);
        }, 1050);
      }
    },
    [user, bookingTasks, persistBookingTasks, pushNotification]
  );

  const requestWorkerConfirmDone = useCallback(
    (taskId: string) => {
      const task = bookingTasks.find((t) => t.id === taskId);
      if (!task) return;
      setPendingTxConfirm({ role: 'worker', task });
    },
    [bookingTasks]
  );

  const requestClientConfirmDone = useCallback(
    (taskId: string) => {
      const task = bookingTasks.find((t) => t.id === taskId);
      if (!task) return;
      setPendingTxConfirm({ role: 'client', task });
    },
    [bookingTasks]
  );

  const handleAcceptTxConfirm = useCallback(
    (req: TransactionConfirmRequest) => {
      setPendingTxConfirm(null);
      if (req.role === 'worker') {
        handleWorkerConfirmDone(req.task.id);
      } else {
        handleClientConfirmDone(req.task.id);
      }
    },
    [handleWorkerConfirmDone, handleClientConfirmDone]
  );

  const handleSubmitWorkerRating = useCallback(
    ({
      task,
      rating,
      comment,
    }: {
      task: ActiveBookingTask;
      rating: number;
      comment: string;
    }) => {
      if (!user) return;
      const review: Review = {
        id: makeId('rev-local'),
        jobId: task.jobId,
        jobTitle: task.title,
        reviewerId: user.uid,
        reviewerName: profile?.displayName || user.displayName || 'Client',
        targetUserId: task.workerId,
        rating,
        comment,
        createdAt: new Date(),
      };
      setLocalReviews((prev) => {
        const next = [review, ...prev];
        saveLocalReviews(user.uid, next);
        return next;
      });
      persistBookingTasks((prev) =>
        prev.map((t) =>
          t.id === task.id ? { ...t, rated: true, ratingGiven: rating } : t
        )
      );
      setRatingTask(null);
      pushNotification({
        title: `Rated ${task.workerName} ${rating}★`,
        body: `Your review for "${task.title}" updated their average rating and rank progress.`,
        category: 'review',
        status: 'completed',
      });
    },
    [user, profile, persistBookingTasks, pushNotification]
  );

  const handleStartBookingPayment = useCallback(
    (worker: PublicProfile, serviceNote?: string) => {
      if (
        user &&
        (worker.uid === user.uid ||
          (user.displayName &&
            worker.displayName.trim().toLowerCase() === user.displayName.trim().toLowerCase()))
      ) {
        showToast('You cannot book your own worker account.');
        return;
      }
      const trade = getTradeMeta(worker.primaryTrade);
      const parsedPrice = parsePriceFromNote(serviceNote);
      const fallbackAmount =
        worker.hourlyRate > 0
          ? worker.hourlyRate * (worker.minimumHours || 2)
          : Math.round(ugxToUsd(35000) * 100) / 100;
      setPendingPaymentDraft({
        mode: 'new_booking',
        workerId: worker.uid,
        workerName: worker.displayName,
        title: serviceNote || `${trade.label} service booking`,
        grossAmount: parsedPrice ?? fallbackAmount,
        category: worker.primaryTrade,
        neighborhood: worker.neighborhood,
        serviceNote,
      });
    },
    [user, showToast]
  );

  const handleOpenPaymentForTask = useCallback((task: ActiveBookingTask) => {
    setPendingPaymentDraft({
      mode: 'existing_task',
      taskId: task.id,
      workerId: task.workerId,
      workerName: task.workerName,
      title: task.title,
      grossAmount: task.grossAmount,
      category: task.category,
      neighborhood: task.neighborhood,
    });
  }, []);

  const handleSubmitSupport = useCallback(
    (entry: Omit<SupportSubmission, 'id' | 'createdAt' | 'status'>) => {
      if (!user) return;
      const item: SupportSubmission = {
        ...entry,
        id: makeId('sup'),
        status: entry.kind === 'support' ? 'open' : 'received',
        createdAt: new Date().toISOString(),
      };
      setSupportSubmissions((prev) => {
        const next = [item, ...prev];
        saveSupportSubmissions(user.uid, next);
        return next;
      });
      pushNotification({
        title: entry.kind === 'support' ? 'Support ticket received' : 'Feedback submitted',
        body:
          entry.kind === 'support'
            ? `Our operators received "${item.subject}".`
            : 'Thank you for helping us improve Folio.',
        category: 'job',
        status: 'completed',
      });
    },
    [user, pushNotification]
  );

  const handleUpdatePayoutMethod = useCallback(
    (method: string, last4: string) => {
      updateAccountMeta({ payoutMethod: method, payoutAccountLast4: last4 });
      showToast('Payout account updated.');
    },
    [updateAccountMeta, showToast]
  );

  const handleRequestPayout = useCallback(
    ({
      amount,
      method,
      destinationHint,
      note,
    }: {
      amount: number;
      method: PaymentMethod;
      destinationHint: string;
      note?: string;
    }) => {
      if (!user) return;
      const nowIso = new Date().toISOString();
      const refNum = Math.floor(10000 + Math.random() * 89999);
      const record: PayoutRecord = {
        id: makeId('payout'),
        amount,
        method,
        methodLabel: getPaymentMethodLabel(method),
        destinationHint,
        reference: `FL-PAY-${refNum}`,
        status: 'processing',
        note,
        createdAt: nowIso,
      };
      setPayouts((prev) => {
        const next = [record, ...prev];
        savePayoutRecords(user.uid, next);
        return next;
      });
      pushNotification({
        title: `Payout requested: ${formatCurrency(amount)}`,
        body: `Ref ${record.reference} to ${record.methodLabel} (${destinationHint}) is processing.`,
        category: 'booking',
        status: 'pending',
        actionTab: 'profile',
        actionLabel: 'Open payouts',
      });
    },
    [user, pushNotification]
  );

  const handleSettlePayout = useCallback(
    (payoutId: string) => {
      if (!user) return;
      const nowIso = new Date().toISOString();
      let settled: PayoutRecord | null = null;
      setPayouts((prev) => {
        const next = prev.map((p) => {
          if (p.id !== payoutId) return p;
          settled = { ...p, status: 'completed', completedAt: nowIso };
          return settled;
        });
        savePayoutRecords(user.uid, next);
        return next;
      });
      if (settled) {
        const done = settled as PayoutRecord;
        pushNotification({
          title: `Payout settled: ${formatCurrency(done.amount)}`,
          body: `${done.reference} arrived in ${done.methodLabel} (${done.destinationHint}).`,
          category: 'bid_finished',
          status: 'completed',
          actionTab: 'profile',
          actionLabel: 'Open payouts',
        });
      }
    },
    [user, pushNotification]
  );

  const handleApplyReferralCode = useCallback(
    (rawCode: string): { ok: boolean; error?: string } => {
      if (!user) return { ok: false, error: 'Please log in first.' };
      const res = applyReferralCode(user.uid, user.email, referralState, rawCode);
      if (!res.ok) {
        showToast(res.error || 'Referral code cannot be applied.');
        return { ok: false, error: res.error };
      }
      setReferralState(res.nextState);
      clearPendingReferralCode();
      setPendingReferralCode(null);
      const cleaned = rawCode.trim().toUpperCase();
      pushNotification({
        title: `Referral code applied: ${cleaned}`,
        body: `Your inviter will earn ${REFERRAL_BONUS_PERCENT}% on your first 2 completed jobs.`,
        category: 'profile',
        status: 'completed',
        actionTab: 'profile',
        actionLabel: 'View referrals',
      });
      return { ok: true };
    },
    [user, referralState, pushNotification, showToast]
  );

  const handleSubmitIdVerification = useCallback(
    (payload: {
      idType: CountryIdType;
      legalName: string;
      idNumber: string;
      phoneNumber: string;
      frontImageUrl: string;
    }) => {
      if (!user) return;
      const next = submitIdVerification(user.uid, payload);
      setIdVerification(next);
      pushNotification({
        title: 'ID submitted for review',
        body: 'We received your country ID photo. You can approve it instantly in demo mode.',
        category: 'profile',
        status: 'pending',
        actionTab: 'profile',
        actionLabel: 'View status',
      });
    },
    [user, pushNotification]
  );

  const handleApproveDemoId = useCallback(() => {
    if (!user) return;
    const next = approveDemoIdVerification(user.uid);
    setIdVerification(next);
    pushNotification({
      title: 'ID verified',
      body: 'Your worker account can now bid on jobs, claim tasks, and withdraw payouts.',
      category: 'profile',
      status: 'completed',
      actionTab: 'home',
      actionLabel: 'Browse jobs',
    });
  }, [user, pushNotification]);

  const handleSubmitFraudReport = useCallback(
    (payload: {
      workerId: string;
      workerName: string;
      reason: FraudReason;
      details: string;
      reporterPhone: string;
      alsoBlock: boolean;
    }) => {
      if (!user) return;
      const next = submitFraudReport(user.uid, payload);
      setReportBlockState(next);
      pushNotification({
        title: payload.alsoBlock
          ? `Reported & blocked ${payload.workerName}`
          : `Report sent for ${payload.workerName}`,
        body: 'Sent to our safety team at raidrhino@gmail.com.',
        category: 'profile',
        status: 'completed',
      });
    },
    [user, pushNotification]
  );

  const handleUnblockWorker = useCallback(
    (workerId: string) => {
      if (!user) return;
      const next = unblockWorker(user.uid, workerId);
      setReportBlockState(next);
      showToast('Worker unblocked.');
    },
    [user, showToast]
  );

  const handleSimulateReferralJob = useCallback(
    (referralId: string) => {
      if (!user) return;
      const result = applyDemoReferredJobCompletion(referralState, referralId);
      if (!result) return;
      setReferralState(result.nextState);
      saveReferralState(user.uid, result.nextState);
      pushNotification({
        title: `Referral bonus earned: +${formatCurrency(result.bonusAdded)}`,
        body: `${result.friendName} completed "${result.jobTitle}". Your ${REFERRAL_BONUS_PERCENT}% bonus was credited (demo).`,
        category: 'bid_finished',
        status: 'completed',
        actionTab: 'profile',
        actionLabel: 'View referrals',
      });
    },
    [user, referralState, pushNotification]
  );

  const handleAddDemoReferral = useCallback(
    (name: string, trade: TradeCategory) => {
      if (!user) return;
      const record: ReferralRecord = {
        id: makeId('ref'),
        friendName: name.trim(),
        friendTrade: trade,
        joinedAt: new Date().toISOString(),
        jobsCompleted: 0,
        bonusEarned: 0,
        rewards: [],
        isDemo: true,
      };
      const next: ReferralState = {
        ...referralState,
        referrals: [record, ...referralState.referrals],
      };
      setReferralState(next);
      saveReferralState(user.uid, next);
      pushNotification({
        title: `${record.friendName} joined with your code`,
        body: `You'll earn ${REFERRAL_BONUS_PERCENT}% of their earnings on their first 2 completed jobs.`,
        category: 'profile',
        status: 'info',
        actionTab: 'profile',
        actionLabel: 'View referrals',
      });
    },
    [user, referralState, pushNotification]
  );

  const handleGoogleAuth = async (acceptedTerms: boolean, referralCode?: string) => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (acceptedTerms) {
        const existing = loadAccountMeta(cred.user.uid);
        saveAccountMeta(cred.user.uid, {
          ...existing,
          acceptedTermsAt: existing.acceptedTermsAt || new Date().toISOString(),
        });
      }
      if (referralCode) {
        const existingRef = loadReferralState(cred.user.uid, cred.user.displayName);
        const res = applyReferralCode(cred.user.uid, cred.user.email, existingRef, referralCode);
        if (res.ok) {
          clearPendingReferralCode();
          setPendingReferralCode(null);
        }
      }
      setActiveTab('home');
      showToast('Signed in to Folio.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEmailAuth = async ({
    mode,
    email,
    password,
    displayName,
    acceptedTerms,
    referralCode,
  }: {
    mode: AuthMode;
    email: string;
    password: string;
    displayName?: string;
    acceptedTerms?: boolean;
    referralCode?: string;
  }) => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        if (displayName) {
          await updateProfile(cred.user, { displayName });
        }
        if (acceptedTerms) {
          const existing = loadAccountMeta(cred.user.uid);
          saveAccountMeta(cred.user.uid, {
            ...existing,
            activeMode: 'client',
            acceptedTermsAt: new Date().toISOString(),
          });
        }
        if (referralCode) {
          const existingRef = loadReferralState(cred.user.uid, displayName || cred.user.displayName);
          const res = applyReferralCode(cred.user.uid, email, existingRef, referralCode);
          if (res.ok) {
            clearPendingReferralCode();
            setPendingReferralCode(null);
          }
        }
        setShowOnboarding(true);
        showToast('Account created.');
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        showToast('Welcome back to Folio.');
      }
      setActiveTab('home');
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'Email/Password sign-in is not enabled in your Firebase Console yet. Enable it under Authentication → Sign-in method, or click Continue with Google above.'
        );
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
        setAuthError('Incorrect email or password. Try again or continue with Google.');
      } else if (code === 'auth/email-already-in-use') {
        setAuthError('An account with that email already exists. Switch to Log in.');
      } else {
        setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveTab('home');
    setSelectedJobId(null);
    setSelectedWorker(null);
    setAuthError(null);
    setAuthMode('login');
  };

  const openPostModal = (mode?: ClaimMode, category?: TradeCategory) => {
    setEditingJob(null);
    setPresetMode(mode);
    setPresetCategory(category);
    setPostModalOpen(true);
  };

  const handleEditJob = (job: Job) => {
    setSelectedJobId(null);
    setEditingJob(job);
    setPostModalOpen(true);
  };

  const handleSubmitJob = async (
    draft: JobDraftInput,
    editingId?: string,
    bidDurationHours?: number
  ) => {
    if (!user) return;
    setSubmittingJob(true);
    try {
      const displayName = profile?.displayName || user.displayName || 'Client';
      if (editingId) {
        await updateJobDetails(editingId, draft);
        if (draft.claimMode === 'bid' && bidDurationHours) {
          saveBidDeadline(editingId, bidDurationHours);
          setBidDeadlines(loadBidDeadlines());
        }
        setPostModalOpen(false);
        setEditingJob(null);
        await refreshAll();
        pushNotification({
          title: 'Job updated',
          body: `Saved changes to "${draft.title}".`,
          category: 'job',
          status: 'completed',
          actionTab: 'profile',
          actionLabel: 'View job',
        });
      } else {
        const createdId = await createJob(draft, displayName);
        if (draft.claimMode === 'bid') {
          saveBidDeadline(createdId, bidDurationHours || 48);
          setBidDeadlines(loadBidDeadlines());
        }
        setPostModalOpen(false);
        setActiveTab('home');
        await refreshAll();
        pushNotification({
          title: draft.claimMode === 'bid' ? 'Reverse bid is live' : 'Job posted',
          body:
            draft.claimMode === 'bid'
              ? `"${draft.title}" is accepting competing bids under ${formatCurrency(draft.budget)}.`
              : `"${draft.title}" is now visible to local workers.`,
          category: draft.claimMode === 'bid' ? 'bid_setup' : 'job',
          status: draft.claimMode === 'bid' ? 'pending' : 'completed',
          actionTab: 'home',
          actionLabel: 'View board',
        });
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save job.');
    } finally {
      setSubmittingJob(false);
    }
  };

  const handleSeedSampleBoard = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      const displayName = profile?.displayName || user.displayName || 'Client';
      const added = await seedSampleBoard(displayName);
      await refreshAll();
      if (added > 0) {
        pushNotification({
          title: `Added ${added} sample jobs`,
          body: 'Sample reverse bids and open jobs are ready on your board.',
          category: 'bid_setup',
          status: 'completed',
          actionTab: 'home',
          actionLabel: 'Browse jobs',
        });
      } else {
        showToast('Sample jobs are already loaded.');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load samples.');
    } finally {
      setSeeding(false);
    }
  };

  // --- Notifications Actions ---
  const handleToggleBrowserAlerts = async () => {
    if (!user) return;
    if (browserAlertsEnabled) {
      setBrowserAlertsEnabled(false);
      saveBrowserAlertsEnabled(user.uid, false);
      showToast('Device alerts turned off.');
      return;
    }
    if (typeof window === 'undefined' || !('Notification' in window)) {
      showToast('Browser notifications are not supported on this device.');
      return;
    }
    requestPermissionPrompt('notifications', () => {
      void (async () => {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          setBrowserAlertsEnabled(true);
          saveBrowserAlertsEnabled(user.uid, true);
          showToast('Device alerts enabled.');
          maybeTriggerBrowserNotification(
            true,
            'Folio alerts enabled',
            'You will get local updates for bids, requests, and messages.'
          );
        } else {
          showToast('Notification permission was declined in your browser.');
        }
      })();
    });
  };

  const handleMarkNotificationRead = (id: string) => {
    if (!user) return;
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
      saveNotifications(user.uid, next);
      return next;
    });
  };

  const handleMarkAllRead = () => {
    if (!user) return;
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      saveNotifications(user.uid, next);
      return next;
    });
    showToast('All notifications marked read.');
  };

  const handleDismissNotification = (id: string) => {
    if (!user) return;
    setNotifications((prev) => {
      const next = prev.filter((n) => n.id !== id);
      saveNotifications(user.uid, next);
      return next;
    });
  };

  const handleClearAllNotifications = () => {
    if (!user) return;
    setNotifications([]);
    saveNotifications(user.uid, []);
    showToast('Notifications cleared.');
  };

  const handleOpenNotificationAction = (n: LocalNotification) => {
    handleMarkNotificationRead(n.id);
    if (n.actionTab === 'chat' && n.actionWorkerId) {
      const target = allWorkers.find((w) => w.uid === n.actionWorkerId);
      if (target) {
        handleOpenOrStartChat(target, false);
        return;
      }
    }
    if (n.actionTab === 'profile') {
      const lower = `${n.title} ${n.actionLabel || ''}`.toLowerCase();
      setProfileSection(
        lower.includes('referral')
          ? 'referrals'
          : lower.includes('payout') && accountMeta.activeMode === 'worker' && accountMeta.hasWorkerAccount
            ? 'payouts'
            : lower.includes('to-do') || lower.includes('task')
              ? 'todo'
              : 'jobs'
      );
      setActiveTab('profile');
      return;
    }
    if (n.actionTab) {
      setActiveTab(n.actionTab);
    }
  };

  // --- WhatsApp-Inspired Chat & Booking Flow ---
  const persistConversations = useCallback(
    (updater: (prev: ChatConversation[]) => ChatConversation[]) => {
      if (!user) return;
      setConversations((prev) => {
        const next = updater(prev);
        saveConversations(user.uid, next);
        return next;
      });
    },
    [user]
  );

  const scheduleWorkerReply = useCallback(
    (worker: PublicProfile, incomingText: string, kind?: 'text' | 'booking_card') => {
      if (!user) return;
      const timerId = window.setTimeout(() => {
        const replyText = buildDemoReply(worker, incomingText, kind);
        const replyMsg: ChatMessage = {
          id: makeId('msg'),
          sender: 'worker',
          text: replyText,
          timestamp: new Date().toISOString(),
          status: 'read',
          kind: 'text',
        };
        const viewingThisChat =
          activeTabRef.current === 'chat' && activeChatRef.current === worker.uid;

        persistConversations((prev) =>
          prev.map((c) => {
            if (c.workerId !== worker.uid) return c;
            return {
              ...c,
              lastUpdated: replyMsg.timestamp,
              unreadCount: viewingThisChat ? 0 : c.unreadCount + 1,
              messages: [
                ...c.messages.map((m) =>
                  m.sender === 'me' ? { ...m, status: 'read' as const } : m
                ),
                replyMsg,
              ],
            };
          })
        );

        pushNotification({
          title: `New message from ${worker.displayName}`,
          body: replyText,
          category: 'message',
          status: 'info',
          actionTab: 'chat',
          actionWorkerId: worker.uid,
          actionLabel: 'Reply',
          silentToast: viewingThisChat,
        });
      }, 1150);
      replyTimersRef.current.push(timerId);
    },
    [user, persistConversations, pushNotification]
  );

  const handleSendChatMessage = useCallback(
    (workerId: string, text: string, kind: 'text' | 'booking_card' = 'text') => {
      if (!user) return;
      const nowIso = new Date().toISOString();
      const outgoing: ChatMessage = {
        id: makeId('msg'),
        sender: 'me',
        text,
        timestamp: nowIso,
        status: 'delivered',
        kind,
      };
      persistConversations((prev) =>
        prev.map((c) =>
          c.workerId === workerId
            ? {
                ...c,
                lastUpdated: nowIso,
                messages: [...c.messages, outgoing],
              }
            : c
        )
      );

      const worker = allWorkers.find((w) => w.uid === workerId);
      if (kind === 'booking_card' && worker) {
        pushNotification({
          title: `Booking request sent to ${worker.displayName}`,
          body: `Awaiting confirmation for ${getTradeMeta(worker.primaryTrade).label.toLowerCase()} help.`,
          category: 'booking',
          status: 'pending',
          actionTab: 'chat',
          actionWorkerId: worker.uid,
          actionLabel: 'Open chat',
          silentToast: true,
        });
      }
      if (worker && worker.isDemo) {
        scheduleWorkerReply(worker, text, kind);
      }
    },
    [user, allWorkers, persistConversations, pushNotification, scheduleWorkerReply]
  );

  const handleOpenOrStartChat = useCallback(
    (worker: PublicProfile, sendBookingCard: boolean, serviceNote?: string) => {
      if (!user) return;
      if (
        worker.uid === user.uid ||
        (user.displayName &&
          worker.displayName.trim().toLowerCase() === user.displayName.trim().toLowerCase())
      ) {
        showToast('You cannot message your own worker account.');
        return;
      }
      if (blockedWorkerSet.has(worker.uid)) {
        showToast('Unblock this worker before starting a chat.');
        return;
      }
      if (activeTabRef.current !== 'chat') {
        setPreviousTab(activeTabRef.current);
      }
      const trade = getTradeMeta(worker.primaryTrade);
      const existing = conversations.find((c) => c.workerId === worker.uid);
      const nowIso = new Date().toISOString();
      const firstName = worker.displayName.split(' ')[0];
      const bookingText = serviceNote
        ? `Hi ${firstName}, I'd like to book: ${serviceNote} in ${worker.neighborhood}. Let me know when you're available!`
        : `Hi ${firstName}, I'd like to book your ${trade.label.toLowerCase()} services in ${worker.neighborhood}. Let me know your earliest availability!`;

      if (!existing) {
        const introMsgs: ChatMessage[] = [];
        if (sendBookingCard) {
          introMsgs.push({
            id: makeId('msg'),
            sender: 'me',
            text: bookingText,
            timestamp: nowIso,
            status: 'delivered',
            kind: 'booking_card',
          });
        }
        const created: ChatConversation = {
          workerId: worker.uid,
          workerName: worker.displayName,
          workerTrade: trade.workerLabel,
          workerPrimaryTrade: worker.primaryTrade,
          workerAvatarUrl: worker.avatarUrl,
          workerPhone: worker.contactPhone,
          workerNeighborhood: worker.neighborhood,
          workerHourlyRate: worker.hourlyRate,
          workerAvailable: worker.available,
          unreadCount: 0,
          lastUpdated: nowIso,
          messages: introMsgs,
        };
        persistConversations((prev) => [created, ...prev]);

        if (sendBookingCard) {
          pushNotification({
            title: `Booking request sent to ${worker.displayName}`,
            body: serviceNote
              ? `Requested ${serviceNote}.`
              : `Started a direct chat for ${trade.label.toLowerCase()} help in ${worker.neighborhood}.`,
            category: 'booking',
            status: 'pending',
            actionTab: 'chat',
            actionWorkerId: worker.uid,
            actionLabel: 'Open chat',
          });
          if (worker.isDemo) {
            scheduleWorkerReply(worker, introMsgs[0].text, 'booking_card');
          }
        }
      } else {
        persistConversations((prev) =>
          prev.map((c) => (c.workerId === worker.uid ? { ...c, unreadCount: 0 } : c))
        );
        if (sendBookingCard) {
          handleSendChatMessage(worker.uid, bookingText, 'booking_card');
        }
      }

      setActiveChatWorkerId(worker.uid);
      setActiveTab('chat');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [user, blockedWorkerSet, showToast, conversations, persistConversations, pushNotification, scheduleWorkerReply, handleSendChatMessage]
  );

  const handleConfirmPayment = useCallback(
    ({
      draft,
      method,
      accountHint,
      amount,
    }: {
      draft: PaymentDraft;
      method: PaymentMethod;
      accountHint: string;
      amount: number;
    }) => {
      if (!user) return;
      const nowIso = new Date().toISOString();
      const split = calculateCommission(amount);
      setPendingPaymentDraft(null);

      if (draft.mode === 'existing_task' && draft.taskId) {
        persistBookingTasks((prev) =>
          prev.map((t) =>
            t.id === draft.taskId
              ? {
                  ...t,
                  grossAmount: split.gross,
                  commissionAmount: split.commission,
                  netAmount: split.net,
                  paymentMethod: method,
                  paymentAccountHint: accountHint,
                  paymentStatus: 'escrow_held',
                  updatedAt: nowIso,
                }
              : t
          )
        );
        pushNotification({
          title: 'Payment held in escrow',
          body: `${formatCurrency(split.gross)} confirmed via ${getPaymentMethodLabel(method)} for "${draft.title}".`,
          category: 'booking',
          status: 'completed',
          actionTab: 'profile',
          actionLabel: 'Open to-do list',
        });
        return;
      }

      const category = (draft.category || 'handyman') as TradeCategory;
      const newTask: ActiveBookingTask = {
        id: makeId('task'),
        jobId: makeId('booking'),
        title: draft.title,
        description: `Booked directly with ${draft.workerName} in ${draft.neighborhood}. Payment held in escrow via ${getPaymentMethodLabel(method)}.`,
        category,
        neighborhood: draft.neighborhood,
        workerId: draft.workerId,
        workerName: draft.workerName,
        clientId: user.uid,
        clientName: profile?.displayName || user.displayName || 'You',
        grossAmount: split.gross,
        commissionAmount: split.commission,
        netAmount: split.net,
        paymentMethod: method,
        paymentAccountHint: accountHint,
        paymentStatus: 'escrow_held',
        workerConfirmedDone: false,
        clientConfirmedDone: false,
        rated: false,
        dueLabel: 'Scheduled',
        createdAt: nowIso,
        updatedAt: nowIso,
        checklist: buildDefaultChecklist(category, draft.title),
      };
      persistBookingTasks((prev) => [newTask, ...prev]);

      pushNotification({
        title: 'Booking confirmed & paid into escrow',
        body: `${formatCurrency(split.gross)} via ${getPaymentMethodLabel(method)} locked for ${draft.workerName}. Both confirm before payout.`,
        category: 'booking',
        status: 'completed',
        actionTab: 'profile',
        actionLabel: 'Open to-do list',
      });

      const worker = allWorkers.find((w) => w.uid === draft.workerId);
      if (worker) {
        const paymentNote = `${draft.serviceNote ? `${draft.serviceNote} — ` : ''}${formatCurrency(split.gross)} held in escrow (${getPaymentMethodLabel(method)})`;
        handleOpenOrStartChat(worker, true, paymentNote);
      }
    },
    [user, profile, allWorkers, persistBookingTasks, pushNotification, handleOpenOrStartChat]
  );

  const handleSelectConversation = (workerId: string) => {
    setActiveChatWorkerId(workerId);
    persistConversations((prev) =>
      prev.map((c) => (c.workerId === workerId ? { ...c, unreadCount: 0 } : c))
    );
  };

  const handleLogCall = (workerId: string, mode: 'voice' | 'video', durationSeconds: number) => {
    const nowIso = new Date().toISOString();
    const label =
      durationSeconds > 0
        ? `${mode === 'video' ? 'Video' : 'Voice'} call · ${Math.floor(durationSeconds / 60)}m ${durationSeconds % 60}s`
        : `Outgoing ${mode} call (no answer)`;
    const callMsg: ChatMessage = {
      id: makeId('call'),
      sender: 'me',
      text: label,
      timestamp: nowIso,
      status: 'read',
      kind: 'call_log',
    };
    persistConversations((prev) =>
      prev.map((c) =>
        c.workerId === workerId
          ? { ...c, lastUpdated: nowIso, messages: [...c.messages, callMsg] }
          : c
      )
    );
    const worker = allWorkers.find((w) => w.uid === workerId);
    pushNotification({
      title: `Call with ${worker?.displayName || 'worker'}`,
      body: label,
      category: 'message',
      status: 'info',
      actionTab: 'chat',
      actionWorkerId: workerId,
      actionLabel: 'Open chat',
      silentToast: true,
    });
  };

  const handleUpdateProfileMedia = (nextMedia: ProfileMedia, message?: string) => {
    if (!user) return;
    setProfileMedia(nextMedia);
    saveProfileMedia(user.uid, nextMedia);
    if (message) {
      pushNotification({
        title: message,
        body: 'Your profile media changes are saved.',
        category: 'profile',
        status: 'completed',
        actionTab: 'profile',
        actionLabel: 'View profile',
      });
    }
  };

  const handleOpenSearch = useCallback((query?: string, category?: TradeCategory) => {
    setSearchPresetQuery(query ?? '');
    setSearchPresetCategory(category);
    setActiveTab('search');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const selectedJob = useMemo(() => {
    if (!selectedJobId) return null;
    return (
      allOpenJobs.find((j) => j.id === selectedJobId) ||
      postedJobs.find((j) => j.id === selectedJobId) ||
      assignedJobs.find((j) => j.id === selectedJobId) ||
      null
    );
  }, [selectedJobId, allOpenJobs, postedJobs, assignedJobs]);

  const myReviews = useMemo(() => {
    if (!user) return [];
    return [...localReviews, ...liveReviews].filter((r) => r.targetUserId === user.uid);
  }, [localReviews, liveReviews, user]);

  const workerTodoCount = useMemo(() => {
    if (!user) return 0;
    return bookingTasks.filter(
      (t) => t.workerId === user.uid && t.paymentStatus !== 'released'
    ).length;
  }, [bookingTasks, user]);

  const clientActionTasks = useMemo(() => {
    if (!user) return [];
    return bookingTasks.filter((t) => {
      if (t.clientId !== user.uid) return false;
      if (t.paymentStatus === 'awaiting_payment') return true;
      if (t.paymentStatus === 'escrow_held' && t.workerConfirmedDone && !t.clientConfirmedDone)
        return true;
      if (t.paymentStatus === 'released' && !t.rated) return true;
      return false;
    });
  }, [bookingTasks, user]);

  const selectedWorkerReviews = useMemo(() => {
    if (!selectedWorker) return [];
    return allReviews.filter((r) => r.targetUserId === selectedWorker.uid);
  }, [selectedWorker, allReviews]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F7F3EE] dark:bg-[#11100F] flex items-center justify-center">
        <div className="animate-pulse">
          <FolioLogo size="lg" wordmarkClassName="text-2xl" />
        </div>
      </div>
    );
  }

  // Homepage is strictly gated behind login / signup!
  if (!user) {
    return (
      <AuthScreen
        mode={authMode}
        theme={theme}
        busy={authBusy}
        error={authError}
        initialReferralCode={pendingReferralCode}
        onModeChange={setAuthMode}
        onToggleTheme={toggleTheme}
        onGoogleAuth={(accepted, refCode) => void handleGoogleAuth(accepted, refCode)}
        onEmailAuth={(payload) => void handleEmailAuth(payload)}
      />
    );
  }

  const effectiveAvatarUrl =
    accountMeta.activeMode === 'worker' && accountMeta.hasWorkerAccount
      ? profileMedia.workerAvatarUrl || profileMedia.avatarUrl || user.photoURL || undefined
      : profileMedia.avatarUrl || user.photoURL || undefined;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F3EE] dark:bg-[#11100F] text-[#181310] dark:text-[#FAF5EF] pb-24 overflow-x-clip">
      <Header
        theme={theme}
        accountMode={accountMeta.activeMode}
        hasWorkerAccount={accountMeta.hasWorkerAccount}
        workerPinEnabled={Boolean(workerPinConfig?.enabled)}
        userLocation={userLocation}
        onOpenLocationPicker={() => requestPermissionPrompt('location', () => setLocationPickerOpen(true))}
        onTabChange={(tab) => {
          setMapViewOpen(false);
          setRatesViewOpen(false);
          setActiveTab(tab);
          if (tab === 'profile') setProfileSection('menu');
          if (tab !== 'search') {
            setSearchPresetQuery('');
            setSearchPresetCategory(undefined);
          }
        }}
        onToggleTheme={toggleTheme}
        onSwitchMode={(mode) => {
          setMapViewOpen(false);
          setRatesViewOpen(false);
          handleSwitchMode(mode);
        }}
        onOpenFinance={() => {
          setMapViewOpen(false);
          setRatesViewOpen(false);
          setProfileSection('finance');
          setActiveTab('profile');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onLockWorkerNow={handleLockWorkerNow}
        user={user}
        onPostJob={() => openPostModal('bid')}
      />

      {/* Non-intrusive sticky notice shown only if the Google Maps demo key hits quota/auth limits */}
      {gmpIssue && (
        <div className="bg-[#FFF4EB] dark:bg-[#2A1912] border-b border-[#F2C9A8] dark:border-[#63361F] px-4 py-2 text-xs text-[#7D2E14] dark:text-[#F8B78C]">
          <div className="max-w-[1200px] mx-auto flex flex-wrap items-center justify-between gap-2">
            <span>
              {gmpIssue === 'quota'
                ? 'Demo map quota reached — you can continue browsing workers & jobs, or switch to your own Google Cloud Maps key.'
                : 'Google Maps could not authenticate the current key — distance-sorted cards remain available below.'}
            </span>
            <button
              type="button"
              onClick={() => setGmpIssue(null)}
              className="font-semibold underline underline-offset-2 cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {boardError && (
        <div className="max-w-[1200px] w-full mx-auto px-5 sm:px-8 pt-6">
          <div className="p-4 rounded-2xl bg-[#FDF2F4] dark:bg-[#331820] border border-[#F0C8D2] dark:border-[#602C3B] text-sm text-[#9E2442] dark:text-[#F6A6B8] flex items-center justify-between gap-4">
            <span className="break-words">{boardError}</span>
            <button
              type="button"
              onClick={() => void refreshPublic()}
              className="px-3 py-1.5 text-xs font-semibold bg-white dark:bg-[#1B1816] rounded-full cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        <div
          key={`${mapViewOpen ? 'map' : ratesViewOpen ? 'rates' : activeTab}-${accountMeta.activeMode}`}
          className="animate-page-enter"
        >
        {mapViewOpen ? (
          <NearbyMapView
            accountMode={accountMeta.activeMode}
            userLocation={userLocation}
            workers={visibleWorkers}
            jobs={allOpenJobs}
            reviews={allReviews}
            currentUid={user.uid}
            gmpIssue={gmpIssue}
            onBack={() => setMapViewOpen(false)}
            onOpenLocationPicker={() =>
              requestPermissionPrompt('location', () => setLocationPickerOpen(true))
            }
            onSelectWorker={setSelectedWorker}
            onSelectJob={(job) => setSelectedJobId(job.id)}
          />
        ) : ratesViewOpen ? (
          <RateGuideView
            accountMode={accountMeta.activeMode}
            initialExpandedCategory={ratesInitialCategory}
            language={language}
            tutorialVisible={!tutorialState.skippedAll && !tutorialState.seenPages.includes('rates')}
            onDismissTutorial={() => handleDismissTutorial('rates')}
            onSkipAllTutorials={handleSkipAllTutorials}
            onBack={() => setRatesViewOpen(false)}
            onPostJobWithCategory={(cat) => {
              setRatesViewOpen(false);
              openPostModal('bid', cat);
            }}
            onBrowseCategory={(cat) => {
              setRatesViewOpen(false);
              handleOpenSearch('', cat);
            }}
            onNotifyToast={(msg) => showToast(msg)}
          />
        ) : null}

        {!mapViewOpen && !ratesViewOpen && activeTab === 'home' &&
          (accountMeta.activeMode === 'worker' && accountMeta.hasWorkerAccount ? (
            <WorkerHomeView
              userName={profile?.displayName || user.displayName || null}
              currentUid={user.uid}
              openJobs={allOpenJobs}
              assignedJobs={assignedJobs}
              participations={participations}
              earnings={earnings}
              loading={publicLoading}
              userLocation={userLocation}
              todoCount={workerTodoCount}
              idVerified={idVerification.status === 'verified'}
              language={language}
              showTutorial={!tutorialState.skippedAll && !tutorialState.seenPages.includes('home')}
              onDismissTutorial={() => handleDismissTutorial('home')}
              onSkipAllTutorials={handleSkipAllTutorials}
              onOpenVerification={() => {
                setProfileSection('verification');
                setActiveTab('profile');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onSelectJob={(job) => setSelectedJobId(job.id)}
              onOpenFinance={() => {
                setProfileSection('finance');
                setActiveTab('profile');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenTodoList={() => {
                setProfileSection('todo');
                setActiveTab('profile');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenNearbyMap={() => {
                setRatesViewOpen(false);
                setMapViewOpen(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenLocationPicker={() =>
                requestPermissionPrompt('location', () => setLocationPickerOpen(true))
              }
              onOpenRateGuide={handleOpenRateGuide}
              onSwitchToClient={() => handleSwitchMode('client')}
            />
          ) : (
            <ClientHomeView
              userName={profile?.displayName || user.displayName || null}
              openJobs={allOpenJobs}
              workers={visibleWorkers}
              reviews={allReviews}
              loading={publicLoading}
              seeding={seeding}
              userLocation={userLocation}
              actionTasks={clientActionTasks}
              language={language}
              showTutorial={!tutorialState.skippedAll && !tutorialState.seenPages.includes('home')}
              onDismissTutorial={() => handleDismissTutorial('home')}
              onSkipAllTutorials={handleSkipAllTutorials}
              onSelectJob={(job) => setSelectedJobId(job.id)}
              onSelectWorker={setSelectedWorker}
              onPostJob={openPostModal}
              onOpenSearch={handleOpenSearch}
              onOpenNearbyMap={() => {
                setRatesViewOpen(false);
                setMapViewOpen(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenLocationPicker={() =>
                requestPermissionPrompt('location', () => setLocationPickerOpen(true))
              }
              onOpenRateGuide={handleOpenRateGuide}
              onOpenTodoList={() => {
                setProfileSection('todo');
                setActiveTab('profile');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenPaymentForTask={handleOpenPaymentForTask}
              onConfirmClientTask={requestClientConfirmDone}
              onOpenRateForTask={setRatingTask}
              onSeedSampleBoard={() => void handleSeedSampleBoard()}
            />
          ))}

        {!mapViewOpen && !ratesViewOpen && activeTab === 'search' && (
          <SearchWorkersPage
            workers={visibleWorkers}
            reviews={allReviews}
            currentUid={user.uid}
            language={language}
            showTutorial={!tutorialState.skippedAll && !tutorialState.seenPages.includes('search')}
            onDismissTutorial={() => handleDismissTutorial('search')}
            onSkipAllTutorials={handleSkipAllTutorials}
            initialQuery={searchPresetQuery}
            initialCategory={searchPresetCategory}
            onSelectWorker={setSelectedWorker}
            onOpenProfile={() => {
              setProfileSection('menu');
              setActiveTab('profile');
            }}
          />
        )}

        {!mapViewOpen && !ratesViewOpen && activeTab === 'notifications' && (
          <NotificationsPage
            notifications={notifications}
            browserAlertsEnabled={browserAlertsEnabled}
            language={language}
            showTutorial={!tutorialState.skippedAll && !tutorialState.seenPages.includes('notifications')}
            onDismissTutorial={() => handleDismissTutorial('notifications')}
            onSkipAllTutorials={handleSkipAllTutorials}
            onToggleBrowserAlerts={() => void handleToggleBrowserAlerts()}
            onMarkRead={handleMarkNotificationRead}
            onMarkAllRead={handleMarkAllRead}
            onDismiss={handleDismissNotification}
            onClearAll={handleClearAllNotifications}
            onOpenAction={handleOpenNotificationAction}
          />
        )}

        {!mapViewOpen && !ratesViewOpen && activeTab === 'profile' && (
          <ProfileView
            user={user}
            profile={profile}
            privateInfo={privateInfo}
            profileMedia={profileMedia}
            myReviews={myReviews}
            postedJobs={postedJobs}
            assignedJobs={assignedJobs}
            jobsLoading={userDataLoading}
            unreadChats={unreadChats}
            theme={theme}
            colorTheme={colorTheme}
            currencyCode={currencyCode}
            language={language}
            notifSoundEnabled={notifSoundEnabled}
            accountMeta={accountMeta}
            browserAlertsEnabled={browserAlertsEnabled}
            workerPinEnabled={Boolean(workerPinConfig?.enabled)}
            workerPinLength={workerPinConfig?.pinLength ?? 4}
            earnings={earnings}
            payouts={payouts}
            bookingTasks={bookingTasks}
            supportSubmissions={supportSubmissions}
            referralState={referralState}
            idVerification={idVerification}
            reportBlockState={reportBlockState}
            allWorkersForReport={allWorkers}
            preselectedReportWorkerId={preselectedReportWorkerId}
            tutorialPagesVisible={{
              profile: !tutorialState.skippedAll && !tutorialState.seenPages.includes('profile'),
              verification:
                !tutorialState.skippedAll && !tutorialState.seenPages.includes('verification'),
              report_block:
                !tutorialState.skippedAll && !tutorialState.seenPages.includes('report_block'),
            }}
            initialSection={profileSection}
            onDismissTutorial={handleDismissTutorial}
            onSkipAllTutorials={handleSkipAllTutorials}
            onRequestCameraPermission={(cb) => requestPermissionPrompt('camera', cb)}
            onSubmitIdVerification={handleSubmitIdVerification}
            onApproveDemoId={handleApproveDemoId}
            onSubmitFraudReport={handleSubmitFraudReport}
            onUnblockWorker={handleUnblockWorker}
            onSignIn={() => {}}
            onSignOut={() => void handleSignOut()}
            onToggleTheme={toggleTheme}
            onChangeColorTheme={handleChangeColorTheme}
            onChangeCurrency={handleChangeCurrency}
            onChangeLanguage={handleChangeLanguage}
            onToggleNotifSound={handleToggleNotifSound}
            onReplayIntro={handleReplayIntro}
            onToggleBrowserAlerts={() => void handleToggleBrowserAlerts()}
            onApplyReferralCode={handleApplyReferralCode}
            onSimulateReferralJob={handleSimulateReferralJob}
            onAddDemoReferral={handleAddDemoReferral}
            onReferralToast={(msg) => showToast(msg)}
            onUpdateAccountMeta={updateAccountMeta}
            onSwitchMode={handleSwitchMode}
            onSetWorkerPin={handleSetWorkerPin}
            onDisableWorkerPin={handleDisableWorkerPin}
            onLockWorkerNow={handleLockWorkerNow}
            onActivateWorkerAccount={handleActivateWorkerAccount}
            onUpdatePayoutMethod={handleUpdatePayoutMethod}
            onRequestPayout={handleRequestPayout}
            onSettlePayout={handleSettlePayout}
            onExported={(label) => showToast(label)}
            onSubmitSupport={handleSubmitSupport}
            onToggleChecklistItem={handleToggleChecklistItem}
            onAddChecklistItem={handleAddChecklistItem}
            onWorkerConfirmDone={requestWorkerConfirmDone}
            onClientConfirmDone={requestClientConfirmDone}
            onOpenPaymentForTask={handleOpenPaymentForTask}
            onOpenRateForTask={setRatingTask}
            onProfileSaved={async () => {
              await refreshAll();
              pushNotification({
                title: 'Profile updated',
                body: 'Your public details and private contact info were saved.',
                category: 'profile',
                status: 'completed',
                actionTab: 'profile',
                actionLabel: 'View profile',
              });
            }}
            onUpdateProfileMedia={handleUpdateProfileMedia}
            onOpenChats={() => {
              setPreviousTab('profile');
              setActiveTab('chat');
            }}
            onPostJob={openPostModal}
            onSelectJob={(job) => setSelectedJobId(job.id)}
            onBrowseHome={() => setActiveTab('home')}
          />
        )}

        {!mapViewOpen && !ratesViewOpen && activeTab === 'chat' && (
          <ChatPage
            conversations={conversations}
            activeWorkerId={activeChatWorkerId}
            workers={visibleWorkers.filter((w) => w.uid !== user.uid)}
            onSelectConversation={handleSelectConversation}
            onStartChatWithWorker={(w, sendCard) => handleOpenOrStartChat(w, sendCard)}
            onSendMessage={handleSendChatMessage}
            onLogCall={handleLogCall}
            onOpenWorkerProfile={setSelectedWorker}
            onBack={() => setActiveTab(previousTab === 'chat' ? 'home' : previousTab)}
          />
        )}
        </div>
      </main>

      {activeTab !== 'chat' && (
        <footer className="border-t border-[#E7DDD2] dark:border-[#2A2420] pb-6">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-8 flex flex-wrap items-center justify-between gap-4 text-xs text-[#786A5F] dark:text-[#A99B90]">
            <FolioLogo size="sm" wordmarkClassName="text-lg" />
            <div className="flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={() => {
                  setRatesViewOpen(false);
                  setMapViewOpen(false);
                  setActiveTab('home');
                }}
                className="hover:text-[#161114] dark:hover:text-white cursor-pointer"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => handleOpenRateGuide()}
                className="hover:text-[#161114] dark:hover:text-white cursor-pointer"
              >
                Going rates
              </button>
              <button
                type="button"
                onClick={() => {
                  setRatesViewOpen(false);
                  setMapViewOpen(false);
                  setActiveTab('search');
                }}
                className="hover:text-[#161114] dark:hover:text-white cursor-pointer"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => {
                  setRatesViewOpen(false);
                  setMapViewOpen(false);
                  setActiveTab('notifications');
                }}
                className="hover:text-[#161114] dark:hover:text-white cursor-pointer"
              >
                Notifications
              </button>
              <button
                type="button"
                onClick={() => {
                  setRatesViewOpen(false);
                  setMapViewOpen(false);
                  setProfileSection('menu');
                  setActiveTab('profile');
                }}
                className="hover:text-[#161114] dark:hover:text-white cursor-pointer"
              >
                Profile
              </button>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="hover:text-[#161114] dark:hover:text-white cursor-pointer"
              >
                Sign out
              </button>
            </div>
            <p>Local workers, jobs &amp; competitive bids</p>
          </div>
        </footer>
      )}

      <PostJobModal
        open={postModalOpen}
        editingJob={editingJob}
        presetMode={presetMode}
        presetCategory={presetCategory}
        defaultNeighborhood={profile?.neighborhood || 'Ntinda'}
        submitting={submittingJob}
        onClose={() => {
          setPostModalOpen(false);
          setEditingJob(null);
        }}
        onSubmit={handleSubmitJob}
      />

      <JobDetailModal
        job={selectedJob}
        currentUid={user.uid}
        profile={profile}
        fallbackName={user.displayName || 'Member'}
        reviews={liveReviews}
        accountMode={accountMeta.activeMode}
        hasWorkerAccount={accountMeta.hasWorkerAccount}
        idVerified={idVerification.status === 'verified'}
        onOpenVerification={() => {
          setProfileSection('verification');
          setActiveTab('profile');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSwitchToWorker={() => handleSwitchMode('worker')}
        onOpenCreateWorker={() => {
          setProfileSection('create_worker');
          setActiveTab('profile');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onLocalParticipate={handleLocalParticipate}
        onClose={() => setSelectedJobId(null)}
        onEdit={handleEditJob}
        onRequireAuth={() => {}}
        onNotify={(payload) => pushNotification({ ...payload, silentToast: true })}
        onDataChanged={refreshAll}
      />

      <WorkerProfileDrawer
        worker={selectedWorker}
        reviews={selectedWorkerReviews}
        currentUid={user.uid}
        onClose={() => setSelectedWorker(null)}
        onBookNow={(worker, serviceNote) => handleStartBookingPayment(worker, serviceNote)}
        onHire={(mode, category) => openPostModal(mode, category)}
        onReportWorker={(worker) => {
          setSelectedWorker(null);
          setPreselectedReportWorkerId(worker.uid);
          setProfileSection('report_block');
          setActiveTab('profile');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <PaymentConfirmModal
        draft={pendingPaymentDraft}
        onClose={() => setPendingPaymentDraft(null)}
        onConfirm={handleConfirmPayment}
      />

      <RateWorkerModal
        task={ratingTask}
        onClose={() => setRatingTask(null)}
        onSubmit={handleSubmitWorkerRating}
      />

      <TransactionConfirmModal
        request={pendingTxConfirm}
        onClose={() => setPendingTxConfirm(null)}
        onConfirm={handleAcceptTxConfirm}
      />

      {isWorkerLocked &&
        workerPinConfig?.enabled &&
        accountMeta.hasWorkerAccount &&
        accountMeta.activeMode === 'worker' && (
          <WorkerLockScreen
            uid={user.uid}
            userName={profile?.displayName || user.displayName || 'Worker'}
            avatarUrl={effectiveAvatarUrl}
            pinLength={workerPinConfig.pinLength}
            onUnlock={() => {
              setIsWorkerLocked(false);
              showToast('Worker space unlocked.');
            }}
            onSwitchToClient={() => {
              setIsWorkerLocked(false);
              updateAccountMeta({ activeMode: 'client' });
              setActiveTab('home');
              showToast('Switched to Client account.');
            }}
            onSignOut={() => void handleSignOut()}
          />
        )}

      <LocationPickerModal
        open={locationPickerOpen}
        currentLocation={userLocation}
        theme={theme}
        onClose={() => setLocationPickerOpen(false)}
        onSaveLocation={(loc, openMapAfter) => {
          handleSaveLocation(loc, openMapAfter);
          showToast(
            openMapAfter
              ? `Location set to ${loc.label} — scanning map`
              : `Location updated to ${loc.label}`
          );
        }}
      />

      <BottomNav
        activeTab={activeTab}
        unreadNotifications={unreadNotifications}
        unreadChats={unreadChats}
        userAvatarUrl={effectiveAvatarUrl}
        language={language}
        onTabChange={(tab) => {
          setMapViewOpen(false);
          setRatesViewOpen(false);
          setActiveTab(tab);
          if (tab === 'profile') setProfileSection('menu');
          if (tab !== 'search') {
            setSearchPresetQuery('');
            setSearchPresetCategory(undefined);
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {showOnboarding && (
        <OnboardingSplash
          language={language}
          onChangeLanguage={handleChangeLanguage}
          onFinish={handleFinishOnboarding}
        />
      )}

      <PermissionPromptModal
        permission={pendingPermission}
        onAllow={() => {
          const kind = pendingPermission;
          const cb = pendingPermissionCallbackRef.current;
          if (kind) savePermissionDecision(kind, 'granted');
          setPendingPermission(null);
          pendingPermissionCallbackRef.current = null;
          cb?.();
        }}
        onDeny={() => {
          const kind = pendingPermission;
          if (kind) savePermissionDecision(kind, 'dismissed');
          setPendingPermission(null);
          pendingPermissionCallbackRef.current = null;
          showToast('Permission skipped. You can allow it anytime.');
        }}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-50 px-4 py-2.5 rounded-full bg-[#181310] dark:bg-[#8C2D19] border border-[#F26522]/40 text-white text-sm font-medium folio-dock-shadow animate-toast-in flex items-center justify-between gap-3"
        >
          <span className="truncate">{toast.message}</span>
          {toast.canViewNotifs && activeTab !== 'notifications' && (
            <button
              type="button"
              onClick={() => {
                setMapViewOpen(false);
                setRatesViewOpen(false);
                setActiveTab('notifications');
                setToast(null);
              }}
              className="text-xs font-semibold underline underline-offset-2 text-white/95 hover:text-white cursor-pointer shrink-0"
            >
              View
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FolioApp />
    </ErrorBoundary>
  );
}
