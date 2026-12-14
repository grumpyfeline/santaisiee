import React, { useState, useRef } from 'react';
import type { VenueConfig, DeploymentZone, DeploymentRecord, FieldReport, StaffAssignment } from '../types/santai';

export interface MapHotspot {
  id: string;
  landmarkNumber: string;
  name: string;
  areaRole: string;
  xPct: number;
  yPct: number;
  zoneId?: string;
  densityPct: number;
  countLabel: string;
  accessStatus: string;
  queueEstimate?: string;
  statusNote: string;
  recommendedAction: string;
}

interface NuanuSemi3DMapProps {
  activeVenue: VenueConfig;
  safeThreshold: number;
  entryRestricted: boolean;
  waitMinutesText: string;
  queueRedirected: boolean;
  exitBOpen: boolean;
  gateLanes: '2' | '4' | '6';
  selectedPinId?: string;
  onSelectPin?: (pinId: string) => void;
  deploymentZones: DeploymentZone[];
  deployments: DeploymentRecord[];
  fieldReports: FieldReport[];
  onDeployToLocation: (hotspot: MapHotspot) => void;
  onToggleQueueRedirect: () => void;
  onToggleExitB: () => void;
  onToggleEntryRestriction: () => void;
  onAdjustZoneCheckIn: (zoneId: string, delta: number) => void;
  onSimulateScan: () => void;
  onReportSpotToStaff: (hotspot: MapHotspot) => void;
}

interface HeatStyle {
  levelLabel: string;
  glowRgba: string;
  midRgba: string;
  columnTop: string;
  columnBase: string;
  badgeBg: string;
  badgeText: string;
  ringColor: string;
}

function getCrowdHeatStyle(pct: number, isClosedExit?: boolean): HeatStyle {
  if (isClosedExit || pct >= 80) {
    return {
      levelLabel: isClosedExit ? 'Akses Tertutup' : 'Padat (Merah)',
      glowRgba: 'rgba(220, 38, 38, 0.58)',
      midRgba: 'rgba(239, 68, 68, 0.25)',
      columnTop: '#EF4444',
      columnBase: '#991B1B',
      badgeBg: 'bg-red-700',
      badgeText: 'text-white',
      ringColor: '#DC2626',
    };
  }
  if (pct >= 65) {
    return {
      levelLabel: 'Ramai (Oranye)',
      glowRgba: 'rgba(249, 115, 22, 0.54)',
      midRgba: 'rgba(251, 146, 60, 0.24)',
      columnTop: '#FB923C',
      columnBase: '#C2410C',
      badgeBg: 'bg-amber-300',
      badgeText: 'text-stone-950',
      ringColor: '#EA580C',
    };
  }
  if (pct >= 50) {
    return {
      levelLabel: 'Terkendali (Kuning)',
      glowRgba: 'rgba(250, 204, 21, 0.56)',
      midRgba: 'rgba(253, 224, 71, 0.24)',
      columnTop: '#FDE047',
      columnBase: '#CA8A04',
      badgeBg: 'bg-yellow-300',
      badgeText: 'text-stone-950',
      ringColor: '#CA8A04',
    };
  }
  return {
    levelLabel: 'Sepi / Aman (Hijau)',
    glowRgba: 'rgba(34, 197, 94, 0.52)',
    midRgba: 'rgba(74, 222, 128, 0.22)',
    columnTop: '#22C55E',
    columnBase: '#15803D',
    badgeBg: 'bg-emerald-700',
    badgeText: 'text-white',
    ringColor: '#16A34A',
  };
}

export function NuanuSemi3DMap({
  activeVenue,
  safeThreshold,
  entryRestricted,
  waitMinutesText,
  queueRedirected,
  exitBOpen,
  gateLanes,
  selectedPinId,
  onSelectPin,
  deploymentZones,
  deployments,
  fieldReports,
  onDeployToLocation,
  onToggleQueueRedirect,
  onToggleExitB,
  onToggleEntryRestriction,
  onAdjustZoneCheckIn,
  onSimulateScan,
  onReportSpotToStaff,
}: NuanuSemi3DMapProps) {
  const [viewMode, setViewMode] = useState<'semi3d' | 'flat'>('semi3d');
  const [tiltDeg, setTiltDeg] = useState<number>(36);
  const [yawDeg, setYawDeg] = useState<number>(-4);
  const [internalSelectedId, setInternalSelectedId] = useState<string>('pin-1');
  const [spotReportedId, setSpotReportedId] = useState<string | null>(null);

  const dragStartRef = useRef<{ x: number; y: number; tilt: number; yaw: number } | null>(null);

  const activeSelectedId = selectedPinId ?? internalSelectedId;
  const handleSelectPin = (pinId: string) => {
    setInternalSelectedId(pinId);
    onSelectPin?.(pinId);
  };

  const primaryZone = activeVenue.zones[0];
  const paviliunZone = activeVenue.zones[1] ?? primaryZone;
  const tamanZone = activeVenue.zones[2] ?? primaryZone;
  const kulinerZone = activeVenue.zones[3] ?? primaryZone;

  const primaryZonePct = Math.round((primaryZone.current / Math.max(1, primaryZone.max)) * 100);
  const paviliunZonePct = Math.round((paviliunZone.current / Math.max(1, paviliunZone.max)) * 100);
  const tamanZonePct = Math.round((tamanZone.current / Math.max(1, tamanZone.max)) * 100);
  const kulinerZonePct = Math.round((kulinerZone.current / Math.max(1, kulinerZone.max)) * 100);

  const totalQueued = activeVenue.zones.reduce((sum, z) => sum + (z.queued ?? 0), 0);
  const laneRelief = gateLanes === '6' ? 14 : gateLanes === '4' ? 7 : 0;
  const eastGateDensityPct = Math.max(
    32,
    Math.min(96, Math.round(36 + totalQueued * 0.17 - laneRelief + (entryRestricted ? 8 : 0))),
  );

  const rawHotspots: Array<Omit<MapHotspot, 'accessStatus'> & { accessStatus?: string }> = [
    {
      id: 'pin-1',
      landmarkNumber: '1',
      name: 'Parking 1 • Gerbang Timur',
      areaRole: `Pintu Masuk Utama & Halte Bus 1 • ${gateLanes} Jalur`,
      xPct: 57.9,
      yPct: 83.8,
      zoneId: primaryZone.id,
      densityPct: eastGateDensityPct,
      countLabel: `~${totalQueued.toLocaleString('id-ID')} mengantre total • ${waitMinutesText}`,
      accessStatus: entryRestricted ? 'Dibatasi (Gerbang A)' : 'Terbuka • Antrean Padat',
      queueEstimate: `~${totalQueued.toLocaleString('id-ID')} orang (${waitMinutesText})`,
      statusNote: entryRestricted
        ? 'Pembatasan masuk Gerbang A aktif dari Capacity Monitoring; antrean ditahan sementara di luar gerbang.'
        : queueRedirected
          ? `Sebagian antrean telah dialihkan ke ${tamanZone.name} (#15 Magic Garden).`
          : 'Penumpukan pengunjung masuk dari area Parking 1.',
      recommendedAction: entryRestricted
        ? 'Buka kembali Gerbang A saat okupansi turun di bawah batas aman atau aktifkan lebih banyak jalur scan.'
        : queueRedirected
          ? 'Pertahankan pengalihan arus hingga waktu tunggu di bawah 5 menit.'
          : 'Alihkan pengunjung baru ke Magic Garden (#15) atau tambah jalur scan.',
    },
    {
      id: 'pin-2',
      landmarkNumber: '2',
      name: `Funky Place • ${kulinerZone.name}`,
      areaRole: 'Area Kuliner & Halte Bus 1 (Zona Kapasitas)',
      xPct: 38.2,
      yPct: 82.8,
      zoneId: kulinerZone.id,
      densityPct: kulinerZonePct,
      countLabel: `${kulinerZone.current.toLocaleString('id-ID')} / ${kulinerZone.max.toLocaleString('id-ID')} check-in (antre ~${kulinerZone.queued})`,
      queueEstimate: `~${kulinerZone.queued} orang`,
      statusNote:
        kulinerZonePct >= safeThreshold
          ? `${kulinerZone.name} melewati batas aman ${safeThreshold}%.`
          : `${kulinerZone.name} terpantau stabil dan aman.`,
      recommendedAction: 'Siagakan 1 petugas pengarah di jalur penyeberangan bus dan area kuliner.',
    },
    {
      id: 'pin-3',
      landmarkNumber: '3',
      name: 'Aurora Media Park • Gate A',
      areaRole: 'Koridor Instalasi Cahaya & Pos Gate A',
      xPct: 27.9,
      yPct: 73.6,
      densityPct: 71,
      countLabel: '210 pengunjung aktif',
      accessStatus: entryRestricted ? 'Dibatasi (Gate A)' : 'Terbuka',
      queueEstimate: entryRestricted ? '~95 orang tertahan' : '~45 orang',
      statusNote: 'Pengunjung mulai berkumpul menuju pintu masuk Amphitheatre dan loket Gate A.',
      recommendedAction: 'Pastikan jalur pejalan kaki menuju The Earth Sentinels tetap lebar.',
    },
    {
      id: 'pin-4',
      landmarkNumber: '4',
      name: 'The Earth Sentinels',
      areaRole: 'Zona Patung Ikonik',
      xPct: 22.1,
      yPct: 75.2,
      densityPct: 78,
      countLabel: '260 pengunjung aktif',
      statusNote: 'Titik foto populer dengan kepadatan sedang-tinggi menjelang malam.',
      recommendedAction: 'Arahkan alur keluar satu arah menuju panggung utama.',
    },
    {
      id: 'pin-5',
      landmarkNumber: '5',
      name: `Amphitheatre • ${primaryZone.name}`,
      areaRole: 'Panggung Utama Festival (Zona Kapasitas)',
      xPct: 24.4,
      yPct: 79.4,
      zoneId: primaryZone.id,
      densityPct: primaryZonePct,
      countLabel: `${primaryZone.current.toLocaleString('id-ID')} / ${primaryZone.max.toLocaleString('id-ID')} check-in (antre ~${primaryZone.queued})`,
      accessStatus: primaryZonePct >= 95 ? 'Penuh • Akses Diperlambat' : 'Terbuka',
      queueEstimate: `~${primaryZone.queued} orang`,
      statusNote:
        primaryZonePct >= safeThreshold
          ? `Melewati batas aman ${safeThreshold}%. Perlu perlambatan akses masuk panggung.`
          : `Kepadatan ${primaryZone.name} masih di bawah batas aman ${safeThreshold}%.`,
      recommendedAction: `Perlambat akses masuk zona panggung atau arahkan ke ${tamanZone.name} (#15).`,
    },
    {
      id: 'pin-6',
      landmarkNumber: '6',
      name: 'Oshom Hotel',
      areaRole: 'Akomodasi Sisi Selatan',
      xPct: 19.8,
      yPct: 92.6,
      densityPct: 35,
      countLabel: '55 tamu & pengunjung',
      statusNote: 'Akses jalan selatan lengang dan aman.',
      recommendedAction: 'Tidak ada kepadatan berlebih di area hotel.',
    },
    {
      id: 'pin-7',
      landmarkNumber: '7',
      name: 'THK Tower',
      areaRole: 'Menara Ikonik Barat Daya',
      xPct: 11.1,
      yPct: 90.2,
      densityPct: 58,
      countLabel: '120 pengunjung aktif',
      statusNote: 'Kunjungan stabil dari tamu Luna Beach Club.',
      recommendedAction: 'Jaga kelancaran akses tangga naik dan area pandang.',
    },
    {
      id: 'pin-8',
      landmarkNumber: '8',
      name: 'Luna Beach Club',
      areaRole: 'Zona Pesisir Barat • Halte Bus 2',
      xPct: 7.5,
      yPct: 81.4,
      densityPct: 82,
      countLabel: '410 pengunjung aktif',
      queueEstimate: '~60 orang antre masuk',
      statusNote: 'Kepadatan pesisir meningkat tinggi menjelang pertunjukan sore.',
      recommendedAction: 'Siagakan 2 petugas keamanan pantai dan kontrol antrean bar masuk.',
    },
    {
      id: 'pin-9',
      landmarkNumber: '9',
      name: 'Phi Camp Hotel',
      areaRole: 'Area Penginapan & Taman Barat',
      xPct: 18.0,
      yPct: 60.5,
      densityPct: 42,
      countLabel: '75 pengunjung aktif',
      statusNote: 'Sirkulasi pengunjung terpantau tenang dan lancar.',
      recommendedAction: 'Pertahankan batas jalur tamu menginap.',
    },
    {
      id: 'pin-10',
      landmarkNumber: '10',
      name: 'Odyssey Office',
      areaRole: 'Pusat Koordinasi Operasional',
      xPct: 14.3,
      yPct: 59.5,
      densityPct: 32,
      countLabel: '40 staf & kru operasional',
      statusNote: 'Akses logistik dan ruang koordinasi staf berjalan lancar.',
      recommendedAction: 'Titik siaga pergantian shift panitia lapangan.',
    },
    {
      id: 'pin-11',
      landmarkNumber: '11',
      name: `Ash • ${paviliunZone.name}`,
      areaRole: 'Kubah Pertunjukan • Halte Bus 3 (Zona Kapasitas)',
      xPct: 19.0,
      yPct: 57.7,
      zoneId: paviliunZone.id,
      densityPct: paviliunZonePct,
      countLabel: `${paviliunZone.current.toLocaleString('id-ID')} / ${paviliunZone.max.toLocaleString('id-ID')} check-in (antre ~${paviliunZone.queued})`,
      queueEstimate: `~${paviliunZone.queued} orang`,
      statusNote:
        paviliunZonePct >= safeThreshold
          ? `${paviliunZone.name} mendekati batas aman ${safeThreshold}%.`
          : `Arus penonton di ${paviliunZone.name} berjalan lancar.`,
      recommendedAction: 'Pantau antrean pintu masuk kubah setiap 15 menit.',
    },
    {
      id: 'pin-12',
      landmarkNumber: '12',
      name: 'Longhouse Gallery',
      areaRole: 'Galeri Pameran Seni',
      xPct: 25.3,
      yPct: 51.3,
      densityPct: 48,
      countLabel: '110 pengunjung aktif',
      statusNote: 'Kepadatan galeri masih sangat nyaman.',
      recommendedAction: 'Dapat menerima limpahan pengunjung dari area Ash (#11).',
    },
    {
      id: 'pin-13',
      landmarkNumber: '13',
      name: 'Labyrinth Collective',
      areaRole: 'Studio Kreatif & Komunitas',
      xPct: 27.6,
      yPct: 59.5,
      densityPct: 63,
      countLabel: '175 pengunjung aktif',
      statusNote: 'Kegiatan workshop berlangsung ramai namun teratur.',
      recommendedAction: 'Pastikan koridor menuju Halte Bus 3 tidak terhalang antrean.',
    },
    {
      id: 'pin-14',
      landmarkNumber: '14',
      name: 'Pacha Alpaca',
      areaRole: 'Zona Edukasi & Taman Tengah',
      xPct: 40.9,
      yPct: 51.8,
      densityPct: 52,
      countLabel: '130 pengunjung keluarga',
      statusNote: 'Arus kunjungan keluarga stabil dan lengang.',
      recommendedAction: 'Jaga jarak aman pengunjung di jalur masuk kandang.',
    },
    {
      id: 'pin-15',
      landmarkNumber: '15',
      name: `Magic Garden • ${tamanZone.name}`,
      areaRole: 'Jalur Alternatif & Halte Bus 4 (Zona Kapasitas)',
      xPct: 44.3,
      yPct: 46.8,
      zoneId: tamanZone.id,
      densityPct: tamanZonePct,
      countLabel: `${tamanZone.current.toLocaleString('id-ID')} / ${tamanZone.max.toLocaleString('id-ID')} check-in (antre ~${tamanZone.queued})`,
      queueEstimate: `~${tamanZone.queued} orang`,
      statusNote: queueRedirected
        ? `Aktif menerima limpahan pengunjung dari Gerbang Timur (#1) ke ${tamanZone.name}.`
        : 'Kapasitas jalur masih longgar dan siap menerima pengalihan.',
      recommendedAction: 'Gunakan jalur ini sebagai rute alternatif utama dari Parking 1 (#1).',
    },
    {
      id: 'pin-16',
      landmarkNumber: '16',
      name: 'Lumeira',
      areaRole: 'Zona Kebugaran & Halte Bus 5',
      xPct: 54.4,
      yPct: 48.0,
      densityPct: 45,
      countLabel: '95 pengunjung aktif',
      statusNote: 'Area tenang dengan sirkulasi keluar-masuk yang lancar.',
      recommendedAction: 'Koordinasi kedatangan shuttle bus di Halte 5.',
    },
    {
      id: 'pin-17',
      landmarkNumber: '17',
      name: 'Hearth',
      areaRole: 'Zona Hutan Utara',
      xPct: 64.7,
      yPct: 35.1,
      densityPct: 34,
      countLabel: '60 pengunjung aktif',
      statusNote: 'Kepadatan rendah, akses jalur utara bebas hambatan.',
      recommendedAction: 'Pertahankan penerangan jalur menjelang petang.',
    },
    {
      id: 'pin-18',
      landmarkNumber: '18',
      name: 'Parking 2 • Pintu Keluar B',
      areaRole: 'Akses Keluar Sisi Timur',
      xPct: 97.4,
      yPct: 53.0,
      densityPct: exitBOpen ? 46 : 92,
      countLabel: exitBOpen ? 'Akses terbuka • Arus keluar lancar' : 'Pintu keluar tertutup sementara',
      accessStatus: exitBOpen ? 'Terbuka' : 'Tertutup Sementara',
      statusNote: exitBOpen
        ? 'Pintu Keluar B terbuka normal untuk mengurai kepadatan sisi timur.'
        : 'Pintu Keluar B tertutup sehingga arus keluar menumpuk di koridor timur.',
      recommendedAction: exitBOpen
        ? 'Pertahankan petugas pengawas di area Parking 2.'
        : 'Segera tugaskan staf membuka dan memeriksa akses Pintu Keluar B.',
    },
    {
      id: 'pin-19',
      landmarkNumber: '19',
      name: 'ProEd Global',
      areaRole: 'Kampus & Ruang Komunitas Timur',
      xPct: 69.8,
      yPct: 44.1,
      densityPct: 41,
      countLabel: '85 pengunjung aktif',
      statusNote: 'Area timur relatif lengang dan mudah diakses.',
      recommendedAction: 'Arahkan kendaraan penjemputan ke sisi Parking 2 (#18) jika terbuka.',
    },
    {
      id: 'pin-20',
      landmarkNumber: '20',
      name: 'Nuanu Park • Koridor Tengah',
      areaRole: 'Area Teras & Jalur Penghubung',
      xPct: 56.5,
      yPct: 62.6,
      densityPct: 56,
      countLabel: '140 pengunjung transit',
      statusNote: 'Arus perpindahan antar zona berjalan lancar.',
      recommendedAction: 'Pastikan rambu arah menuju Pintu Keluar B (#18) tetap terlihat jelas.',
    },
  ];

  const hotspots: MapHotspot[] = rawHotspots.map((item) => ({
    ...item,
    accessStatus: item.accessStatus ?? 'Terbuka',
  }));

  const selectedHotspot = hotspots.find((h) => h.id === activeSelectedId) ?? hotspots[0];
  const selectedIsClosedExit = selectedHotspot.id === 'pin-18' && !exitBOpen;
  const selectedStyle = getCrowdHeatStyle(selectedHotspot.densityPct, selectedIsClosedExit);

  // Map Staff Deployment & Incident look-ups (kept visually distinct from crowd density)
  const getActiveAssignmentsForPin = (pinId: string): StaffAssignment[] => {
    const activeDeps = deployments.filter(
      (d) =>
        d.mapPinId === pinId &&
        d.status !== 'Cancelled' &&
        d.status !== 'Completed' &&
        d.status !== 'Declined',
    );
    return activeDeps.flatMap((d) =>
      d.assignments.filter((a) => a.status !== 'Declined' && a.status !== 'Completed'),
    );
  };

  const selectedZoneCard = deploymentZones.find((z) => z.mapPinId === selectedHotspot.id);
  const selectedAssignedStaff = getActiveAssignmentsForPin(selectedHotspot.id);
  const selectedIncidents = fieldReports.filter((rep) => {
    const loc = rep.location.toLowerCase();
    const name = selectedHotspot.name.toLowerCase();
    if (selectedHotspot.id === 'pin-18' && loc.includes('keluar b')) return true;
    if ((selectedHotspot.id === 'pin-1' || selectedHotspot.id === 'pin-2') && loc.includes('gerbang timur')) return true;
    if (selectedHotspot.id === 'pin-5' && loc.includes('amphitheater')) return true;
    if (selectedHotspot.id === 'pin-20' && loc.includes('koridor')) return true;
    return name.includes(loc);
  });

  const effectiveTilt = viewMode === 'semi3d' ? tiltDeg : 0;
  const effectiveYaw = viewMode === 'semi3d' ? yawDeg : 0;

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (viewMode !== 'semi3d') return;
    if ((e.target as HTMLElement).closest('button')) return;
    dragStartRef.current = { x: e.clientX, y: e.clientY, tilt: tiltDeg, yaw: yawDeg };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    setYawDeg(Math.max(-20, Math.min(20, Math.round(start.yaw + dx * 0.08))));
    setTiltDeg(Math.max(15, Math.min(52, Math.round(start.tilt - dy * 0.12))));
  };

  const handleStagePointerUp = () => {
    dragStartRef.current = null;
  };

  const handleReportSelected = () => {
    onReportSpotToStaff(selectedHotspot);
    setSpotReportedId(selectedHotspot.id);
  };

  return (
    <div className="flex flex-col gap-gutter-md text-left">
      {/* Diagram Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <div
            role="tablist"
            aria-label="Mode sudut pandang peta"
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-light-surface-container-low border border-light-outline-variant"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'semi3d'}
              onClick={() => setViewMode('semi3d')}
              className={`px-3 py-1 rounded-md font-label text-label-sm transition-colors duration-120 whitespace-nowrap ${
                viewMode === 'semi3d'
                  ? 'bg-light-surface-container-lowest text-light-primary border border-light-outline-variant shadow-xs'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Diagram Semi-3D
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'flat'}
              onClick={() => setViewMode('flat')}
              className={`px-3 py-1 rounded-md font-label text-label-sm transition-colors duration-120 whitespace-nowrap ${
                viewMode === 'flat'
                  ? 'bg-light-surface-container-lowest text-light-primary border border-light-outline-variant shadow-xs'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Tampak Atas (2D)
            </button>
          </div>

          {viewMode === 'semi3d' && (
            <>
              <label className="inline-flex items-center gap-gutter-xs px-3 py-1 rounded-lg bg-light-surface-container-low border border-light-outline-variant">
                <span className="font-label text-label-sm text-light-on-surface-variant whitespace-nowrap">
                  Sudut 3D
                </span>
                <input
                  type="range"
                  min={15}
                  max={52}
                  step={1}
                  value={tiltDeg}
                  onChange={(e) => setTiltDeg(Number(e.target.value))}
                  aria-label="Atur kemiringan sudut semi-3D peta"
                  className="w-20 accent-light-primary"
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  setTiltDeg(36);
                  setYawDeg(-4);
                }}
                className="px-3 py-1 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-sm text-light-on-surface hover:bg-light-surface-container whitespace-nowrap"
              >
                Reset Sudut
              </button>
            </>
          )}
        </div>

        {/* Green-to-Red Crowd Scale + Separate Staff Allocation Indicator */}
        <div className="flex flex-wrap items-center gap-gutter-sm font-label text-label-sm text-light-on-surface">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-emerald-500 border border-emerald-700 inline-block" />
            <span>Hijau (Sepi / Aman)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-yellow-400 border border-yellow-600 inline-block" />
            <span>Kuning (Terkendali)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-orange-500 border border-orange-700 inline-block" />
            <span>Oranye (Ramai)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-red-600 border border-red-800 inline-block" />
            <span>Merah (Padat / Tertutup)</span>
          </span>
          <span className="inline-flex items-center gap-1.5 pl-2 border-l border-light-outline-variant">
            <span className="px-1.5 py-0.5 rounded-sm bg-light-primary text-light-on-primary font-mono text-[10px]">
              S
            </span>
            <span>Staf Dikerahkan</span>
          </span>
        </div>
      </div>

      {/* Semi-3D Map Diorama + Selected Hotspot Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-md items-stretch">
        {/* 3D Perspective Stage */}
        <div
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerUp}
          className={`xl:col-span-8 bg-light-surface-container-low border border-light-outline-variant rounded-xl px-gutter-sm sm:px-gutter-lg py-6 sm:py-10 overflow-hidden flex flex-col items-center justify-center gap-3 ${
            viewMode === 'semi3d' ? 'cursor-grab active:cursor-grabbing' : ''
          }`}
        >
          <div className="w-full max-w-2xl" style={{ perspective: '1300px' }}>
            <div
              className="relative w-full aspect-[1098/910] rounded-xl transition-transform duration-150 ease-out"
              style={{
                transformStyle: 'preserve-3d',
                transform: `rotateX(${effectiveTilt}deg) rotateZ(${effectiveYaw}deg)`,
                boxShadow:
                  viewMode === 'semi3d'
                    ? '0 28px 42px -12px rgba(24, 24, 27, 0.35), 0 12px 0 0 #9E988D, 0 14px 0 0 #706B61'
                    : '0 8px 20px -6px rgba(24, 24, 27, 0.16)',
              }}
            >
              {/* Attached Nuanu Estate Map Image as the 3D Base Floor */}
              <div className="absolute inset-0 rounded-xl overflow-hidden border border-light-outline-variant bg-[#D6D2C7]">
                <img
                  src="/assets/aistudio/Screenshot_2026-12-14_at_23.45.48_8f509e78.png"
                  alt="Base floor peta Nuanu dengan 20 titik nomor yang dapat diklik"
                  className="w-full h-full object-fill select-none pointer-events-none"
                />

                {/* Yellow-to-Red Crowd Heat Glows on the Base Floor */}
                {hotspots.map((spot) => {
                  const isClosed = spot.id === 'pin-18' && !exitBOpen;
                  const style = getCrowdHeatStyle(spot.densityPct, isClosed);
                  const heatDiameter = Math.round(54 + spot.densityPct * 0.9);
                  return (
                    <div
                      key={`heat-${spot.id}`}
                      aria-hidden="true"
                      className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none transition-all duration-300"
                      style={{
                        left: `${spot.xPct}%`,
                        top: `${spot.yPct}%`,
                        width: `${heatDiameter}px`,
                        height: `${heatDiameter}px`,
                        background: `radial-gradient(circle, ${style.glowRgba} 0%, ${style.midRgba} 48%, rgba(255,255,255,0) 74%)`,
                      }}
                    />
                  );
                })}

                {/* Redirect Flow Line when queueRedirected is active */}
                {queueRedirected && (
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    aria-hidden="true"
                  >
                    <path
                      d="M 57.9 83.8 Q 57 70 56.5 62.6 T 44.3 46.8"
                      fill="none"
                      stroke="#FACC15"
                      strokeWidth="1"
                      strokeDasharray="2 1.4"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
              </div>

              {/* All 20 Clickable Pinned Numbers Rising as Semi-3D Crowd Pillars */}
              {hotspots.map((spot) => {
                const isSelected = spot.id === selectedHotspot.id;
                const isClosed = spot.id === 'pin-18' && !exitBOpen;
                const style = getCrowdHeatStyle(spot.densityPct, isClosed);
                const pillarHeightPx = Math.round(10 + (spot.densityPct / 100) * 34);
                const isHighDensity = spot.densityPct >= 80 || isClosed;
                const assignedForPin = getActiveAssignmentsForPin(spot.id);
                const assignedCount = assignedForPin.length;

                return (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => handleSelectPin(spot.id)}
                    aria-label={`Titik ${spot.landmarkNumber} ${spot.name}: kepadatan ${spot.densityPct} persen${
                      assignedCount > 0 ? `, ${assignedCount} staf dikerahkan` : ''
                    }`}
                    aria-pressed={isSelected}
                    title={`#${spot.landmarkNumber} ${spot.name} (${isClosed ? 'Tertutup' : `${spot.densityPct}%`})${
                      assignedCount > 0 ? ` • ${assignedCount} Staf` : ''
                    }`}
                    className="absolute group focus-visible:outline-none cursor-pointer"
                    style={{
                      left: `${spot.xPct}%`,
                      top: `${spot.yPct}%`,
                      transformStyle: 'preserve-3d',
                      transform: `translate(-50%, -100%) rotateZ(${-effectiveYaw}deg) rotateX(${-effectiveTilt}deg)`,
                      transformOrigin: '50% 100%',
                      zIndex: isSelected ? 40 : isHighDensity ? 25 : Math.round(spot.yPct / 5),
                    }}
                  >
                    <div className="flex flex-col items-center relative">
                      {/* Expanded Callout on Selected or High Density */}
                      {(isSelected || isHighDensity) && (
                        <span
                          className={`mb-0.5 px-1.5 py-0.5 rounded-md font-mono text-[10px] font-semibold tabular-nums shadow-sm border whitespace-nowrap transition-transform duration-150 ${
                            style.badgeBg
                          } ${style.badgeText} ${
                            isSelected ? 'border-stone-950 scale-110 ring-2 ring-white' : 'border-black/20'
                          }`}
                        >
                          {isClosed ? 'Tutup' : `${spot.densityPct}%`}
                        </span>
                      )}

                      {/* Semi-3D Extruded Heat Column */}
                      <div
                        className="w-2 sm:w-2.5 rounded-t-sm transition-all duration-300"
                        style={{
                          height: `${viewMode === 'semi3d' ? pillarHeightPx : Math.max(6, Math.round(pillarHeightPx * 0.35))}px`,
                          background: `linear-gradient(180deg, ${style.columnTop} 0%, ${style.columnBase} 100%)`,
                          boxShadow: isSelected
                            ? '0 0 0 1.5px #FFFFFF, 0 6px 10px rgba(0,0,0,0.4)'
                            : '1px 3px 6px rgba(0,0,0,0.3)',
                        }}
                      />

                      {/* Clickable Pinned Number Circle + Separate Staff Allocation Indicator */}
                      <div className="relative -mt-1 flex items-center">
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center font-mono text-[11px] font-bold tabular-nums border transition-transform duration-150 ${
                            style.badgeBg
                          } ${style.badgeText} ${
                            isSelected
                              ? 'border-stone-950 ring-2 ring-white scale-115 shadow-md'
                              : 'border-white/90 group-hover:scale-115 shadow-sm'
                          }`}
                        >
                          {spot.landmarkNumber}
                        </span>

                        {assignedCount > 0 && (
                          <span
                            aria-label={`${assignedCount} staf dikerahkan`}
                            className="ml-0.5 px-1.5 h-4 rounded-sm bg-light-primary text-light-on-primary border border-white font-mono text-[9px] font-bold tabular-nums flex items-center gap-0.5 shadow-sm"
                          >
                            <span>S{assignedCount}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <span className="font-body text-label-sm text-light-on-surface-variant text-left self-start">
            Klik nomor titik (1–20) langsung pada peta untuk melihat kepadatan &amp; tindakan, atau seret peta 3D untuk
            memutar sudut.
          </span>
        </div>

        {/* Selected Hotspot Inspector & Quick Actions */}
        <aside
          aria-live="polite"
          className="xl:col-span-4 bg-light-surface-container-low border border-light-outline-variant rounded-xl p-gutter-md flex flex-col justify-between gap-gutter-md text-left"
        >
          <div className="flex flex-col gap-gutter-sm">
            {/* Compact 20-Point Quick Switcher (replaces noisy 20-pill cloud) */}
            <div className="flex items-center gap-1.5 pb-2 border-b border-light-outline-variant">
              <label className="flex-1 min-w-0">
                <span className="sr-only">Pilih titik lokasi 1 sampai 20</span>
                <select
                  value={selectedHotspot.id}
                  onChange={(e) => handleSelectPin(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-1.5 font-body text-label-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                >
                  {hotspots.map((spot) => {
                    const isClosed = spot.id === 'pin-18' && !exitBOpen;
                    return (
                      <option key={`opt-${spot.id}`} value={spot.id}>
                        #{spot.landmarkNumber} {spot.name.split('•')[0].trim()} (
                        {isClosed ? 'Tertutup' : `${spot.densityPct}%`})
                      </option>
                    );
                  })}
                </select>
              </label>
              <button
                type="button"
                aria-label="Titik sebelumnya"
                onClick={() => {
                  const idx = hotspots.findIndex((h) => h.id === selectedHotspot.id);
                  const prev = hotspots[(idx - 1 + hotspots.length) % hotspots.length];
                  if (prev) handleSelectPin(prev.id);
                }}
                className="px-2.5 py-1.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container font-mono text-label-sm"
              >
                ‹
              </button>
              <button
                type="button"
                aria-label="Titik berikutnya"
                onClick={() => {
                  const idx = hotspots.findIndex((h) => h.id === selectedHotspot.id);
                  const next = hotspots[(idx + 1) % hotspots.length];
                  if (next) handleSelectPin(next.id);
                }}
                className="px-2.5 py-1.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container font-mono text-label-sm"
              >
                ›
              </button>
            </div>

            <div className="flex items-start justify-between gap-gutter-sm">
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Titik #{selectedHotspot.landmarkNumber} • {selectedHotspot.areaRole}
                </span>
                <h3 className="font-title text-title-lg text-light-on-surface">{selectedHotspot.name}</h3>
              </div>
              <span
                className={`px-2 py-0.5 rounded-md font-mono text-label-sm font-semibold tabular-nums shrink-0 ${selectedStyle.badgeBg} ${selectedStyle.badgeText}`}
              >
                {selectedHotspot.densityPct}%
              </span>
            </div>

            {/* Crowd Density & Occupancy */}
            <div className="p-gutter-sm rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-1">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-sm text-light-on-surface-variant">Kepadatan &amp; Okupansi</span>
                <span className="font-label text-label-sm text-light-on-surface">{selectedStyle.levelLabel}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-240"
                  style={{
                    width: `${Math.min(100, selectedHotspot.densityPct)}%`,
                    backgroundColor: selectedStyle.columnTop,
                  }}
                />
              </div>
              <span className="font-mono text-body-sm text-light-on-surface tabular-nums pt-0.5">
                {selectedHotspot.countLabel}
              </span>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-light-outline-variant text-label-sm font-body text-light-on-surface-variant">
                <span>Akses: <strong className="text-light-on-surface">{selectedHotspot.accessStatus}</strong></span>
                {selectedHotspot.queueEstimate && (
                  <span>Antrean: <strong className="font-mono text-light-on-surface">{selectedHotspot.queueEstimate}</strong></span>
                )}
              </div>
            </div>

            {/* Staff Allocation & Requirements (Separate from Crowd Density) */}
            <div className="p-gutter-sm rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-sm text-light-primary">Alokasi Staf di Titik Ini</span>
                <span className="px-2 py-0.5 rounded-md bg-primary-soft text-light-primary font-mono text-label-sm tabular-nums">
                  {selectedAssignedStaff.length} / {selectedZoneCard?.targetCount ?? 2} Aktif
                </span>
              </div>

              {selectedZoneCard && (
                <span className="font-body text-label-sm text-light-on-surface-variant">
                  Kebutuhan: <strong className="text-light-on-surface">{selectedZoneCard.requiredSpecialization}</strong>{' '}
                  (Target {selectedZoneCard.targetCount} personel)
                </span>
              )}

              {selectedAssignedStaff.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {selectedAssignedStaff.map((asg) => (
                    <span
                      key={asg.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-light-surface-container-low border border-light-outline-variant font-label text-[11px] text-light-on-surface"
                    >
                      <span className="font-semibold">{asg.staffName}</span>
                      <span className="text-light-primary">({asg.status})</span>
                    </span>
                  ))}
                </div>
              ) : (
                <span className="font-body text-label-sm text-light-on-surface-variant">
                  Belum ada staf dikerahkan ke titik ini.
                </span>
              )}

              {selectedZoneCard && selectedZoneCard.draftStaffIds.length > 0 && (
                <span className="font-body text-label-sm text-light-primary">
                  +{selectedZoneCard.draftStaffIds.length} staf dalam draf (Reserved)
                </span>
              )}
            </div>

            {/* Active Incidents if any */}
            {selectedIncidents.length > 0 && (
              <div className="p-gutter-sm rounded-lg bg-light-error-container border border-light-outline-variant flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-error-container">
                  Insiden Aktif ({selectedIncidents.length})
                </span>
                {selectedIncidents.slice(0, 2).map((inc) => (
                  <span key={inc.id} className="font-body text-label-sm text-light-on-error-container">
                    {inc.timestamp} • {inc.issue}: {inc.notes}
                  </span>
                ))}
              </div>
            )}

            <p className="font-body text-body-sm text-light-on-surface text-left">{selectedHotspot.statusNote}</p>
            <p className="font-body text-body-sm text-light-on-surface-variant text-left">
              Rekomendasi: {selectedHotspot.recommendedAction}
            </p>
          </div>

          <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-light-outline-variant">
            <button
              type="button"
              onClick={() => onDeployToLocation(selectedHotspot)}
              className="w-full inline-flex items-center justify-center gap-gutter-xs px-4 py-2.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                group_add
              </span>
              <span>Deploy Staff to This Location</span>
            </button>

            {selectedHotspot.id === 'pin-1' && (
              <>
                <button
                  type="button"
                  onClick={onToggleQueueRedirect}
                  className="w-full px-4 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm hover:bg-light-surface-container transition-colors"
                >
                  {queueRedirected ? 'Pulihkan Antrean Parking 1' : 'Alihkan ke Magic Garden (#15)'}
                </button>
                <button
                  type="button"
                  onClick={onToggleEntryRestriction}
                  className="w-full px-4 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm hover:bg-light-surface-container transition-colors"
                >
                  {entryRestricted ? 'Buka Pembatasan Gerbang A' : 'Aktifkan Pembatasan Gerbang A'}
                </button>
              </>
            )}

            {selectedHotspot.id === 'pin-18' && (
              <button
                type="button"
                onClick={onToggleExitB}
                className="w-full px-4 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm hover:bg-light-surface-container transition-colors"
              >
                {exitBOpen ? 'Tutup Pintu Keluar B' : 'Buka Pintu Keluar B Sekarang'}
              </button>
            )}

            {selectedHotspot.zoneId && (
              <div className="grid grid-cols-2 gap-gutter-xs">
                <button
                  type="button"
                  onClick={() => onAdjustZoneCheckIn(selectedHotspot.zoneId!, -50)}
                  className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-mono text-label-sm hover:bg-light-surface-container transition-colors"
                >
                  -50 Check-In
                </button>
                <button
                  type="button"
                  onClick={() => onAdjustZoneCheckIn(selectedHotspot.zoneId!, 50)}
                  className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-mono text-label-sm hover:bg-light-surface-container transition-colors"
                >
                  +50 Check-In
                </button>
              </div>
            )}

            {selectedHotspot.id === 'pin-5' && (
              <button
                type="button"
                onClick={onSimulateScan}
                className="w-full px-4 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm hover:bg-light-surface-container transition-colors"
              >
                + Simulasi Scan Masuk Panggung
              </button>
            )}

            <button
              type="button"
              onClick={handleReportSelected}
              className="w-full px-4 py-2 rounded-lg border border-light-primary bg-light-surface-container-lowest text-light-primary font-label text-label-sm hover:bg-primary-soft transition-colors"
            >
              Laporkan Titik #{selectedHotspot.landmarkNumber} ke Staff
            </button>

            {spotReportedId === selectedHotspot.id && (
              <span
                role="status"
                className="font-body text-label-sm text-light-on-secondary-container bg-light-secondary-container px-3 py-1.5 rounded-lg text-left"
              >
                Notifikasi untuk {selectedHotspot.name} telah dikirim ke perangkat staf lapangan.
              </span>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
