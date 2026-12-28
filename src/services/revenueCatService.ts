/**
 * RevenueCat Web Billing integration layer.
 * Uses only the scoped public SDK key (VITE_REVENUECAT_PUBLIC_API_KEY) in the browser.
 * Private secret keys (REVENUECAT_SECRET_KEY) must remain strictly server-side.
 */

export interface RevenueCatPlan {
  id: string;
  offeringId: string;
  title: string;
  subtitle: string;
  priceUgx: number;
  interval: 'monthly' | 'one_time';
  features: string[];
  badge?: string;
}

export interface RevenueCatEntitlementStatus {
  active: boolean;
  entitlementId: string;
  expiresDate?: string | null;
  productIdentifier?: string | null;
}

export interface RevenueCatConnectionStatus {
  configured: boolean;
  mode: 'live' | 'setup_required';
  entitlementId: string;
  appUserId: string;
  lastCheckedAt: string | null;
  entitlement: RevenueCatEntitlementStatus;
  error?: string | null;
}

export const FOLIO_REVENUECAT_PLANS: RevenueCatPlan[] = [
  {
    id: 'folio_worker_pro_monthly',
    offeringId: 'default',
    title: 'Folio Pro Worker',
    subtitle: 'Lower service fees & priority job alerts',
    priceUgx: 15000,
    interval: 'monthly',
    badge: 'Popular',
    features: [
      'Reduced platform fee on completed jobs (8% vs 12%)',
      'Instant push & chime alerts for urgent Kampala jobs',
      'Verified Pro badge on your public worker profile',
    ],
  },
  {
    id: 'folio_trust_shield',
    offeringId: 'default',
    title: 'Client Protection Plus',
    subtitle: 'Extended escrow mediation & fast re-matching',
    priceUgx: 10000,
    interval: 'monthly',
    features: [
      'Priority fraud review & dispute resolution',
      'Instant replacement match if a booked worker cancels',
      'Verified receipt archive exported anytime',
    ],
  },
];

const RC_API_BASE = 'https://api.revenuecat.com/v1';

function getPublicKey(): string {
  const key = import.meta.env.VITE_REVENUECAT_PUBLIC_API_KEY;
  return typeof key === 'string' ? key.trim() : '';
}

export function getRevenueCatEntitlementId(): string {
  const id = import.meta.env.VITE_REVENUECAT_ENTITLEMENT_ID;
  return typeof id === 'string' && id.trim() ? id.trim() : 'pro';
}

export function isRevenueCatConfigured(): boolean {
  return getPublicKey().length > 8;
}

export function getInitialRevenueCatStatus(appUserId: string): RevenueCatConnectionStatus {
  const configured = isRevenueCatConfigured();
  return {
    configured,
    mode: configured ? 'live' : 'setup_required',
    entitlementId: getRevenueCatEntitlementId(),
    appUserId,
    lastCheckedAt: null,
    entitlement: {
      active: false,
      entitlementId: getRevenueCatEntitlementId(),
      expiresDate: null,
      productIdentifier: null,
    },
    error: null,
  };
}

/**
 * Fetches live subscriber entitlement status from RevenueCat REST API
 * using the scoped public SDK key. Returns setup_required cleanly when
 * VITE_REVENUECAT_PUBLIC_API_KEY is not configured.
 */
export async function syncRevenueCatSubscriber(
  appUserId: string
): Promise<RevenueCatConnectionStatus> {
  const entitlementId = getRevenueCatEntitlementId();
  const publicKey = getPublicKey();

  if (!publicKey || publicKey.length <= 8) {
    return getInitialRevenueCatStatus(appUserId);
  }

  const safeUid = appUserId.trim() || 'guest';
  try {
    const res = await fetch(
      `${RC_API_BASE}/subscribers/${encodeURIComponent(safeUid)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${publicKey}`,
          'Content-Type': 'application/json',
          'X-Platform': 'web',
        },
      }
    );

    if (!res.ok) {
      return {
        configured: true,
        mode: 'live',
        entitlementId,
        appUserId: safeUid,
        lastCheckedAt: new Date().toISOString(),
        entitlement: {
          active: false,
          entitlementId,
          expiresDate: null,
          productIdentifier: null,
        },
        error: `RevenueCat returned HTTP ${res.status}. Verify your public web API key.`,
      };
    }

    const payload = (await res.json()) as {
      subscriber?: {
        entitlements?: Record<
          string,
          { expires_date?: string | null; product_identifier?: string | null }
        >;
      };
    };

    const ent = payload.subscriber?.entitlements?.[entitlementId];
    const expiresDate = ent?.expires_date ?? null;
    const isActive = Boolean(
      ent && (!expiresDate || new Date(expiresDate).getTime() > Date.now())
    );

    return {
      configured: true,
      mode: 'live',
      entitlementId,
      appUserId: safeUid,
      lastCheckedAt: new Date().toISOString(),
      entitlement: {
        active: isActive,
        entitlementId,
        expiresDate,
        productIdentifier: ent?.product_identifier ?? null,
      },
      error: null,
    };
  } catch {
    return {
      configured: true,
      mode: 'live',
      entitlementId,
      appUserId: safeUid,
      lastCheckedAt: new Date().toISOString(),
      entitlement: {
        active: false,
        entitlementId,
        expiresDate: null,
        productIdentifier: null,
      },
      error: 'Unable to reach RevenueCat right now. Check your connection and try again.',
    };
  }
}

/**
 * Fetches live offerings configured inside the RevenueCat dashboard when the
 * public key is present. Never fabricates live charges when unconfigured.
 */
export async function fetchRevenueCatOfferings(appUserId: string): Promise<{
  ok: boolean;
  source: 'revenuecat_live' | 'setup_required';
  offeringIdentifiers: string[];
  error?: string;
}> {
  const publicKey = getPublicKey();
  if (!publicKey || publicKey.length <= 8) {
    return {
      ok: false,
      source: 'setup_required',
      offeringIdentifiers: [],
      error: 'RevenueCat public web key is not set in environment secrets yet.',
    };
  }

  try {
    const res = await fetch(
      `${RC_API_BASE}/subscribers/${encodeURIComponent(appUserId || 'guest')}/offerings`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${publicKey}`,
          'Content-Type': 'application/json',
          'X-Platform': 'web',
        },
      }
    );
    if (!res.ok) {
      return {
        ok: false,
        source: 'revenuecat_live',
        offeringIdentifiers: [],
        error: `RevenueCat offerings request failed (HTTP ${res.status}).`,
      };
    }
    const data = (await res.json()) as {
      offerings?: Array<{ identifier?: string }>;
    };
    return {
      ok: true,
      source: 'revenuecat_live',
      offeringIdentifiers: (data.offerings ?? [])
        .map((o) => o.identifier || '')
        .filter(Boolean),
    };
  } catch {
    return {
      ok: false,
      source: 'revenuecat_live',
      offeringIdentifiers: [],
      error: 'Could not load RevenueCat offerings right now.',
    };
  }
}
