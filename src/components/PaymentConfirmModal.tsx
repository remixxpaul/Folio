import {
  Banknote,
  Building2,
  Check,
  CreditCard,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { convertFromUsd, convertToUsd, getCurrencyOption } from '../services/currency';
import {
  calculateCommission,
  formatCurrency,
  PAYMENT_METHODS,
  PLATFORM_COMMISSION_PERCENT,
  type PaymentMethod,
} from '../types';
import {
  formatCardNumberInput,
  formatExpiryInput,
  UGANDA_BANKS,
  validatePayoutDetails,
  type PayoutFormData,
  type UgandaMobileNetwork,
} from '../utils/payoutValidation';
import { SafetyWarningBanner } from './SafetyWarningBanner';

export interface PaymentDraft {
  mode: 'new_booking' | 'existing_task';
  taskId?: string;
  workerId: string;
  workerName: string;
  title: string;
  grossAmount: number;
  category: string;
  neighborhood: string;
  serviceNote?: string;
}

interface PaymentConfirmModalProps {
  draft: PaymentDraft | null;
  onClose: () => void;
  onConfirm: (payload: {
    draft: PaymentDraft;
    method: PaymentMethod;
    accountHint: string;
    amount: number;
  }) => void;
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

export function PaymentConfirmModal({
  draft,
  onClose,
  onConfirm,
}: PaymentConfirmModalProps) {
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('mobile_money');
  const [holderName, setHolderName] = useState('');
  const [mobileNetwork, setMobileNetwork] = useState<UgandaMobileNetwork>('mtn');
  const [mobileNumber, setMobileNumber] = useState('');
  const [mobileNumberConfirm, setMobileNumberConfirm] = useState('');
  const [bankName, setBankName] = useState<string>(UGANDA_BANKS[0]);
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankAccountConfirm, setBankAccountConfirm] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [walletEmailOrId, setWalletEmailOrId] = useState('');
  const [cashPhone, setCashPhone] = useState('');
  const [cashLocation, setCashLocation] = useState('');
  const [detailsConfirmed, setDetailsConfirmed] = useState(false);
  const [amountDraft, setAmountDraft] = useState('');
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

  const activeCurrency = getCurrencyOption();

  useEffect(() => {
    if (!draft) return;
    setSelectedMethod('mobile_money');
    setHolderName('');
    setMobileNetwork('mtn');
    setMobileNumber('');
    setMobileNumberConfirm('');
    setBankAccountNumber('');
    setBankAccountConfirm('');
    setCardNumber('');
    setCardExpiry('');
    setCardCvv('');
    setWalletEmailOrId('');
    setCashPhone('');
    setCashLocation(draft.neighborhood || '');
    setDetailsConfirmed(false);
    setAmountDraft(String(Math.max(1, Math.round(convertFromUsd(draft.grossAmount)))));
    setAttemptedSubmit(false);
  }, [draft]);

  const numericLocal = Number(amountDraft);
  const safeLocal = Number.isFinite(numericLocal) ? numericLocal : 0;
  const numericAmount = Math.max(0, convertToUsd(safeLocal));
  const split = calculateCommission(numericAmount);

  const formData: PayoutFormData = {
    method: selectedMethod,
    holderName,
    mobileNetwork,
    mobileNumber,
    mobileNumberConfirm,
    bankName,
    bankAccountNumber,
    bankAccountConfirm,
    bankBranchOrSwift: '',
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
        amountInternal: numericAmount,
        minInternal: 2,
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
      cardNumber,
      cardExpiry,
      cardCvv,
      walletEmailOrId,
      cashPhone,
      cashLocation,
      detailsConfirmed,
      safeLocal,
      numericAmount,
      activeCurrency.code,
      activeCurrency.decimals,
    ]
  );

  if (!draft) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAttemptedSubmit(true);
    if (!validation.valid) return;
    onConfirm({
      draft,
      method: selectedMethod,
      accountHint: validation.safeDestinationHint,
      amount: split.gross,
    });
  };

  const fieldError = (k: keyof PayoutFormData | 'amount') =>
    attemptedSubmit ? validation.fieldErrors[k] : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-[26px] shadow-2xl animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#EFEAE4] dark:border-[#282421] flex items-center justify-between gap-3 sticky top-0 bg-white dark:bg-[#171514] z-10">
          <div>
            <p className="text-[11px] font-mono text-[#B43B1A]">Booking payment confirmation</p>
            <h2
              id="payment-modal-title"
              className="text-lg font-bold text-[#14110F] dark:text-white"
            >
              Confirm payment before work starts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment modal"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#61564E] dark:text-[#A99E95] hover:bg-[#F3EFF1] dark:hover:bg-[#24201E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          {/* Booking summary */}
          <div className="ambient-plum-card border border-[#EED9CB] dark:border-[#3D2B22] rounded-2xl p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-[#647269] dark:text-[#C5B3A6]">Booking with</p>
                <p className="text-base font-bold text-[#14110F] dark:text-white truncate">
                  {draft.workerName}
                </p>
                <p className="text-xs text-[#61564E] dark:text-[#C5B3A6] truncate mt-0.5">
                  {draft.title} · {draft.neighborhood}
                </p>
              </div>
              <div className="text-right shrink-0 min-w-0">
                <p className="text-[11px] text-[#6B5F57] dark:text-[#A99E95]">Total amount</p>
                <p className="text-lg sm:text-xl font-bold text-[#14110F] dark:text-white tabular-nums leading-tight break-words">
                  {formatCurrency(numericAmount)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#E5DDD5] dark:border-white/10 text-xs">
              <label className="flex items-center gap-2 text-[#61564E] dark:text-[#C5B3A6]">
                <span>Amount ({activeCurrency.code}) *</span>
                <input
                  type="number"
                  min={1}
                  step={activeCurrency.decimals === 0 ? '500' : '0.01'}
                  value={amountDraft}
                  onChange={(e) => setAmountDraft(e.target.value)}
                  className="w-28 h-8 px-2.5 rounded-lg bg-white dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] text-sm text-[#14110F] dark:text-white tabular-nums"
                />
              </label>
              <span className="text-[11px] text-[#6B5F57] dark:text-[#A99E95] tabular-nums">
                Worker receives {formatCurrency(split.net)}
              </span>
            </div>
          </div>

          <SafetyWarningBanner variant="payment" />

          {attemptedSubmit && !validation.valid && (
            <div className="p-3 rounded-xl bg-[#FDF2F4] dark:bg-[#331820] border border-[#F0C8D2] dark:border-[#602C3B] text-xs text-[#9E2442] dark:text-[#F6A6B8]">
              {validation.firstError}
            </div>
          )}

          {/* Account holder name */}
          <div>
            <label
              htmlFor="pay-holder"
              className="block text-xs font-medium text-[#61564E] dark:text-[#ABB7AE] mb-1"
            >
              Payer full registered name *
            </label>
            <input
              id="pay-holder"
              type="text"
              required
              value={holderName}
              onChange={(e) => setHolderName(e.target.value)}
              placeholder="e.g. Kato Emmanuel"
              className="w-full h-10 px-3.5 text-sm bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
            />
            {fieldError('holderName') && (
              <p className="text-[11px] text-[#B42318] dark:text-[#FCA5A5] mt-1">
                {fieldError('holderName')}
              </p>
            )}
          </div>

          {/* Payment Method Selector */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#14110F] dark:text-white">
              Choose payment method *
            </p>
            <div className="grid grid-cols-1 gap-1.5">
              {PAYMENT_METHODS.map((method) => {
                const Icon = methodIcon(method.id);
                const active = selectedMethod === method.id;
                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => {
                      setSelectedMethod(method.id);
                      setDetailsConfirmed(false);
                    }}
                    className={`w-full p-3 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                      active
                        ? 'border-[#B43B1A] bg-[#FFF1E8] dark:bg-[#2A1B14]'
                        : 'border-[#E8E2DC] dark:border-[#2B2825] bg-white dark:bg-[#0E0E0F] hover:border-[#B43B1A]/50'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-[#B43B1A] text-white'
                          : 'bg-[#F3EFF1] dark:bg-[#1E181C] text-[#61564E] dark:text-[#A99E95]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[#14110F] dark:text-white">
                        {method.label}
                      </p>
                      <p className="text-[11px] text-[#6B5F57] dark:text-[#A0948B]">
                        {method.shortDesc}
                      </p>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center border shrink-0 ${
                        active
                          ? 'bg-[#B43B1A] border-[#B43B1A] text-white'
                          : 'border-[#CFC6CB] dark:border-[#493E45]'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Strict Method Fields */}
          <div className="space-y-3">
            {selectedMethod === 'mobile_money' && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'mtn', label: 'MTN MoMo' },
                      { id: 'airtel', label: 'Airtel Money' },
                    ] as const
                  ).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => setMobileNetwork(n.id)}
                      className={`h-9 rounded-xl border text-xs font-semibold cursor-pointer ${
                        mobileNetwork === n.id
                          ? 'border-[#B43B1A] bg-[#FEF0E7] dark:bg-[#2A1B14] text-[#B43B1A] dark:text-[#FB923C]'
                          : 'border-[#E5DDD5] dark:border-[#2B2825] text-[#61564E] dark:text-[#A99E95]'
                      }`}
                    >
                      {n.label}
                    </button>
                  ))}
                </div>
                <input
                  type="tel"
                  required
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder={mobileNetwork === 'mtn' ? '+256 772 123 456' : '+256 702 123 456'}
                  className="w-full h-10 px-3.5 text-sm font-mono bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                />
                <input
                  type="tel"
                  required
                  value={mobileNumberConfirm}
                  onChange={(e) => setMobileNumberConfirm(e.target.value)}
                  placeholder="Confirm Mobile Money number *"
                  className="w-full h-10 px-3.5 text-sm font-mono bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                />
              </>
            )}

            {selectedMethod === 'bank_transfer' && (
              <>
                <select
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                >
                  {UGANDA_BANKS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  inputMode="numeric"
                  value={bankAccountNumber}
                  onChange={(e) => setBankAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 16))}
                  placeholder="Account number (8–16 digits) *"
                  className="w-full h-10 px-3.5 text-sm font-mono bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  value={bankAccountConfirm}
                  onChange={(e) => setBankAccountConfirm(e.target.value.replace(/\D/g, '').slice(0, 16))}
                  placeholder="Confirm account number *"
                  className="w-full h-10 px-3.5 text-sm font-mono bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                />
              </>
            )}

            {selectedMethod === 'bank_card' && (
              <>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(formatCardNumberInput(e.target.value))}
                  placeholder="Card number *"
                  className="w-full h-10 px-3.5 text-sm font-mono bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(formatExpiryInput(e.target.value))}
                    placeholder="MM/YY *"
                    className="w-full h-10 px-3.5 text-sm font-mono bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                  />
                  <input
                    type="password"
                    inputMode="numeric"
                    autoComplete="off"
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="CVV *"
                    className="w-full h-10 px-3.5 text-sm font-mono bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                  />
                </div>
              </>
            )}

            {selectedMethod === 'digital_wallet' && (
              <input
                type="text"
                value={walletEmailOrId}
                onChange={(e) => setWalletEmailOrId(e.target.value)}
                placeholder="Wallet email or @handle *"
                className="w-full h-10 px-3.5 text-sm bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
              />
            )}

            {selectedMethod === 'cash_escrow' && (
              <>
                <input
                  type="tel"
                  value={cashPhone}
                  onChange={(e) => setCashPhone(e.target.value)}
                  placeholder="Uganda phone (+256 772 123 456) *"
                  className="w-full h-10 px-3.5 text-sm font-mono bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                />
                <input
                  type="text"
                  value={cashLocation}
                  onChange={(e) => setCashLocation(e.target.value)}
                  placeholder="Meeting / work location *"
                  className="w-full h-10 px-3.5 text-sm bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white"
                />
              </>
            )}
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-xl border border-[#E8E2DC] dark:border-[#2B2825] bg-[#FAF8F6] dark:bg-[#1E1A18] cursor-pointer text-[11px] text-[#14110F] dark:text-[#E8E0D8] leading-relaxed">
            <input
              type="checkbox"
              checked={detailsConfirmed}
              onChange={(e) => setDetailsConfirmed(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-[#B43B1A] shrink-0"
            />
            <span>
              I confirm these payment details are accurate and understand escrow releases only after both parties affirm completion.
            </span>
          </label>

          {/* Escrow Protection Note */}
          <div className="rounded-xl bg-[#FFF1E8] dark:bg-[#2A1B14] border border-[#F0D5BC] dark:border-[#4A3022] p-3 flex items-start gap-2.5 text-[11px] text-[#8A3418] dark:text-[#FDBA74]">
            <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0" />
            <p className="leading-relaxed">
              Your <strong>{formatCurrency(numericAmount)}</strong> is held until{' '}
              <strong>both you and the worker confirm</strong>. Flat {PLATFORM_COMMISSION_PERCENT}%
              ({formatCurrency(split.commission)}) platform fee applies to worker payout upon release.
            </p>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-5 rounded-xl border border-[#E5DDD5] dark:border-[#2B2825] text-sm font-medium text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!validation.valid}
              className="flex-1 h-11 rounded-xl bg-[#B43B1A] hover:bg-[#993014] text-white text-xs sm:text-sm font-semibold disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {validation.valid
                ? `Pay ${formatCurrency(numericAmount)} & hold in escrow`
                : 'Complete required fields'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
