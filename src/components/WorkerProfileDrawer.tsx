import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  DollarSign,
  Film,
  Globe,
  Heart,
  Image as ImageIcon,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatPriceString } from '../services/currency';
import {
  computeGuildRank,
  formatCurrency,
  formatRelativeDate,
  getInitials,
  getTradeMeta,
  type ClaimMode,
  type GalleryItem,
  type PublicProfile,
  type Review,
  type TradeCategory,
} from '../types';
import { AvailabilityBadge } from './AvailabilityBadge';
import { TierBadge } from './TierBadge';

interface WorkerProfileDrawerProps {
  worker: PublicProfile | null;
  reviews: Review[];
  currentUid?: string;
  onClose: () => void;
  onBookNow: (worker: PublicProfile, serviceNote?: string) => void;
  onHire: (mode: ClaimMode, category: TradeCategory) => void;
  onReportWorker?: (worker: PublicProfile) => void;
}

export function WorkerProfileDrawer({
  worker,
  reviews,
  currentUid,
  onClose,
  onBookNow,
  onHire,
  onReportWorker,
}: WorkerProfileDrawerProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [brokenUrls, setBrokenUrls] = useState<Set<string>>(new Set());
  const [activePanel, setActivePanel] = useState<'overview' | 'posts' | 'reviews'>('overview');
  const [likedPostIds, setLikedPostIds] = useState<Set<string>>(new Set());
  const [lightboxUrl, setLightboxUrl] = useState<{ url: string; caption: string } | null>(null);

  useEffect(() => {
    setSlideIdx(0);
    setBrokenUrls(new Set());
    setActivePanel('overview');
    setLightboxUrl(null);
  }, [worker?.uid]);

  const slides = useMemo<GalleryItem[]>(() => {
    if (!worker) return [];
    const items: GalleryItem[] = [];
    if (worker.gallery && worker.gallery.length > 0) {
      items.push(...worker.gallery);
    } else {
      if (worker.avatarUrl) {
        items.push({
          url: worker.avatarUrl,
          caption: worker.displayName,
          kind: 'portrait',
        });
      }
      const tradeMeta = getTradeMeta(worker.primaryTrade);
      if (tradeMeta.imageUrl) {
        items.push({
          url: tradeMeta.imageUrl,
          caption: `${tradeMeta.label} work in ${worker.neighborhood}`,
          kind: 'work',
        });
      }
    }
    return items;
  }, [worker]);

  const workerPosts = useMemo(() => {
    if (!worker) return [];
    if (worker.posts && worker.posts.length > 0) return worker.posts;
    return (worker.gallery || [])
      .filter((g) => g.kind === 'work')
      .map((g, idx) => ({
        id: `gallery-post-${worker.uid}-${idx}`,
        mediaType: 'image' as const,
        url: g.url,
        caption: g.caption,
        category: worker.primaryTrade,
        createdAt: worker.updatedAt ? worker.updatedAt.toISOString() : new Date().toISOString(),
        likesCount: 0,
      }));
  }, [worker]);

  if (!worker) return null;

  const avg =
    reviews.length > 0 ? reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length : 0;
  const totalCompleted = worker.completedJobsCount ?? reviews.length;
  const rank = computeGuildRank(
    reviews.length + Math.floor(totalCompleted / 5),
    avg
  );
  const trade = getTradeMeta(worker.primaryTrade);
  const isOwnAccount = Boolean(currentUid && worker.uid === currentUid);
  const toggleLikePost = (postId: string) => {
    setLikedPostIds((prev) => {
      const next = new Set(prev);
      if (next.has(postId)) next.delete(postId);
      else next.add(postId);
      return next;
    });
  };
  const safeSlideIdx = slides.length > 0 ? slideIdx % slides.length : 0;
  const currentSlide = slides[safeSlideIdx];
  const avatarBroken = worker.avatarUrl ? brokenUrls.has(worker.avatarUrl) : true;

  const goPrev = () => {
    if (slides.length <= 1) return;
    setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length);
  };
  const goNext = () => {
    if (slides.length <= 1) return;
    setSlideIdx((prev) => (prev + 1) % slides.length);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="worker-drawer-heading"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg h-full bg-white dark:bg-[#171514] border-l border-[#E8E2DC] dark:border-[#2B2825] flex flex-col animate-drawer-slide folio-shadow"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="px-6 py-4 border-b border-[#EFEAE4] dark:border-[#282421] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <h2
              id="worker-drawer-heading"
              className="text-lg font-semibold text-[#14110F] dark:text-white truncate"
            >
              {worker.displayName}
            </h2>
            {worker.isDemo && (
              <span className="text-[11px] font-mono text-[#A0948B] shrink-0">Sample</span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close worker profile"
            className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-[#61564E] dark:text-[#A99E95] hover:bg-[#ECEFE7] dark:hover:bg-[#24201E] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto">
          {/* Portrait & Work Portfolio Carousel */}
          <div className="relative bg-[#0E0E0F] aspect-[4/3] w-full overflow-hidden">
            {currentSlide && !brokenUrls.has(currentSlide.url) ? (
              <img
                src={currentSlide.url}
                alt={currentSlide.caption}
                referrerPolicy="no-referrer"
                onError={() =>
                  setBrokenUrls((prev) => new Set(prev).add(currentSlide.url))
                }
                className={`w-full h-full object-cover transition-opacity duration-200 ${
                  currentSlide.kind === 'portrait' ? 'object-top' : 'object-center'
                }`}
              />
            ) : (
              <div className="w-full h-full ambient-plum-card flex flex-col items-center justify-center gap-2 p-6 text-center">
                <div className="w-20 h-20 rounded-2xl bg-[#B43B1A] text-white flex items-center justify-center text-2xl font-bold">
                  {getInitials(worker.displayName)}
                </div>
                <p className="text-sm font-medium text-[#14110F] dark:text-white">
                  {worker.displayName}
                </p>
                <p className="text-xs text-[#61564E] dark:text-[#C5B3A6]">
                  {trade.workerLabel} · {worker.neighborhood}
                </p>
              </div>
            )}

            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/80 via-black/40 to-transparent pointer-events-none" />

            {slides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous photo"
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next photo"
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            {currentSlide && (
              <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-3 text-white">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-white/80">
                    {currentSlide.kind === 'portrait' ? 'Profile photo' : 'Recent work'}
                  </p>
                  <p className="text-xs sm:text-sm font-medium truncate">
                    {currentSlide.caption}
                  </p>
                </div>
                {slides.length > 1 && (
                  <span className="font-mono text-xs text-white/90 shrink-0 tabular-nums">
                    {safeSlideIdx + 1} / {slides.length}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Thumbnail selector strip */}
          {slides.length > 1 && (
            <div className="px-6 pt-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
              {slides.map((item, idx) => (
                <button
                  key={`${item.url}-${idx}`}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Show photo ${idx + 1}: ${item.caption}`}
                  className={`relative w-16 h-12 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                    idx === safeSlideIdx
                      ? 'border-[#B43B1A] opacity-100'
                      : 'border-transparent opacity-60 hover:opacity-90'
                  }`}
                >
                  {!brokenUrls.has(item.url) ? (
                    <img
                      src={item.url}
                      alt=""
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover ${
                        item.kind === 'portrait' ? 'object-top' : 'object-center'
                      }`}
                    />
                  ) : (
                    <div className="w-full h-full bg-[#2B2825]" />
                  )}
                </button>
              ))}
            </div>
          )}

          <div className="p-6 space-y-6">
            {/* Identity + Trust Tier summary card */}
            <div className="ambient-plum-card border border-[#EED9CB] dark:border-[#3D2B22] rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-3.5">
                {worker.avatarUrl && !avatarBroken ? (
                  <img
                    src={worker.avatarUrl}
                    alt={worker.displayName}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-2xl object-cover object-top shrink-0 border border-white/40 dark:border-white/15"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-[#B43B1A] text-white flex items-center justify-center text-lg font-bold shrink-0">
                    {getInitials(worker.displayName)}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xl font-bold text-[#14110F] dark:text-white truncate">
                      {worker.displayName}
                    </h3>
                    <TierBadge rank={rank.rank} compact />
                    {worker.idVerified && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EAF6EF] dark:bg-[#172C21] text-[#1F7A4D] dark:text-[#7CD4A6] text-[10px] font-semibold">
                        <ShieldCheck className="w-3 h-3" />
                        ID verified
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#61564E] dark:text-[#C5B3A6]">
                    {trade.workerLabel} · {worker.neighborhood}
                  </p>
                  <div className="mt-1">
                    <AvailabilityBadge available={worker.available} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#EED9CB] dark:border-white/10">
                <div>
                  <p className="text-[11px] text-[#647269] dark:text-[#9EB0A3]">Hourly rate</p>
                  <p className="text-base font-mono font-semibold text-[#14110F] dark:text-white tabular-nums">
                    {worker.hourlyRate > 0 ? `${formatCurrency(worker.hourlyRate)}/hr` : 'Bid'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#647269] dark:text-[#9EB0A3]">Experience</p>
                  <p className="text-base font-mono font-semibold text-[#14110F] dark:text-white tabular-nums">
                    {worker.yearsExperience} yr{worker.yearsExperience === 1 ? '' : 's'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#647269] dark:text-[#9EB0A3]">Rating</p>
                  <p className="text-base font-mono font-semibold text-[#14110F] dark:text-white inline-flex items-center gap-1 tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-[#D49B45] text-[#D49B45]" />
                    {reviews.length > 0 ? avg.toFixed(1) : 'New'}
                  </p>
                </div>
              </div>

              {/* Rank & progress bars (completed jobs + average rating) */}
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between text-[11px] font-medium text-[#647269] dark:text-[#C5B3A6]">
                  <span>
                    {rank.tierLabel} tier progress
                  </span>
                  <span className="font-mono tabular-nums text-[#14110F] dark:text-white">
                    {rank.nextTierLabel
                      ? `${rank.progressPct}% to ${rank.nextTierLabel}`
                      : 'Top tier'}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#B43B1A] transition-all duration-500"
                    style={{ width: `${rank.progressPct}%` }}
                  />
                </div>

                {/* Jobs completed sub-bar */}
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-[#647269] dark:text-[#9EB0A3]">
                      <span>Completed jobs</span>
                      <span className="font-mono font-semibold text-[#14110F] dark:text-white tabular-nums">
                        {rank.nextTierJobs
                          ? `${rank.completedJobs} / ${rank.nextTierJobs}`
                          : `${rank.completedJobs}`}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#B43B1A] transition-all duration-500"
                        style={{ width: `${rank.jobsProgressPct}%` }}
                      />
                    </div>
                    <p className="text-[10px] text-[#647269] dark:text-[#9EB0A3]">
                      {rank.nextTierLabel
                        ? rank.neededForNext > 0
                          ? `${rank.neededForNext} more job${rank.neededForNext === 1 ? '' : 's'} needed`
                          : 'Job goal met'
                        : 'Master volume'}
                    </p>
                  </div>

                  {/* Average rating sub-bar */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-[#647269] dark:text-[#9EB0A3]">
                      <span>Avg rating</span>
                      <span className="font-mono font-semibold text-[#14110F] dark:text-white tabular-nums">
                        {reviews.length > 0 ? avg.toFixed(1) : '0.0'} / {rank.minRatingForNext.toFixed(1)}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          rank.ratingMet && reviews.length > 0 ? 'bg-[#D49B45]' : 'bg-[#D97706]'
                        }`}
                        style={{ width: `${reviews.length > 0 ? rank.ratingProgressPct : 0}%` }}
                      />
                    </div>
                    <p
                      className={`text-[10px] ${
                        rank.ratingMet && reviews.length > 0
                          ? 'text-[#B43B1A] dark:text-[#FB923C]'
                          : 'text-[#647269] dark:text-[#9EB0A3]'
                      }`}
                    >
                      {rank.nextTierLabel
                        ? rank.ratingMet && reviews.length > 0
                          ? 'Rating target met'
                          : `Needs ${rank.minRatingForNext.toFixed(1)}★ min`
                        : 'Top Pro standard'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Segmented tabs: Overview / Posts / Reviews */}
            <div
              role="tablist"
              aria-label="Worker profile sections"
              className="grid grid-cols-3 gap-1 p-1 rounded-full bg-[#ECEFE7] dark:bg-[#0E0E0F] border border-transparent dark:border-[#24322A]"
            >
              {([
                { id: 'overview', label: 'Overview' },
                { id: 'posts', label: `Posts (${workerPosts.length})` },
                { id: 'reviews', label: `Reviews (${reviews.length})` },
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={activePanel === t.id}
                  onClick={() => setActivePanel(t.id)}
                  className={`h-9 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    activePanel === t.id
                      ? 'bg-white dark:bg-[#2B2523] text-[#14110F] dark:text-[#F2F1EA] shadow-xs'
                      : 'text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {activePanel === 'posts' && (
              <div className="space-y-4 animate-page-enter">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-lg font-semibold text-[#14110F] dark:text-white">
                    Work posts &amp; videos
                  </h4>
                  <span className="text-xs text-[#6B5F57] dark:text-[#A99E95] tabular-nums">
                    {workerPosts.length} {workerPosts.length === 1 ? 'post' : 'posts'}
                  </span>
                </div>

                {workerPosts.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#E5DDD5] dark:border-[#2B2825] p-8 text-center">
                    <p className="text-sm font-medium text-[#14110F] dark:text-white">
                      No posts shared yet
                    </p>
                    <p className="text-xs text-[#61564E] dark:text-[#A99E95] mt-1">
                      Photos and videos posted by {worker.displayName.split(' ')[0]} will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {workerPosts.map((post) => {
                      const liked = likedPostIds.has(post.id);
                      const count = (post.likesCount ?? 0) + (liked ? 1 : 0);
                      return (
                        <article
                          key={post.id}
                          className="rounded-2xl overflow-hidden border border-[#E8E2DC] dark:border-[#2B2825] bg-[#F8F9F5] dark:bg-[#0E0E0F]"
                        >
                          <div className="relative aspect-[16/10] bg-black overflow-hidden">
                            {post.mediaType === 'video' ? (
                              <video
                                src={post.url}
                                controls
                                playsInline
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setLightboxUrl({ url: post.url, caption: post.caption })
                                }
                                className="w-full h-full block cursor-zoom-in"
                              >
                                <img
                                  src={post.url}
                                  alt={post.caption}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                                />
                              </button>
                            )}
                            <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-black/65 backdrop-blur-sm text-white text-[10px] font-semibold inline-flex items-center gap-1 pointer-events-none">
                              {post.mediaType === 'video' ? (
                                <Film className="w-3 h-3" />
                              ) : (
                                <ImageIcon className="w-3 h-3" />
                              )}
                              {post.mediaType === 'video' ? 'Video' : 'Photo'}
                            </span>
                          </div>
                          <div className="p-4 space-y-2">
                            <p className="text-sm text-[#14110F] dark:text-[#F2F1EA] leading-relaxed">
                              {post.caption}
                            </p>
                            <div className="flex items-center justify-between pt-1 text-xs text-[#6B5F57] dark:text-[#8FA094]">
                              <span>
                                {post.category ? `${getTradeMeta(post.category).label} · ` : ''}
                                {formatRelativeDate(post.createdAt)}
                              </span>
                              <button
                                type="button"
                                onClick={() => toggleLikePost(post.id)}
                                className={`inline-flex items-center gap-1 font-semibold px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                                  liked
                                    ? 'bg-[#FDF0EE] dark:bg-[#311E1A] text-[#C4533C]'
                                    : 'hover:bg-[#E8ECE4] dark:hover:bg-[#24201E] text-[#61564E] dark:text-[#A99E95]'
                                }`}
                              >
                                <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
                                <span className="tabular-nums">{count}</span>
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activePanel === 'overview' && (
              <>
            {/* Dedicated Pricing & Rates section */}
            <div className="space-y-3 pb-5 border-b border-[#EFEAE4] dark:border-[#282421]">
              <div className="flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-[#B43B1A]" />
                <h4 className="text-sm font-semibold text-[#14110F] dark:text-white">
                  Pricing &amp; rates
                </h4>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E8E2DC] dark:border-[#2B2825] p-2.5 sm:p-3 min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-[#14110F] dark:text-white tabular-nums leading-tight break-words">
                    {worker.hourlyRate > 0 ? `${formatCurrency(worker.hourlyRate)}/hr` : 'Open'}
                  </p>
                  <p className="text-[11px] text-[#6B5F57] dark:text-[#A0948B] mt-0.5">Standard rate</p>
                </div>
                <div className="rounded-xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E8E2DC] dark:border-[#2B2825] p-2.5 sm:p-3 min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-[#14110F] dark:text-white tabular-nums leading-tight">
                    {worker.minimumHours ? `${worker.minimumHours} hr${worker.minimumHours === 1 ? '' : 's'}` : '1 hr'}
                  </p>
                  <p className="text-[11px] text-[#6B5F57] dark:text-[#A0948B] mt-0.5">Minimum</p>
                </div>
                <div className="rounded-xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E8E2DC] dark:border-[#2B2825] p-2.5 sm:p-3 min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-[#14110F] dark:text-white tabular-nums leading-tight break-words">
                    {worker.callOutFee && worker.callOutFee > 0
                      ? formatCurrency(worker.callOutFee)
                      : 'Free'}
                  </p>
                  <p className="text-[11px] text-[#6B5F57] dark:text-[#A0948B] mt-0.5">Call-out fee</p>
                </div>
              </div>

              {worker.pricingPackages && worker.pricingPackages.length > 0 && (
                <div className="divide-y divide-[#EFEAE4] dark:divide-[#282421] rounded-xl border border-[#EFEAE4] dark:border-[#282421] bg-white dark:bg-[#0E0E0F]">
                  {worker.pricingPackages.map((pkg) => (
                    <div
                      key={pkg.name}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#14110F] dark:text-white truncate">
                          {pkg.name}
                        </p>
                        {pkg.duration && (
                          <p className="text-[11px] text-[#6B5F57] dark:text-[#A0948B]">
                            Est. {pkg.duration}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono text-sm font-semibold text-[#B43B1A] dark:text-[#FB923C] tabular-nums">
                          {formatPriceString(pkg.price)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const target = worker;
                            onClose();
                            onBookNow(target, `${pkg.name} (${pkg.price})`);
                          }}
                          className="text-xs font-semibold text-[#B43B1A] dark:text-[#FB923C] hover:underline cursor-pointer"
                        >
                          Book
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-[11px] text-[#6B5F57] dark:text-[#A0948B]">
                Also accepts custom reverse bids when you post your max budget.
              </p>
            </div>

            {/* Jobs & Services Offered */}
            {worker.servicesOffered && worker.servicesOffered.length > 0 && (
              <div className="space-y-3 pb-5 border-b border-[#EFEAE4] dark:border-[#282421]">
                <h4 className="text-sm font-semibold text-[#14110F] dark:text-white">
                  Jobs {worker.displayName.split(' ')[0]} can do
                </h4>
                <ul className="space-y-2">
                  {worker.servicesOffered.map((service) => (
                    <li
                      key={service}
                      className="flex items-start gap-2.5 text-sm text-[#3F383C] dark:text-[#D1C6CC]"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#B43B1A] dark:text-[#FB923C] mt-0.5 shrink-0" />
                      <span>{service}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Contact, Location & Schedule details */}
            <div className="space-y-3 pb-5 border-b border-[#EFEAE4] dark:border-[#282421]">
              <h4 className="text-xs font-mono text-[#B43B1A]">Contact &amp; location</h4>
              <div className="space-y-2.5 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#6B5F57] dark:text-[#A0948B] mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-medium text-[#14110F] dark:text-white">
                      {worker.neighborhood}
                    </p>
                    {worker.serviceAreas && worker.serviceAreas.length > 0 && (
                      <p className="text-xs text-[#61564E] dark:text-[#A99E95]">
                        Serves: {worker.serviceAreas.join(', ')}
                      </p>
                    )}
                  </div>
                </div>

                {worker.contactPhone ? (
                  <div className="flex items-center gap-3">
                    <Phone className="w-4 h-4 text-[#6B5F57] dark:text-[#A0948B] shrink-0" />
                    <a
                      href={`tel:${worker.contactPhone.replace(/[^\d+]/g, '')}`}
                      className="font-mono text-sm text-[#B43B1A] dark:text-[#FB923C] hover:underline"
                    >
                      {worker.contactPhone}
                    </a>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 text-xs text-[#6B5F57] dark:text-[#A0948B]">
                    <Phone className="w-4 h-4 shrink-0" />
                    <span>Direct phone unlocked after booking in chat</span>
                  </div>
                )}

                {worker.contactEmail && (
                  <div className="flex items-center gap-3 min-w-0">
                    <Mail className="w-4 h-4 text-[#6B5F57] dark:text-[#A0948B] shrink-0" />
                    <a
                      href={`mailto:${worker.contactEmail}`}
                      className="text-sm text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white truncate"
                    >
                      {worker.contactEmail}
                    </a>
                  </div>
                )}

                {(worker.workingHours || worker.responseTime) && (
                  <div className="flex items-start gap-3">
                    <Clock className="w-4 h-4 text-[#6B5F57] dark:text-[#A0948B] mt-0.5 shrink-0" />
                    <div>
                      {worker.workingHours && (
                        <p className="text-sm text-[#14110F] dark:text-white">
                          {worker.workingHours}
                        </p>
                      )}
                      {worker.responseTime && (
                        <p className="text-xs text-[#B43B1A] dark:text-[#FB923C]">
                          {worker.responseTime}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {worker.languages && worker.languages.length > 0 && (
                  <div className="flex items-center gap-3">
                    <Globe className="w-4 h-4 text-[#6B5F57] dark:text-[#A0948B] shrink-0" />
                    <p className="text-sm text-[#61564E] dark:text-[#A99E95]">
                      Speaks {worker.languages.join(', ')}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {worker.qualifications && (
              <div>
                <h4 className="text-xs font-mono text-[#B43B1A] mb-1.5">
                  Qualifications &amp; credentials
                </h4>
                <p className="text-sm text-[#14110F] dark:text-white leading-relaxed">
                  {worker.qualifications}
                </p>
              </div>
            )}

            <div>
              <h4 className="text-xs font-mono text-[#6B5F57] dark:text-[#A0948B] mb-1.5">
                About
              </h4>
              <p className="text-sm text-[#61564E] dark:text-[#A99E95] leading-relaxed">
                {worker.bio || 'No bio added yet.'}
              </p>
            </div>
              </>
            )}

            {/* Reviews */}
            {activePanel === 'reviews' && (
            <div className="animate-page-enter">
              <h4 className="font-display text-lg font-semibold text-[#14110F] dark:text-white mb-3">
                Reviews ({reviews.length})
              </h4>
              {reviews.length > 0 ? (
                <div className="divide-y divide-[#EFEAE4] dark:divide-[#282421]">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="py-3.5 first:pt-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-sm font-medium text-[#14110F] dark:text-white">
                          {rev.reviewerName}
                        </span>
                        <span className="flex items-center gap-1 font-mono text-xs text-[#A86E18] dark:text-[#D49B45]">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          {rev.rating}.0
                        </span>
                      </div>
                      <p className="text-xs text-[#6B5F57] dark:text-[#A0948B] mb-1">
                        {rev.jobTitle} · {formatRelativeDate(rev.createdAt)}
                      </p>
                      {rev.comment && (
                        <p className="text-sm text-[#61564E] dark:text-[#A99E95]">{rev.comment}</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#61564E] dark:text-[#A99E95]">No reviews yet.</p>
              )}
            </div>
            )}
          </div>
        </div>

        {/* Sticky action footer with Book Now primary CTA */}
        <div className="p-5 border-t border-[#EFEAE4] dark:border-[#282421] bg-white dark:bg-[#171514] shrink-0 space-y-2.5">
          {isOwnAccount ? (
            <div className="h-12 rounded-xl bg-[#F5EFE8] dark:bg-[#231E1B] border border-[#E3D7CB] dark:border-[#342C27] text-xs font-semibold text-[#6B5F57] dark:text-[#B8ACA2] flex items-center justify-center">
              This is your own worker account — you cannot message yourself.
            </div>
          ) : (
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const target = worker;
                  onClose();
                  onBookNow(target);
                }}
                className="flex-1 h-12 rounded-xl bg-[#B43B1A] hover:bg-[#993014] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Message &amp; book</span>
              </button>
              {worker.contactPhone && (
                <a
                  href={`tel:${worker.contactPhone.replace(/[^\d+]/g, '')}`}
                  aria-label={`Call ${worker.displayName}`}
                  className="w-12 h-12 rounded-xl bg-[#B43B1A] hover:bg-[#993014] text-white flex items-center justify-center shrink-0 transition-colors"
                >
                  <Phone className="w-4 h-4" />
                </a>
              )}
            </div>
          )}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onHire('bid', worker.primaryTrade);
              }}
              className="h-9 rounded-xl bg-[#F3EFF1] dark:bg-[#24201E] text-[#14110F] dark:text-white text-xs font-semibold hover:bg-[#E7E0E4] dark:hover:bg-[#2F252B] transition-colors cursor-pointer"
            >
              Create bid
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onHire('instant', worker.primaryTrade);
              }}
              className="h-9 rounded-xl border border-[#E5DDD5] dark:border-[#2B2825] text-[#14110F] dark:text-white text-xs font-semibold hover:bg-[#F6F5F2] dark:hover:bg-[#1E181C] transition-colors cursor-pointer"
            >
              Post job
            </button>
          </div>
          {!isOwnAccount && onReportWorker && (
            <button
              type="button"
              onClick={() => {
                const target = worker;
                onClose();
                onReportWorker(target);
              }}
              className="w-full pt-1 text-[11px] font-medium text-[#8C7B70] hover:text-[#B42318] dark:hover:text-[#F89C8E] inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              Report or block this worker
            </button>
          )}
        </div>
      </div>

      {/* Fullscreen Image Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4 animate-page-enter"
          onClick={(e) => {
            e.stopPropagation();
            setLightboxUrl(null);
          }}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            aria-label="Close photo preview"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div
            className="max-w-3xl w-full space-y-3 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightboxUrl.url}
              alt={lightboxUrl.caption}
              className="max-h-[78vh] mx-auto rounded-2xl object-contain"
            />
            <p className="text-sm text-white/90">{lightboxUrl.caption}</p>
          </div>
        </div>
      )}
    </div>
  );
}
