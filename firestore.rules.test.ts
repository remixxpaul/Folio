/**
 * Security test specification verifying Folio's Dirty Dozen payloads
 * against firestore.rules invariants. Run with Firebase Emulator Suite
 * (`@firebase/rules-unit-testing`) when configured locally.
 */
export interface AdversarialCase {
  id: number;
  name: string;
  operation: 'get' | 'create' | 'update' | 'delete';
  path: string;
  expected: 'PERMISSION_DENIED';
  rationale: string;
}

export const DIRTY_DOZEN_CASES: AdversarialCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Profile',
    operation: 'create',
    path: '/publicProfiles/alice',
    expected: 'PERMISSION_DENIED',
    rationale: 'userId must match request.auth.uid.',
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Profile',
    operation: 'create',
    path: '/publicProfiles/bob',
    expected: 'PERMISSION_DENIED',
    rationale: 'hasOnly() rejects extra keys such as isAdmin.',
  },
  {
    id: 3,
    name: 'PII Read Leak',
    operation: 'get',
    path: '/users/alice/private/info',
    expected: 'PERMISSION_DENIED',
    rationale: 'Private user info is owner-only.',
  },
  {
    id: 4,
    name: 'Unverified Email Write',
    operation: 'create',
    path: '/jobs/job-unverified',
    expected: 'PERMISSION_DENIED',
    rationale: 'isVerified() mandates email_verified == true.',
  },
  {
    id: 5,
    name: 'Client Timestamp Forgery',
    operation: 'create',
    path: '/jobs/job-forged-time',
    expected: 'PERMISSION_DENIED',
    rationale: 'createdAt and updatedAt must equal request.time.',
  },
  {
    id: 6,
    name: 'Pre-Assigned Job Creation',
    operation: 'create',
    path: '/jobs/job-completed',
    expected: 'PERMISSION_DENIED',
    rationale: 'New jobs must start with status open and empty workerId.',
  },
  {
    id: 7,
    name: 'Self-Claiming Own Job',
    operation: 'update',
    path: '/jobs/job-self',
    expected: 'PERMISSION_DENIED',
    rationale: 'Customer cannot assign themselves as worker.',
  },
  {
    id: 8,
    name: 'State Shortcutting',
    operation: 'update',
    path: '/jobs/job-skip',
    expected: 'PERMISSION_DENIED',
    rationale: 'Jobs cannot jump from open directly to completed.',
  },
  {
    id: 9,
    name: 'Terminal State Tampering',
    operation: 'update',
    path: '/jobs/job-locked',
    expected: 'PERMISSION_DENIED',
    rationale: 'Completed and cancelled jobs block all subsequent updates.',
  },
  {
    id: 10,
    name: 'Job Contact Snooping',
    operation: 'get',
    path: '/jobs/job-private/private/contact',
    expected: 'PERMISSION_DENIED',
    rationale: 'Only customerId and assigned workerId may read contact details.',
  },
  {
    id: 11,
    name: 'Fake Review Injection',
    operation: 'create',
    path: '/reviews/job-open_bob',
    expected: 'PERMISSION_DENIED',
    rationale: 'Reviews require job status completed and deterministic reviewer ID.',
  },
  {
    id: 12,
    name: 'Resource Poisoning',
    operation: 'create',
    path: '/jobs/' + 'x'.repeat(200),
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidId() caps document ID length at 128 and regex-checks characters.',
  },
];
