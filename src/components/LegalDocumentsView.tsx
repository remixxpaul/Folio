import { ArrowLeft, FileText, Percent, Shield, Users, X } from 'lucide-react';
import { useState } from 'react';
import { PLATFORM_COMMISSION_PERCENT } from '../types';

type DocId = 'terms' | 'commission' | 'privacy' | 'guidelines';

const LEGAL_DOCS: {
  id: DocId;
  title: string;
  updated: string;
  icon: typeof FileText;
  sections: { heading: string; body: string }[];
}[] = [
  {
    id: 'terms',
    title: 'Terms & Conditions',
    updated: 'Effective December 2026',
    icon: FileText,
    sections: [
      {
        heading: '1. Platform role & accounts',
        body: 'Folio connects local clients with independent workers for neighborhood jobs, direct bookings, and reverse-bid requests. Clients post jobs, set max budgets, and book workers. Workers must activate a Worker account inside their profile before taking jobs or submitting bids.',
      },
      {
        heading: '2. Platform commission on earnings',
        body: `By creating a Folio account and accepting jobs as a worker, you agree that Folio automatically deducts a ${PLATFORM_COMMISSION_PERCENT}% service commission from the gross amount earned on every completed job, accepted booking, or winning reverse bid. The remaining ${100 - PLATFORM_COMMISSION_PERCENT}% is credited to your worker earnings ledger.`,
      },
      {
        heading: '3. Reverse bids & pricing',
        body: 'When a client opens a reverse-bid auction, workers may submit competing offers at or below the client ceiling before the bid countdown timer expires. Once a bid is accepted or a fixed job is claimed, both parties agree to complete the agreed scope in good faith.',
      },
      {
        heading: '4. Cancellations & disputes',
        body: 'Clients may cancel open jobs prior to assignment with no penalty. For assigned or in-progress work, contact Folio operators through Support & Feedback before cancelling so payout adjustments or reviews can be handled fairly.',
      },
    ],
  },
  {
    id: 'commission',
    title: 'Commission & Payout Policy',
    updated: 'Effective December 2026',
    icon: Percent,
    sections: [
      {
        heading: `Standard ${PLATFORM_COMMISSION_PERCENT}% service fee`,
        body: `Folio takes a flat ${PLATFORM_COMMISSION_PERCENT}% platform commission from gross worker earnings on completed jobs and bids. This fee covers payment protection, job discovery, reverse-bid hosting, dispute resolution, and 24/7 operator support.`,
      },
      {
        heading: 'Transparent example',
        body: `If you win a reverse bid for UGX 50,000, Folio records UGX 6,000 as the ${PLATFORM_COMMISSION_PERCENT}% platform commission and you keep UGX 44,000 net take-home pay. Clients pay the agreed job total — there is no hidden worker signup fee.`,
      },
      {
        heading: 'Payout schedule & ledger',
        body: 'Completed jobs transition from Pending to Paid inside your Worker Finance & Earnings page after client confirmation. Transfers are sent to your configured payout method within 2–3 business days.',
      },
    ],
  },
  {
    id: 'privacy',
    title: 'Privacy Policy',
    updated: 'Effective December 2026',
    icon: Shield,
    sections: [
      {
        heading: 'Private contact protection',
        body: 'Your email address, phone number, and exact street address are stored separately from public worker listings. Job addresses and entry notes are only visible to the client and the assigned worker after booking or assignment.',
      },
      {
        heading: 'Local device storage & notifications',
        body: 'Notification history, chat conversations, theme preferences, and uploaded profile portraits are cached securely on your device and tied to your signed-in account. You can toggle browser alerts or clear notifications anytime from Settings.',
      },
      {
        heading: 'Your data rights',
        body: 'You may update your public details, private contact info, or request account deletion at any time through Support & Feedback.',
      },
    ],
  },
  {
    id: 'guidelines',
    title: 'Community Guidelines',
    updated: 'Effective December 2026',
    icon: Users,
    sections: [
      {
        heading: 'Respect, safety & honest qualifications',
        body: 'List only accurate experience, licenses, and pricing on your worker card. Arrive on time, communicate changes early in Chat, and treat every home and neighborhood space with care.',
      },
      {
        heading: 'Keep agreements on Folio',
        body: `Do not pressure clients or workers to bypass Folio bidding or avoid the ${PLATFORM_COMMISSION_PERCENT}% service commission. On-platform records protect both parties with ratings, chat history, and operator support.`,
      },
    ],
  },
];

interface LegalDocumentsViewProps {
  onBack?: () => void;
  initialDoc?: DocId;
  acceptedTermsAt?: string | null;
  workerTermsAcceptedAt?: string | null;
}

export function LegalDocumentsView({
  onBack,
  initialDoc = 'terms',
  acceptedTermsAt,
  workerTermsAcceptedAt,
}: LegalDocumentsViewProps) {
  const [activeDoc, setActiveDoc] = useState<DocId>(initialDoc);
  const current = LEGAL_DOCS.find((d) => d.id === activeDoc) || LEGAL_DOCS[0];

  return (
    <div className="space-y-6">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to profile</span>
        </button>
      )}

      <div>
        <h2 className="font-display text-2xl font-bold text-[#14110F] dark:text-white">
          Legal documents &amp; policies
        </h2>
        <p className="text-sm text-[#61564E] dark:text-[#A99E95] mt-1">
          Clear terms covering client bookings, worker payouts, privacy, and Folio&apos;s {PLATFORM_COMMISSION_PERCENT}% commission fee.
        </p>
      </div>

      {/* Commission highlight banner */}
      <div className="ambient-plum-card border border-[#EED9CB] dark:border-[#3D2B22] rounded-2xl p-5 flex items-start gap-4">
        <div className="w-10 h-10 rounded-xl bg-[#B43B1A] text-white flex items-center justify-center shrink-0">
          <Percent className="w-5 h-5" />
        </div>
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-semibold text-[#14110F] dark:text-white">
            Worker earnings commission: {PLATFORM_COMMISSION_PERCENT}% flat fee
          </p>
          <p className="text-xs text-[#61564E] dark:text-[#C5B3A6] leading-relaxed">
            Folio deducts {PLATFORM_COMMISSION_PERCENT}% from gross earnings on completed jobs and accepted bids so workers keep {100 - PLATFORM_COMMISSION_PERCENT}% net take-home pay.
          </p>
          {(acceptedTermsAt || workerTermsAcceptedAt) && (
            <p className="text-[11px] text-[#B43B1A] dark:text-[#FB923C] pt-0.5">
              {acceptedTermsAt
                ? `Account terms accepted ${new Date(acceptedTermsAt).toLocaleDateString()}`
                : ''}
              {acceptedTermsAt && workerTermsAcceptedAt ? ' · ' : ''}
              {workerTermsAcceptedAt
                ? `Worker agreement accepted ${new Date(workerTermsAcceptedAt).toLocaleDateString()}`
                : ''}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {LEGAL_DOCS.map((doc) => {
          const Icon = doc.icon;
          const active = doc.id === activeDoc;
          return (
            <button
              key={doc.id}
              type="button"
              onClick={() => setActiveDoc(doc.id)}
              className={`h-10 px-4 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#B43B1A] border-[#B43B1A] text-white'
                  : 'bg-white dark:bg-[#171514] border-[#E5DDD5] dark:border-[#2B2825] text-[#14110F] dark:text-[#DCE3DC] hover:border-[#B43B1A]/60'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{doc.title}</span>
            </button>
          );
        })}
      </div>

      <article className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="pb-4 border-b border-[#EFEAE4] dark:border-[#282421] flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-xl font-bold text-[#14110F] dark:text-white">{current.title}</h3>
          <span className="text-xs font-mono text-[#6B5F57] dark:text-[#A0948B]">
            {current.updated}
          </span>
        </div>

        <div className="space-y-5">
          {current.sections.map((section) => (
            <div key={section.heading} className="space-y-1.5">
              <h4 className="text-sm font-semibold text-[#14110F] dark:text-white">
                {section.heading}
              </h4>
              <p className="text-sm text-[#61564E] dark:text-[#A99E95] leading-relaxed">
                {section.body}
              </p>
            </div>
          ))}
        </div>
      </article>
    </div>
  );
}

export function LegalTermsModal({
  open,
  onClose,
  initialDoc = 'terms',
}: {
  open: boolean;
  onClose: () => void;
  initialDoc?: DocId;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Folio Terms and Policies"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-[#F4F4EE] dark:bg-[#0E0E0F] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-6 relative shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close legal terms"
          className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center bg-white dark:bg-[#19231D] text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
        <LegalDocumentsView initialDoc={initialDoc} />
      </div>
    </div>
  );
}
