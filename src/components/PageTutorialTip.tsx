import { Lightbulb, X } from 'lucide-react';
import { t, type LanguageCode } from '../services/i18n';
import { TUTORIAL_TIPS, type TutorialPageId } from '../services/tutorialService';

interface PageTutorialTipProps {
  pageId: TutorialPageId;
  visible: boolean;
  language: LanguageCode;
  onDismiss: (pageId: TutorialPageId) => void;
  onSkipAll: () => void;
}

export function PageTutorialTip({
  pageId,
  visible,
  language,
  onDismiss,
  onSkipAll,
}: PageTutorialTipProps) {
  if (!visible) return null;
  const tip = TUTORIAL_TIPS[pageId];
  if (!tip) return null;

  return (
    <div
      role="status"
      className="mb-4 rounded-2xl border border-[#E6D5C3] dark:border-[#3A2F26] bg-[#FDF7F0] dark:bg-[#1E1916] px-4 py-3 shadow-xs transition-all"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 w-7 h-7 rounded-xl bg-[#B43B1A]/10 dark:bg-[#F97316]/15 text-[#B43B1A] dark:text-[#F97316] inline-flex items-center justify-center shrink-0">
          <Lightbulb className="w-4 h-4" />
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[12px] font-semibold text-[#181310] dark:text-[#FAF5EF]">
              {tip.title}
            </p>
            <button
              type="button"
              onClick={() => onDismiss(pageId)}
              aria-label="Close tip"
              className="text-[#8B7D72] hover:text-[#181310] dark:hover:text-[#FAF5EF] p-0.5 rounded-lg cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="mt-0.5 text-[12px] leading-relaxed text-[#6B5F57] dark:text-[#B0A49B]">
            {tip.body}
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onDismiss(pageId)}
              className="px-3 py-1 rounded-full bg-[#B43B1A] text-white text-[11px] font-semibold hover:bg-[#993014] transition-colors cursor-pointer"
            >
              {t('common.gotIt', language)}
            </button>
            <button
              type="button"
              onClick={onSkipAll}
              className="text-[11px] font-medium text-[#7A6B61] dark:text-[#A6998E] underline underline-offset-2 hover:text-[#181310] dark:hover:text-[#FAF5EF] cursor-pointer"
            >
              {t('common.skipAll', language)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
