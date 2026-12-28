export type FraudReason =
  | 'fraud_scam'
  | 'fake_id'
  | 'no_show'
  | 'harassment'
  | 'overcharging'
  | 'unsafe_behavior'
  | 'other';

export interface BlockedWorkerEntry {
  workerId: string;
  workerName: string;
  reason: string;
  blockedAt: string;
}

export interface FraudReportEntry {
  id: string;
  workerId: string;
  workerName: string;
  reason: FraudReason;
  details: string;
  reporterPhone: string;
  blocked: boolean;
  createdAt: string;
}

export interface ReportBlockState {
  blockedWorkers: BlockedWorkerEntry[];
  reports: FraudReportEntry[];
}

export const FRAUD_REASONS: { id: FraudReason; label: string }[] = [
  { id: 'fraud_scam', label: 'Fraud or mobile money scam' },
  { id: 'fake_id', label: 'Fake or mismatched ID' },
  { id: 'overcharging', label: 'Hidden fees or extortion' },
  { id: 'no_show', label: 'No-show after accepting job' },
  { id: 'harassment', label: 'Harassment or abusive messages' },
  { id: 'unsafe_behavior', label: 'Safety concern at home' },
  { id: 'other', label: 'Other concern' },
];

function storageKey(uid: string): string {
  return `folio-report-block-${uid || 'guest'}`;
}

export function loadReportBlockState(uid: string): ReportBlockState {
  if (typeof window === 'undefined') return { blockedWorkers: [], reports: [] };
  try {
    const raw = window.localStorage.getItem(storageKey(uid));
    if (!raw) return { blockedWorkers: [], reports: [] };
    const parsed = JSON.parse(raw) as Partial<ReportBlockState>;
    return {
      blockedWorkers: Array.isArray(parsed.blockedWorkers) ? parsed.blockedWorkers : [],
      reports: Array.isArray(parsed.reports) ? parsed.reports : [],
    };
  } catch {
    return { blockedWorkers: [], reports: [] };
  }
}

export function saveReportBlockState(uid: string, state: ReportBlockState): ReportBlockState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(storageKey(uid), JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }
  return state;
}

export function blockWorker(
  uid: string,
  workerId: string,
  workerName: string,
  reason = 'Blocked by user'
): ReportBlockState {
  const current = loadReportBlockState(uid);
  if (current.blockedWorkers.some((w) => w.workerId === workerId)) return current;
  const next: ReportBlockState = {
    ...current,
    blockedWorkers: [
      { workerId, workerName, reason, blockedAt: new Date().toISOString() },
      ...current.blockedWorkers,
    ],
  };
  return saveReportBlockState(uid, next);
}

export function unblockWorker(uid: string, workerId: string): ReportBlockState {
  const current = loadReportBlockState(uid);
  const next: ReportBlockState = {
    ...current,
    blockedWorkers: current.blockedWorkers.filter((w) => w.workerId !== workerId),
  };
  return saveReportBlockState(uid, next);
}

export function submitFraudReport(
  uid: string,
  payload: {
    workerId: string;
    workerName: string;
    reason: FraudReason;
    details: string;
    reporterPhone: string;
    alsoBlock: boolean;
  }
): ReportBlockState {
  const current = loadReportBlockState(uid);
  const report: FraudReportEntry = {
    id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    workerId: payload.workerId,
    workerName: payload.workerName,
    reason: payload.reason,
    details: payload.details.trim(),
    reporterPhone: payload.reporterPhone.trim(),
    blocked: payload.alsoBlock,
    createdAt: new Date().toISOString(),
  };
  const alreadyBlocked = current.blockedWorkers.some((w) => w.workerId === payload.workerId);
  const reasonLabel =
    FRAUD_REASONS.find((r) => r.id === payload.reason)?.label || 'Reported';
  const nextBlocked =
    payload.alsoBlock && !alreadyBlocked && payload.workerId
      ? [
          {
            workerId: payload.workerId,
            workerName: payload.workerName,
            reason: reasonLabel,
            blockedAt: new Date().toISOString(),
          },
          ...current.blockedWorkers,
        ]
      : current.blockedWorkers;
  return saveReportBlockState(uid, {
    blockedWorkers: nextBlocked,
    reports: [report, ...current.reports],
  });
}
