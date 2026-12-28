import { CheckCircle2, Star, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  formatCurrency,
  getPaymentMethodLabel,
  LIMITS,
  type ActiveBookingTask,
} from '../types';

interface RateWorkerModalProps {
  task: ActiveBookingTask | null;
  onClose: () => void;
  onSubmit: (payload: {
    task: ActiveBookingTask;
    rating: number;
    comment: string;
  }) => void;
}

const QUICK_TAGS = [
  'Punctual',
  'Great quality',
  'Fair price',
  'Tidy cleanup',
  'Friendly',
];

const RATING_LABELS: Record<number, string> = {
  1: 'Needs improvement',
  2: 'Below expectations',
  3: 'Good job',
  4: 'Very good',
  5: 'Outstanding!',
};

export function RateWorkerModal({ task, onClose, onSubmit }: RateWorkerModalProps) {
  const [rating, setRating] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');

  useEffect(() => {
    if (!task) return;
    setRating(5);
    setSelectedTags([]);
    setComment('');
  }, [task]);

  if (!task) return null;

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parts: string[] = [];
    if (selectedTags.length > 0) parts.push(selectedTags.join(' · '));
    if (comment.trim()) parts.push(comment.trim());
    onSubmit({
      task,
      rating,
      comment: parts.join(' — '),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rate-worker-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-[26px] shadow-2xl overflow-hidden animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ambient-moss-card border-b border-[#EED9CB] dark:border-[#3D2B22] px-6 py-5 flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#B43B1A] dark:text-[#FB923C] inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>Transaction completed</span>
            </p>
            <h2
              id="rate-worker-title"
              className="text-xl font-bold text-[#14110F] dark:text-white"
            >
              Rate {task.workerName}
            </h2>
            <p className="text-xs text-[#61564E] dark:text-[#C5B3A6]">
              {task.title} · {formatCurrency(task.grossAmount)} via{' '}
              {getPaymentMethodLabel(task.paymentMethod)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rating modal"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#61564E] dark:text-[#A99E95] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Interactive Star Picker */}
          <div className="text-center space-y-2">
            <p className="text-xs text-[#6B5F57] dark:text-[#A0948B]">
              Your rating updates {task.workerName.split(' ')[0]}&apos;s average rating and tier rank
            </p>
            <div className="flex items-center justify-center gap-2 py-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`Rate ${star} out of 5 stars`}
                  className="p-1 transition-transform hover:scale-110 cursor-pointer"
                >
                  <Star
                    className={`w-9 h-9 transition-colors ${
                      star <= rating
                        ? 'fill-[#D49B45] text-[#D49B45]'
                        : 'text-[#D4CBD0] dark:text-[#3A3036]'
                    }`}
                  />
                </button>
              ))}
            </div>
            <p className="text-sm font-semibold text-[#14110F] dark:text-white">
              {rating}.0 · {RATING_LABELS[rating]}
            </p>
          </div>

          {/* Quick feedback tags */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#61564E] dark:text-[#ABB7AE]">
              What went well?
            </p>
            <div className="flex flex-wrap gap-2">
              {QUICK_TAGS.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#B43B1A] border-[#B43B1A] text-white'
                        : 'bg-[#F6F5F2] dark:bg-[#0E0E0F] border-[#E5DDD5] dark:border-[#2B2825] text-[#61564E] dark:text-[#A99E95] hover:border-[#B43B1A]/60'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Comment */}
          <div>
            <label
              htmlFor="rate-comment"
              className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1.5"
            >
              Written review (optional)
            </label>
            <textarea
              id="rate-comment"
              rows={3}
              maxLength={LIMITS.reviewCommentMax}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={`Share how ${task.workerName.split(' ')[0]} handled the task...`}
              className="w-full p-3 text-sm bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white placeholder:text-[#7A877E] focus:outline-none focus:ring-2 focus:ring-[#B43B1A]"
            />
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-4 rounded-xl border border-[#E5DDD5] dark:border-[#2B2825] text-xs font-medium text-[#61564E] dark:text-[#A99E95] cursor-pointer"
            >
              Skip for now
            </button>
            <button
              type="submit"
              className="flex-1 h-11 rounded-xl bg-[#B43B1A] hover:bg-[#993014] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Submit {rating}-star rating
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
