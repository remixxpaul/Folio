/**
 * Strict Ugandan phone number validation & formatting.
 * Accepts:
 *  - Mobile: 07XXXXXXXX (10 digits), +2567XXXXXXXX (12 digits), 2567XXXXXXXX
 *    Valid Uganda mobile prefixes: 70, 71, 72, 73, 74, 75, 76, 77, 78, 79
 *  - Landline: 041XXXXXXX, 031XXXXXXX, 039XXXXXXX, 020XXXXXXX (or +256 equivalents)
 */
export interface PhoneValidationResult {
  valid: boolean;
  ok: boolean;
  normalized: string; // +256 7XX XXX XXX format when valid
  formatted: string; // alias for normalized
  e164: string; // +2567XXXXXXXX
  error?: string;
}

const VALID_MOBILE_RE = /^256(7[0-9]{8})$/;
const VALID_LANDLINE_RE = /^256(20|31|39|41|45|46|48)[0-9]{7}$/;

export function validateUgandaPhone(
  raw: string,
  requiredOrOptions: boolean | { required?: boolean } = true
): PhoneValidationResult {
  const required =
    typeof requiredOrOptions === 'boolean'
      ? requiredOrOptions
      : requiredOrOptions?.required ?? true;
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    if (!required) {
      return { valid: true, ok: true, normalized: '', formatted: '', e164: '' };
    }
    return {
      valid: false,
      ok: false,
      normalized: '',
      formatted: '',
      e164: '',
      error: 'Enter a valid Ugandan phone number (e.g. +256 772 123 456 or 0772 123 456).',
    };
  }

  // Reject clearly invalid letters/symbols
  if (/[^0-9+\s\-()]/.test(trimmed)) {
    return {
      valid: false,
      ok: false,
      normalized: '',
      formatted: '',
      e164: '',
      error: 'Phone numbers can only contain digits, +, spaces, or dashes.',
    };
  }

  let digits = trimmed.replace(/\D/g, '');

  if (digits.startsWith('00256')) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0') && digits.length === 10) {
    digits = `256${digits.slice(1)}`;
  } else if (digits.length === 9 && digits.startsWith('7')) {
    digits = `256${digits}`;
  }

  if (VALID_MOBILE_RE.test(digits)) {
    const local = digits.slice(3); // 9 digits e.g. 772123456
    const e164 = `+${digits}`;
    const normalized = `+256 ${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6, 9)}`;
    return { valid: true, ok: true, normalized, formatted: normalized, e164 };
  }

  if (VALID_LANDLINE_RE.test(digits)) {
    const local = digits.slice(3);
    const e164 = `+${digits}`;
    const normalized = `+256 ${local.slice(0, 2)} ${local.slice(2, 5)} ${local.slice(5, 9)}`;
    return { valid: true, ok: true, normalized, formatted: normalized, e164 };
  }

  return {
    valid: false,
    ok: false,
    normalized: '',
    formatted: '',
    e164: '',
    error: 'Use a valid Ugandan number starting with 07X or +256 7X (e.g. 0772 123 456).',
  };
}

export function isValidUgandaPhone(raw: string): boolean {
  return validateUgandaPhone(raw).valid;
}

export function formatUgandaPhone(raw: string): string {
  const res = validateUgandaPhone(raw);
  return res.valid ? res.normalized : raw;
}
