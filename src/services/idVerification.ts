export type VerificationStatus = 'unverified' | 'pending' | 'verified';
export type CountryIdType = 'national_id' | 'passport' | 'driving_permit';

export interface IdVerificationRecord {
  status: VerificationStatus;
  idType: CountryIdType;
  legalName: string;
  idNumber: string;
  phoneNumber: string;
  frontImageUrl: string;
  submittedAt: string | null;
  verifiedAt: string | null;
}

const DEFAULT_RECORD: IdVerificationRecord = {
  status: 'unverified',
  idType: 'national_id',
  legalName: '',
  idNumber: '',
  phoneNumber: '',
  frontImageUrl: '',
  submittedAt: null,
  verifiedAt: null,
};

function storageKey(uid: string): string {
  return `folio-id-verification-${uid || 'guest'}`;
}

export function loadIdVerification(uid: string): IdVerificationRecord {
  if (typeof window === 'undefined') return { ...DEFAULT_RECORD };
  try {
    const raw = window.localStorage.getItem(storageKey(uid));
    if (!raw) return { ...DEFAULT_RECORD };
    const parsed = JSON.parse(raw) as Partial<IdVerificationRecord>;
    return {
      status:
        parsed.status === 'pending' || parsed.status === 'verified'
          ? parsed.status
          : 'unverified',
      idType:
        parsed.idType === 'passport' || parsed.idType === 'driving_permit'
          ? parsed.idType
          : 'national_id',
      legalName: typeof parsed.legalName === 'string' ? parsed.legalName : '',
      idNumber: typeof parsed.idNumber === 'string' ? parsed.idNumber : '',
      phoneNumber: typeof parsed.phoneNumber === 'string' ? parsed.phoneNumber : '',
      frontImageUrl: typeof parsed.frontImageUrl === 'string' ? parsed.frontImageUrl : '',
      submittedAt: typeof parsed.submittedAt === 'string' ? parsed.submittedAt : null,
      verifiedAt: typeof parsed.verifiedAt === 'string' ? parsed.verifiedAt : null,
    };
  } catch {
    return { ...DEFAULT_RECORD };
  }
}

export function saveIdVerification(uid: string, record: IdVerificationRecord): IdVerificationRecord {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(storageKey(uid), JSON.stringify(record));
    } catch {
      // ignore quota errors
    }
  }
  return record;
}

export function submitIdVerification(
  uid: string,
  payload: {
    idType: CountryIdType;
    legalName: string;
    idNumber: string;
    phoneNumber: string;
    frontImageUrl: string;
  }
): IdVerificationRecord {
  const next: IdVerificationRecord = {
    status: 'pending',
    idType: payload.idType,
    legalName: payload.legalName.trim(),
    idNumber: payload.idNumber.trim().toUpperCase(),
    phoneNumber: payload.phoneNumber.trim(),
    frontImageUrl: payload.frontImageUrl,
    submittedAt: new Date().toISOString(),
    verifiedAt: null,
  };
  return saveIdVerification(uid, next);
}

export function approveDemoIdVerification(uid: string): IdVerificationRecord {
  const current = loadIdVerification(uid);
  const next: IdVerificationRecord = {
    ...current,
    status: 'verified',
    submittedAt: current.submittedAt ?? new Date().toISOString(),
    verifiedAt: new Date().toISOString(),
  };
  return saveIdVerification(uid, next);
}

export function resetIdVerification(uid: string): IdVerificationRecord {
  return saveIdVerification(uid, { ...DEFAULT_RECORD });
}

export const ID_TYPE_OPTIONS: { id: CountryIdType; label: string; hint: string }[] = [
  { id: 'national_id', label: 'Uganda National ID (NIN)', hint: 'e.g. CM9001234567AB' },
  { id: 'passport', label: 'Passport', hint: 'e.g. A1234567' },
  { id: 'driving_permit', label: "Driver's Permit", hint: 'e.g. 123456789/24' },
];
