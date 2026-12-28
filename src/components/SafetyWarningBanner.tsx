import { AlertTriangle, ShieldAlert, ShieldCheck } from 'lucide-react';

interface SafetyWarningBannerProps {
  variant: 'payout' | 'payment' | 'confirm' | 'chat';
  onReportFraud?: () => void;
}

const COPY: Record<
  SafetyWarningBannerProps['variant'],
  { title: string; bullets: string[]; tone: 'amber' | 'red' }
> = {
  payout: {
    title: 'Protect your payout from fraud',
    tone: 'amber',
    bullets: [
      'Double-check the registered name and Mobile Money / bank digits before withdrawing — transfers cannot be reversed.',
      'Folio will never call, SMS, or ask for your MTN MoMo PIN, Airtel Money PIN, card CVV, or OTP code.',
      'Never withdraw funds to a stranger’s account or pay a fee to “unlock” your earnings.',
    ],
  },
  payment: {
    title: 'Safety warning before you pay',
    tone: 'amber',
    bullets: [
      'Keep payments inside Folio escrow — do not send cash or direct Mobile Money upfront before work starts.',
      'Confirm the worker’s verified ID badge matches the person who arrives at your home.',
      'Never share your MoMo PIN or one-time SMS passcode with anyone.',
    ],
  },
  confirm: {
    title: 'Confirm only after checking the work',
    tone: 'red',
    bullets: [
      'Only affirm completion once you have inspected the finished job in person.',
      'Once both worker and client confirm, escrowed funds are released and cannot be reversed.',
    ],
  },
  chat: {
    title: 'Stay safe',
    tone: 'amber',
    bullets: [
      'Keep quotes, bookings & payments inside Folio. Never share MoMo PINs, passwords, or OTP codes.',
    ],
  },
};

export function SafetyWarningBanner({ variant, onReportFraud }: SafetyWarningBannerProps) {
  const cfg = COPY[variant];

  if (variant === 'chat') {
    return (
      <div className="px-3.5 py-2 bg-[#FFF7EC] dark:bg-[#241B11] border-t border-[#F2D8B3] dark:border-[#4D371B] flex items-center justify-between gap-2 text-[11px] text-[#7D4B08] dark:text-[#FCD34D]">
        <div className="flex items-center gap-2 min-w-0">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          <p className="truncate sm:whitespace-normal">{cfg.bullets[0]}</p>
        </div>
        {onReportFraud && (
          <button
            type="button"
            onClick={onReportFraud}
            className="text-[11px] font-semibold underline shrink-0 cursor-pointer"
          >
            Report
          </button>
        )}
      </div>
    );
  }

  const isRed = cfg.tone === 'red';
  const Icon = isRed ? AlertTriangle : ShieldCheck;

  return (
    <div
      role="note"
      className={`rounded-2xl border p-3.5 text-xs space-y-2 ${
        isRed
          ? 'bg-[#FDF2F2] dark:bg-[#2B1517] border-[#F3C5C5] dark:border-[#5E282B] text-[#8B1F24] dark:text-[#FCA5A5]'
          : 'bg-[#FFF8EC] dark:bg-[#261D12] border-[#F2D8AC] dark:border-[#573E1C] text-[#7C4A07] dark:text-[#FCD34D]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="font-semibold inline-flex items-center gap-1.5">
          <Icon className="w-4 h-4 shrink-0" />
          <span>{cfg.title}</span>
        </p>
        {onReportFraud && (
          <button
            type="button"
            onClick={onReportFraud}
            className="text-[11px] font-semibold underline underline-offset-2 cursor-pointer"
          >
            Report fraud
          </button>
        )}
      </div>
      <ul className="space-y-1 pl-4 list-disc leading-relaxed opacity-95">
        {cfg.bullets.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>
    </div>
  );
}
