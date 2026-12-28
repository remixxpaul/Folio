export type DevicePermissionKind = 'location' | 'camera' | 'notifications';
export type AppPermissionKind = DevicePermissionKind;

export interface PermissionMeta {
  kind: DevicePermissionKind;
  title: string;
  description: string;
  allowLabel: string;
}

export const PERMISSION_COPY: Record<DevicePermissionKind, PermissionMeta> = {
  location: {
    kind: 'location',
    title: 'Allow Location Access',
    description:
      'Used to pin your Kampala neighborhood, calculate job distances accurately, and show nearby workers or jobs on the map.',
    allowLabel: 'Allow location',
  },
  camera: {
    kind: 'camera',
    title: 'Allow Camera & Photos',
    description:
      'Used when uploading your profile portrait, work portfolio photos, or your country National ID for worker verification.',
    allowLabel: 'Allow photos',
  },
  notifications: {
    kind: 'notifications',
    title: 'Allow Notifications',
    description:
      'Get instant alerts with a gentle chime when a worker bids, a booking is confirmed, or a new message arrives.',
    allowLabel: 'Enable alerts',
  },
};

const STORAGE_KEY = 'folio-device-permissions-v1';

export type StoredPermissionDecision = 'granted' | 'dismissed';

export function loadPermissionDecisions(): Partial<Record<DevicePermissionKind, StoredPermissionDecision>> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<Record<DevicePermissionKind, StoredPermissionDecision>>;
  } catch {
    return {};
  }
}

export function savePermissionDecision(
  kind: DevicePermissionKind,
  decision: StoredPermissionDecision
): void {
  try {
    const current = loadPermissionDecisions();
    current[kind] = decision;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // ignore storage errors
  }
}

export async function queryBrowserPermissionStatus(
  kind: DevicePermissionKind
): Promise<'granted' | 'denied' | 'prompt' | 'unknown'> {
  try {
    if (kind === 'notifications') {
      if (typeof window === 'undefined' || !('Notification' in window)) return 'unknown';
      if (Notification.permission === 'granted') return 'granted';
      if (Notification.permission === 'denied') return 'denied';
      return 'prompt';
    }
    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      const name = kind === 'location' ? 'geolocation' : 'camera';
      const status = await navigator.permissions.query({ name: name as PermissionName });
      if (status.state === 'granted' || status.state === 'denied' || status.state === 'prompt') {
        return status.state;
      }
    }
  } catch {
    // some browsers block camera permission query
  }
  return 'unknown';
}
