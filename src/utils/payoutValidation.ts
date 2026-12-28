import { isValidUgandaPhone, validateUgandaPhone } from './phoneValidation';

export type UgandaMobileNetwork = 'mtn' | 'airtel';

export const UGANDA_BANKS = [
  'Stanbic Bank Uganda',
  'Centenary Bank',
  'DFCU Bank',
  'Absa Bank Uganda',
  'Equity Bank Uganda',
  'PostBank Uganda',
  'Bank of Africa Uganda',
  'Diamond Trust Bank',
  'Standard Chartered Uganda',
  'Cairo Bank Uganda',
  'Other licensed bank',
] as const;

export const MTN_PREFIXES = ['76', '77', '78', '79'];
export const AIRTEL_PREFIXES = ['70', '74', '75'];

export interface PayoutFormData {
  method: 'mobile_money' | 'bank_card' | 'bank_transfer' | 'digital_wallet' | 'cash_escrow';
  holderName: string;
  // Mobile money
  mobileNetwork: UgandaMobileNetwork;
  mobileNumber: string;
  mobileNumberConfirm: string;
  // Bank transfer
  bankName: string;
  bankAccountNumber: string;
  bankAccountConfirm: string;
  bankBranchOrSwift: string;
  // Bank card (card number & CVV are validated in-memory and never persisted)
  cardNumber: string;
  cardExpiry: string;
  cardCvv: string;
  // Digital wallet
  walletEmailOrId: string;
  // Cash escrow
  cashPhone: string;
  cashLocation: string;
  // Confirmation
  detailsConfirmed: boolean;
}

export interface PayoutValidationOutput {
  valid: boolean;
  fieldErrors: Partial<Record<keyof PayoutFormData | 'amount', string>>;
  firstError: string | null;
  /** Safe masked destination summary suitable for storing and displaying in history. */
  safeDestinationHint: string;
  /** Optional safe metadata label (e.g., bank name or mobile network). */
  providerLabel: string;
}

const FULL_NAME_RE = /^[A-Za-z][A-Za-z'’\-]{1,}(?:\s+[A-Za-z][A-Za-z'’\-]{1,})+$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SWIFT_RE = /^[A-Z]{6}[A-Z0-9]{2}(?:[A-Z0-9]{3})?$/;
const CARD_EXPIRY_RE = /^(0[1-9]|1[0-2])\/(\d{2})$/;

export function isValidFullName(raw: string): boolean {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  return cleaned.length >= 5 && cleaned.length <= 80 && FULL_NAME_RE.test(cleaned);
}

export function luhnCheck(digitsOnly: string): boolean {
  if (!/^\d{13,19}$/.test(digitsOnly)) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digitsOnly.length - 1; i >= 0; i--) {
    let digit = parseInt(digitsOnly[i], 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function detectUgandaNetwork(rawPhone: string): UgandaMobileNetwork | null {
  const check = validateUgandaPhone(rawPhone, true);
  if (!check.valid) return null;
  const localPrefix = check.e164.slice(4, 6); // e.g. +25677... -> 77
  if (MTN_PREFIXES.includes(localPrefix)) return 'mtn';
  if (AIRTEL_PREFIXES.includes(localPrefix)) return 'airtel';
  return null;
}

export function isCardExpiryValid(mmYy: string): boolean {
  const match = mmYy.trim().match(CARD_EXPIRY_RE);
  if (!match) return false;
  const month = parseInt(match[1], 10);
  const year = 2000 + parseInt(match[2], 10);
  const now = new Date();
  const expEnd = new Date(year, month, 0, 23, 59, 59);
  return expEnd.getTime() >= now.getTime();
}

export function validatePayoutDetails(
  data: PayoutFormData,
  options: {
    amountLocal: number;
    amountInternal: number;
    minInternal: number;
    maxInternal?: number;
    zeroDecimals: boolean;
    currencyCode: string;
    requireConfirmation?: boolean;
  }
): PayoutValidationOutput {
  const fieldErrors: Partial<Record<keyof PayoutFormData | 'amount', string>> = {};

  // 1. Strict amount checks
  if (!Number.isFinite(options.amountLocal) || options.amountLocal <= 0) {
    fieldErrors.amount = `Enter a valid amount in ${options.currencyCode}.`;
  } else if (options.zeroDecimals && !Number.isInteger(options.amountLocal)) {
    fieldErrors.amount = `${options.currencyCode} amounts must be whole numbers (no decimals).`;
  } else if (options.amountInternal < options.minInternal) {
    fieldErrors.amount = 'Amount is below the minimum allowed limit.';
  } else if (
    typeof options.maxInternal === 'number' &&
    options.amountInternal > options.maxInternal + 0.05
  ) {
    fieldErrors.amount = 'Amount exceeds your available balance.';
  }

  // 2. Account holder full legal name (required for every method)
  const holder = data.holderName.trim().replace(/\s+/g, ' ');
  if (!isValidFullName(holder)) {
    fieldErrors.holderName =
      'Enter the full registered name (first and last name, letters only).';
  }

  let safeDestinationHint = '';
  let providerLabel = '';

  // 3. Method-specific strict format validation
  if (data.method === 'mobile_money') {
    providerLabel = data.mobileNetwork === 'mtn' ? 'MTN MoMo' : 'Airtel Money';
    const check = validateUgandaPhone(data.mobileNumber, true);
    if (!check.valid) {
      fieldErrors.mobileNumber =
        check.error || 'Enter a valid Ugandan Mobile Money number (e.g. 0772 123 456).';
    } else if (!check.e164.startsWith('+2567')) {
      fieldErrors.mobileNumber = 'Mobile Money requires a Ugandan mobile number starting with 07X.';
    } else {
      const detected = detectUgandaNetwork(data.mobileNumber);
      if (detected && detected !== data.mobileNetwork) {
        fieldErrors.mobileNumber = `This prefix belongs to ${
          detected === 'mtn' ? 'MTN MoMo' : 'Airtel Money'
        }. Switch network or fix the number.`;
      }
    }

    const confirmCheck = validateUgandaPhone(data.mobileNumberConfirm, true);
    if (!confirmCheck.valid) {
      fieldErrors.mobileNumberConfirm = 'Re-enter your Mobile Money number to confirm.';
    } else if (check.valid && confirmCheck.e164 !== check.e164) {
      fieldErrors.mobileNumberConfirm = 'Mobile Money numbers do not match.';
    }

    if (check.valid) {
      safeDestinationHint = `${providerLabel} · ${check.normalized}`;
    }
  } else if (data.method === 'bank_transfer') {
    providerLabel = data.bankName || 'Bank transfer';
    if (!data.bankName.trim()) {
      fieldErrors.bankName = 'Select your bank.';
    }
    const acctDigits = data.bankAccountNumber.replace(/[\s-]/g, '');
    if (!/^\d{8,16}$/.test(acctDigits)) {
      fieldErrors.bankAccountNumber = 'Enter a valid bank account number (8 to 16 digits only).';
    }
    const confirmDigits = data.bankAccountConfirm.replace(/[\s-]/g, '');
    if (!confirmDigits) {
      fieldErrors.bankAccountConfirm = 'Re-enter your account number to confirm.';
    } else if (confirmDigits !== acctDigits) {
      fieldErrors.bankAccountConfirm = 'Account numbers do not match.';
    }
    const branchOrSwift = data.bankBranchOrSwift.trim();
    if (branchOrSwift.length > 0 && branchOrSwift.length < 3) {
      fieldErrors.bankBranchOrSwift = 'Enter a valid branch name or 8–11 character SWIFT code.';
    } else if (
      branchOrSwift.length >= 8 &&
      !/\s/.test(branchOrSwift) &&
      !SWIFT_RE.test(branchOrSwift.toUpperCase())
    ) {
      fieldErrors.bankBranchOrSwift = 'SWIFT code format must be 8 or 11 letters/digits (e.g. SBICUGKX).';
    }
    if (/^\d{8,16}$/.test(acctDigits)) {
      const last4 = acctDigits.slice(-4);
      safeDestinationHint = `${providerLabel} · ••••${last4}`;
    }
  } else if (data.method === 'bank_card') {
    providerLabel = 'Bank card';
    const cardDigits = data.cardNumber.replace(/\D/g, '');
    if (!luhnCheck(cardDigits)) {
      fieldErrors.cardNumber = 'Enter a valid 13–19 digit card number (failed card check).';
    }
    if (!isCardExpiryValid(data.cardExpiry)) {
      fieldErrors.cardExpiry = 'Enter a valid future expiry date (MM/YY).';
    }
    if (!/^\d{3,4}$/.test(data.cardCvv.trim())) {
      fieldErrors.cardCvv = 'Enter the 3 or 4 digit security code (CVV).';
    }
    if (cardDigits.length >= 4) {
      const network = cardDigits.startsWith('4')
        ? 'Visa'
        : /^5[1-5]/.test(cardDigits)
          ? 'Mastercard'
          : 'Card';
      providerLabel = network;
      safeDestinationHint = `${network} · ••••${cardDigits.slice(-4)}`;
    }
  } else if (data.method === 'digital_wallet') {
    providerLabel = 'Digital wallet';
    const wallet = data.walletEmailOrId.trim();
    const isEmail = EMAIL_RE.test(wallet);
    const isHandle = /^@[A-Za-z0-9._-]{3,32}$/.test(wallet);
    if (!isEmail && !isHandle) {
      fieldErrors.walletEmailOrId = 'Enter a valid wallet email address or @handle.';
    }
    safeDestinationHint = wallet;
  } else if (data.method === 'cash_escrow') {
    providerLabel = 'Cash escrow';
    if (!isValidUgandaPhone(data.cashPhone)) {
      fieldErrors.cashPhone = 'Enter a valid Ugandan contact number (+256 7XX XXX XXX).';
    }
    if (data.cashLocation.trim().length < 4) {
      fieldErrors.cashLocation = 'Enter a verified Kampala pickup or meeting area (min 4 chars).';
    }
    if (isValidUgandaPhone(data.cashPhone)) {
      const c = validateUgandaPhone(data.cashPhone, true);
      safeDestinationHint = `${data.cashLocation.trim()} · ${c.normalized}`;
    }
  }

  // 4. Required explicit confirmation checkbox
  if (options.requireConfirmation !== false && !data.detailsConfirmed) {
    fieldErrors.detailsConfirmed =
      'Confirm that the recipient details and amount are accurate before continuing.';
  }

  const firstError = Object.values(fieldErrors).find(Boolean) ?? null;

  return {
    valid: !firstError,
    fieldErrors,
    firstError,
    safeDestinationHint,
    providerLabel,
  };
}

export function formatCardNumberInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 19);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function formatExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}
