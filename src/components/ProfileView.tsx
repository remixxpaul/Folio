import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Camera,
  ClipboardList,
  FileText,
  Film,
  Gift,
  HeadphonesIcon,
  ImagePlus,
  LogOut,
  MessageCircle,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Star,
  Trash2,
  User as UserIcon,
  UserPen,
  Wallet,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ColorThemeId } from '../services/colorTheme';
import {
  convertFromUsd,
  convertToUsd,
  getCurrencyOption,
  ugxToUsd,
  type CurrencyCode,
} from '../services/currency';
import type { SummaryExportPayload } from '../services/exportSummary';
import { savePrivateUserInfo, savePublicProfile } from '../services/guildService';
import type { LanguageCode } from '../services/i18n';
import type { CountryIdType, IdVerificationRecord } from '../services/idVerification';
import { resizeImageFileToDataUrl, type ProfileMedia } from '../services/localAppStorage';
import type { ReferralState } from '../services/referralService';
import type { FraudReason, ReportBlockState } from '../services/reportBlockService';
import type { TutorialPageId } from '../services/tutorialService';
import { formatUgandaPhone, validateUgandaPhone } from '../utils/phoneValidation';
import {
  computeGuildRank,
  formatCurrency,
  getInitials,
  getTradeMeta,
  LIMITS,
  NEIGHBORHOODS,
  PRESET_AVATARS,
  TRADE_CATEGORIES,
  type AccountMode,
  type ActiveBookingTask,
  type ClaimMode,
  type GalleryItem,
  type Job,
  type PaymentMethod,
  type PayoutRecord,
  type PrivateUserInfo,
  type ProfileSubPage,
  type PublicProfile,
  type Review,
  type SupportSubmission,
  type TradeCategory,
  type UserAccountMeta,
  type WorkerEarningsEntry,
} from '../types';
import { AvailabilityBadge } from './AvailabilityBadge';
import { CreateWorkerAccountView } from './CreateWorkerAccountView';
import { FinanceView } from './FinanceView';
import { IdVerificationView } from './IdVerificationView';
import { LegalDocumentsView } from './LegalDocumentsView';
import { MyWorkView } from './MyWorkView';
import { PageTutorialTip } from './PageTutorialTip';
import { PayoutsView } from './PayoutsView';
import { ReferralsView } from './ReferralsView';
import { ReportBlockView } from './ReportBlockView';
import { SettingsView } from './SettingsView';
import { SupportFeedbackView } from './SupportFeedbackView';
import { TierBadge } from './TierBadge';
import { WorkerPostsManager } from './WorkerPostsManager';
import { WorkerTodoListPage } from './WorkerTodoListPage';

interface ProfileViewProps {
  user: User | null;
  profile: PublicProfile | null;
  privateInfo: PrivateUserInfo | null;
  profileMedia: ProfileMedia;
  myReviews: Review[];
  postedJobs: Job[];
  assignedJobs: Job[];
  jobsLoading: boolean;
  unreadChats: number;
  theme: 'dark' | 'light';
  colorTheme: ColorThemeId;
  currencyCode: CurrencyCode;
  language: LanguageCode;
  notifSoundEnabled: boolean;
  accountMeta: UserAccountMeta;
  browserAlertsEnabled: boolean;
  workerPinEnabled: boolean;
  workerPinLength: number;
  earnings: WorkerEarningsEntry[];
  payouts: PayoutRecord[];
  bookingTasks: ActiveBookingTask[];
  supportSubmissions: SupportSubmission[];
  referralState: ReferralState;
  idVerification: IdVerificationRecord;
  reportBlockState: ReportBlockState;
  allWorkersForReport: PublicProfile[];
  preselectedReportWorkerId?: string | null;
  tutorialPagesVisible?: Partial<Record<TutorialPageId, boolean>>;
  initialSection?: ProfileSubPage;
  onDismissTutorial?: (pageId: TutorialPageId) => void;
  onSkipAllTutorials?: () => void;
  onRequestCameraPermission?: (onGranted: () => void) => void;
  onSubmitIdVerification?: (payload: {
    idType: CountryIdType;
    legalName: string;
    idNumber: string;
    phoneNumber: string;
    frontImageUrl: string;
  }) => void;
  onApproveDemoId?: () => void;
  onSubmitFraudReport?: (payload: {
    workerId: string;
    workerName: string;
    reason: FraudReason;
    details: string;
    reporterPhone: string;
    alsoBlock: boolean;
  }) => void;
  onUnblockWorker?: (workerId: string) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onToggleTheme: () => void;
  onChangeColorTheme: (id: ColorThemeId) => void;
  onChangeCurrency: (code: CurrencyCode) => void;
  onChangeLanguage: (lang: LanguageCode) => void;
  onToggleNotifSound: () => void;
  onReplayIntro: () => void;
  onToggleBrowserAlerts: () => void;
  onApplyReferralCode: (code: string) => { ok: boolean; error?: string } | void;
  onSimulateReferralJob: (referralId: string) => void;
  onAddDemoReferral: (name: string, trade: TradeCategory) => void;
  onReferralToast: (msg: string) => void;
  onUpdateAccountMeta: (patch: Partial<UserAccountMeta>) => void;
  onSwitchMode: (mode: AccountMode) => void;
  onSetWorkerPin: (pin: string) => Promise<void>;
  onDisableWorkerPin: () => void;
  onLockWorkerNow: () => void;
  onActivateWorkerAccount: (data: {
    displayName: string;
    primaryTrade: TradeCategory;
    neighborhood: string;
    hourlyRate: number;
    yearsExperience: number;
    qualifications: string;
    bio: string;
  }) => Promise<void>;
  onUpdatePayoutMethod: (method: string, last4: string) => void;
  onRequestPayout: (payload: {
    amount: number;
    method: PaymentMethod;
    destinationHint: string;
    note?: string;
  }) => void;
  onSettlePayout: (payoutId: string) => void;
  onExported?: (label: string) => void;
  onSubmitSupport: (entry: Omit<SupportSubmission, 'id' | 'createdAt' | 'status'>) => void;
  onToggleChecklistItem: (taskId: string, itemId: string) => void;
  onAddChecklistItem: (taskId: string, label: string) => void;
  onWorkerConfirmDone: (taskId: string) => void;
  onClientConfirmDone: (taskId: string) => void;
  onOpenPaymentForTask: (task: ActiveBookingTask) => void;
  onOpenRateForTask: (task: ActiveBookingTask) => void;
  onProfileSaved: () => Promise<void>;
  onUpdateProfileMedia: (media: ProfileMedia, message?: string) => void;
  onOpenChats: () => void;
  onPostJob: (mode?: ClaimMode, category?: TradeCategory) => void;
  onSelectJob: (job: Job) => void;
  onBrowseHome: () => void;
}

export function ProfileView({
  user,
  profile,
  privateInfo,
  profileMedia,
  myReviews,
  postedJobs,
  assignedJobs,
  jobsLoading,
  unreadChats,
  theme,
  colorTheme,
  currencyCode,
  language,
  notifSoundEnabled,
  accountMeta,
  browserAlertsEnabled,
  workerPinEnabled,
  workerPinLength,
  earnings,
  payouts,
  bookingTasks,
  supportSubmissions,
  referralState,
  idVerification,
  reportBlockState,
  allWorkersForReport,
  preselectedReportWorkerId,
  tutorialPagesVisible,
  initialSection = 'menu',
  onDismissTutorial,
  onSkipAllTutorials,
  onRequestCameraPermission,
  onSubmitIdVerification,
  onApproveDemoId,
  onSubmitFraudReport,
  onUnblockWorker,
  onSignIn,
  onSignOut,
  onToggleTheme,
  onChangeColorTheme,
  onChangeCurrency,
  onChangeLanguage,
  onToggleNotifSound,
  onReplayIntro,
  onToggleBrowserAlerts,
  onApplyReferralCode,
  onSimulateReferralJob,
  onAddDemoReferral,
  onReferralToast,
  onUpdateAccountMeta,
  onSwitchMode,
  onSetWorkerPin,
  onDisableWorkerPin,
  onLockWorkerNow,
  onActivateWorkerAccount,
  onUpdatePayoutMethod,
  onRequestPayout,
  onSettlePayout,
  onExported,
  onSubmitSupport,
  onToggleChecklistItem,
  onAddChecklistItem,
  onWorkerConfirmDone,
  onClientConfirmDone,
  onOpenPaymentForTask,
  onOpenRateForTask,
  onProfileSaved,
  onUpdateProfileMedia,
  onOpenChats,
  onPostJob,
  onSelectJob,
  onBrowseHome,
}: ProfileViewProps) {
  const activeCurrency = getCurrencyOption();
  const [section, setSection] = useState<ProfileSubPage>(initialSection);
  const [displayName, setDisplayName] = useState('');
  const [primaryTrade, setPrimaryTrade] = useState<TradeCategory>('handyman');
  const [neighborhood, setNeighborhood] = useState(NEIGHBORHOODS[0]);
  const [bio, setBio] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [yearsExperience, setYearsExperience] = useState('3');
  const [hourlyRate, setHourlyRate] = useState(() =>
    String(Math.round(convertFromUsd(ugxToUsd(10000))))
  );
  const [available, setAvailable] = useState(true);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [galleryCaption, setGalleryCaption] = useState('');
  const [showPresets, setShowPresets] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  // Never keep Finance, Payouts, or Worker Posts open in Client mode
  useEffect(() => {
    if (
      (accountMeta.activeMode !== 'worker' || !accountMeta.hasWorkerAccount) &&
      (section === 'finance' || section === 'payouts' || section === 'posts')
    ) {
      setSection('menu');
    }
  }, [accountMeta.activeMode, accountMeta.hasWorkerAccount, section]);

  useEffect(() => {
    if (!user) return;
    setDisplayName(profile?.displayName || user.displayName || '');
    setPrimaryTrade(profile?.primaryTrade || 'handyman');
    setNeighborhood(profile?.neighborhood || NEIGHBORHOODS[0]);
    setBio(profile?.bio || '');
    setQualifications(profile?.qualifications || '');
    setYearsExperience(String(profile?.yearsExperience ?? 3));
    setHourlyRate(
      String(Math.round(convertFromUsd(profile?.hourlyRate ?? ugxToUsd(10000))))
    );
    setAvailable(profile?.available ?? true);
    setEmail(privateInfo?.email || user.email || '');
    setPhone(privateInfo?.phone || '');
    setStreetAddress(privateInfo?.streetAddress || '');
  }, [user, profile, privateInfo, currencyCode]);

  if (!user) {
    return (
      <section className="max-w-[900px] mx-auto px-5 sm:px-8 py-20 text-center">
        <p className="text-xs font-mono text-[#B43B1A] mb-2">Profile</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#14110F] dark:text-white mb-3">
          Your card, qualifications &amp; standing
        </h1>
        <p className="text-sm text-[#61564E] dark:text-[#A99E95] max-w-md mx-auto mb-8 leading-relaxed">
          Log in to upload your photo, post your qualifications, and manage jobs and bids.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="px-6 py-3 text-sm font-semibold bg-[#B43B1A] hover:bg-[#993014] text-white rounded-xl transition-colors cursor-pointer"
        >
          Log in or Sign up
        </button>
      </section>
    );
  }

  const isWorkerMode = accountMeta.activeMode === 'worker' && accountMeta.hasWorkerAccount;
  const effectiveAvatar = isWorkerMode
    ? profileMedia.workerAvatarUrl || profileMedia.avatarUrl || user.photoURL || ''
    : profileMedia.avatarUrl || user.photoURL || '';
  const hasCustomActiveAvatar = isWorkerMode
    ? Boolean(profileMedia.workerAvatarUrl)
    : Boolean(profileMedia.avatarUrl);
  const avgRating =
    myReviews.length > 0
      ? myReviews.reduce((acc, r) => acc + r.rating, 0) / myReviews.length
      : 0;
  const rankInfo = computeGuildRank(myReviews.length, avgRating);
  const tradeMeta = getTradeMeta(primaryTrade);
  const netPaidOut = earnings
    .filter((e) => e.status === 'paid')
    .reduce((sum, e) => sum + e.netAmount, 0);
  const totalWithdrawn = payouts
    .filter((p) => p.status !== 'failed')
    .reduce((sum, p) => sum + p.amount, 0);
  const availableBalance = Math.max(0, Math.round((netPaidOut - totalWithdrawn) * 100) / 100);
  const exportPayload: SummaryExportPayload = {
    userName: displayName || user.displayName || 'Member',
    userEmail: privateInfo?.email || user.email || undefined,
    earnings,
    payouts,
    tasks: bookingTasks,
    postedJobs,
    assignedJobs,
  };

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file, 380, 0.82);
      if (isWorkerMode) {
        onUpdateProfileMedia(
          { ...profileMedia, workerAvatarUrl: dataUrl },
          'Worker profile picture updated.'
        );
      } else {
        onUpdateProfileMedia(
          { ...profileMedia, avatarUrl: dataUrl },
          'Client profile picture updated.'
        );
      }
      setShowPresets(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load profile photo.');
    } finally {
      e.target.value = '';
    }
  };

  const handleGalleryFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file, 720, 0.76);
      const nextItem: GalleryItem = {
        url: dataUrl,
        caption: galleryCaption.trim() || `${tradeMeta.label} work sample`,
        kind: 'work',
      };
      onUpdateProfileMedia(
        {
          ...profileMedia,
          gallery: [...profileMedia.gallery.slice(0, 15), nextItem],
        },
        'Work photo added to your profile carousel.'
      );
      setGalleryCaption('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add work photo.');
    } finally {
      e.target.value = '';
    }
  };

  const handleRemoveGalleryItem = (index: number) => {
    const next = profileMedia.gallery.filter((_, i) => i !== index);
    onUpdateProfileMedia({ ...profileMedia, gallery: next }, 'Work photo removed.');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setError('Display name is required.');
      return;
    }
    if (neighborhood.trim().length < LIMITS.neighborhoodMin) {
      setError('Please enter a neighborhood.');
      return;
    }
    const parsedRateUsd = Math.round(convertToUsd(Number(hourlyRate) || 0) * 100) / 100;
    if (!Number.isFinite(parsedRateUsd) || parsedRateUsd < 0 || parsedRateUsd > LIMITS.rateMax) {
      setError(`Hourly rate must be between ${formatCurrency(0)} and ${formatCurrency(LIMITS.rateMax)}.`);
      return;
    }

    let formattedPhone = '';
    if (phone.trim()) {
      const phoneCheck = validateUgandaPhone(phone, false);
      if (!phoneCheck.valid) {
        setError(phoneCheck.error || 'Enter a valid Ugandan phone number (+256 7XX XXX XXX).');
        return;
      }
      formattedPhone = formatUgandaPhone(phone);
    }

    const parsedExp = Math.max(0, Math.min(60, Number(yearsExperience) || 0));

    setSaving(true);
    setError(null);
    setSavedNotice(false);
    try {
      await savePublicProfile(
        {
          displayName,
          role: accountMeta.hasWorkerAccount ? 'both' : 'customer',
          primaryTrade,
          neighborhood,
          bio,
          qualifications,
          yearsExperience: parsedExp,
          hourlyRate: parsedRateUsd,
          available,
        },
        Boolean(profile)
      );
      await savePrivateUserInfo(
        {
          email,
          phone: formattedPhone,
          streetAddress,
        },
        Boolean(privateInfo)
      );
      setPhone(formattedPhone);
      await onProfileSaved();
      setSavedNotice(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const fieldCls =
    'w-full h-11 px-3.5 text-sm bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white placeholder:text-[#7A877E] focus:outline-none focus:ring-2 focus:ring-[#B43B1A]';

  const activeTodoCount = bookingTasks.filter((t) => t.paymentStatus !== 'released').length;

  const menuCards = [
    {
      id: 'edit' as ProfileSubPage,
      title: 'Edit details',
      subtitle: 'Name, neighborhood, contact info, portrait & gallery',
      icon: UserPen,
      accent: 'text-[#B43B1A] bg-[#FFF1E8] dark:bg-[#2A1B14]',
    },
    {
      id: 'todo' as ProfileSubPage,
      title: 'Job to-do list',
      subtitle: `${activeTodoCount} active task${activeTodoCount === 1 ? '' : 's'} · checklists & sign-off`,
      icon: ClipboardList,
      accent: 'text-[#B43B1A] dark:text-[#FB923C] bg-[#FFF1E8] dark:bg-[#2A1B14]',
    },
    {
      id: 'jobs' as ProfileSubPage,
      title: 'My jobs & bids',
      subtitle: `${postedJobs.length} posted · ${assignedJobs.length} assigned`,
      icon: Briefcase,
      accent: 'text-[#A86E18] dark:text-[#D49B45] bg-[#FDF6E7] dark:bg-[#2B2114]',
    },
    ...(isWorkerMode
      ? [
          {
            id: 'posts' as ProfileSubPage,
            title: 'Posts & gallery',
            subtitle: `${profileMedia.posts.length} post${profileMedia.posts.length === 1 ? '' : 's'} · ${profileMedia.gallery.length}/16 photos & videos`,
            icon: Film,
            accent: 'text-[#B43B1A] dark:text-[#FB923C] bg-[#FFF1E8] dark:bg-[#2A1B14]',
          },
          {
            id: 'finance' as ProfileSubPage,
            title: 'Finance & earnings',
            subtitle: `${formatCurrency(netPaidOut)} net paid · charts & export`,
            icon: Wallet,
            accent: 'text-[#B43B1A] dark:text-[#FB923C] bg-[#FFF1E8] dark:bg-[#2A1B14]',
          },
          {
            id: 'payouts' as ProfileSubPage,
            title: 'Payouts',
            subtitle: `${formatCurrency(availableBalance)} available to withdraw`,
            icon: ArrowUpRight,
            accent: 'text-[#107A7A] dark:text-[#5EEAD4] bg-[#E7F6F6] dark:bg-[#142C2C]',
          },
        ]
      : []),
    {
      id: 'verification' as ProfileSubPage,
      title: 'ID verification',
      subtitle:
        idVerification.status === 'verified'
          ? 'Verified · ready to bid and withdraw payouts'
          : idVerification.status === 'pending'
            ? 'Pending review · tap to view status'
            : 'Required for workers to take jobs and get paid',
      icon: ShieldCheck,
      accent:
        idVerification.status === 'verified'
          ? 'text-[#B43B1A] dark:text-[#FB923C] bg-[#FFF1E8] dark:bg-[#2A1B14]'
          : 'text-[#B45309] dark:text-[#FBBF24] bg-[#FEF3C7] dark:bg-[#2E2312]',
    },
    {
      id: 'referrals' as ProfileSubPage,
      title: 'Refer & earn 5%',
      subtitle: `${formatCurrency(
        referralState.referrals.reduce((sum, r) => sum + r.bonusEarned, 0)
      )} earned · ${referralState.referrals.length} invited · QR & code`,
      icon: Gift,
      accent: 'text-[#8C2D19] dark:text-[#F26522] bg-[#FFF1E6] dark:bg-[#2E1C13]',
    },
    {
      id: 'report_block' as ProfileSubPage,
      title: 'Report & block workers',
      subtitle: `${reportBlockState.blockedWorkers.length} blocked · report fraud or safety issues`,
      icon: ShieldAlert,
      accent: 'text-[#9E2442] dark:text-[#F6A6B8] bg-[#FDF2F4] dark:bg-[#331820]',
    },
    {
      id: 'settings' as ProfileSubPage,
      title: 'Settings',
      subtitle: 'Theme, language, sound, currency & worker PIN',
      icon: Settings,
      accent: 'text-[#4F6272] dark:text-[#BAC8D6] bg-[#EEF2F6] dark:bg-[#1F272E]',
    },
    {
      id: 'support' as ProfileSubPage,
      title: 'Support & feedback',
      subtitle: 'Contact raidrhino@gmail.com or share feedback',
      icon: HeadphonesIcon,
      accent: 'text-[#B43B1A] dark:text-[#FB923C] bg-[#FFF1E8] dark:bg-[#2A1B14]',
    },
    {
      id: 'legal' as ProfileSubPage,
      title: 'Legal documents',
      subtitle: 'Terms, 12% commission policy, privacy & guidelines',
      icon: FileText,
      accent: 'text-[#107A7A] dark:text-[#5EEAD4] bg-[#E7F6F6] dark:bg-[#142C2C]',
    },
  ];

  return (
    <section className="max-w-[1200px] mx-auto px-5 sm:px-8 py-8 sm:py-10 pb-28 space-y-6">
      {/* Top Profile Banner */}
      <div className="ambient-plum-card border border-[#EED9CB] dark:border-[#3D2B22] rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4 sm:gap-5 min-w-0 flex-1">
          <div className="relative shrink-0">
            {effectiveAvatar ? (
              <img
                src={effectiveAvatar}
                alt={displayName || 'Profile picture'}
                referrerPolicy="no-referrer"
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover object-top border-2 border-white/80 dark:border-white/20"
              />
            ) : (
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#B43B1A] text-white flex items-center justify-center text-2xl font-bold border-2 border-white/40">
                {getInitials(displayName || user.displayName || 'Folio')}
              </div>
            )}
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              aria-label="Change profile picture"
              className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-[#B43B1A] hover:bg-[#993014] text-white border-2 border-white dark:border-[#171514] flex items-center justify-center cursor-pointer transition-colors"
            >
              <Camera className="w-4 h-4" />
            </button>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarFile}
              className="hidden"
            />
          </div>

          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14110F] dark:text-white truncate">
                {displayName || user.displayName || 'Your Profile'}
              </h1>
              <span
                className={`inline-flex items-center h-6 px-2.5 rounded-full text-[11px] font-semibold ${
                  accountMeta.activeMode === 'worker'
                    ? 'bg-[#FFF1E8] dark:bg-[#2A1B14] text-[#B43B1A] dark:text-[#FB923C]'
                    : 'bg-white/80 dark:bg-white/10 text-[#B43B1A] dark:text-[#FB923C]'
                }`}
              >
                {accountMeta.activeMode === 'worker' ? 'Worker account' : 'Client account'}
              </span>
            </div>
            <p className="text-sm text-[#61564E] dark:text-[#C5B3A6]">
              {accountMeta.hasWorkerAccount
                ? `${tradeMeta.workerLabel} · ${neighborhood || 'Area'} · ${yearsExperience || 0} yrs`
                : `${neighborhood || 'Local client'} · ${user.email || ''}`}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-0.5">
              {accountMeta.hasWorkerAccount && (
                <AvailabilityBadge available={available} compact />
              )}
              <button
                type="button"
                onClick={() => setShowPresets((prev) => !prev)}
                className="text-xs font-semibold text-[#B43B1A] dark:text-[#FB923C] hover:underline cursor-pointer"
              >
                {showPresets
                  ? 'Hide portraits'
                  : isWorkerMode
                    ? 'Change worker photo'
                    : 'Change client photo'}
              </button>
              {hasCustomActiveAvatar && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateProfileMedia(
                      isWorkerMode
                        ? { ...profileMedia, workerAvatarUrl: '' }
                        : { ...profileMedia, avatarUrl: '' },
                      isWorkerMode
                        ? 'Worker photo reset to match client photo.'
                        : 'Client profile picture reset.'
                    )
                  }
                  className="text-xs text-[#6B5F57] dark:text-[#9EB0A3] hover:underline cursor-pointer"
                >
                  {isWorkerMode ? 'Reset worker photo' : 'Remove photo'}
                </button>
              )}
              {accountMeta.hasWorkerAccount && (
                <span className="text-[11px] text-[#6B5F57] dark:text-[#9EB0A3]">
                  · {isWorkerMode ? 'Separate from client photo' : 'Switch to Worker for worker photo'}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {accountMeta.hasWorkerAccount ? (
            <button
              type="button"
              onClick={() =>
                onSwitchMode(accountMeta.activeMode === 'worker' ? 'client' : 'worker')
              }
              className="h-10 px-4 rounded-xl bg-[#B43B1A] hover:bg-[#993014] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Briefcase className="w-4 h-4" />
              <span>
                Switch to {accountMeta.activeMode === 'worker' ? 'Client' : 'Worker'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSection('create_worker')}
              className="h-10 px-4 rounded-xl bg-[#B43B1A] hover:bg-[#993014] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Briefcase className="w-4 h-4" />
              <span>Create worker account</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenChats}
            className="h-10 px-4 rounded-xl bg-white/80 dark:bg-white/10 border border-[#EED9CB] dark:border-white/15 text-[#14110F] dark:text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Chat</span>
            {unreadChats > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-[#B43B1A] text-white text-[10px] font-bold tabular-nums">
                {unreadChats}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="h-10 px-3.5 rounded-xl border border-[#EED9CB] dark:border-white/15 text-[#61564E] dark:text-[#C5D4C8] hover:text-[#14110F] dark:hover:text-white text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </div>

      {/* Portrait Preset Picker */}
      {showPresets && (
        <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-[#14110F] dark:text-white inline-flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-[#B43B1A]" />
              Pick a portrait or upload your own photo
            </p>
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              className="text-xs font-semibold text-[#B43B1A] dark:text-[#FB923C] hover:underline cursor-pointer"
            >
              Upload file
            </button>
          </div>
          <div className="flex flex-wrap gap-3">
            {PRESET_AVATARS.map((preset) => (
              <button
                key={preset.url}
                type="button"
                onClick={() => {
                  onUpdateProfileMedia(
                    isWorkerMode
                      ? { ...profileMedia, workerAvatarUrl: preset.url }
                      : { ...profileMedia, avatarUrl: preset.url },
                    isWorkerMode
                      ? 'Worker profile picture updated.'
                      : 'Client profile picture updated.'
                  );
                  setShowPresets(false);
                }}
                className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border transition-colors cursor-pointer ${
                  effectiveAvatar === preset.url
                    ? 'border-[#B43B1A] bg-[#FFF1E8] dark:bg-[#2A1B14]'
                    : 'border-[#E8E2DC] dark:border-[#2B2825] hover:border-[#B43B1A]/60'
                }`}
              >
                <img
                  src={preset.url}
                  alt={preset.label}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-xl object-cover object-top"
                />
                <span className="text-[11px] text-[#61564E] dark:text-[#A99E95]">
                  {preset.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Profile Hub Menu */}
      {section === 'menu' && (
        <div className="space-y-6">
          {tutorialPagesVisible?.profile && onDismissTutorial && onSkipAllTutorials && (
            <PageTutorialTip
              pageId="profile"
              visible
              language={language}
              onDismiss={() => onDismissTutorial('profile')}
              onSkipAll={onSkipAllTutorials}
            />
          )}
          {/* Worker Onboarding Prompt for Client-only Accounts */}
          {!accountMeta.hasWorkerAccount && (
            <div className="ambient-moss-card border border-[#EED9CB] dark:border-[#3D2B22] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 max-w-xl">
                <p className="text-xs font-semibold text-[#B43B1A] dark:text-[#FB923C]">
                  Want to earn on Folio?
                </p>
                <h2 className="text-xl font-bold text-[#14110F] dark:text-white">
                  Create a worker account inside your profile
                </h2>
                <p className="text-sm text-[#61564E] dark:text-[#C5B3A6]">
                  Unlock available client jobs, compete in reverse bids, and track payouts in your Worker Finance dashboard — all with one login.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSection('create_worker')}
                className="h-11 px-5 rounded-xl bg-[#B43B1A] hover:bg-[#993014] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors shrink-0"
              >
                <span>Get started</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Menu Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {menuCards.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] hover:border-[#B43B1A]/60 rounded-2xl p-5 text-left flex items-start gap-4 transition-all hover:-translate-y-0.5 cursor-pointer"
                >
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${item.accent}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-semibold text-[#14110F] dark:text-white">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#6B5F57] dark:text-[#A0948B] mt-0.5 leading-relaxed">
                      {item.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Create Worker Account Sub-page */}
      {section === 'create_worker' && (
        <CreateWorkerAccountView
          defaultName={displayName || user.displayName || ''}
          defaultNeighborhood={neighborhood || NEIGHBORHOODS[0]}
          defaultTrade={primaryTrade}
          defaultRate={convertToUsd(Number(hourlyRate) || 0) || ugxToUsd(10000)}
          defaultYears={Number(yearsExperience) || 2}
          defaultQualifications={qualifications}
          defaultBio={bio}
          onActivate={async (data) => {
            await onActivateWorkerAccount(data);
            setSection('finance');
          }}
          onBack={() => setSection('menu')}
        />
      )}

      {/* Job To-Do List Sub-page */}
      {section === 'todo' && (
        <WorkerTodoListPage
          tasks={bookingTasks}
          currentUid={user.uid}
          accountMode={accountMeta.activeMode}
          exportPayload={exportPayload}
          onExported={onExported}
          onToggleChecklistItem={onToggleChecklistItem}
          onAddChecklistItem={onAddChecklistItem}
          onWorkerConfirmDone={onWorkerConfirmDone}
          onClientConfirmDone={onClientConfirmDone}
          onOpenPaymentForTask={onOpenPaymentForTask}
          onOpenRateForTask={onOpenRateForTask}
          onBack={() => setSection('menu')}
        />
      )}

      {/* Worker Posts & Gallery Studio Sub-page (Worker mode only) */}
      {section === 'posts' && isWorkerMode && (
        <WorkerPostsManager
          displayName={displayName || user.displayName || 'Worker'}
          primaryTrade={primaryTrade}
          profileMedia={profileMedia}
          fallbackAvatarUrl={user.photoURL || ''}
          onUpdateProfileMedia={onUpdateProfileMedia}
          onBack={() => setSection('menu')}
        />
      )}

      {/* Finance & Earnings Sub-page (Worker mode only) */}
      {section === 'finance' && isWorkerMode && (
        <FinanceView
          earnings={earnings}
          accountMeta={accountMeta}
          exportPayload={exportPayload}
          onUpdatePayoutMethod={onUpdatePayoutMethod}
          onOpenPayouts={() => setSection('payouts')}
          onExported={onExported}
          onBack={() => setSection('menu')}
        />
      )}

      {/* Payouts Sub-page (Worker mode only) */}
      {section === 'payouts' && isWorkerMode && (
        <PayoutsView
          userId={user.uid}
          userName={displayName || user.displayName || 'Member'}
          earnings={earnings}
          payouts={payouts}
          accountMeta={accountMeta}
          exportPayload={exportPayload}
          idVerified={idVerification.status === 'verified'}
          onOpenVerification={() => setSection('verification')}
          onOpenReportFraud={() => setSection('report_block')}
          onRequestPayout={onRequestPayout}
          onSettlePayout={onSettlePayout}
          onUpdatePayoutMethod={onUpdatePayoutMethod}
          onExported={onExported}
          onOpenFinance={() => setSection('finance')}
          onBack={() => setSection('menu')}
        />
      )}

      {/* ID Verification Sub-page */}
      {section === 'verification' && onSubmitIdVerification && onApproveDemoId && (
        <IdVerificationView
          record={idVerification}
          defaultName={displayName || user.displayName || ''}
          defaultPhone={phone}
          language={language}
          showTutorial={Boolean(tutorialPagesVisible?.verification)}
          onDismissTutorial={() => onDismissTutorial?.('verification')}
          onSkipAllTutorials={() => onSkipAllTutorials?.()}
          onBack={() => setSection('menu')}
          onRequestCameraPermission={(cb) =>
            onRequestCameraPermission ? onRequestCameraPermission(cb) : cb()
          }
          onSubmit={onSubmitIdVerification}
          onApproveDemo={onApproveDemoId}
        />
      )}

      {/* Report & Block Workers Sub-page */}
      {section === 'report_block' && onSubmitFraudReport && onUnblockWorker && (
        <ReportBlockView
          state={reportBlockState}
          workers={allWorkersForReport}
          currentUid={user.uid}
          preselectedWorkerId={preselectedReportWorkerId}
          language={language}
          showTutorial={Boolean(tutorialPagesVisible?.report_block)}
          onDismissTutorial={() => onDismissTutorial?.('report_block')}
          onSkipAllTutorials={() => onSkipAllTutorials?.()}
          onBack={() => setSection('menu')}
          onSubmitReport={onSubmitFraudReport}
          onUnblock={onUnblockWorker}
        />
      )}

      {/* Settings Sub-page */}
      {section === 'settings' && (
        <SettingsView
          uid={user.uid}
          theme={theme}
          colorTheme={colorTheme}
          currencyCode={currencyCode}
          language={language}
          notifSoundEnabled={notifSoundEnabled}
          accountMeta={accountMeta}
          browserAlertsEnabled={browserAlertsEnabled}
          workerPinEnabled={workerPinEnabled}
          workerPinLength={workerPinLength}
          onToggleTheme={onToggleTheme}
          onChangeColorTheme={onChangeColorTheme}
          onChangeCurrency={onChangeCurrency}
          onChangeLanguage={onChangeLanguage}
          onToggleNotifSound={onToggleNotifSound}
          onReplayIntro={onReplayIntro}
          onToggleBrowserAlerts={onToggleBrowserAlerts}
          onUpdateAccountMeta={onUpdateAccountMeta}
          onSwitchMode={onSwitchMode}
          onSetWorkerPin={onSetWorkerPin}
          onDisableWorkerPin={onDisableWorkerPin}
          onLockWorkerNow={onLockWorkerNow}
          onOpenCreateWorker={() => setSection('create_worker')}
          onOpenLegal={() => setSection('legal')}
          onSignOut={onSignOut}
          onBack={() => setSection('menu')}
        />
      )}

      {/* Referrals & QR Sub-page (Available to both Client and Worker modes) */}
      {section === 'referrals' && (
        <ReferralsView
          referralState={referralState}
          onApplyCode={onApplyReferralCode}
          onSimulateJobCompletion={onSimulateReferralJob}
          onAddDemoReferral={onAddDemoReferral}
          onNotifyToast={onReferralToast}
          onBack={() => setSection('menu')}
        />
      )}

      {/* Support & Feedback Sub-page */}
      {section === 'support' && (
        <SupportFeedbackView
          submissions={supportSubmissions}
          onSubmit={onSubmitSupport}
          onBack={() => setSection('menu')}
        />
      )}

      {/* Legal Documents Sub-page */}
      {section === 'legal' && (
        <LegalDocumentsView
          acceptedTermsAt={accountMeta.acceptedTermsAt}
          workerTermsAcceptedAt={accountMeta.workerTermsAcceptedAt}
          onBack={() => setSection('menu')}
        />
      )}

      {/* My Jobs & Bids Sub-page */}
      {section === 'jobs' && (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setSection('menu')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to profile</span>
          </button>
          <MyWorkView
            isSignedIn
            postedJobs={postedJobs}
            assignedJobs={assignedJobs}
            loading={jobsLoading}
            reviewCountEarned={myReviews.length}
            onSignIn={() => {}}
            onPostJob={onPostJob}
            onSelectJob={onSelectJob}
            onBrowseHome={onBrowseHome}
          />
        </div>
      )}

      {/* Edit Details & Gallery Sub-page */}
      {section === 'edit' && (
        <div className="space-y-5">
          <button
            type="button"
            onClick={() => setSection('menu')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to profile</span>
          </button>

          <div className="grid lg:grid-cols-12 gap-8 items-start">
            <aside className="lg:col-span-4 space-y-5">
              <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-6 space-y-5">
                <div className="space-y-3 pb-4 border-b border-[#EFEAE4] dark:border-[#282421]">
                  <div className="flex items-center justify-between gap-2">
                    <TierBadge rank={rankInfo.rank} />
                    <span className="text-[11px] font-mono text-[#6B5F57] dark:text-[#A0948B] tabular-nums">
                      {rankInfo.nextTierLabel
                        ? `${rankInfo.progressPct}% to ${rankInfo.nextTierLabel}`
                        : 'Top tier reached'}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EFEAE4] dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#B43B1A] transition-all duration-300"
                      style={{ width: `${rankInfo.progressPct}%` }}
                    />
                  </div>
                  <div className="space-y-2 pt-1">
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-[#6B5F57] dark:text-[#A99E95] mb-1">
                        <span>Completed jobs</span>
                        <span className="font-mono font-semibold text-[#14110F] dark:text-white tabular-nums">
                          {rankInfo.nextTierJobs
                            ? `${rankInfo.completedJobs} / ${rankInfo.nextTierJobs}`
                            : `${rankInfo.completedJobs}`}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#EFEAE4] dark:bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#B43B1A] transition-all duration-300"
                          style={{ width: `${rankInfo.jobsProgressPct}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-[#6B5F57] dark:text-[#A99E95] mb-1">
                        <span>Average rating</span>
                        <span className="font-mono font-semibold text-[#14110F] dark:text-white tabular-nums">
                          {myReviews.length > 0 ? avgRating.toFixed(1) : '0.0'} / {rankInfo.minRatingForNext.toFixed(1)}★
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#EFEAE4] dark:bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#D49B45] transition-all duration-300"
                          style={{ width: `${myReviews.length > 0 ? rankInfo.ratingProgressPct : 0}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {qualifications && (
                  <p className="text-xs font-medium text-[#B43B1A] dark:text-[#FB923C]">
                    {qualifications}
                  </p>
                )}

                <p className="text-sm text-[#61564E] dark:text-[#A99E95] leading-relaxed">
                  {bio || 'Add your bio and credentials so neighbors trust your profile.'}
                </p>

                {accountMeta.hasWorkerAccount && (
                  <div className="pt-3 border-t border-[#EFEAE4] dark:border-[#282421] flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-[#14110F] dark:text-white tabular-nums">
                      {Number(hourlyRate) > 0
                        ? `${formatCurrency(convertToUsd(Number(hourlyRate)))}/hr`
                        : 'Open to bid'}
                    </span>
                    <span className="text-[#6B5F57] dark:text-[#A0948B]">
                      {yearsExperience || 0} yrs experience
                    </span>
                  </div>
                )}
              </div>

              {/* Work Portfolio Gallery */}
              <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-[#14110F] dark:text-white">
                      Work gallery ({profileMedia.gallery.length}/16)
                    </h2>
                    <p className="text-xs text-[#61564E] dark:text-[#A99E95] mt-0.5">
                      Photos appear in your worker profile carousel.
                    </p>
                  </div>
                  {isWorkerMode && (
                    <button
                      type="button"
                      onClick={() => setSection('posts')}
                      className="text-[11px] font-semibold text-[#B43B1A] dark:text-[#FB923C] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      Posts studio
                    </button>
                  )}
                </div>

                {profileMedia.gallery.length > 0 && (
                  <div className="grid grid-cols-2 gap-2.5">
                    {profileMedia.gallery.map((item, idx) => (
                      <div
                        key={`${item.caption}-${idx}`}
                        className="relative group rounded-xl overflow-hidden border border-[#E8E2DC] dark:border-[#2B2825] aspect-[4/3]"
                      >
                        <img
                          src={item.url}
                          alt={item.caption}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveGalleryItem(idx)}
                          aria-label={`Remove ${item.caption}`}
                          className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-2">
                  <input
                    type="text"
                    value={galleryCaption}
                    onChange={(e) => setGalleryCaption(e.target.value)}
                    placeholder="Photo caption"
                    className="w-full h-9 px-3 text-xs bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    disabled={profileMedia.gallery.length >= 16}
                    className="w-full h-9 rounded-xl border border-dashed border-[#B43B1A] text-[#B43B1A] dark:text-[#FB923C] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#FFF1E8] dark:hover:bg-[#2A1B14] disabled:opacity-50 cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4" />
                    <span>Add work photo</span>
                  </button>
                  <input
                    ref={galleryInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleGalleryFile}
                    className="hidden"
                  />
                </div>
              </div>

              {myReviews.length > 0 && (
                <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-[#14110F] dark:text-white">
                    Recent reviews
                  </h3>
                  <div className="divide-y divide-[#EFEAE4] dark:divide-[#282421]">
                    {myReviews.slice(0, 4).map((rev) => (
                      <div key={rev.id} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-medium text-[#14110F] dark:text-white">
                            {rev.reviewerName}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-[#A86E18] dark:text-[#D49B45]">
                            <Star className="w-3 h-3 fill-current" />
                            {rev.rating}.0
                          </span>
                        </div>
                        <p className="text-xs text-[#61564E] dark:text-[#A99E95]">
                          {rev.comment || rev.jobTitle}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </aside>

            <form
              onSubmit={handleSubmit}
              className="lg:col-span-8 bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-6 sm:p-8 space-y-6"
            >
              {error && (
                <div className="p-3 rounded-xl bg-[#FDF2F4] dark:bg-[#331820] border border-[#F0C8D2] dark:border-[#602C3B] text-sm text-[#9E2442] dark:text-[#F6A6B8]">
                  {error}
                </div>
              )}
              {savedNotice && (
                <div className="p-3 rounded-xl bg-[#FFF1E8] dark:bg-[#2A1B14] border border-[#F0D5BC] dark:border-[#4A3022] text-sm text-[#B43B1A] dark:text-[#FB923C]">
                  Profile details saved.
                </div>
              )}

              <div>
                <h2 className="text-lg font-semibold text-[#14110F] dark:text-white mb-0.5">
                  Edit account details
                </h2>
                <p className="text-xs text-[#61564E] dark:text-[#A99E95]">
                  Update your public card details and private contact information.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1.5" htmlFor="prof-name">
                    Display name
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    maxLength={LIMITS.displayNameMax}
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className={fieldCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1.5" htmlFor="prof-hood">
                    Neighborhood
                  </label>
                  <input
                    id="prof-hood"
                    type="text"
                    list="profile-neighborhoods"
                    maxLength={LIMITS.neighborhoodMax}
                    required
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    className={fieldCls}
                  />
                  <datalist id="profile-neighborhoods">
                    {NEIGHBORHOODS.map((n) => (
                      <option key={n} value={n} />
                    ))}
                  </datalist>
                </div>
              </div>

              {accountMeta.hasWorkerAccount && (
                <>
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1.5" htmlFor="prof-trade">
                        Primary trade
                      </label>
                      <select
                        id="prof-trade"
                        value={primaryTrade}
                        onChange={(e) => setPrimaryTrade(e.target.value as TradeCategory)}
                        className={fieldCls}
                      >
                        {TRADE_CATEGORIES.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.workerLabel}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1.5" htmlFor="prof-rate">
                        Hourly rate ({activeCurrency.code})
                      </label>
                      <input
                        id="prof-rate"
                        type="number"
                        min={0}
                        max={Math.floor(convertFromUsd(LIMITS.rateMax))}
                        step={activeCurrency.decimals === 0 ? '500' : '1'}
                        value={hourlyRate}
                        onChange={(e) => setHourlyRate(e.target.value)}
                        className={`${fieldCls} font-mono tabular-nums`}
                      />
                      {Number(hourlyRate) > 0 && (
                        <p className="text-[11px] font-mono text-[#B43B1A] dark:text-[#FB923C] mt-1 tabular-nums">
                          {formatCurrency(convertToUsd(Number(hourlyRate)))}/hr
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1.5" htmlFor="prof-exp">
                        Years experience
                      </label>
                      <input
                        id="prof-exp"
                        type="number"
                        min={0}
                        max={60}
                        value={yearsExperience}
                        onChange={(e) => setYearsExperience(e.target.value)}
                        className={`${fieldCls} font-mono tabular-nums`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1.5" htmlFor="prof-qual">
                      Qualifications &amp; certifications
                    </label>
                    <input
                      id="prof-qual"
                      type="text"
                      maxLength={LIMITS.qualificationsMax}
                      value={qualifications}
                      onChange={(e) => setQualifications(e.target.value)}
                      placeholder="e.g. CPR & First Aid Certified, Licensed Electrician"
                      className={fieldCls}
                    />
                  </div>

                  <label className="flex items-center gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={available}
                      onChange={(e) => setAvailable(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#B43B1A]"
                    />
                    <span className="text-sm text-[#14110F] dark:text-white">
                      Show me as available for new local jobs and bids
                    </span>
                  </label>
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1.5" htmlFor="prof-bio">
                  Bio &amp; notes
                </label>
                <textarea
                  id="prof-bio"
                  rows={3}
                  maxLength={LIMITS.bioMax}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Share a quick intro..."
                  className="w-full p-3.5 text-sm bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white placeholder:text-[#7A877E] focus:outline-none focus:ring-2 focus:ring-[#B43B1A]"
                />
              </div>

              <div className="pt-6 border-t border-[#EFEAE4] dark:border-[#282421] space-y-4">
                <div>
                  <h2 className="text-lg font-semibold text-[#14110F] dark:text-white mb-0.5">
                    Private contact info
                  </h2>
                  <p className="text-xs text-[#61564E] dark:text-[#A99E95]">
                    Visible only to your account. Never displayed publicly.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1.5" htmlFor="priv-email">
                      Email
                    </label>
                    <input
                      id="priv-email"
                      type="email"
                      maxLength={LIMITS.emailMax}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={fieldCls}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1.5" htmlFor="priv-phone">
                      Phone
                    </label>
                    <input
                      id="priv-phone"
                      type="tel"
                      maxLength={LIMITS.phoneMax}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+256 772 123 456"
                      className={fieldCls}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1.5" htmlFor="priv-address">
                    Default street address
                  </label>
                  <input
                    id="priv-address"
                    type="text"
                    maxLength={LIMITS.addressMax}
                    value={streetAddress}
                    onChange={(e) => setStreetAddress(e.target.value)}
                    placeholder="Optional"
                    className={fieldCls}
                  />
                </div>
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 text-sm font-semibold bg-[#B43B1A] hover:bg-[#993014] text-white rounded-xl disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
