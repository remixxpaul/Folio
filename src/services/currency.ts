export type CurrencyCode =
  | 'UGX'
  | 'KES'
  | 'TZS'
  | 'RWF'
  | 'NGN'
  | 'ZAR'
  | 'GHS'
  | 'EUR'
  | 'GBP';

export interface CurrencyOption {
  code: CurrencyCode;
  label: string;
  symbol: string;
  spaceAfterSymbol?: boolean;
  rateFromUsd: number;
  zeroDecimals?: boolean;
  decimals: number;
}

export const CURRENCY_STORAGE_KEY = 'folio-currency-v3';

// Internal normalization factor keeping backend budget validation consistent
export const UGX_PER_UNIT = 3700;
export const UGX_PER_USD = UGX_PER_UNIT;

export const CURRENCY_OPTIONS: CurrencyOption[] = [
  { code: 'UGX', label: 'Ugandan Shilling', symbol: 'USh', spaceAfterSymbol: true, rateFromUsd: UGX_PER_UNIT, zeroDecimals: true, decimals: 0 },
  { code: 'KES', label: 'Kenyan Shilling', symbol: 'KSh', spaceAfterSymbol: true, rateFromUsd: 129, zeroDecimals: true, decimals: 0 },
  { code: 'TZS', label: 'Tanzanian Shilling', symbol: 'TSh', spaceAfterSymbol: true, rateFromUsd: 2680, zeroDecimals: true, decimals: 0 },
  { code: 'RWF', label: 'Rwandan Franc', symbol: 'RF', spaceAfterSymbol: true, rateFromUsd: 1360, zeroDecimals: true, decimals: 0 },
  { code: 'NGN', label: 'Nigerian Naira', symbol: '₦', rateFromUsd: 1550, zeroDecimals: true, decimals: 0 },
  { code: 'ZAR', label: 'South African Rand', symbol: 'R', spaceAfterSymbol: true, rateFromUsd: 18.2, decimals: 2 },
  { code: 'GHS', label: 'Ghanaian Cedi', symbol: 'GH₵', spaceAfterSymbol: true, rateFromUsd: 15.1, decimals: 2 },
  { code: 'EUR', label: 'Euro', symbol: '€', rateFromUsd: 0.92, decimals: 2 },
  { code: 'GBP', label: 'British Pound', symbol: '£', rateFromUsd: 0.79, decimals: 2 },
];

const CURRENCY_MAP = new Map<CurrencyCode, CurrencyOption>(
  CURRENCY_OPTIONS.map((c) => [c.code, c])
);

export function ugxToUsd(amountUgx: number): number {
  return Math.round((amountUgx / UGX_PER_UNIT) * 100) / 100;
}

export function loadCurrencyCode(): CurrencyCode {
  try {
    const raw = localStorage.getItem(CURRENCY_STORAGE_KEY) as CurrencyCode | null;
    if (raw && CURRENCY_MAP.has(raw)) return raw;
  } catch {
    // ignore storage errors
  }
  return 'UGX';
}

let activeCurrencyCode: CurrencyCode =
  typeof window !== 'undefined' ? loadCurrencyCode() : 'UGX';

export function getActiveCurrencyCode(): CurrencyCode {
  return activeCurrencyCode;
}

export function setActiveCurrencyCode(code: CurrencyCode): void {
  if (CURRENCY_MAP.has(code)) {
    activeCurrencyCode = code;
  }
}

export function saveCurrencyCode(code: CurrencyCode): void {
  if (!CURRENCY_MAP.has(code)) return;
  activeCurrencyCode = code;
  try {
    localStorage.setItem(CURRENCY_STORAGE_KEY, code);
  } catch {
    // ignore storage errors
  }
}

export function getCurrencyOption(code: CurrencyCode = activeCurrencyCode): CurrencyOption {
  return CURRENCY_MAP.get(code) ?? CURRENCY_OPTIONS[0];
}

export function convertFromUsd(amountInternal: number, code: CurrencyCode = activeCurrencyCode): number {
  const opt = getCurrencyOption(code);
  const raw = amountInternal * opt.rateFromUsd;
  if ((opt.code === 'UGX' || opt.code === 'TZS') && Math.abs(raw) >= 1000) {
    return Math.round(raw / 500) * 500;
  }
  return opt.zeroDecimals ? Math.round(raw) : Math.round(raw * 100) / 100;
}

export function convertToUsd(amountActive: number, code: CurrencyCode = activeCurrencyCode): number {
  const opt = getCurrencyOption(code);
  if (!Number.isFinite(amountActive) || opt.rateFromUsd <= 0) return 0;
  return Math.round((amountActive / opt.rateFromUsd) * 100) / 100;
}

export function formatCurrencyValue(amountInternal: number, code?: CurrencyCode): string {
  const opt = getCurrencyOption(code ?? activeCurrencyCode);
  const safe = Number.isFinite(amountInternal) ? amountInternal : 0;
  const sign = safe < 0 ? '-' : '';
  const absConverted = convertFromUsd(Math.abs(safe), opt.code);
  const hasFraction = !opt.zeroDecimals && Math.abs(absConverted % 1) > 0.004;

  const formattedNumber = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: opt.zeroDecimals ? 0 : hasFraction ? 2 : 0,
  }).format(absConverted);

  const sep = opt.spaceAfterSymbol ? ' ' : '';
  return `${sign}${opt.symbol}${sep}${formattedNumber}`;
}

export function formatCompactCurrencyValue(amountInternal: number, code?: CurrencyCode): string {
  const opt = getCurrencyOption(code ?? activeCurrencyCode);
  const safe = Number.isFinite(amountInternal) ? amountInternal : 0;
  const sign = safe < 0 ? '-' : '';
  const absConverted = convertFromUsd(Math.abs(safe), opt.code);
  const sep = opt.spaceAfterSymbol ? ' ' : '';

  if (absConverted >= 1_000_000) {
    const m = absConverted / 1_000_000;
    const label = m >= 10 ? m.toFixed(0) : m.toFixed(1).replace(/\.0$/, '');
    return `${sign}${opt.symbol}${sep}${label}M`;
  }
  if (absConverted >= 10_000) {
    const k = Math.round(absConverted / 1000);
    return `${sign}${opt.symbol}${sep}${k}k`;
  }
  return formatCurrencyValue(amountInternal, opt.code);
}

/**
 * Formats package price strings (e.g. "UGX 35000" or legacy internal values) into the active currency.
 */
export function formatPriceString(rawPrice: string, code?: CurrencyCode): string {
  const ugxMatch = rawPrice.match(/(?:UGX|USh)\s*(\d[\d,]*)/i);
  if (ugxMatch) {
    const numericUgx = Number(ugxMatch[1].replace(/,/g, ''));
    if (Number.isFinite(numericUgx)) {
      return rawPrice.replace(ugxMatch[0], formatCurrencyValue(ugxToUsd(numericUgx), code));
    }
  }
  const legacyMatch = rawPrice.match(/\$\s*(\d[\d,]*(?:\.\d{1,2})?)/);
  if (legacyMatch) {
    const numeric = Number(legacyMatch[1].replace(/,/g, ''));
    if (Number.isFinite(numeric)) {
      return rawPrice.replace(legacyMatch[0], formatCurrencyValue(numeric, code));
    }
  }
  return rawPrice;
}
