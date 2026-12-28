export type TutorialPageId =
  | 'home'
  | 'search'
  | 'map'
  | 'rates'
  | 'chat'
  | 'notifications'
  | 'profile'
  | 'verification'
  | 'report_block';

export interface TutorialState {
  seenPages: TutorialPageId[];
  skippedAll: boolean;
  onboardingSeen: boolean;
}

const STORAGE_KEY = 'folio-tutorials-v1';

const DEFAULT_STATE: TutorialState = {
  seenPages: [],
  skippedAll: false,
  onboardingSeen: false,
};

export function loadTutorialState(): TutorialState {
  if (typeof window === 'undefined') return { ...DEFAULT_STATE };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<TutorialState>;
    return {
      seenPages: Array.isArray(parsed.seenPages) ? parsed.seenPages : [],
      skippedAll: Boolean(parsed.skippedAll),
      onboardingSeen: Boolean(parsed.onboardingSeen),
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function saveTutorialState(state: TutorialState): TutorialState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }
  return state;
}

export function markTutorialPageSeen(page: TutorialPageId): TutorialState {
  const current = loadTutorialState();
  if (current.seenPages.includes(page)) return current;
  return saveTutorialState({
    ...current,
    seenPages: [...current.seenPages, page],
  });
}

export function skipAllTutorials(): TutorialState {
  const current = loadTutorialState();
  return saveTutorialState({
    ...current,
    skippedAll: true,
  });
}

export function markOnboardingSeen(): TutorialState {
  const current = loadTutorialState();
  return saveTutorialState({
    ...current,
    onboardingSeen: true,
  });
}

export function resetAllTutorials(): TutorialState {
  return saveTutorialState({
    seenPages: [],
    skippedAll: false,
    onboardingSeen: false,
  });
}

export const TUTORIAL_TIPS: Record<TutorialPageId, { title: string; body: string }> = {
  home: {
    title: 'Quick tip · Home',
    body: 'Use the urgency and distance pills to narrow jobs fast. Tap the location pin at the top to scan your area.',
  },
  search: {
    title: 'Quick tip · Search',
    body: 'Filter by trade, hourly UGX rate, and availability. Tap any worker to inspect photos, packages, or report issues.',
  },
  map: {
    title: 'Quick tip · Nearby Map',
    body: 'Move your pin or tap Scan area to spot verified workers and open jobs near your neighborhood.',
  },
  rates: {
    title: 'Quick tip · Going Rates',
    body: 'Tap any trade row to expand typical Kampala day rates, task prices, and transport tips before quoting.',
  },
  chat: {
    title: 'Quick tip · Messages',
    body: 'Agree on scope, transport, and UGX price here. Never pay outside Folio before verifying the worker.',
  },
  notifications: {
    title: 'Quick tip · Alerts',
    body: 'Tap an alert to jump straight to that job or message. You can toggle chime sounds in Settings.',
  },
  profile: {
    title: 'Quick tip · Profile',
    body: 'Switch between Client and Worker mode here, verify your ID, manage referrals, or report suspicious accounts.',
  },
  verification: {
    title: 'Quick tip · ID Verification',
    body: 'Upload a clear photo of your Uganda National ID, passport, or permit to unlock bidding and payouts.',
  },
  report_block: {
    title: 'Quick tip · Safety',
    body: 'Blocked workers are immediately hidden from your feeds, map, and messages. Report fraud anytime.',
  },
};
