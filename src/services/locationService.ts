export interface UserLocation {
  label: string;
  neighborhood: string;
  lat: number;
  lng: number;
  source: 'gps' | 'manual' | 'map';
  updatedAt: string;
}

export interface PresetArea {
  id: string;
  label: string;
  region: string;
  lat: number;
  lng: number;
}

const STORAGE_KEY = 'folio-user-location';

// Default hub: Kampala city center (fits the user's UGX currency & SafeBoda-style reference)
export const PRESET_AREAS: PresetArea[] = [
  { id: 'kampala-central', label: 'Kampala Central', region: 'City Center', lat: 0.3136, lng: 32.5811 },
  { id: 'kololo', label: 'Kololo', region: 'Kampala', lat: 0.3264, lng: 32.5964 },
  { id: 'nakasero', label: 'Nakasero', region: 'Kampala', lat: 0.3227, lng: 32.5797 },
  { id: 'bukoto', label: 'Bukoto', region: 'Kampala', lat: 0.3496, lng: 32.6015 },
  { id: 'ntinda', label: 'Ntinda', region: 'Kampala', lat: 0.3547, lng: 32.6177 },
  { id: 'bugolobi', label: 'Bugolobi', region: 'Kampala', lat: 0.3138, lng: 32.6203 },
  { id: 'muyenga', label: 'Muyenga', region: 'Kampala', lat: 0.2953, lng: 32.6163 },
  { id: 'kisaasi', label: 'Kisaasi', region: 'Kampala', lat: 0.3652, lng: 32.6017 },
  { id: 'entebbe', label: 'Entebbe', region: 'Wakiso', lat: 0.0512, lng: 32.4637 },
  { id: 'nairobi', label: 'Westlands', region: 'Nairobi', lat: -1.2647, lng: 36.8047 },
  { id: 'lagos', label: 'Victoria Island', region: 'Lagos', lat: 6.4281, lng: 3.4219 },
  { id: 'london', label: 'Shoreditch', region: 'London', lat: 51.5246, lng: -0.0782 },
];

export const DEFAULT_USER_LOCATION: UserLocation = {
  label: 'Kampala Central',
  neighborhood: 'City Center',
  lat: 0.3136,
  lng: 32.5811,
  source: 'manual',
  updatedAt: new Date(0).toISOString(),
};

export function loadUserLocation(): UserLocation {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_USER_LOCATION;
    const parsed = JSON.parse(raw) as Partial<UserLocation>;
    if (
      typeof parsed.lat === 'number' &&
      Number.isFinite(parsed.lat) &&
      typeof parsed.lng === 'number' &&
      Number.isFinite(parsed.lng) &&
      typeof parsed.label === 'string' &&
      parsed.label.trim().length > 0
    ) {
      return {
        label: parsed.label,
        neighborhood: parsed.neighborhood || parsed.label,
        lat: parsed.lat,
        lng: parsed.lng,
        source: parsed.source === 'gps' || parsed.source === 'map' ? parsed.source : 'manual',
        updatedAt: parsed.updatedAt || new Date().toISOString(),
      };
    }
    return DEFAULT_USER_LOCATION;
  } catch {
    return DEFAULT_USER_LOCATION;
  }
}

export function saveUserLocation(location: UserLocation): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(location));
  } catch {
    // ignore quota errors
  }
}

export function haversineDistanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatDistance(km: number): string {
  if (!Number.isFinite(km) || km < 0) return 'Nearby';
  if (km < 1) {
    const meters = Math.max(50, Math.round((km * 1000) / 50) * 50);
    return `${meters} m`;
  }
  return `${km.toFixed(km < 10 ? 1 : 0)} km`;
}

// Deterministic hash (0..1) so markers stay anchored consistently without jittering on rerenders
function hashUnit(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100000) / 100000;
}

const NEIGHBORHOOD_BEARING_DEG: Record<string, number> = {
  northside: 12,
  'old town': 205,
  'cedar park': 68,
  riverfront: 145,
  'harbor district': 178,
  'maple heights': 315,
  'station quarter': 255,
  westbrook: 288,
  kololo: 42,
  nakasero: 345,
  bukoto: 26,
  ntinda: 58,
  bugolobi: 102,
  muyenga: 138,
  kisaasi: 8,
};

/**
 * Generates deterministic approximate neighborhood coordinates around the user's active center
 * so demo workers and jobs cluster realistically around whichever city/area the user selects,
 * without hardcoding fabricated street addresses.
 */
export function getApproximateCoordsForItem(
  center: { lat: number; lng: number },
  neighborhood: string,
  itemId: string,
  scanWave = 0
): { lat: number; lng: number } {
  const key = neighborhood.trim().toLowerCase();
  const baseBearingDeg =
    NEIGHBORHOOD_BEARING_DEG[key] ?? hashUnit(`${key}:bearing`) * 360;
  const jitterAngle = (hashUnit(`${itemId}:ang:${scanWave}`) - 0.5) * 44;
  const bearingRad = ((baseBearingDeg + jitterAngle) * Math.PI) / 180;

  // Spread from ~0.4 km to ~5.2 km on wave 0; manual scan waves reveal neighboring outer areas (up to ~14 km)
  const unitDist = hashUnit(`${itemId}:dist:${scanWave}`);
  const minKm = scanWave === 0 ? 0.35 : 0.45;
  const maxKm = scanWave === 0 ? 4.8 : Math.min(14, 4.8 + scanWave * 2.8);
  const distKm = minKm + Math.pow(unitDist, 0.85) * (maxKm - minKm);

  const cosLat = Math.max(0.2, Math.cos((center.lat * Math.PI) / 180));
  const dLat = (distKm * Math.cos(bearingRad)) / 111.32;
  const dLng = (distKm * Math.sin(bearingRad)) / (111.32 * cosLat);

  return {
    lat: center.lat + dLat,
    lng: center.lng + dLng,
  };
}

export function findNearestPresetArea(lat: number, lng: number): PresetArea {
  let best = PRESET_AREAS[0];
  let bestDist = Infinity;
  for (const area of PRESET_AREAS) {
    const d = haversineDistanceKm({ lat, lng }, area);
    if (d < bestDist) {
      bestDist = d;
      best = area;
    }
  }
  return best;
}

export function requestBrowserLocation(): Promise<UserLocation> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Location services are not supported in this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const nearest = findNearestPresetArea(latitude, longitude);
        const dist = haversineDistanceKm({ lat: latitude, lng: longitude }, nearest);
        const label =
          dist < 12 ? `Near ${nearest.label}` : `GPS (${latitude.toFixed(3)}, ${longitude.toFixed(3)})`;
        resolve({
          label,
          neighborhood: dist < 12 ? nearest.label : 'Current location',
          lat: latitude,
          lng: longitude,
          source: 'gps',
          updatedAt: new Date().toISOString(),
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('Location permission denied. Pick an area manually instead.'));
        } else if (err.code === err.TIMEOUT) {
          reject(new Error('Location lookup timed out. Try again or pick an area below.'));
        } else {
          reject(new Error('Could not detect your current GPS position. Pick an area below.'));
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  });
}
