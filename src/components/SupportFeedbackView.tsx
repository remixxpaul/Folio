import { ArrowLeft, CheckCircle2, HeadphonesIcon, Mail, MessageSquarePlus, Send, Star } from 'lucide-react';
import { useState } from 'react';
import { validateUgandaPhone } from '../utils/phoneValidation';
import type { SupportSubmission } from '../types';

const FEEDBACK_EMAIL = 'raidrhino@gmail.com';

interface SupportFeedbackViewProps {
  submissions: SupportSubmission[];
  onSubmit: (entry: Omit<SupportSubmission, 'id' | 'createdAt' | 'status'>) => void;
  onBack: () => void;
}

export function SupportFeedbackView({
  submissions,
  onSubmit,
  onBack,
}: SupportFeedbackViewProps) {
  const [mode, setMode] = useState<'support' | 'feedback'>('support');
  const [category, setCategory] = useState('Booking or job issue');
  const [subject, setSubject] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [message, setMessage] = useState('');
  const [rating, setRating] = useState(5);
  const [error, setError] = useState('');
  const [lastMailtoHref, setLastMailtoHref] = useState<string | null>(null);
  const [sentNotice, setSentNotice] = useState(false);

  const buildMailto = (
    kind: 'support' | 'feedback',
    topicLabel: string,
    subj: string,
    msg: string,
    stars: number,
    phone: string
  ) => {
    const finalSubject =
      kind === 'feedback'
        ? `[Folio Feedback ${stars}/5] ${subj || 'App Feedback'}`
        : `[Folio Support] ${subj || topicLabel}`;
    const bodyLines = [
      `Type: ${kind === 'feedback' ? `Feedback (${stars}/5 stars)` : 'Support Request'}`,
      `Topic: ${topicLabel}`,
      phone ? `Uganda Phone: ${phone}` : '',
      '',
      msg,
    ].filter(Boolean);
    return `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(finalSubject)}&body=${encodeURIComponent(
      bodyLines.join('\n')
    )}`;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    let formattedPhone = '';
    if (senderPhone.trim()) {
      const check = validateUgandaPhone(senderPhone, { required: false });
      if (!check.ok) {
        setError(check.error || 'Enter a valid Ugandan phone number.');
        return;
      }
      formattedPhone = check.formatted;
    }
    setError('');
    const topicLabel = mode === 'feedback' ? 'App feedback' : category;
    const subj =
      subject.trim() ||
      (mode === 'feedback' ? `App feedback (${rating}/5 stars)` : category);
    onSubmit({
      kind: mode,
      category: topicLabel,
      subject: subj,
      message: message.trim(),
      rating: mode === 'feedback' ? rating : undefined,
    });
    const href = buildMailto(mode, topicLabel, subj, message.trim(), rating, formattedPhone);
    setLastMailtoHref(href);
    setSubject('');
    setMessage('');
    setSentNotice(true);
  };

  const liveMailtoHref = buildMailto(
    mode,
    mode === 'feedback' ? 'App feedback' : category,
    subject.trim(),
    message.trim(),
    rating,
    senderPhone.trim()
  );

  const fieldCls =
    'w-full h-11 px-3.5 text-sm bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white placeholder:text-[#7A877E] focus:outline-none focus:ring-2 focus:ring-[#B43B1A]';

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to profile</span>
      </button>

      <div>
        <h2 className="font-display text-2xl font-bold text-[#14110F] dark:text-white">
          Support &amp; feedback
        </h2>
        <p className="text-sm text-[#61564E] dark:text-[#A99E95] mt-1">
          Reach our desk directly at {FEEDBACK_EMAIL} for help with jobs, bids, payouts, or product feedback.
        </p>
      </div>

      {/* Operator Contact Info */}
      <div className="ambient-plum-card border border-[#EED9CB] dark:border-[#3D2B22] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#B43B1A] text-white flex items-center justify-center shrink-0">
            <HeadphonesIcon className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#14110F] dark:text-white">
              Folio Operator Desk
            </p>
            <p className="text-xs text-[#61564E] dark:text-[#C5B3A6]">
              Mon–Sun · 8:00 AM – 8:00 PM EAT · Direct feedback inbox
            </p>
          </div>
        </div>
        <a
          href={`mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent('[Folio App] Hello')}`}
          className="h-9 px-4 rounded-xl bg-white dark:bg-[#1E161B] border border-[#EED9CB] dark:border-white/15 text-xs font-semibold text-[#B43B1A] dark:text-[#FB923C] inline-flex items-center gap-1.5"
        >
          <Mail className="w-3.5 h-3.5" />
          <span>{FEEDBACK_EMAIL}</span>
        </a>
      </div>

      {/* Form Card */}
      <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-6 space-y-5">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#EFEAE4] dark:bg-[#0E0E0F] max-w-xs">
          <button
            type="button"
            onClick={() => setMode('support')}
            className={`h-9 text-xs font-semibold rounded-lg cursor-pointer ${
              mode === 'support'
                ? 'bg-white dark:bg-[#2B2523] text-[#14110F] dark:text-white shadow-xs'
                : 'text-[#61564E] dark:text-[#A99E95]'
            }`}
          >
            Contact operators
          </button>
          <button
            type="button"
            onClick={() => setMode('feedback')}
            className={`h-9 text-xs font-semibold rounded-lg cursor-pointer ${
              mode === 'feedback'
                ? 'bg-white dark:bg-[#2B2523] text-[#14110F] dark:text-white shadow-xs'
                : 'text-[#61564E] dark:text-[#A99E95]'
            }`}
          >
            Post feedback
          </button>
        </div>

        {sentNotice && (
          <div className="p-3.5 rounded-xl bg-[#FFF1E8] dark:bg-[#2A1B14] border border-[#F0D5BC] dark:border-[#4A3022] text-sm text-[#B43B1A] dark:text-[#FB923C] flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Saved! Tap below to send directly to {FEEDBACK_EMAIL} from your email app.</span>
            </span>
            {lastMailtoHref && (
              <a
                href={lastMailtoHref}
                className="px-3 py-1.5 rounded-lg bg-[#B43B1A] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Mail className="w-3.5 h-3.5" />
                Send email now
              </a>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'support' ? (
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1.5">
                  Topic
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={fieldCls}
                >
                  <option>Booking or job issue</option>
                  <option>Bid dispute or timer</option>
                  <option>Payout &amp; commission question</option>
                  <option>Account &amp; safety report</option>
                  <option>General question</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1.5">
                  Subject
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Short summary..."
                  className={fieldCls}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <p className="text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-2">
                  How is your experience with Folio?
                </p>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setRating(s)}
                      aria-label={`Rate ${s} stars`}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          s <= rating
                            ? 'fill-[#D49B45] text-[#D49B45]'
                            : 'text-[#C8BFC4] dark:text-[#443A40]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1.5">
                  Headline (optional)
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Quick UGX rate guide is helpful"
                  className={fieldCls}
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1.5">
              Your Uganda phone number (optional)
            </label>
            <input
              type="tel"
              value={senderPhone}
              onChange={(e) => setSenderPhone(e.target.value)}
              placeholder="e.g. +256 772 123 456"
              className={fieldCls}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1.5">
              {mode === 'support' ? 'Describe how our operators can help' : 'Share your feedback or feature request'}
            </label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                mode === 'support'
                  ? 'Include the job title, worker/client name, or any details...'
                  : 'Tell us what is working well or what we should improve...'
              }
              className="w-full p-3.5 text-sm bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white placeholder:text-[#7A877E] focus:outline-none focus:ring-2 focus:ring-[#B43B1A]"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-[#B42318] dark:text-[#F89C8E]">{error}</p>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              className="h-11 px-5 rounded-xl bg-[#B43B1A] hover:bg-[#993014] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              {mode === 'support' ? <Send className="w-4 h-4" /> : <MessageSquarePlus className="w-4 h-4" />}
              <span>{mode === 'support' ? 'Save & prepare email' : 'Submit feedback'}</span>
            </button>
            <a
              href={liveMailtoHref}
              className="h-11 px-4 rounded-xl border border-[#E5DDD5] dark:border-[#2B2825] bg-[#F6F5F2] dark:bg-[#0E0E0F] text-sm font-medium text-[#14110F] dark:text-white inline-flex items-center gap-2"
            >
              <Mail className="w-4 h-4" />
              <span>Email {FEEDBACK_EMAIL}</span>
            </a>
          </div>
        </form>
      </div>

      {/* History */}
      {submissions.length > 0 && (
        <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EFEAE4] dark:border-[#282421]">
            <h3 className="text-sm font-semibold text-[#14110F] dark:text-white">
              Recent tickets &amp; feedback ({submissions.length})
            </h3>
          </div>
          <div className="divide-y divide-[#EFEAE4] dark:divide-[#282421]">
            {submissions.map((item) => (
              <div key={item.id} className="px-6 py-4 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#14110F] dark:text-white">
                    {item.subject}
                  </p>
                  <span className="text-[11px] font-mono text-[#B43B1A] dark:text-[#FB923C] capitalize">
                    {item.kind === 'support' ? 'Sent to operators' : 'Received'}
                  </span>
                </div>
                <p className="text-xs text-[#6B5F57] dark:text-[#A0948B]">
                  {item.category} · {new Date(item.createdAt).toLocaleDateString()}
                  {item.rating ? ` · ${item.rating}/5 stars` : ''}
                </p>
                <p className="text-sm text-[#61564E] dark:text-[#A99E95] pt-1">{item.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
