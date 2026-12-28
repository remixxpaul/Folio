import { CheckCircle2, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  formatCurrency,
  getPaymentMethodLabel,
  PLATFORM_COMMISSION_PERCENT,
  type ActiveBookingTask,
} from '../types';
import { SafetyWarningBanner } from './SafetyWarningBanner';

export interface TransactionConfirmRequest {
  role: 'worker' | 'client';
  task: ActiveBookingTask;
}

interface TransactionConfirmModalProps {
  request: TransactionConfirmRequest | null;
  onClose: () => void;
  onConfirm: (request: TransactionConfirmRequest) => void;
}

export function TransactionConfirmModal({
  request,
  onClose,
  onConfirm,
}: TransactionConfirmModalProps) {
  const [workDoneChecked, setWorkDoneChecked] = useState(false);
  const [finalChecked, setFinalChecked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setWorkDoneChecked(false);
    setFinalChecked(false);
    setError(null);
  }, [request?.task.id, request?.role]);

  if (!request) return null;

  const { role, task } = request;
  const isClient = role === 'client';
  const counterpartyName = isClient ? task.workerName : task.clientName;
  const completedSteps = task.checklist.filter((c) => c.done).length;
  const totalSteps = task.checklist.length;
  const allChecksValid = workDoneChecked && finalChecked;

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!allChecksValid) {
      setError('Please tick both confirmation boxes before finalizing this transaction.');
      return;
    }
    setError(null);
    onConfirm(request);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-confirm-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[92vh] overflow-y-auto bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-[26px] shadow-2xl animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#EFEAE4] dark:border-[#282421] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#FEF0E7] dark:bg-[#2A1B14] text-[#B43B1A] dark:text-[#FB923C] flex items-center justify-center shrink-0">
              {isClient ? <ShieldCheck className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-mono text-[#B43B1A] dark:text-[#FB923C]">
                {isClient ? 'Final sign-off & escrow release' : 'Worker completion sign-off'}
              </p>
              <h2
                id="tx-confirm-title"
                className="text-base font-bold text-[#14110F] dark:text-white truncate"
              >
                {isClient ? 'Affirm transaction completed?' : 'Affirm your work is complete?'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close confirmation dialog"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#61564E] dark:text-[#A99E95] hover:bg-[#F3EFF1] dark:hover:bg-[#24201E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="p-6 space-y-4">
          {/* Summary */}
          <div className="rounded-2xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E8E2DC] dark:border-[#2B2825] p-4 space-y-2 text-xs">
            <p className="text-sm font-bold text-[#14110F] dark:text-white">{task.title}</p>
            <div className="flex justify-between gap-2 text-[#61564E] dark:text-[#A99E95]">
              <span>{isClient ? 'Worker' : 'Client'}</span>
              <span className="font-semibold text-[#14110F] dark:text-white">{counterpartyName}</span>
            </div>
            <div className="flex justify-between gap-2 text-[#61564E] dark:text-[#A99E95]">
              <span>Checklist progress</span>
              <span className="font-mono font-semibold text-[#14110F] dark:text-white tabular-nums">
                {completedSteps} / {totalSteps} steps done
              </span>
            </div>
            <div className="flex justify-between gap-2 text-[#61564E] dark:text-[#A99E95]">
              <span>Payment method</span>
              <span className="font-semibold text-[#14110F] dark:text-white">
                {getPaymentMethodLabel(task.paymentMethod)}
              </span>
            </div>
            <div className="pt-2 mt-1 border-t border-[#E5DDD5] dark:border-[#2B2825] space-y-1">
              <div className="flex justify-between gap-2">
                <span className="text-[#61564E] dark:text-[#A99E95]">Agreed total</span>
                <span className="font-mono font-bold text-[#14110F] dark:text-white tabular-nums">
                  {formatCurrency(task.grossAmount)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#61564E] dark:text-[#A99E95]">
                  Worker receives ({100 - PLATFORM_COMMISSION_PERCENT}%)
                </span>
                <span className="font-mono font-semibold text-[#B43B1A] dark:text-[#FB923C] tabular-nums">
                  {formatCurrency(task.netAmount)}
                </span>
              </div>
            </div>
          </div>

          <SafetyWarningBanner variant="confirm" />

          {/* Required Affirmation Checkboxes */}
          <div className="space-y-2.5">
            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-[#E8E2DC] dark:border-[#2B2825] bg-[#FAF8F6] dark:bg-[#1E1A18] cursor-pointer text-xs text-[#14110F] dark:text-[#F0EAE4]">
              <input
                type="checkbox"
                checked={workDoneChecked}
                onChange={(e) => {
                  setWorkDoneChecked(e.target.checked);
                  setError(null);
                }}
                className="mt-0.5 w-4 h-4 accent-[#B43B1A] shrink-0"
              />
              <span>
                {isClient
                  ? `I have inspected "${task.title}" and confirm ${counterpartyName} completed the agreed work.`
                  : `I affirm that I finished the agreed work for "${task.title}" with ${counterpartyName}.`}
              </span>
            </label>

            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-[#E8E2DC] dark:border-[#2B2825] bg-[#FAF8F6] dark:bg-[#1E1A18] cursor-pointer text-xs text-[#14110F] dark:text-[#F0EAE4]">
              <input
                type="checkbox"
                checked={finalChecked}
                onChange={(e) => {
                  setFinalChecked(e.target.checked);
                  setError(null);
                }}
                className="mt-0.5 w-4 h-4 accent-[#B43B1A] shrink-0"
              />
              <span>
                {isClient
                  ? `I authorize releasing ${formatCurrency(task.netAmount)} from escrow now. I understand this confirmation cannot be reversed.`
                  : `Notify ${counterpartyName} to affirm completion so escrow can release ${formatCurrency(task.netAmount)}.`}
              </span>
            </label>
          </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-[#FDF2F4] dark:bg-[#331820] border border-[#F0C8D2] dark:border-[#602C3B] text-xs text-[#9E2442] dark:text-[#F6A6B8]">
              {error}
            </div>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-4 rounded-xl border border-[#E5DDD5] dark:border-[#2B2825] text-xs sm:text-sm font-medium text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white cursor-pointer"
            >
              Not yet
            </button>
            <button
              type="submit"
              disabled={!allChecksValid}
              className="flex-1 h-11 rounded-xl bg-[#B43B1A] hover:bg-[#993014] dark:bg-[#F97316] dark:hover:bg-[#EA580C] text-white text-xs sm:text-sm font-semibold disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              {isClient ? 'Yes, complete & release funds' : 'Yes, confirm work finished'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
