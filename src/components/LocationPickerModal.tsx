import {
  AdvancedMarker,
  APIProvider,
  ColorScheme,
  Map as GoogleMap,
  useMap,
} from '@vis.gl/react-google-maps';
import { Check, Compass, Crosshair, Loader2, MapPin, Navigation, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  findNearestPresetArea,
  haversineDistanceKm,
  PRESET_AREAS,
  requestBrowserLocation,
  type UserLocation,
} from '../services/locationService';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

interface LocationPickerModalProps {
  open: boolean;
  currentLocation: UserLocation;
  theme: 'dark' | 'light';
  onClose: () => void;
  onSaveLocation: (loc: UserLocation, openMapAfter: boolean) => void;
}

function PickerCameraSync({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    map.panTo({ lat, lng });
  }, [map, lat, lng]);
  return null;
}

export function LocationPickerModal({
  open,
  currentLocation,
  theme,
  onClose,
  onSaveLocation,
}: LocationPickerModalProps) {
  const [draft, setDraft] = useState<UserLocation>(currentLocation);
  const [query, setQuery] = useState('');
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(currentLocation);
      setQuery('');
      setGpsError(null);
    }
  }, [open, currentLocation]);

  const filteredAreas = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PRESET_AREAS;
    return PRESET_AREAS.filter(
      (a) => a.label.toLowerCase().includes(q) || a.region.toLowerCase().includes(q)
    );
  }, [query]);

  if (!open) return null;

  const handleUseGps = async () => {
    setLocating(true);
    setGpsError(null);
    try {
      const detected = await requestBrowserLocation();
      setDraft(detected);
    } catch (err) {
      setGpsError(err instanceof Error ? err.message : 'Unable to fetch GPS location.');
    } finally {
      setLocating(false);
    }
  };

  const handleMapClick = (lat: number, lng: number) => {
    const nearest = findNearestPresetArea(lat, lng);
    const dist = haversineDistanceKm({ lat, lng }, nearest);
    setDraft({
      label: dist < 10 ? `Near ${nearest.label}` : `Pinned (${lat.toFixed(3)}, ${lng.toFixed(3)})`,
      neighborhood: dist < 10 ? nearest.label : 'Custom pin',
      lat,
      lng,
      source: 'map',
      updatedAt: new Date().toISOString(),
    });
    setGpsError(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#120E0B]/65 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-picker-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl max-h-[92vh] bg-[#FAF6F1] dark:bg-[#171412] border border-[#E7DDD2] dark:border-[#2E2824] rounded-t-[28px] sm:rounded-[28px] overflow-hidden flex flex-col folio-dock-shadow animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#EAE0D5] dark:border-[#2B2521] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-full bg-[#FCECE4] dark:bg-[#2F1A13] text-[#8C2D19] dark:text-[#F27D3B] flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4" strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <h2
                id="location-picker-title"
                className="font-display text-lg font-semibold text-[#181310] dark:text-[#FAF5EF] truncate"
              >
                Set your location
              </h2>
              <p className="text-xs text-[#6B5D53] dark:text-[#A99B90] truncate">
                Used to scan nearby workers &amp; jobs on the map
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close location picker"
            className="w-9 h-9 rounded-full bg-white dark:bg-[#231F1C] border border-[#E7DDD2] dark:border-[#322B26] text-[#4C4038] dark:text-[#D9CCC1] flex items-center justify-center hover:bg-[#F3E9DF] dark:hover:bg-[#2E2824] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1 p-5 space-y-4">
          {/* Active draft bar + GPS button */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="flex-1 min-w-0 px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#201C19] border border-[#E7DDD2] dark:border-[#302924] flex items-center gap-2.5">
              <Navigation className="w-4 h-4 text-[#F26522] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#181310] dark:text-[#FAF5EF] truncate">
                  {draft.label}
                </p>
                <p className="text-[10.5px] font-mono text-[#786A5F] dark:text-[#9D8F84] tabular-nums truncate">
                  {draft.lat.toFixed(4)}, {draft.lng.toFixed(4)} ·{' '}
                  {draft.source === 'gps'
                    ? 'GPS'
                    : draft.source === 'map'
                      ? 'Map pin'
                      : 'Selected area'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleUseGps()}
              disabled={locating}
              className="h-11 px-4 rounded-2xl bg-[#181310] hover:bg-[#8C2D19] dark:bg-[#F26522] dark:hover:bg-[#FF7B3D] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shrink-0 folio-press disabled:opacity-65 cursor-pointer"
            >
              {locating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Crosshair className="w-4 h-4" />
              )}
              <span>{locating ? 'Locating…' : 'Use GPS'}</span>
            </button>
          </div>

          {gpsError && (
            <p className="text-xs px-3.5 py-2.5 rounded-xl bg-[#FDF2EE] dark:bg-[#311A14] border border-[#F0C8B8] dark:border-[#633222] text-[#8C2D19] dark:text-[#F6A16B]">
              {gpsError}
            </p>
          )}

          {/* Tap-to-pin mini Google Map */}
          {MAPS_API_KEY && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-[#6B5D53] dark:text-[#A99B90]">
                <span className="font-medium">Tap anywhere on the map to drop your pin</span>
                <span className="font-mono">{draft.neighborhood}</span>
              </div>
              <div className="relative h-[210px] w-full rounded-2xl overflow-hidden border border-[#E7DDD2] dark:border-[#2E2824] bg-[#181B20]">
                <APIProvider apiKey={MAPS_API_KEY} libraries={['marker']}>
                  <GoogleMap
                    mapId="DEMO_MAP_ID"
                    defaultZoom={13}
                    defaultCenter={{ lat: draft.lat, lng: draft.lng }}
                    colorScheme={theme === 'dark' ? ColorScheme.DARK : ColorScheme.LIGHT}
                    gestureHandling="greedy"
                    disableDefaultUI
                    zoomControl
                    internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                    onClick={(ev) => {
                      const latLng = ev.detail.latLng;
                      if (latLng) {
                        handleMapClick(latLng.lat, latLng.lng);
                      }
                    }}
                    className="w-full h-full"
                  >
                    <PickerCameraSync lat={draft.lat} lng={draft.lng} />
                    <AdvancedMarker position={{ lat: draft.lat, lng: draft.lng }} title="Your pin">
                      <div className="relative flex items-center justify-center">
                        <span className="absolute w-10 h-10 rounded-full bg-[#F26522]/30 animate-radar-pulse pointer-events-none" />
                        <span className="relative w-7 h-7 rounded-full bg-[#F26522] border-2 border-white shadow-lg flex items-center justify-center text-white">
                          <MapPin className="w-3.5 h-3.5" strokeWidth={2.5} />
                        </span>
                      </div>
                    </AdvancedMarker>
                  </GoogleMap>
                </APIProvider>
              </div>
            </div>
          )}

          {/* Area search + preset chips */}
          <div className="space-y-2.5">
            <label className="relative block">
              <span className="sr-only">Filter neighborhoods</span>
              <Search className="w-4 h-4 text-[#786A5F] dark:text-[#9D8F84] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search area (e.g. Kololo, Ntinda, Bukoto, Westlands…)"
                className="w-full h-10 pl-10 pr-4 rounded-xl bg-white dark:bg-[#201C19] border border-[#E7DDD2] dark:border-[#302924] text-sm text-[#181310] dark:text-[#FAF5EF] placeholder:text-[#8E7F74] focus:outline-none focus:ring-2 focus:ring-[#8C2D19] dark:focus:ring-[#F26522]"
              />
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {filteredAreas.map((area) => {
                const selected = draft.label === area.label && draft.source === 'manual';
                return (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => {
                      setDraft({
                        label: area.label,
                        neighborhood: area.label,
                        lat: area.lat,
                        lng: area.lng,
                        source: 'manual',
                        updatedAt: new Date().toISOString(),
                      });
                      setGpsError(null);
                    }}
                    className={`px-3 py-2.5 rounded-xl border text-left transition-all folio-press cursor-pointer flex items-start justify-between gap-2 ${
                      selected
                        ? 'bg-[#8C2D19] dark:bg-[#F26522] border-[#8C2D19] dark:border-[#F26522] text-white'
                        : 'bg-white dark:bg-[#201C19] border-[#E7DDD2] dark:border-[#302924] text-[#181310] dark:text-[#FAF5EF] hover:border-[#8C2D19]/50 dark:hover:border-[#F26522]/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{area.label}</p>
                      <p
                        className={`text-[10px] truncate ${
                          selected ? 'text-white/80' : 'text-[#786A5F] dark:text-[#9D8F84]'
                        }`}
                      >
                        {area.region}
                      </p>
                    </div>
                    {selected && <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-4 border-t border-[#EAE0D5] dark:border-[#2B2521] bg-white/80 dark:bg-[#141210] flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={() => onSaveLocation(draft, false)}
            className="flex-1 h-11 rounded-full border border-[#D8CBBE] dark:border-[#362F2A] bg-white dark:bg-[#1E1A17] text-xs sm:text-sm font-semibold text-[#181310] dark:text-[#FAF5EF] hover:bg-[#F5ECE3] dark:hover:bg-[#2A2420] folio-press cursor-pointer"
          >
            Save location
          </button>
          <button
            type="button"
            onClick={() => onSaveLocation(draft, true)}
            className="flex-1 h-11 rounded-full bg-[#8C2D19] hover:bg-[#702212] dark:bg-[#F26522] dark:hover:bg-[#FF7B3D] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 folio-press cursor-pointer shadow-sm"
          >
            <Compass className="w-4 h-4" />
            <span>Save &amp; open nearby map</span>
          </button>
        </div>
      </div>
    </div>
  );
}
