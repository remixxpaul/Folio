import {
  ArrowLeft,
  ArrowUpRight,
  Banknote,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  ShieldCheck,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  convertFromUsd,
  convertToUsd,
  getCurrencyOption,
  ugxToUsd,
} from '../services/currency';
import { exportPayoutsCsv, type SummaryExportPayload } from '../services/exportSummary';
import {
  formatCurrency,
  PAYMENT_METHODS,
  type PaymentMethod,
  type PayoutRecord,
  type UserAccountMeta,
  type WorkerEarningsEntry,
} from '../types';
import {
  formatCardNumberInput,
  formatExpiryInput,
  UGANDA_BANKS,
  validatePayoutDetails,
  type PayoutFormData,
  type UgandaMobileNetwork,
} from '../utils/payoutValidation';
import { ExportSummaryPanel } from './ExportSummaryPanel';
import { RevenueCatBillingCard } from './RevenueCatBillingCard';
import { SafetyWarningBanner } from './SafetyWarningBanner';

const MIN_PAYOUT_USD = Math.round(ugxToUsd(10000) * 100) / 100;

interface PayoutsViewProps {
  userId?: string;
  userName: string;
  earnings: WorkerEarningsEntry[];
  payouts: PayoutRecord[];
  accountMeta: UserAccountMeta;
  exportPayload: SummaryExportPayload;
  idVerified?: boolean;
  onOpenVerification?: () => void;
  onOpenReportFraud?: () => void;
  onRequestPayout: (payload: {
    amount: number;
    method: PaymentMethod;
    destinationHint: string;
    note?: string;
  }) => void;
  onSettlePayout?: (payoutId: string) => void;
  onUpdatePayoutMethod: (method: string, last4: string) => void;
  onExported?: (label: string) => void;
  onOpenFinance?: () => void;
  onBack?: () => void;
}

function methodIcon(id: PaymentMethod) {
  switch (id) {
    case 'mobile_money':
      return Smartphone;
    case 'bank_card':
      return CreditCard;
    case 'bank_transfer':
      return Building2;
    case 'digital_wallet':
      return Wallet;
    case 'cash_escrow':
    default:
      return Banknote;
  }
}

function inferMethodId(label: string): PaymentMethod {
  const lower = label.toLowerCase();
  if (lower.includes('mobile') || lower.includes('momo') || lower.includes('pesa')) return 'mobile_money';
  if (lower.includes('card')) return 'bank_card';
  if (lower.includes('wallet') || lower.includes('paypal')) return 'digital_wallet';
  if (lower.includes('cash')) return 'cash_escrow';
  return 'bank_transfer';
}

export function PayoutsView({
  userId = 'guest',
  userName,
  earnings,
  payouts,
  accountMeta,
  exportPayload,
  idVerified = false,
  onOpenVerification,
  onOpenReportFraud,
  onRequestPayout,
  onSettlePayout,
  onUpdatePayoutMethod,
  onExported,
  onOpenFinance,
  onBack,
}: PayoutsViewProps) {
  const activeCurrency = getCurrencyOption();
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>(() =>
    inferMethodId(accountMeta.payoutMethod)
  );
  const [holderName, setHolderName] = useState(userName || '');
  const [mobileNetwork, setMobileNetwork] = useState<UgandaMobileNetwork>('mtn');
  const [mobileNumber, setMobileNumber] = useState('');
  const [mobileNumberConfirm, setMobileNumberConfirm] = useState('');
  const [bankName, setBankName] = useState<string>(UGANDA_BANKS[0]);
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankAccountConfirm, setBankAccountConfirm] = useState('');
  const [bankBranchOrSwift, setBankBranchOrSwift] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [walletEmailOrId, setWalletEmailOrId] = useState('');
  const [cashPhone, setCashPhone] = useState('');
  const [cashLocation, setCashLocation] = useState('');
  const [detailsConfirmed, setDetailsConfirmed] = useState(false);

  const [amountDraft, setAmountDraft] = useState('');
  const [noteDraft, setNoteDraft] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'processing'>('all');
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const balances = useMemo(() => {
    const releasedNet = earnings
      .filter((e) => e.status === 'paid')
      .reduce((sum, e) => sum + e.netAmount, 0);
    const heldEscrow = earnings
      .filter((e) => e.status !== 'paid')
      .reduce((sum, e) => sum + e.netAmount, 0);
    const withdrawnTotal = payouts
      .filter((p) => p.status !== 'failed')
      .reduce((sum, p) => sum + p.amount, 0);
    const processingTotal = payouts
      .filter((p) => p.status === 'processing')
      .reduce((sum, p) => sum + p.amount, 0);
    const available = Math.max(0, Math.round((releasedNet - withdrawnTotal) * 100) / 100);
    return {
      releasedNet,
      heldEscrow,
      withdrawnTotal,
      processingTotal,
      available,
    };
  }, [earnings, payouts]);

  const filteredPayouts = useMemo(() => {
    if (statusFilter === 'all') return payouts;
    return payouts.filter((p) => p.status === statusFilter);
  }, [payouts, statusFilter]);

  const activeMethodMeta =
    PAYMENT_METHODS.find((m) => m.id === selectedMethod) || PAYMENT_METHODS[0];

  const applyQuickAmount = (fraction: number) => {
    const valUsd = balances.available * fraction;
    const valLocal =
      activeCurrency.decimals === 0
        ? Math.floor(convertFromUsd(valUsd))
        : Math.floor(convertFromUsd(valUsd) * 100) / 100;
    setAmountDraft(valLocal > 0 ? String(valLocal) : '');
  };

  const parsedLocal = Number(amountDraft);
  const safeLocal = Number.isFinite(parsedLocal) ? parsedLocal : 0;
  const parsedUsd = Math.round(convertToUsd(safeLocal) * 100) / 100;

  const formData: PayoutFormData = {
    method: selectedMethod,
    holderName,
    mobileNetwork,
    mobileNumber,
    mobileNumberConfirm,
    bankName,
    bankAccountNumber,
    bankAccountConfirm,
    bankBranchOrSwift,
    cardNumber,
    cardExpiry,
    cardCvv,
    walletEmailOrId,
    cashPhone,
    cashLocation,
    detailsConfirmed,
  };

  const validation = useMemo(
    () =>
      validatePayoutDetails(formData, {
        amountLocal: safeLocal,
        amountInternal: parsedUsd,
        minInternal: MIN_PAYOUT_USD,
        maxInternal: balances.available,
        zeroDecimals: activeCurrency.decimals === 0,
        currencyCode: activeCurrency.code,
        requireConfirmation: true,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      selectedMethod,
      holderName,
      mobileNetwork,
      mobileNumber,
      mobileNumberConfirm,
      bankName,
      bankAccountNumber,
      bankAccountConfirm,
      bankBranchOrSwift,
      cardNumber,
      cardExpiry,
      cardCvv,
      walletEmailOrId,
      cashPhone,
      cashLocation,
      detailsConfirmed,
      safeLocal,
      parsedUsd,
      balances.available,
      activeCurrency.code,
      activeCurrency.decimals,
    ]
  );

  const canSubmit = idVerified && balances.available >= MIN_PAYOUT_USD && validation.valid;

  const handleWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAttemptedSubmit(true);
    setSuccessMsg(null);
    if (!idVerified || !validation.valid) return;

    const finalAmount = Math.min(parsedUsd, balances.available);
    onRequestPayout({
      amount: finalAmount,
      method: selectedMethod,
      destinationHint: validation.safeDestinationHint,
      note: noteDraft.trim() || undefined,
    });
    onUpdatePayoutMethod(
      validation.providerLabel || activeMethodMeta.label,
      validation.safeDestinationHint
    );
    setSuccessMsg(
      `Withdrawal of ${formatCurrency(finalAmount)} queued for ${validation.providerLabel || activeMethodMeta.label} (${validation.safeDestinationHint}).`
    );
    setAmountDraft('');
    setNoteDraft('');
    setCardNumber('');
    setCardExpiry('');
    setCardCvv('');
    setDetailsConfirmed(false);
    setAttemptedSubmit(false);
  };

  const fieldError = (key: keyof PayoutFormData | 'amount') =>
    attemptedSubmit ? validation.fieldErrors[key] : undefined;

  return (
    <div className="space-y-6">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#B43B1A] dark:text-[#FB923C] mb-1">
            Worker payouts &amp; withdrawals
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#14110F] dark:text-white">
            Payout center
          </h2>
          <p className="text-sm text-[#61564E] dark:text-[#A99E95] mt-0.5">
            Withdraw your released net earnings securely. All required account details are strictly verified before processing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenFinance && (
            <button
              type="button"
              onClick={onOpenFinance}
              className="h-10 px-4 rounded-xl bg-white dark:bg-[#171514] border border-[#E5DDD5] dark:border-[#2B2825] text-xs sm:text-sm font-semibold text-[#14110F] dark:text-white hover:border-[#B43B1A]/60 cursor-pointer"
            >
              Earnings &amp; charts
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              exportPayoutsCsv(userName, payouts);
              onExported?.('Payout history CSV downloaded');
            }}
            className="h-10 px-4 rounded-xl bg-[#14110F] dark:bg-[#F97316] hover:bg-[#B43B1A] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export payouts</span>
          </button>
        </div>
      </div>

      {/* Balance KPI Row — Overflow-proof sizing */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="ambient-moss-card border border-[#EED9CB] dark:border-[#3D2B22] rounded-2xl p-4 sm:p-5 min-w-0">
          <div className="flex items-center justify-between gap-2 text-xs text-[#61564E] dark:text-[#C5B3A6] mb-1.5">
            <span className="truncate">Available to withdraw</span>
            <Wallet className="w-4 h-4 text-[#B43B1A] dark:text-[#FB923C] shrink-0" />
          </div>
          <p className="text-base sm:text-lg xl:text-xl font-bold text-[#14110F] dark:text-white tabular-nums leading-tight break-words">
            {formatCurrency(balances.available)}
          </p>
          <p className="text-[11px] text-[#B43B1A] dark:text-[#FB923C] mt-1">
            Ready for verified payout
          </p>
        </div>

        <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-4 sm:p-5 min-w-0">
          <div className="flex items-center justify-between gap-2 text-xs text-[#6B5F57] dark:text-[#A0948B] mb-1.5">
            <span className="truncate">Total withdrawn</span>
            <ArrowUpRight className="w-4 h-4 text-[#B43B1A] dark:text-[#FB923C] shrink-0" />
          </div>
          <p className="text-base sm:text-lg xl:text-xl font-bold text-[#14110F] dark:text-white tabular-nums leading-tight break-words">
            {formatCurrency(balances.withdrawnTotal)}
          </p>
          <p className="text-[11px] text-[#6B5F57] dark:text-[#A0948B] mt-1">
            {payouts.length} {payouts.length === 1 ? 'withdrawal' : 'withdrawals'}
          </p>
        </div>

        <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-4 sm:p-5 min-w-0">
          <div className="flex items-center justify-between gap-2 text-xs text-[#6B5F57] dark:text-[#A0948B] mb-1.5">
            <span className="truncate">Processing</span>
            <Clock className="w-4 h-4 text-[#D97706] dark:text-[#FBBF24] shrink-0" />
          </div>
          <p className="text-base sm:text-lg xl:text-xl font-bold text-[#B45309] dark:text-[#FBBF24] tabular-nums leading-tight break-words">
            {formatCurrency(balances.processingTotal)}
          </p>
          <p className="text-[11px] text-[#6B5F57] dark:text-[#A0948B] mt-1">
            In transfer queue
          </p>
        </div>

        <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-4 sm:p-5 min-w-0">
          <div className="flex items-center justify-between gap-2 text-xs text-[#6B5F57] dark:text-[#A0948B] mb-1.5">
            <span className="truncate">Held in escrow</span>
            <ShieldCheck className="w-4 h-4 text-[#6B5F57] dark:text-[#C5B3A6] shrink-0" />
          </div>
          <p className="text-base sm:text-lg xl:text-xl font-bold text-[#14110F] dark:text-white tabular-nums leading-tight break-words">
            {formatCurrency(balances.heldEscrow)}
          </p>
          <p className="text-[11px] text-[#6B5F57] dark:text-[#A0948B] mt-1">
            Unlocks on dual confirm
          </p>
        </div>
      </div>

      {/* Request Withdrawal Form + Payout History */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleWithdrawSubmit}
          noValidate
          className="lg:col-span-5 bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-6 space-y-4"
        >
          <div>
            <h3 className="text-lg font-semibold text-[#14110F] dark:text-white">
              Request payout
            </h3>
            <p className="text-xs text-[#6B5F57] dark:text-[#A0948B] mt-0.5">
              Every required field marked * must match your verified account details.
            </p>
          </div>

          <SafetyWarningBanner variant="payout" onReportFraud={onOpenReportFraud} />

          {!idVerified && (
            <div className="p-4 rounded-2xl bg-[#FFF6EE] dark:bg-[#2A1B14] border border-[#F0D5BC] dark:border-[#5C341E] space-y-2.5">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#B43B1A] dark:text-[#FB923C] shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-[#14110F] dark:text-white">
                    ID verification required for payouts
                  </p>
                  <p className="text-[11px] text-[#61564E] dark:text-[#C5B3A6] leading-relaxed">
                    Upload your Ugandan National ID or Passport so Folio can release withdrawals to your account.
                  </p>
                </div>
              </div>
              {onOpenVerification && (
                <button
                  type="button"
                  onClick={onOpenVerification}
                  className="h-9 px-3.5 rounded-xl bg-[#B43B1A] hover:bg-[#993014] text-white text-xs font-semibold cursor-pointer"
                >
                  Verify your ID
                </button>
              )}
            </div>
          )}

          {attemptedSubmit && !validation.valid && (
            <div className="p-3 rounded-xl bg-[#FDF2F4] dark:bg-[#331820] border border-[#F0C8D2] dark:border-[#602C3B] text-xs text-[#9E2442] dark:text-[#F6A6B8]">
              {validation.firstError}
            </div>
          )}
          {successMsg && (
            <div className="p-3 rounded-xl bg-[#FFF1E8] dark:bg-[#2A1B14] border border-[#F0D5BC] dark:border-[#4A3022] text-xs text-[#B43B1A] dark:text-[#FB923C]">
              {successMsg}
            </div>
          )}

          {/* Amount input + quick fractions */}
          <div className="space-y-2">
            <label
              htmlFor="payout-amount-input"
              className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE]"
            >
              Withdrawal amount ({activeCurrency.code}) *
            </label>
            <input
              id="payout-amount-input"
              type="number"
              required
              min={0}
              max={Math.ceil(convertFromUsd(Math.max(balances.available, 0)))}
              step={activeCurrency.decimals === 0 ? '500' : '0.01'}
              value={amountDraft}
              onChange={(e) => setAmountDraft(e.target.value)}
              placeholder={activeCurrency.decimals === 0 ? '20000' : '0.00'}
              className="w-full h-11 px-4 text-base font-mono font-bold tabular-nums bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#B43B1A]"
            />
            {fieldError('amount') && (
              <p className="text-[11px] text-[#B42318] dark:text-[#FCA5A5]">{fieldError('amount')}</p>
            )}
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: '25%', frac: 0.25 },
                { label: '50%', frac: 0.5 },
                { label: '75%', frac: 0.75 },
                { label: 'Max', frac: 1 },
              ].map((q) => (
                <button
                  key={q.label}
                  type="button"
                  disabled={balances.available < MIN_PAYOUT_USD}
                  onClick={() => applyQuickAmount(q.frac)}
                  className="h-8 rounded-lg bg-[#F4EFEA] dark:bg-[#24201E] hover:bg-[#EAE1D8] dark:hover:bg-[#312A26] text-xs font-semibold text-[#14110F] dark:text-white disabled:opacity-40 cursor-pointer"
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          {/* Registered Account Holder Name (Required) */}
          <div>
            <label
              htmlFor="payout-holder-input"
              className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1"
            >
              Registered full name *
            </label>
            <input
              id="payout-holder-input"
              type="text"
              required
              value={holderName}
              onChange={(e) => setHolderName(e.target.value)}
              placeholder="e.g. Namugga Grace"
              className="w-full h-10 px-3.5 text-sm bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#B43B1A]"
            />
            {fieldError('holderName') && (
              <p className="text-[11px] text-[#B42318] dark:text-[#FCA5A5] mt-1">
                {fieldError('holderName')}
              </p>
            )}
          </div>

          {/* Destination selector */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#61564E] dark:text-[#A99E95]">
              Payout method *
            </p>
            <div className="grid grid-cols-1 gap-1.5">
              {PAYMENT_METHODS.map((pm) => {
                const Icon = methodIcon(pm.id);
                const active = selectedMethod === pm.id;
                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => {
                      setSelectedMethod(pm.id);
                      setDetailsConfirmed(false);
                    }}
                    className={`px-3.5 py-2.5 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                      active
                        ? 'border-[#B43B1A] dark:border-[#F97316] bg-[#FFF1E8] dark:bg-[#2A1B14]'
                        : 'border-[#E8E2DC] dark:border-[#2B2825] bg-[#F6F5F2] dark:bg-[#0E0E0F] hover:border-[#B43B1A]/50'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-[#B43B1A] dark:text-[#FB923C]' : 'text-[#6B5F57] dark:text-[#A0948B]'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[#14110F] dark:text-white">
                        {pm.label}
                      </p>
                      <p className="text-[10px] text-[#6B5F57] dark:text-[#A0948B]">
                        {pm.shortDesc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Method-Specific Strict Required Fields */}
          <div className="space-y-3 pt-1">
            {selectedMethod === 'mobile_money' && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'mtn', label: 'MTN MoMo (077/078/076)' },
                      { id: 'airtel', label: 'Airtel (070/074/075)' },
                    ] as const
                  ).map((net) => (
                    <button
                      key={net.id}
                      type="button"
                      onClick={() => setMobileNetwork(net.id)}
                      className={`h-9 px-2 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                        mobileNetwork === net.id
                          ? 'border-[#B43B1A] bg-[#FEF0E7] dark:bg-[#2A1B14] text-[#B43B1A] dark:text-[#FB923C]'
                          : 'border-[#E5DDD5] dark:border-[#2B2825] text-[#61564E] dark:text-[#A99E95]'
                      }`}
                    >
                      {net.label}
                    </button>
                  ))}
                </div>
                <div>
                  <label htmlFor="momo-num" className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1">
                    Mobile Money number *
                  </label>
                  <input
                    id="momo-num"
                    type="tel"
                    required
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder={mobileNetwork === 'mtn' ? '+256 772 123 456' : '+256 702 123 456'}
                    className="w-full h-10 px-3.5 text-sm font-mono bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#B43B1A]"
                  />
                  {fieldError('mobileNumber') && (
                    <p className="text-[11px] text-[#B42318] dark:text-[#FCA5A5] mt-1">
                      {fieldError('mobileNumber')}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="momo-confirm" className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1">
                    Confirm Mobile Money number *
                  </label>
                  <input
                    id="momo-confirm"
                    type="tel"
                    required
                    value={mobileNumberConfirm}
                    onChange={(e) => setMobileNumberConfirm(e.target.value)}
                    placeholder="Re-enter phone number"
                    className="w-full h-10 px-3.5 text-sm font-mono bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#B43B1A]"
                  />
                  {fieldError('mobileNumberConfirm') && (
                    <p className="text-[11px] text-[#B42318] dark:text-[#FCA5A5] mt-1">
                      {fieldError('mobileNumberConfirm')}
                    </p>
                  )}
                </div>
              </>
            )}

            {selectedMethod === 'bank_transfer' && (
              <>
                <div>
                  <label htmlFor="bank-select" className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1">
                    Bank name *
                  </label>
                  <select
                    id="bank-select"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                  >
                    {UGANDA_BANKS.map((bank) => (
                      <option key={bank} value={bank}>
                        {bank}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="bank-acct" className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1">
                    Account number (8–16 digits) *
                  </label>
                  <input
                    id="bank-acct"
                    type="text"
                    inputMode="numeric"
                    required
                    value={bankAccountNumber}
                    onChange={(e) => setBankAccountNumber(e.target.value.replace(/[^\d]/g, '').slice(0, 16))}
                    placeholder="9030012345678"
                    className="w-full h-10 px-3.5 text-sm font-mono bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                  />
                  {fieldError('bankAccountNumber') && (
                    <p className="text-[11px] text-[#B42318] dark:text-[#FCA5A5] mt-1">
                      {fieldError('bankAccountNumber')}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="bank-acct-confirm" className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1">
                    Confirm account number *
                  </label>
                  <input
                    id="bank-acct-confirm"
                    type="text"
                    inputMode="numeric"
                    required
                    value={bankAccountConfirm}
                    onChange={(e) => setBankAccountConfirm(e.target.value.replace(/[^\d]/g, '').slice(0, 16))}
                    placeholder="Re-enter account number"
                    className="w-full h-10 px-3.5 text-sm font-mono bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                  />
                  {fieldError('bankAccountConfirm') && (
                    <p className="text-[11px] text-[#B42318] dark:text-[#FCA5A5] mt-1">
                      {fieldError('bankAccountConfirm')}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="bank-branch" className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1">
                    Branch name or SWIFT code (optional)
                  </label>
                  <input
                    id="bank-branch"
                    type="text"
                    value={bankBranchOrSwift}
                    onChange={(e) => setBankBranchOrSwift(e.target.value)}
                    placeholder="e.g. Ntinda Branch or SBICUGKX"
                    className="w-full h-10 px-3.5 text-sm bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                  />
                </div>
              </>
            )}

            {selectedMethod === 'bank_card' && (
              <>
                <div>
                  <label htmlFor="card-num" className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1">
                    Card number (Visa / Mastercard) *
                  </label>
                  <input
                    id="card-num"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    required
                    value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardNumberInput(e.target.value))}
                    placeholder="4532 0151 1283 0366"
                    className="w-full h-10 px-3.5 text-sm font-mono bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                  />
                  {fieldError('cardNumber') && (
                    <p className="text-[11px] text-[#B42318] dark:text-[#FCA5A5] mt-1">
                      {fieldError('cardNumber')}
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="card-exp" className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1">
                      Expiry (MM/YY) *
                    </label>
                    <input
                      id="card-exp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      required
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(formatExpiryInput(e.target.value))}
                      placeholder="09/28"
                      className="w-full h-10 px-3.5 text-sm font-mono bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="card-cvv" className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1">
                      CVV (3–4 digits) *
                    </label>
                    <input
                      id="card-cvv"
                      type="password"
                      inputMode="numeric"
                      autoComplete="off"
                      required
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="•••"
                      className="w-full h-10 px-3.5 text-sm font-mono bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                    />
                  </div>
                </div>
                <p className="text-[10px] text-[#6B5F57] dark:text-[#A0948B]">
                  Card numbers and CVV codes are validated in memory and never stored — only the masked last 4 digits appear in payout history.
                </p>
              </>
            )}

            {selectedMethod === 'digital_wallet' && (
              <div>
                <label htmlFor="wallet-id" className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1">
                  Wallet email or @handle *
                </label>
                <input
                  id="wallet-id"
                  type="text"
                  required
                  value={walletEmailOrId}
                  onChange={(e) => setWalletEmailOrId(e.target.value)}
                  placeholder="name@example.com or @handle"
                  className="w-full h-10 px-3.5 text-sm bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                />
                {fieldError('walletEmailOrId') && (
                  <p className="text-[11px] text-[#B42318] dark:text-[#FCA5A5] mt-1">
                    {fieldError('walletEmailOrId')}
                  </p>
                )}
              </div>
            )}

            {selectedMethod === 'cash_escrow' && (
              <>
                <div>
                  <label htmlFor="cash-phone" className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1">
                    Uganda contact phone *
                  </label>
                  <input
                    id="cash-phone"
                    type="tel"
                    required
                    value={cashPhone}
                    onChange={(e) => setCashPhone(e.target.value)}
                    placeholder="+256 772 123 456"
                    className="w-full h-10 px-3.5 text-sm font-mono bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="cash-loc" className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1">
                    Pickup / meeting area *
                  </label>
                  <input
                    id="cash-loc"
                    type="text"
                    required
                    value={cashLocation}
                    onChange={(e) => setCashLocation(e.target.value)}
                    placeholder="e.g. Ntinda Trading Center"
                    className="w-full h-10 px-3.5 text-sm bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                  />
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="payout-note-input"
                className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1"
              >
                Reference note (optional)
              </label>
              <input
                id="payout-note-input"
                type="text"
                maxLength={100}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="e.g. Weekly earnings transfer"
                className="w-full h-10 px-3.5 text-sm bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#B43B1A]"
              />
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-[#E8E2DC] dark:border-[#2B2825] bg-[#FAF8F6] dark:bg-[#1E1A18] cursor-pointer text-[11px] text-[#14110F] dark:text-[#E8E0D8] leading-relaxed">
              <input
                type="checkbox"
                checked={detailsConfirmed}
                onChange={(e) => setDetailsConfirmed(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#B43B1A] shrink-0"
              />
              <span>
                I have checked every detail above and confirm this payout belongs to my verified account.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={!canSubmit}
            className="w-full h-12 rounded-xl bg-[#B43B1A] hover:bg-[#993014] dark:bg-[#F97316] dark:hover:bg-[#EA580C] text-white text-sm font-semibold disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            {!idVerified
              ? 'Verify ID to withdraw'
              : balances.available < MIN_PAYOUT_USD
                ? `Minimum ${formatCurrency(MIN_PAYOUT_USD)} required`
                : !validation.valid
                  ? 'Complete required payout details'
                  : `Withdraw ${formatCurrency(parsedUsd)}`}
          </button>
        </form>

        {/* Payout History Ledger */}
        <div className="lg:col-span-7 bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-[#EFEAE4] dark:border-[#282421] flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-[#14110F] dark:text-white">
              Payout history ({filteredPayouts.length})
            </h3>
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EFEAE4] dark:bg-[#0E0E0F]">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'completed', label: 'Completed' },
                  { id: 'processing', label: 'Processing' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1 text-xs font-medium rounded-lg cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-white dark:bg-[#2B2523] text-[#14110F] dark:text-white shadow-xs'
                      : 'text-[#61564E] dark:text-[#A99E95]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredPayouts.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#61564E] dark:text-[#A99E95]">
              No payout withdrawals match this filter yet.
            </div>
          ) : (
            <div className="divide-y divide-[#EFEAE4] dark:divide-[#282421]">
              {filteredPayouts.map((p) => {
                const Icon = methodIcon(p.method);
                return (
                  <div
                    key={p.id}
                    className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-xl bg-[#FFF1E8] dark:bg-[#2A1B14] text-[#B43B1A] dark:text-[#FB923C] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#14110F] dark:text-white break-words">
                          {p.methodLabel}{' '}
                          <span className="text-xs font-normal text-[#6B5F57] dark:text-[#A0948B] tabular-nums">
                            ({p.destinationHint})
                          </span>
                        </p>
                        <p className="text-xs text-[#6B5F57] dark:text-[#A0948B] mt-0.5 break-words">
                          <span className="tabular-nums">{p.reference}</span> ·{' '}
                          {new Date(p.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                          {p.note ? ` · ${p.note}` : ''}
                          {p.isDemo ? ' · Sample' : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      {p.status === 'processing' && onSettlePayout && (
                        <button
                          type="button"
                          onClick={() => onSettlePayout(p.id)}
                          className="px-2.5 py-1 rounded-lg border border-[#EED9CB] dark:border-[#4A3226] text-[11px] font-semibold text-[#B43B1A] dark:text-[#FB923C] hover:bg-[#FFF1E8] dark:hover:bg-[#2A1B14] cursor-pointer"
                        >
                          Mark settled
                        </button>
                      )}
                      <div className="text-right">
                        <p className="text-[15px] sm:text-base font-bold text-[#14110F] dark:text-white tabular-nums whitespace-nowrap">
                          {formatCurrency(p.amount)}
                        </p>
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                            p.status === 'completed'
                              ? 'text-[#15803D] dark:text-[#4ADE80]'
                              : p.status === 'processing'
                                ? 'text-[#B45309] dark:text-[#FBBF24]'
                                : 'text-[#9E2442] dark:text-[#F6A6B8]'
                          }`}
                        >
                          {p.status === 'completed' ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          {p.status === 'completed'
                            ? 'Completed'
                            : p.status === 'processing'
                              ? 'Processing'
                              : 'Failed'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* RevenueCat Web Billing Plans & Entitlements */}
      <RevenueCatBillingCard userId={userId} />

      {/* Export Summary Panel */}
      <ExportSummaryPanel payload={exportPayload} onExported={onExported} />
    </div>
  );
}
