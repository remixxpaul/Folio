import {
  ArrowLeft,
  Camera,
  Film,
  Image as ImageIcon,
  ImagePlus,
  Link2,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import {
  readVideoFileToDataUrl,
  resizeImageFileToDataUrl,
  type ProfileMedia,
} from '../services/localAppStorage';
import {
  formatRelativeDate,
  getInitials,
  getTradeMeta,
  PRESET_AVATARS,
  TRADE_CATEGORIES,
  type GalleryItem,
  type TradeCategory,
  type WorkerPost,
} from '../types';

interface WorkerPostsManagerProps {
  displayName: string;
  primaryTrade: TradeCategory;
  profileMedia: ProfileMedia;
  fallbackAvatarUrl?: string;
  onUpdateProfileMedia: (media: ProfileMedia, message?: string) => void;
  onBack: () => void;
}

export function WorkerPostsManager({
  displayName,
  primaryTrade,
  profileMedia,
  fallbackAvatarUrl = '',
  onUpdateProfileMedia,
  onBack,
}: WorkerPostsManagerProps) {
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [sourceMode, setSourceMode] = useState<'upload' | 'url'>('upload');
  const [draftUrl, setDraftUrl] = useState('');
  const [draftCaption, setDraftCaption] = useState('');
  const [draftCategory, setDraftCategory] = useState<TradeCategory>(primaryTrade);
  const [galleryCaption, setGalleryCaption] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showWorkerPresets, setShowWorkerPresets] = useState(false);

  const workerAvatarRef = useRef<HTMLInputElement>(null);
  const postFileRef = useRef<HTMLInputElement>(null);
  const galleryFileRef = useRef<HTMLInputElement>(null);

  const workerAvatar = profileMedia.workerAvatarUrl || profileMedia.avatarUrl || fallbackAvatarUrl;
  const posts = profileMedia.posts || [];
  const gallery = profileMedia.gallery || [];

  const handleWorkerAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const dataUrl = await resizeImageFileToDataUrl(file, 380, 0.82);
      onUpdateProfileMedia(
        { ...profileMedia, workerAvatarUrl: dataUrl },
        'Worker profile picture updated.'
      );
      setShowWorkerPresets(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load worker photo.');
    } finally {
      e.target.value = '';
    }
  };

  const handlePostFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const dataUrl =
        mediaType === 'video'
          ? await readVideoFileToDataUrl(file)
          : await resizeImageFileToDataUrl(file, 880, 0.78);
      setDraftUrl(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load media file.');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handlePublishPost = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = draftUrl.trim();
    if (!cleanUrl) {
      setError(`Upload a ${mediaType} or paste a valid ${mediaType} URL first.`);
      return;
    }
    setError(null);
    const newPost: WorkerPost = {
      id: `post-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      mediaType,
      url: cleanUrl,
      caption:
        draftCaption.trim() ||
        `${getTradeMeta(draftCategory).label} project update`,
      category: draftCategory,
      createdAt: new Date().toISOString(),
      likesCount: 0,
    };
    onUpdateProfileMedia(
      { ...profileMedia, posts: [newPost, ...posts].slice(0, 30) },
      `Published new ${mediaType} post to your worker profile.`
    );
    setDraftUrl('');
    setDraftCaption('');
  };

  const handleDeletePost = (postId: string) => {
    onUpdateProfileMedia(
      { ...profileMedia, posts: posts.filter((p) => p.id !== postId) },
      'Post removed.'
    );
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError(null);
    setBusy(true);
    try {
      const remaining = Math.max(0, 16 - gallery.length);
      const added: GalleryItem[] = [];
      for (const file of files.slice(0, remaining)) {
        const dataUrl = await resizeImageFileToDataUrl(file, 720, 0.76);
        added.push({
          url: dataUrl,
          caption: galleryCaption.trim() || `${getTradeMeta(primaryTrade).label} work sample`,
          kind: 'work',
        });
      }
      if (added.length > 0) {
        onUpdateProfileMedia(
          { ...profileMedia, gallery: [...gallery, ...added].slice(0, 16) },
          `Added ${added.length} photo${added.length === 1 ? '' : 's'} to your gallery.`
        );
        setGalleryCaption('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add gallery photos.');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleRemoveGallery = (index: number) => {
    onUpdateProfileMedia(
      { ...profileMedia, gallery: gallery.filter((_, i) => i !== index) },
      'Gallery photo removed.'
    );
  };

  return (
    <div className="space-y-6 animate-page-enter">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to profile</span>
      </button>

      <div className="ambient-moss-card border border-[#EED9CB] dark:border-[#3D2B22] rounded-[24px] p-6 flex flex-wrap items-center justify-between gap-5">
        <div className="space-y-1 max-w-xl">
          <p className="text-xs font-semibold text-[#B43B1A] dark:text-[#FB923C]">
            Worker portfolio studio
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#14110F] dark:text-white">
            Worker photo, gallery &amp; work posts
          </h2>
          <p className="text-sm text-[#61564E] dark:text-[#C5B3A6]">
            Keep a separate profile photo for your worker listing, upload up to 16 gallery images, and publish photo or video posts clients can browse on your detail page.
          </p>
        </div>

        {/* Worker Avatar Control */}
        <div className="flex items-center gap-4 bg-white/80 dark:bg-black/25 border border-[#C6DDD3] dark:border-white/10 rounded-[20px] p-3.5 shrink-0">
          <div className="relative">
            {workerAvatar ? (
              <img
                src={workerAvatar}
                alt="Worker profile picture"
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-2xl object-cover object-top border border-[#E5DDD5] dark:border-white/15"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-[#B43B1A] text-white font-semibold text-lg flex items-center justify-center">
                {getInitials(displayName || 'WK')}
              </div>
            )}
            <button
              type="button"
              onClick={() => workerAvatarRef.current?.click()}
              aria-label="Upload worker profile photo"
              className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-[#B43B1A] hover:bg-[#993014] text-white border-2 border-white dark:border-[#171514] flex items-center justify-center cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
            <input
              ref={workerAvatarRef}
              type="file"
              accept="image/*"
              onChange={handleWorkerAvatarFile}
              className="hidden"
            />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#14110F] dark:text-white">Worker photo</p>
            <p className="text-[11px] text-[#61564E] dark:text-[#A99E95]">
              {profileMedia.workerAvatarUrl ? 'Separate from client photo' : 'Using client photo'}
            </p>
            <div className="flex items-center gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={() => setShowWorkerPresets((p) => !p)}
                className="text-[11px] font-semibold text-[#B43B1A] dark:text-[#FB923C] hover:underline cursor-pointer"
              >
                {showWorkerPresets ? 'Hide' : 'Presets'}
              </button>
              {profileMedia.workerAvatarUrl && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateProfileMedia(
                      { ...profileMedia, workerAvatarUrl: '' },
                      'Worker photo reset to match client photo.'
                    )
                  }
                  className="text-[11px] text-[#6B5F57] dark:text-[#9EB0A3] hover:underline cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {showWorkerPresets && (
        <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-[22px] p-5 space-y-3">
          <p className="text-xs font-semibold text-[#14110F] dark:text-white">
            Choose a dedicated worker portrait
          </p>
          <div className="flex flex-wrap gap-3">
            {PRESET_AVATARS.map((preset) => (
              <button
                key={preset.url}
                type="button"
                onClick={() => {
                  onUpdateProfileMedia(
                    { ...profileMedia, workerAvatarUrl: preset.url },
                    'Worker profile picture updated.'
                  );
                  setShowWorkerPresets(false);
                }}
                className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border transition-colors cursor-pointer ${
                  profileMedia.workerAvatarUrl === preset.url
                    ? 'border-[#B43B1A] bg-[#FFF1E8] dark:bg-[#2A1B14]'
                    : 'border-[#E8E2DC] dark:border-[#2B2825] hover:border-[#B43B1A]/60'
                }`}
              >
                <img
                  src={preset.url}
                  alt={preset.label}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-xl object-cover object-top"
                />
                <span className="text-[10px] text-[#61564E] dark:text-[#A99E95]">
                  {preset.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-2xl bg-[#FDF2F0] dark:bg-[#311A18] border border-[#EBC6BF] dark:border-[#5C2D27] text-xs text-[#9C3528] dark:text-[#F3ABA0]">
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Create a Work Post (Image or Video) */}
        <form
          onSubmit={handlePublishPost}
          className="lg:col-span-5 bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-[24px] p-5 sm:p-6 space-y-4"
        >
          <div>
            <h3 className="font-display text-xl font-semibold text-[#14110F] dark:text-white">
              Create a work post
            </h3>
            <p className="text-xs text-[#61564E] dark:text-[#A99E95] mt-0.5">
              Share finished jobs as photos or short videos for clients to see.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[#ECEFE7] dark:bg-[#0E0E0F]">
            <button
              type="button"
              onClick={() => {
                setMediaType('image');
                setDraftUrl('');
                setError(null);
              }}
              className={`h-9 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                mediaType === 'image'
                  ? 'bg-white dark:bg-[#2B2523] text-[#14110F] dark:text-white shadow-xs'
                  : 'text-[#61564E] dark:text-[#A99E95]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Image</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMediaType('video');
                setDraftUrl('');
                setError(null);
              }}
              className={`h-9 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                mediaType === 'video'
                  ? 'bg-white dark:bg-[#2B2523] text-[#14110F] dark:text-white shadow-xs'
                  : 'text-[#61564E] dark:text-[#A99E95]'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>Video</span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setSourceMode('upload')}
              className={`px-3 py-1.5 rounded-full font-medium inline-flex items-center gap-1 border cursor-pointer ${
                sourceMode === 'upload'
                  ? 'bg-[#FFF1E8] dark:bg-[#1D2D23] border-[#B43B1A] text-[#B43B1A] dark:text-[#FB923C]'
                  : 'border-[#E5DDD5] dark:border-[#2B2825] text-[#61564E] dark:text-[#A99E95]'
              }`}
            >
              <Upload className="w-3 h-3" />
              Upload file
            </button>
            <button
              type="button"
              onClick={() => setSourceMode('url')}
              className={`px-3 py-1.5 rounded-full font-medium inline-flex items-center gap-1 border cursor-pointer ${
                sourceMode === 'url'
                  ? 'bg-[#FFF1E8] dark:bg-[#1D2D23] border-[#B43B1A] text-[#B43B1A] dark:text-[#FB923C]'
                  : 'border-[#E5DDD5] dark:border-[#2B2825] text-[#61564E] dark:text-[#A99E95]'
              }`}
            >
              <Link2 className="w-3 h-3" />
              Paste URL
            </button>
          </div>

          {sourceMode === 'upload' ? (
            <div>
              <button
                type="button"
                disabled={busy}
                onClick={() => postFileRef.current?.click()}
                className="w-full h-24 rounded-2xl border border-dashed border-[#B43B1A]/70 dark:border-[#FB923C]/60 bg-[#F6F5F2] dark:bg-[#0E0E0F] text-xs font-semibold text-[#B43B1A] dark:text-[#FB923C] flex flex-col items-center justify-center gap-1.5 hover:bg-[#FFF1E8] dark:hover:bg-[#2A1B14] cursor-pointer disabled:opacity-60"
              >
                {mediaType === 'video' ? (
                  <Film className="w-5 h-5" />
                ) : (
                  <ImagePlus className="w-5 h-5" />
                )}
                <span>
                  {busy
                    ? 'Preparing...'
                    : mediaType === 'video'
                      ? 'Select video (MP4/WebM, max 3.5 MB)'
                      : 'Select photo from device'}
                </span>
              </button>
              <input
                ref={postFileRef}
                type="file"
                accept={mediaType === 'video' ? 'video/*' : 'image/*'}
                onChange={handlePostFile}
                className="hidden"
              />
            </div>
          ) : (
            <input
              type="url"
              value={draftUrl}
              onChange={(e) => setDraftUrl(e.target.value)}
              placeholder={
                mediaType === 'video'
                  ? 'https://example.com/work-clip.mp4'
                  : 'https://example.com/finished-room.jpg'
              }
              className="w-full h-11 px-3.5 rounded-xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] text-sm text-[#14110F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#B43B1A]"
            />
          )}

          {draftUrl && (
            <div className="relative rounded-2xl overflow-hidden bg-black aspect-[16/10] border border-[#E8E2DC] dark:border-[#2B2825]">
              {mediaType === 'video' ? (
                <video
                  src={draftUrl}
                  controls
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  src={draftUrl}
                  alt="Post preview"
                  className="w-full h-full object-cover"
                />
              )}
              <button
                type="button"
                onClick={() => setDraftUrl('')}
                className="absolute top-2 right-2 px-2.5 py-1 rounded-full bg-black/70 text-white text-[11px] font-semibold cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}

          <div className="space-y-3">
            <select
              value={draftCategory}
              onChange={(e) => setDraftCategory(e.target.value as TradeCategory)}
              className="w-full h-10 px-3 rounded-xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] text-sm text-[#14110F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#B43B1A]"
            >
              {TRADE_CATEGORIES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
            <textarea
              rows={2}
              value={draftCaption}
              onChange={(e) => setDraftCaption(e.target.value)}
              maxLength={280}
              placeholder="Describe the finished work, materials used, or how long it took..."
              className="w-full p-3 rounded-xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] text-sm text-[#14110F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#B43B1A]"
            />
          </div>

          <button
            type="submit"
            disabled={busy || !draftUrl.trim()}
            className="w-full h-11 rounded-full bg-[#B43B1A] hover:bg-[#993014] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 folio-press cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Publish post</span>
          </button>
        </form>

        {/* Published Posts Feed + Extended Gallery */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-[24px] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-[#14110F] dark:text-white">
                Published posts ({posts.length})
              </h3>
              <span className="text-xs text-[#6B5F57] dark:text-[#A99E95]">
                Visible on your worker page
              </span>
            </div>

            {posts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#E5DDD5] dark:border-[#2B2825] p-8 text-center">
                <p className="text-sm font-medium text-[#14110F] dark:text-white">
                  No posts yet
                </p>
                <p className="text-xs text-[#61564E] dark:text-[#A99E95] mt-1">
                  Publish photos or short videos of completed projects to build trust with clients.
                </p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {posts.map((post) => (
                  <article
                    key={post.id}
                    className="rounded-2xl overflow-hidden border border-[#E8E2DC] dark:border-[#2B2825] bg-[#F8F9F5] dark:bg-[#0E0E0F] flex flex-col"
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
                        <img
                          src={post.url}
                          alt={post.caption}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeletePost(post.id)}
                        aria-label="Delete post"
                        className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/70 hover:bg-black/90 text-white flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/65 text-white text-[10px] font-semibold inline-flex items-center gap-1">
                        {post.mediaType === 'video' ? (
                          <Film className="w-3 h-3" />
                        ) : (
                          <ImageIcon className="w-3 h-3" />
                        )}
                        {post.mediaType === 'video' ? 'Video' : 'Photo'}
                      </span>
                    </div>
                    <div className="p-3 space-y-1">
                      <p className="text-xs text-[#14110F] dark:text-[#F2F1EA] leading-relaxed line-clamp-2">
                        {post.caption}
                      </p>
                      <p className="text-[11px] text-[#6B5F57] dark:text-[#8FA094]">
                        {post.category ? `${getTradeMeta(post.category).label} · ` : ''}
                        {formatRelativeDate(post.createdAt)}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Extended Carousel Gallery (up to 16 photos) */}
          <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-[24px] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#14110F] dark:text-white">
                  Carousel gallery ({gallery.length}/16)
                </h3>
                <p className="text-xs text-[#61564E] dark:text-[#A99E95]">
                  Multi-select photos to display in the top slider of your worker profile.
                </p>
              </div>
              <button
                type="button"
                disabled={busy || gallery.length >= 16}
                onClick={() => galleryFileRef.current?.click()}
                className="h-9 px-4 rounded-full bg-[#B43B1A] hover:bg-[#993014] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 folio-press cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Add photos</span>
              </button>
              <input
                ref={galleryFileRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleGalleryUpload}
                className="hidden"
              />
            </div>

            <input
              type="text"
              value={galleryCaption}
              onChange={(e) => setGalleryCaption(e.target.value)}
              placeholder="Optional caption for newly uploaded gallery photos"
              className="w-full h-10 px-3.5 rounded-xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] text-xs text-[#14110F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#B43B1A]"
            />

            {gallery.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {gallery.map((item, idx) => (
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
                      onClick={() => handleRemoveGallery(idx)}
                      aria-label={`Remove ${item.caption}`}
                      className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/75 text-white flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
