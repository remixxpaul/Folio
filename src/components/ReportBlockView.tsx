import { useState } from 'react';
import { ArrowLeft, Ban, Mail, ShieldAlert, Trash2 } from 'lucide-react';
import type { PublicProfile } from '../types';
import {
  FRAUD_REASONS,
  type FraudReason,
  type ReportBlockState,
} from '../services/reportBlockService';
import { validateUgandaPhone } from '../utils/phoneValidation';
import type { LanguageCode } from '../services/i18n';
import { PageTutorialTip } from './PageTutorialTip';

const SAFETY_EMAIL = 'raidrhino@gmail.com';

interface ReportBlockViewProps {
  state: ReportBlockState;
  workers: PublicProfile[];
  currentUid: string;
  preselectedWorkerId?: string | null;
  language: LanguageCode;
  showTutorial: boolean;
  onDismissTutorial: () => void;
  onSkipAllTutorials: () => void;
  onBack: () => void;
  onSubmitReport: (payload: {
    workerId: string;
    workerName: string;
    reason: FraudReason;
    details: string;
    reporterPhone: string;
    alsoBlock: boolean;
  }) => void;
  onUnblock: (workerId: string) => void;
}

export function ReportBlockView({
  state,
  workers,
  currentUid,
  preselectedWorkerId,
  language,
  showTutorial,
  onDismissTutorial,
  onSkipAllTutorials,
  onBack,
  onSubmitReport,
  onUnblock,
}: ReportBlockViewProps) {
  const candidates = workers.filter((w) => w.uid !== currentUid);
  const [workerId, setWorkerId] = useState(
    preselectedWorkerId && preselectedWorkerId !== currentUid
      ? preselectedWorkerId
      : candidates[0]?.uid || ''
  );
  const [reason, setReason] = useState<FraudReason>('fraud_scam');
  const [details, setDetails] = useState('');
  const [reporterPhone, setReporterPhone] = useState('');
  const [alsoBlock, setAlsoBlock] = useState(true);
  const [error, setError] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const selectedWorker = candidates.find((w) => w.uid === workerId);
  const selectedReasonLabel =
    FRAUD_REASONS.find((r) => r.id === reason)?.label || 'Fraud report';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWorker) {
      setError('Select the worker account you want to report.');
      return;
    }
    if (details.trim().length < 10) {
      setError('Please describe what happened (at least 10 characters).');
      return;
    }
    if (reporterPhone.trim()) {
      const check = validateUgandaPhone(reporterPhone, { required: false });
      if (!check.ok) {
        setError(check.error || 'Enter a valid Ugandan phone number.');
        return;
      }
    }
    setError('');
    onSubmitReport({
      workerId: selectedWorker.uid,
      workerName: selectedWorker.displayName,
      reason,
      details: details.trim(),
      reporterPhone: reporterPhone.trim(),
      alsoBlock,
    });
    setDetails('');
    setSubmittedNotice(true);
  };

  const mailtoHref = `mailto:${SAFETY_EMAIL}?subject=${encodeURIComponent(
    `[Folio Fraud Report] ${selectedReasonLabel} - ${selectedWorker?.displayName || 'Worker'}`
  )}&body=${encodeURIComponent(
    `Worker: ${selectedWorker?.displayName || 'Not selected'} (${workerId})\nReason: ${selectedReasonLabel}\nReporter phone: ${reporterPhone || 'Not provided'}\n\nDetails:\n${details}`
  )}`;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-5 pb-24">
      <div className="flex items-center gap-3 mb-4">
        <button
          type="button"
          onClick={onBack}
          className="w-9 h-9 rounded-full border border-[#E3DACF] dark:border-[#2F2A26] bg-white dark:bg-[#1B1816] flex items-center justify-center text-[#181310] dark:text-[#FAF5EF] cursor-pointer"
          aria-label="Back"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="font-display text-[22px] font-semibold text-[#181310] dark:text-[#FAF5EF] leading-tight">
            Report &amp; block workers
          </h1>
          <p className="text-[12px] text-[#6B5F57] dark:text-[#A0948B]">
            Report fraud, fake IDs, scams, or no-shows. Blocked workers stay hidden across Folio.
          </p>
        </div>
      </div>

      <PageTutorialTip
        pageId="report_block"
        visible={showTutorial}
        language={language}
        onDismiss={onDismissTutorial}
        onSkipAll={onSkipAllTutorials}
      />

      {/* Report form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-[#E3DACF] dark:border-[#2F2A26] bg-white dark:bg-[#191614] p-5 space-y-4"
      >
        <div className="flex items-center gap-2 text-[13px] font-semibold text-[#181310] dark:text-[#FAF5EF]">
          <ShieldAlert className="w-4 h-4 text-[#B43B1A] dark:text-[#F97316]" />
          Submit a fraud or safety report
        </div>

        <div>
          <label className="block text-[12px] font-semibold text-[#4E4239] dark:text-[#C8BCB2] mb-1">
            Worker account
          </label>
          <select
            value={workerId}
            onChange={(e) => setWorkerId(e.target.value)}
            className="w-full h-11 rounded-xl border border-[#DDD2C5] dark:border-[#342E2A] bg-[#FAF7F3] dark:bg-[#12100E] px-3 text-[13px] text-[#181310] dark:text-[#FAF5EF] outline-none focus:border-[#B43B1A]"
          >
            {candidates.map((w) => (
              <option key={w.uid} value={w.uid}>
                {w.displayName} — {w.neighborhood}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[12px] font-semibold text-[#4E4239] dark:text-[#C8BCB2] mb-1">
            Reason
          </label>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value as FraudReason)}
            className="w-full h-11 rounded-xl border border-[#DDD2C5] dark:border-[#342E2A] bg-[#FAF7F3] dark:bg-[#12100E] px-3 text-[13px] text-[#181310] dark:text-[#FAF5EF] outline-none focus:border-[#B43B1A]"
          >
            {FRAUD_REASONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[12px] font-semibold text-[#4E4239] dark:text-[#C8BCB2] mb-1">
            What happened?
          </label>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            rows={3}
            placeholder="Share dates, amounts requested, or suspicious messages..."
            className="w-full rounded-xl border border-[#DDD2C5] dark:border-[#342E2A] bg-[#FAF7F3] dark:bg-[#12100E] px-3 py-2.5 text-[13px] text-[#181310] dark:text-[#FAF5EF] outline-none focus:border-[#B43B1A]"
          />
        </div>

        <div>
          <label className="block text-[12px] font-semibold text-[#4E4239] dark:text-[#C8BCB2] mb-1">
            Your Uganda phone (optional for follow-up)
          </label>
          <input
            type="tel"
            value={reporterPhone}
            onChange={(e) => setReporterPhone(e.target.value)}
            placeholder="e.g. +256 772 123 456"
            className="w-full h-11 rounded-xl border border-[#DDD2C5] dark:border-[#342E2A] bg-[#FAF7F3] dark:bg-[#12100E] px-3 text-[13px] text-[#181310] dark:text-[#FAF5EF] outline-none focus:border-[#B43B1A]"
          />
        </div>

        <label className="flex items-center gap-2.5 text-[13px] text-[#4E4239] dark:text-[#CFC4BA] cursor-pointer">
          <input
            type="checkbox"
            checked={alsoBlock}
            onChange={(e) => setAlsoBlock(e.target.checked)}
            className="w-4 h-4 accent-[#B43B1A]"
          />
          Also block this worker from appearing in my feeds, map &amp; chat
        </label>

        {error && (
          <p className="rounded-xl bg-[#FDF0EC] dark:bg-[#2C1814] border border-[#F0C2B5] dark:border-[#532B23] px-3 py-2 text-[12px] text-[#A83014] dark:text-[#F89C85]">
            {error}
          </p>
        )}

        {submittedNotice && (
          <p className="rounded-xl bg-[#EFF8F2] dark:bg-[#13231B] border border-[#B9DEC9] dark:border-[#234535] px-3 py-2 text-[12px] text-[#1F7A4D] dark:text-[#7CD4A6]">
            Report saved. You can also send it directly to our safety desk below.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="submit"
            className="flex-1 min-w-[160px] h-11 rounded-2xl bg-[#B43B1A] hover:bg-[#993014] text-white text-[13px] font-semibold cursor-pointer"
          >
            Submit report
          </button>
          <a
            href={mailtoHref}
            className="h-11 px-4 rounded-2xl border border-[#DDD2C5] dark:border-[#342E2A] bg-[#FAF7F3] dark:bg-[#12100E] text-[12px] font-semibold text-[#181310] dark:text-[#FAF5EF] inline-flex items-center gap-1.5"
          >
            <Mail className="w-3.5 h-3.5" />
            Email desk
          </a>
        </div>
      </form>

      {/* Blocked list */}
      <div className="mt-6">
        <h2 className="text-[13px] font-semibold text-[#181310] dark:text-[#FAF5EF] mb-3 flex items-center gap-2">
          <Ban className="w-4 h-4 text-[#B43B1A] dark:text-[#F97316]" />
          Blocked workers ({state.blockedWorkers.length})
        </h2>
        {state.blockedWorkers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DDD2C5] dark:border-[#342E2A] p-5 text-center text-[12px] text-[#7A6B61] dark:text-[#9C9086]">
            You have not blocked any workers.
          </div>
        ) : (
          <div className="space-y-3">
            {state.blockedWorkers.map((entry) => (
              <div
                key={entry.workerId}
                className="rounded-2xl border border-[#E3DACF] dark:border-[#2F2A26] bg-white dark:bg-[#191614] p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[#181310] dark:text-[#FAF5EF] truncate">
                    {entry.workerName}
                  </p>
                  <p className="text-[11px] text-[#7A6B61] dark:text-[#9C9086] truncate">
                    {entry.reason}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onUnblock(entry.workerId)}
                  className="shrink-0 px-3 py-1.5 rounded-xl border border-[#DDD2C5] dark:border-[#342E2A] text-[11px] font-semibold text-[#5C4E45] dark:text-[#CFC4BA] hover:bg-[#F5EFE8] dark:hover:bg-[#24201D] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  Unblock
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent reports */}
      {state.reports.length > 0 && (
        <div className="mt-6">
          <h2 className="text-[13px] font-semibold text-[#181310] dark:text-[#FAF5EF] mb-3">
            Your submitted reports ({state.reports.length})
          </h2>
          <div className="space-y-3">
            {state.reports.map((rep) => (
              <div
                key={rep.id}
                className="rounded-2xl border border-[#E3DACF] dark:border-[#2F2A26] bg-[#FAF7F3] dark:bg-[#151210] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13px] font-semibold text-[#181310] dark:text-[#FAF5EF]">
                    {rep.workerName}
                  </p>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#B43B1A]/10 text-[#B43B1A] dark:text-[#F97316]">
                    {FRAUD_REASONS.find((r) => r.id === rep.reason)?.label || rep.reason}
                  </span>
                </div>
                <p className="mt-1 text-[12px] text-[#6B5F57] dark:text-[#ABA097]">
                  {rep.details}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
