import {
  AdvancedMarker,
  APIProvider,
  ColorScheme,
  Map as GoogleMap,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Crosshair,
  MapPin,
  Radar,
  RefreshCw,
  Star,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  formatDistance,
  getApproximateCoordsForItem,
  haversineDistanceKm,
  type UserLocation,
} from '../services/locationService';
import {
  formatCompactCurrency,
  formatCurrency,
  getInitials,
  getTradeMeta,
  type AccountMode,
  type Job,
  type PublicProfile,
  type Review,
} from '../types';
import { getTradeImage } from '../utils/tradeImages';
import { JobSlip } from './JobSlip';
import { WorkerCard } from './WorkerCard';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

const RADIUS_OPTIONS_KM = [3, 6, 10, 15];

interface NearbyMapViewProps {
  accountMode: AccountMode;
  userLocation: UserLocation;
  workers: PublicProfile[];
  jobs: Job[];
  reviews: Review[];
  currentUid: string;
  gmpIssue?: 'quota' | 'auth' | null;
  onBack: () => void;
  onOpenLocationPicker: () => void;
  onSelectWorker: (worker: PublicProfile) => void;
  onSelectJob: (job: Job) => void;
}

interface MapOverlaysProps {
  centerLat: number;
  centerLng: number;
  radiusKm: number;
  scanTrigger: number;
}

interface CircleInstance {
  setCenter: (center: { lat: number; lng: number }) => void;
  setRadius: (radius: number) => void;
  getBounds: () => unknown;
  setMap: (map: unknown) => void;
}

/**
 * Manages camera pan/zoom & an imperative scan-radius circle stored strictly in useRef
 * (never stored in useState to avoid infinite effect loops).
 */
function MapScanController({ centerLat, centerLng, radiusKm, scanTrigger }: MapOverlaysProps) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const circleRef = useRef<CircleInstance | null>(null);

  useEffect(() => {
    if (!map || !mapsLib) return;
    const CircleCtor = (
      mapsLib as unknown as {
        Circle?: new (opts: Record<string, unknown>) => CircleInstance;
      }
    ).Circle;
    if (!CircleCtor) return;

    if (!circleRef.current) {
      circleRef.current = new CircleCtor({
        map,
        center: { lat: centerLat, lng: centerLng },
        radius: radiusKm * 1000,
        strokeColor: '#F26522',
        strokeOpacity: 0.72,
        strokeWeight: 2,
        fillColor: '#F26522',
        fillOpacity: 0.12,
        clickable: false,
      });
    } else {
      circleRef.current.setCenter({ lat: centerLat, lng: centerLng });
      circleRef.current.setRadius(radiusKm * 1000);
    }

    const bounds = circleRef.current.getBounds();
    if (bounds) {
      map.fitBounds(bounds as Parameters<typeof map.fitBounds>[0], 44);
    } else {
      map.panTo({ lat: centerLat, lng: centerLng });
    }
  }, [map, mapsLib, centerLat, centerLng, radiusKm, scanTrigger]);

  useEffect(() => {
    return () => {
      if (circleRef.current) {
        circleRef.current.setMap(null);
        circleRef.current = null;
      }
    };
  }, []);

  return null;
}

export function NearbyMapView({
  accountMode,
  userLocation,
  workers,
  jobs,
  reviews,
  currentUid,
  gmpIssue = null,
  onBack,
  onOpenLocationPicker,
  onSelectWorker,
  onSelectJob,
}: NearbyMapViewProps) {
  const [radiusKm, setRadiusKm] = useState<number>(6);
  const [scanWave, setScanWave] = useState(0);
  const [isScanning, setIsScanning] = useState(false);
  const [lastScanMessage, setLastScanMessage] = useState<string | null>(null);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const scanTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current);
    };
  }, []);

  // Rating lookup using plain Record (never shadows global Map constructor alongside @vis.gl Map)
  const reviewStatsByUid = useMemo(() => {
    const stats: Record<string, { count: number; avg: number }> = {};
    for (const r of reviews) {
      const cur = stats[r.targetUserId] ?? { count: 0, avg: 0 };
      const sum = cur.avg * cur.count + r.rating;
      cur.count += 1;
      cur.avg = sum / cur.count;
      stats[r.targetUserId] = cur;
    }
    return stats;
  }, [reviews]);

  const mappedWorkers = useMemo(() => {
    return workers
      .filter((w) => w.uid !== currentUid)
      .map((worker) => {
        const coords = getApproximateCoordsForItem(
          userLocation,
          worker.neighborhood,
          worker.uid,
          scanWave
        );
        const distanceKm = haversineDistanceKm(userLocation, coords);
        return { worker, coords, distanceKm };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [workers, currentUid, userLocation, scanWave]);

  const mappedJobs = useMemo(() => {
    return jobs
      .filter((j) => j.status === 'open' && (accountMode === 'client' || j.customerId !== currentUid))
      .map((job) => {
        const coords = getApproximateCoordsForItem(
          userLocation,
          job.neighborhood,
          job.id,
          scanWave
        );
        const distanceKm = haversineDistanceKm(userLocation, coords);
        return { job, coords, distanceKm };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [jobs, accountMode, currentUid, userLocation, scanWave]);

  const visibleWorkers = useMemo(
    () => mappedWorkers.filter((item) => item.distanceKm <= radiusKm),
    [mappedWorkers, radiusKm]
  );

  const visibleJobs = useMemo(
    () => mappedJobs.filter((item) => item.distanceKm <= radiusKm),
    [mappedJobs, radiusKm]
  );

  const activeCount = accountMode === 'worker' ? visibleJobs.length : visibleWorkers.length;

  const selectedWorkerEntry = useMemo(
    () => (selectedWorkerId ? mappedWorkers.find((w) => w.worker.uid === selectedWorkerId) : null),
    [mappedWorkers, selectedWorkerId]
  );

  const selectedJobEntry = useMemo(
    () => (selectedJobId ? mappedJobs.find((j) => j.job.id === selectedJobId) : null),
    [mappedJobs, selectedJobId]
  );

  const handleManualScan = () => {
    if (isScanning) return;
    setIsScanning(true);
    setSelectedWorkerId(null);
    setSelectedJobId(null);

    const nextRadius = radiusKm < 15 ? RADIUS_OPTIONS_KM[RADIUS_OPTIONS_KM.indexOf(radiusKm) + 1] || 15 : radiusKm;
    const nextWave = scanWave + 1;

    if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current);
    scanTimerRef.current = window.setTimeout(() => {
      setScanWave(nextWave);
      setRadiusKm(nextRadius);
      setIsScanning(false);
      setLastScanMessage(
        accountMode === 'worker'
          ? `Scanned neighbouring areas within ${nextRadius} km — map refreshed`
          : `Scanned neighbouring areas within ${nextRadius} km — workers updated`
      );
    }, 1150);
  };

  const canRenderMap = Boolean(MAPS_API_KEY) && gmpIssue !== 'auth';

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-6 sm:py-8 pb-28 space-y-6 animate-page-enter">
      {/* Top navigation & location header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to home"
            className="w-10 h-10 rounded-full bg-white dark:bg-[#1B1816] border border-[#E7DDD2] dark:border-[#2E2824] text-[#181310] dark:text-[#FAF5EF] flex items-center justify-center hover:border-[#8C2D19] dark:hover:border-[#F26522] folio-press shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#181310] dark:text-[#FAF5EF] truncate">
              {accountMode === 'worker' ? 'Nearby jobs radar' : 'Nearby workers map'}
            </h1>
            <p className="text-xs sm:text-sm text-[#6B5D53] dark:text-[#A99B90] truncate">
              Centered on {userLocation.label} · {activeCount}{' '}
              {accountMode === 'worker' ? 'open jobs' : 'pros'} within {radiusKm} km
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenLocationPicker}
          className="h-10 px-4 rounded-full bg-white dark:bg-[#1B1816] border border-[#E7DDD2] dark:border-[#2E2824] text-xs font-semibold text-[#181310] dark:text-[#FAF5EF] hover:border-[#8C2D19] dark:hover:border-[#F26522] inline-flex items-center gap-2 folio-press shrink-0 cursor-pointer"
        >
          <MapPin className="w-3.5 h-3.5 text-[#F26522]" />
          <span>Change area</span>
        </button>
      </div>

      {/* Sleek FoodieGo-inspired Dark Map Tracking Card */}
      <section className="ambient-dark-map rounded-[28px] overflow-hidden border border-[#2C2F35] folio-dock-shadow text-white">
        {/* Control Bar */}
        <div className="px-4 sm:px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            <span className="text-[11px] font-medium text-white/60 mr-1 shrink-0">Radius:</span>
            {RADIUS_OPTIONS_KM.map((km) => (
              <button
                key={km}
                type="button"
                onClick={() => {
                  setRadiusKm(km);
                  setLastScanMessage(null);
                }}
                className={`h-8 px-3 rounded-full text-xs font-semibold font-mono transition-all shrink-0 cursor-pointer ${
                  radiusKm === km
                    ? 'bg-[#F26522] text-white shadow-xs'
                    : 'bg-white/8 text-white/75 hover:bg-white/15'
                }`}
              >
                {km} km
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleManualScan}
            disabled={isScanning}
            className="h-10 px-4 sm:px-5 rounded-full bg-gradient-to-r from-[#F26522] to-[#C83D1B] hover:brightness-110 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 folio-press disabled:opacity-80 cursor-pointer shadow-md shrink-0"
          >
            {isScanning ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Radar className="w-4 h-4" />
            )}
            <span>{isScanning ? 'Scanning area…' : 'Scan nearby areas'}</span>
          </button>
        </div>

        {/* Map Canvas Container (explicit height required by Google Maps) */}
        <div className="relative h-[430px] sm:h-[510px] w-full bg-[#15181C]">
          {canRenderMap ? (
            <APIProvider apiKey={MAPS_API_KEY} libraries={['marker']}>
              <GoogleMap
                mapId="DEMO_MAP_ID"
                defaultZoom={13}
                defaultCenter={{ lat: userLocation.lat, lng: userLocation.lng }}
                colorScheme={ColorScheme.DARK}
                gestureHandling="greedy"
                disableDefaultUI
                zoomControl
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                onClick={() => {
                  setSelectedWorkerId(null);
                  setSelectedJobId(null);
                }}
                className="w-full h-full"
              >
                <MapScanController
                  centerLat={userLocation.lat}
                  centerLng={userLocation.lng}
                  radiusKm={radiusKm}
                  scanTrigger={scanWave}
                />

                {/* User's own center pin (SafeBoda-style beacon) */}
                <AdvancedMarker
                  position={{ lat: userLocation.lat, lng: userLocation.lng }}
                  title={`Your location: ${userLocation.label}`}
                  zIndex={100}
                >
                  <div className="relative flex items-center justify-center">
                    <span className="absolute w-12 h-12 rounded-full bg-[#F26522]/30 animate-radar-pulse pointer-events-none" />
                    <span className="relative w-8 h-8 rounded-full bg-[#F26522] border-2 border-white shadow-xl flex items-center justify-center text-white">
                      <Crosshair className="w-4 h-4" strokeWidth={2.4} />
                    </span>
                  </div>
                </AdvancedMarker>

                {/* CLIENT MODE: Nearby Workers Avatar Pins */}
                {accountMode === 'client' &&
                  visibleWorkers.map(({ worker, coords }) => {
                    const isSelected = selectedWorkerId === worker.uid;
                    const photo = worker.avatarUrl || getTradeImage(worker.primaryTrade);
                    return (
                      <AdvancedMarker
                        key={worker.uid}
                        position={coords}
                        title={`${worker.displayName} — ${getTradeMeta(worker.primaryTrade).workerLabel}`}
                        zIndex={isSelected ? 90 : 50}
                        onClick={() => {
                          setSelectedJobId(null);
                          setSelectedWorkerId(worker.uid);
                        }}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedJobId(null);
                            setSelectedWorkerId(worker.uid);
                          }}
                          className={`group flex flex-col items-center cursor-pointer transition-transform duration-200 ${
                            isSelected ? 'scale-115' : 'hover:scale-110'
                          }`}
                        >
                          <div
                            className={`w-11 h-11 rounded-full overflow-hidden border-[3px] shadow-xl bg-[#26201D] ${
                              isSelected
                                ? 'border-[#F26522] ring-4 ring-[#F26522]/30'
                                : worker.available
                                  ? 'border-[#6AC291]'
                                  : 'border-white/80'
                            }`}
                          >
                            {photo ? (
                              <img
                                src={photo}
                                alt={worker.displayName}
                                className="w-full h-full object-cover object-top"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[11px] font-bold text-white bg-[#8C2D19]">
                                {getInitials(worker.displayName)}
                              </div>
                            )}
                          </div>
                          <span className="mt-1 px-2 py-0.5 rounded-full bg-[#15171B]/92 border border-white/15 text-[10px] font-bold text-white tabular-nums shadow-md whitespace-nowrap">
                            {worker.hourlyRate > 0 ? `${formatCompactCurrency(worker.hourlyRate)}/h` : 'Bid'}
                          </span>
                        </button>
                      </AdvancedMarker>
                    );
                  })}

                {/* WORKER MODE: Nearby Jobs Price Pill Pins */}
                {accountMode === 'worker' &&
                  visibleJobs.map(({ job, coords }) => {
                    const isSelected = selectedJobId === job.id;
                    const isBid = job.claimMode === 'bid';
                    return (
                      <AdvancedMarker
                        key={job.id}
                        position={coords}
                        title={`${job.title} — ${formatCurrency(job.budget)}`}
                        zIndex={isSelected ? 90 : 50}
                        onClick={() => {
                          setSelectedWorkerId(null);
                          setSelectedJobId(job.id);
                        }}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedWorkerId(null);
                            setSelectedJobId(job.id);
                          }}
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border-2 shadow-xl transition-transform duration-200 cursor-pointer whitespace-nowrap ${
                            isSelected
                              ? 'scale-115 bg-white text-[#181310] border-[#F26522] ring-4 ring-[#F26522]/30'
                              : isBid
                                ? 'bg-[#F26522] text-white border-white hover:scale-110'
                                : 'bg-[#8C2D19] text-white border-white/90 hover:scale-110'
                          }`}
                        >
                          <span className="text-[10.5px] font-bold tabular-nums">
                            {formatCompactCurrency(job.budget)}
                          </span>
                        </button>
                      </AdvancedMarker>
                    );
                  })}
              </GoogleMap>
            </APIProvider>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-3 bg-[#17191D]">
              <Compass className="w-10 h-10 text-[#F26522]" />
              <p className="font-display text-xl font-semibold text-white">
                Interactive map unavailable right now
              </p>
              <p className="text-xs text-white/70 max-w-sm">
                You can still scan neighbouring areas and browse all nearby{' '}
                {accountMode === 'worker' ? 'jobs' : 'workers'} sorted by distance below.
              </p>
            </div>
          )}

          {/* SafeBoda-style Scanning Radar Sweep Overlay */}
          {isScanning && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#0F1115]/35 backdrop-blur-[1px]"
            >
              <div className="relative w-64 h-64 rounded-full border border-[#F26522]/50 flex items-center justify-center">
                <span className="absolute inset-0 rounded-full border border-[#F26522]/40 animate-radar-pulse" />
                <div
                  className="absolute inset-0 rounded-full animate-radar-sweep"
                  style={{
                    background:
                      'conic-gradient(from 0deg, rgba(242,101,34,0.42) 0deg, rgba(242,101,34,0) 78deg)',
                  }}
                />
                <span className="relative z-10 px-4 py-1.5 rounded-full bg-[#181310]/90 border border-[#F26522]/60 text-xs font-semibold text-white shadow-lg">
                  Scanning nearby areas…
                </span>
              </div>
            </div>
          )}

          {/* Top-left floating scan feedback pill */}
          {lastScanMessage && !isScanning && (
            <div className="absolute top-3 left-3 right-3 sm:right-auto max-w-md px-3.5 py-2 rounded-full bg-[#15171B]/90 border border-[#F26522]/45 text-[11px] font-medium text-white backdrop-blur-md shadow-lg flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#6AC291] shrink-0" />
              <span className="truncate">{lastScanMessage}</span>
            </div>
          )}

          {/* Floating Bottom Preview Card when a marker is clicked (FoodieGo screen 8 vibe) */}
          {selectedWorkerEntry && accountMode === 'client' && (
            <div className="absolute bottom-3 left-3 right-3 sm:left-4 sm:right-auto sm:w-[360px] bg-white dark:bg-[#1B1816] text-[#181310] dark:text-[#FAF5EF] border border-[#E7DDD2] dark:border-[#322B26] rounded-[22px] p-3.5 shadow-2xl animate-scale-in">
              <div className="flex items-center gap-3">
                <img
                  src={
                    selectedWorkerEntry.worker.avatarUrl ||
                    getTradeImage(selectedWorkerEntry.worker.primaryTrade)
                  }
                  alt={selectedWorkerEntry.worker.displayName}
                  className="w-16 h-16 rounded-2xl object-cover object-top shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-base font-semibold truncate">
                      {selectedWorkerEntry.worker.displayName}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSelectedWorkerId(null)}
                      aria-label="Close preview"
                      className="w-6 h-6 rounded-full bg-[#F3ECE4] dark:bg-[#2A2420] flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-[#6B5D53] dark:text-[#A99B90] truncate">
                    {getTradeMeta(selectedWorkerEntry.worker.primaryTrade).workerLabel} ·{' '}
                    {formatDistance(selectedWorkerEntry.distanceKm)} away
                  </p>
                  <div className="flex items-center gap-3 mt-1.5">
                    <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold">
                      <Star className="w-3.5 h-3.5 fill-[#F26522] text-[#F26522]" />
                      {(reviewStatsByUid[selectedWorkerEntry.worker.uid]?.count ?? 0) > 0
                        ? reviewStatsByUid[selectedWorkerEntry.worker.uid].avg.toFixed(1)
                        : 'New'}
                    </span>
                    <span className="font-mono text-xs font-bold text-[#8C2D19] dark:text-[#F27D3B]">
                      {selectedWorkerEntry.worker.hourlyRate > 0
                        ? `${formatCurrency(selectedWorkerEntry.worker.hourlyRate)}/hr`
                        : 'Custom bid'}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectWorker(selectedWorkerEntry.worker)}
                className="mt-3 w-full h-10 rounded-full bg-[#8C2D19] hover:bg-[#702212] dark:bg-[#F26522] dark:hover:bg-[#FF7B3D] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 folio-press cursor-pointer"
              >
                <span>View profile &amp; book</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {selectedJobEntry && accountMode === 'worker' && (
            <div className="absolute bottom-3 left-3 right-3 sm:left-4 sm:right-auto sm:w-[370px] bg-white dark:bg-[#1B1816] text-[#181310] dark:text-[#FAF5EF] border border-[#E7DDD2] dark:border-[#322B26] rounded-[22px] p-3.5 shadow-2xl animate-scale-in">
              <div className="flex items-center gap-3">
                <img
                  src={getTradeImage(selectedJobEntry.job.category)}
                  alt={selectedJobEntry.job.title}
                  className="w-16 h-16 rounded-2xl object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-base font-semibold truncate">
                      {selectedJobEntry.job.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSelectedJobId(null)}
                      aria-label="Close preview"
                      className="w-6 h-6 rounded-full bg-[#F3ECE4] dark:bg-[#2A2420] flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-[#6B5D53] dark:text-[#A99B90] truncate">
                    {getTradeMeta(selectedJobEntry.job.category).label} ·{' '}
                    {formatDistance(selectedJobEntry.distanceKm)} away
                  </p>
                  <p className="font-mono text-sm font-bold text-[#8C2D19] dark:text-[#F27D3B] mt-1">
                    {selectedJobEntry.job.claimMode === 'bid'
                      ? `Max ${formatCurrency(selectedJobEntry.job.budget)} · Reverse bid`
                      : formatCurrency(selectedJobEntry.job.budget)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectJob(selectedJobEntry.job)}
                className="mt-3 w-full h-10 rounded-full bg-[#8C2D19] hover:bg-[#702212] dark:bg-[#F26522] dark:hover:bg-[#FF7B3D] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 folio-press cursor-pointer"
              >
                <span>
                  {selectedJobEntry.job.claimMode === 'bid' ? 'Place bid now' : 'Open job details'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Footer legend */}
        <div className="px-4 sm:px-6 py-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/65">
          <div className="flex items-center gap-4 flex-wrap">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F26522]" />
              {accountMode === 'worker' ? 'Live reverse bid' : 'Your center'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  accountMode === 'worker' ? 'bg-[#8C2D19]' : 'bg-[#6AC291]'
                }`}
              />
              {accountMode === 'worker' ? 'Open fixed / instant job' : 'Available worker'}
            </span>
          </div>
          <span>Approximate neighborhood positions</span>
        </div>
      </section>

      {/* Distance-sorted photo cards below the map */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#181310] dark:text-[#FAF5EF]">
              {accountMode === 'worker' ? 'Jobs closest to you' : 'Workers closest to you'}
            </h2>
            <p className="text-sm text-[#6B5D53] dark:text-[#A99B90]">
              Showing {activeCount} results within {radiusKm} km of {userLocation.label}
            </p>
          </div>
          {radiusKm < 15 && (
            <button
              type="button"
              onClick={handleManualScan}
              className="text-xs font-semibold text-[#8C2D19] dark:text-[#F27D3B] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <Radar className="w-3.5 h-3.5" />
              <span>Expand &amp; scan wider area</span>
            </button>
          )}
        </div>

        {accountMode === 'client' ? (
          visibleWorkers.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {visibleWorkers.map(({ worker, distanceKm }, idx) => {
                const stats = reviewStatsByUid[worker.uid] ?? { count: 0, avg: 0 };
                return (
                  <WorkerCard
                    key={worker.uid}
                    worker={worker}
                    ratingAvg={stats.avg}
                    reviewCount={stats.count}
                    onSelect={onSelectWorker}
                    index={idx}
                    distanceKm={distanceKm}
                  />
                );
              })}
            </div>
          ) : (
            <div className="bg-white dark:bg-[#1B1816] border border-[#E7DDD2] dark:border-[#2E2824] rounded-[24px] p-8 text-center space-y-3">
              <p className="font-display text-lg font-semibold text-[#181310] dark:text-[#FAF5EF]">
                No workers within {radiusKm} km
              </p>
              <button
                type="button"
                onClick={handleManualScan}
                className="h-10 px-5 rounded-full bg-[#8C2D19] dark:bg-[#F26522] text-white text-xs font-semibold folio-press cursor-pointer"
              >
                Scan neighbouring areas
              </button>
            </div>
          )
        ) : visibleJobs.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleJobs.map(({ job, distanceKm }) => (
              <JobSlip
                key={job.id}
                job={job}
                onSelect={onSelectJob}
                accountMode="worker"
                distanceKm={distanceKm}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-[#1B1816] border border-[#E7DDD2] dark:border-[#2E2824] rounded-[24px] p-8 text-center space-y-3">
            <p className="font-display text-lg font-semibold text-[#181310] dark:text-[#FAF5EF]">
              No open jobs within {radiusKm} km
            </p>
            <button
              type="button"
              onClick={handleManualScan}
              className="h-10 px-5 rounded-full bg-[#8C2D19] dark:bg-[#F26522] text-white text-xs font-semibold folio-press cursor-pointer"
            >
              Scan neighbouring areas
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
