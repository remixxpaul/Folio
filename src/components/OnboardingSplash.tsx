import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, MapPin, ShieldCheck, Wallet } from 'lucide-react';
import ugCleanerImg from '../assets/images/ug_cleaner.jpg';
import ugCookImg from '../assets/images/ug_cook.jpg';
import ugElectricianImg from '../assets/images/ug_electrician.jpg';
import ugHandymanImg from '../assets/images/ug_handyman.jpg';
import ugNannyImg from '../assets/images/ug_nanny.jpg';
import ugPlumberImg from '../assets/images/ug_plumber.jpg';
import { LANGUAGE_OPTIONS, t, type LanguageCode } from '../services/i18n';
import { FolioLogo } from './FolioLogo';

interface OnboardingSplashProps {
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  onFinish: () => void;
}

const SLIDES = [
  {
    id: 'nearby',
    title: 'Trusted pros nearby',
    caption: 'Electricians, plumbers, cooks, maids & more across your area.',
    image: ugElectricianImg,
    secondaryImage: ugCleanerImg,
    icon: MapPin,
    badge: 'Live neighborhood map',
  },
  {
    id: 'rates',
    title: 'Fair UGX rates & verified ID',
    caption: 'Check going local prices and hire ID-verified workers with confidence.',
    image: ugNannyImg,
    secondaryImage: ugPlumberImg,
    icon: ShieldCheck,
    badge: 'National ID checked',
  },
  {
    id: 'safe',
    title: 'Bid, chat & pay safely',
    caption: 'Compare reverse bids, chat directly, and pay via Mobile Money.',
    image: ugCookImg,
    secondaryImage: ugHandymanImg,
    icon: Wallet,
    badge: 'MTN MoMo & Airtel',
  },
];

export function OnboardingSplash({
  language,
  onChangeLanguage,
  onFinish,
}: OnboardingSplashProps) {
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];
  const Icon = slide.icon;
  const isLast = index === SLIDES.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#F7F3EE] dark:bg-[#11100F] overflow-hidden">
      {/* Top bar */}
      <div className="flex items-center justify-between px-5 pt-5 pb-3 max-w-lg w-full mx-auto">
        <FolioLogo size="sm" />
        <button
          type="button"
          onClick={onFinish}
          className="text-[13px] font-semibold text-[#6B5F57] dark:text-[#A0948B] hover:text-[#181310] dark:hover:text-[#FAF5EF] px-2.5 py-1.5 rounded-full transition-colors cursor-pointer"
        >
          Skip
        </button>
      </div>

      {/* Compact language switcher */}
      <div className="px-5 pb-2 max-w-lg w-full mx-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {LANGUAGE_OPTIONS.map((opt) => {
          const active = language === opt.code;
          return (
            <button
              key={opt.code}
              type="button"
              onClick={() => onChangeLanguage(opt.code)}
              className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all cursor-pointer ${
                active
                  ? 'bg-[#B43B1A] text-white border-[#B43B1A]'
                  : 'bg-white/70 dark:bg-[#1D1A18] text-[#5C4E45] dark:text-[#BFB3A9] border-[#E3DACF] dark:border-[#2F2A26]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Sliding visual card */}
      <div className="flex-1 flex flex-col items-center justify-center px-5 py-2 max-w-lg w-full mx-auto">
        <div
          key={slide.id}
          className="w-full flex flex-col items-center text-center animate-[fadeIn_320ms_ease-out]"
        >
          <div className="relative w-full aspect-[4/3] max-h-[340px] rounded-[28px] overflow-hidden border border-[#E3DACF] dark:border-[#2F2A26] shadow-lg bg-[#E9E1D6] dark:bg-[#1D1A18]">
            <img
              src={slide.image}
              alt={slide.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
            {/* Floating secondary thumbnail */}
            <div className="absolute top-3.5 right-3.5 w-16 h-16 rounded-2xl overflow-hidden border-2 border-white/90 shadow-md">
              <img
                src={slide.secondaryImage}
                alt=""
                className="w-full h-full object-cover"
              />
            </div>
            {/* Visual badge */}
            <div className="absolute bottom-3.5 left-3.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/92 dark:bg-[#181513]/92 backdrop-blur text-[#181310] dark:text-[#FAF5EF] text-[12px] font-semibold shadow-sm">
              <Icon className="w-3.5 h-3.5 text-[#B43B1A] dark:text-[#F97316]" />
              {slide.badge}
            </div>
          </div>

          <h2 className="mt-6 font-display text-[26px] sm:text-[30px] leading-tight font-semibold text-[#181310] dark:text-[#FAF5EF]">
            {slide.title}
          </h2>
          <p className="mt-2.5 text-[14px] sm:text-[15px] leading-relaxed text-[#6B5F57] dark:text-[#A0948B] max-w-sm">
            {slide.caption}
          </p>

          <div className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-medium text-[#2E6F52] dark:text-[#7CD4A6]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Uganda-first · Low fair rates in UGX
          </div>
        </div>
      </div>

      {/* Bottom controls */}
      <div className="px-5 pb-7 pt-3 max-w-lg w-full mx-auto">
        <div className="flex items-center justify-center gap-2 mb-5">
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Slide ${i + 1}`}
              onClick={() => setIndex(i)}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                i === index
                  ? 'w-7 bg-[#B43B1A] dark:bg-[#F97316]'
                  : 'w-2 bg-[#D9CEC2] dark:bg-[#3A332E]'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-3">
          {index > 0 && (
            <button
              type="button"
              onClick={() => setIndex((v) => Math.max(0, v - 1))}
              className="h-12 px-4 rounded-2xl border border-[#DDD2C5] dark:border-[#332D29] bg-white dark:bg-[#1D1A18] text-[#181310] dark:text-[#FAF5EF] text-[14px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              {t('common.back', language)}
            </button>
          )}
          <button
            type="button"
            onClick={() => (isLast ? onFinish() : setIndex((v) => Math.min(SLIDES.length - 1, v + 1)))}
            className="flex-1 h-12 rounded-2xl bg-[#B43B1A] hover:bg-[#9C3114] text-white text-[15px] font-semibold shadow-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {isLast ? t('common.getStarted', language) : t('common.next', language)}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
