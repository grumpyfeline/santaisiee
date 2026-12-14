import React, { useState, useRef } from 'react';
import type {
  VenueConfig,
  DeploymentZone,
  DeploymentRecord,
  FieldReport,
  StaffAssignment,
  ShuttleRouteUnit,
} from '../types/santai';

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
  pausedZoneIds: string[];
  waitMinutesText: string;
  queueRedirected: boolean;
  exitBOpen: boolean;
  gateLanes: '2' | '4' | '6';
  selectedPinId?: string;
  onSelectPin?: (pinId: string) => void;
  deploymentZones: DeploymentZone[];
  deployments: DeploymentRecord[];
  fieldReports: FieldReport[];
  shuttleUnits: ShuttleRouteUnit[];
  isManager?: boolean;
  onDeployToLocation: (hotspot: MapHotspot) => void;
  onToggleQueueRedirect: () => void;
  onToggleExitB: () => void;
  onToggleEntryRestriction: () => void;
  onToggleZoneAccessPause: (zoneId: string) => void;
  onRerouteZoneOverflow: (zoneId: string) => void;
  onSimulateScan: () => void;
  onReportSpotToStaff: (hotspot: MapHotspot) => void;
  onSubmitSituationReport?: (location: string, issue: string, notes: string) => void;
  onOpenShuttleRerouting: () => void;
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
  pausedZoneIds,
  waitMinutesText,
  queueRedirected,
  exitBOpen,
  gateLanes,
  selectedPinId,
  onSelectPin,
  deploymentZones,
  deployments,
  fieldReports,
  shuttleUnits,
  isManager = true,
  onDeployToLocation,
  onToggleQueueRedirect,
  onToggleExitB,
  onToggleEntryRestriction,
  onToggleZoneAccessPause,
  onRerouteZoneOverflow,
  onSimulateScan,
  onReportSpotToStaff,
  onSubmitSituationReport,
  onOpenShuttleRerouting,
}: NuanuSemi3DMapProps) {
  const [viewMode, setViewMode] = useState<'semi3d' | 'flat'>('semi3d');
  const [tiltDeg, setTiltDeg] = useState<number>(36);
  const [yawDeg, setYawDeg] = useState<number>(-4);
  const [internalSelectedId, setInternalSelectedId] = useState<string>('pin-1');
  const [spotReportedId, setSpotReportedId] = useState<string | null>(null);
  const [quickIssue, setQuickIssue] = useState<string>('Kepadatan Pengunjung Tinggi');
  const [quickNotes, setQuickNotes] = useState<string>('');
  const [quickReportSaved, setQuickReportSaved] = useState<string>('');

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

  const isHealix = activeVenue.id === 'nuanu';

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
          ? `Sebagian antrean telah dialihkan ke ${kulinerZone.name} (#15 Magic Garden).`
          : 'Penumpukan pengunjung masuk dari area Parking 1 menuju Junction Park / Biom Land.',
      recommendedAction: entryRestricted
        ? 'Buka kembali Gerbang A saat okupansi turun di bawah batas aman atau aktifkan lebih banyak jalur scan.'
        : queueRedirected
          ? 'Pertahankan pengalihan arus hingga waktu tunggu di bawah 5 menit.'
          : 'Alihkan pengunjung baru ke Magic Garden (#15) atau tambah jalur scan.',
    },
    {
      id: 'pin-2',
      landmarkNumber: '2',
      name: 'Funky Place • Halte Bus 1',
      areaRole: 'Koridor Akses Awal & Titik Transit Shuttle',
      xPct: 38.2,
      yPct: 82.8,
      densityPct: isHealix ? 62 : kulinerZonePct,
      countLabel: isHealix
        ? '165 pengunjung transit menuju koridor instalasi'
        : `${kulinerZone.current.toLocaleString('id-ID')} / ${kulinerZone.max.toLocaleString('id-ID')} check-in`,
      queueEstimate: isHealix ? '~30 orang' : `~${kulinerZone.queued} orang`,
      statusNote: isHealix
        ? 'Arus pengunjung bergerak dari Halte Bus 1 menuju Earth Sentinels dan Biom Land.'
        : `${kulinerZone.name} terpantau stabil.`,
      recommendedAction: 'Siagakan 1 petugas pengarah di jalur penyeberangan bus menuju koridor instalasi.',
    },
    {
      id: 'pin-3',
      landmarkNumber: '3',
      name: isHealix ? 'Aurora Media Park • Koridor Instalasi (9 Area)' : 'Aurora Media Park • Gate A',
      areaRole: isHealix
        ? 'Rangkaian 9 Area Aktivitas Kreatif (Earth Sentinels – Biom Land)'
        : 'Koridor Instalasi Cahaya & Pos Gate A',
      xPct: 27.9,
      yPct: 73.6,
      densityPct: isHealix ? 76 : 71,
      countLabel: isHealix ? '290 pengunjung di jalur instalasi kreatif' : '210 pengunjung aktif',
      accessStatus: entryRestricted ? 'Dibatasi (Gate A)' : 'Terbuka',
      queueEstimate: entryRestricted ? '~95 orang tertahan' : '~45 orang',
      statusNote: isHealix
        ? 'Bagian dari 9 area instalasi & aktivitas pendukung yang membentang dari Earth Sentinels menuju Biom Land.'
        : 'Pengunjung mulai berkumpul menuju pintu masuk panggung dan loket Gate A.',
      recommendedAction: 'Pastikan jalur pejalan kaki dari The Earth Sentinels menuju Biom Land tetap satu arah.',
    },
    {
      id: 'pin-4',
      landmarkNumber: '4',
      name: isHealix ? `The Earth Sentinels • ${tamanZone.name}` : 'The Earth Sentinels',
      areaRole: isHealix
        ? 'Titik Awal Area Instalasi & 9 Zona Aktivitas → Biom Land'
        : 'Zona Patung Ikonik',
      xPct: 22.1,
      yPct: 75.2,
      zoneId: isHealix ? tamanZone.id : undefined,
      densityPct: isHealix ? tamanZonePct : 78,
      countLabel: isHealix
        ? `${tamanZone.current.toLocaleString('id-ID')} / ${tamanZone.max.toLocaleString('id-ID')} di 9 area instalasi`
        : '260 pengunjung aktif',
      queueEstimate: isHealix ? `~${tamanZone.queued} orang` : undefined,
      statusNote: isHealix
        ? 'Kepadatan tinggi di titik awal instalasi & aktivitas pendukung (9 area berbeda hingga Biom Land).'
        : 'Titik foto populer dengan kepadatan sedang-tinggi menjelang malam.',
      recommendedAction: 'Arahkan alur pengunjung mengalir bertahap menuju Junction Park / Biom Land.',
    },
    {
      id: 'pin-5',
      landmarkNumber: '5',
      name: isHealix ? 'Bloomverse Main Stage • Biom Land' : `Amphitheatre • ${primaryZone.name}`,
      areaRole: isHealix
        ? 'Panggung Utama Musik • Kawasan Junction Park / Biom Land (Zona Kapasitas)'
        : 'Panggung Utama Festival (Zona Kapasitas)',
      xPct: 24.4,
      yPct: 79.4,
      zoneId: primaryZone.id,
      densityPct: primaryZonePct,
      countLabel: `${primaryZone.current.toLocaleString('id-ID')} / ${primaryZone.max.toLocaleString('id-ID')} check-in (antre ~${primaryZone.queued})`,
      accessStatus: primaryZonePct >= 95 ? 'Penuh • Akses Diperlambat' : 'Terbuka',
      queueEstimate: `~${primaryZone.queued} orang`,
      statusNote:
        primaryZonePct >= safeThreshold
          ? isHealix
            ? `Bloomverse Main Stage (Biom Land / Junction Park) melewati batas aman ${safeThreshold}%. Perlu perlambatan akses masuk panggung utama musik.`
            : `Melewati batas aman ${safeThreshold}%. Perlu perlambatan akses masuk panggung.`
          : `Kepadatan ${primaryZone.name} masih di bawah batas aman ${safeThreshold}%.`,
      recommendedAction: isHealix
        ? `Perlambat arus masuk dari Earth Sentinels & Junction Park, lalu arahkan limpahan ke Magic Garden (#15).`
        : `Perlambat akses masuk zona panggung atau arahkan ke ${tamanZone.name} (#15).`,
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
      densityPct: 48,
      countLabel: '95 pengunjung aktif',
      statusNote: 'Kunjungan stabil dan lengang di sisi barat daya.',
      recommendedAction: 'Jaga kelancaran akses tangga naik dan area pandang.',
    },
    {
      id: 'pin-8',
      landmarkNumber: '8',
      name: 'Luna Beach Club',
      areaRole: 'Zona Pesisir Barat • Halte Bus 2',
      xPct: 7.5,
      yPct: 81.4,
      densityPct: isHealix ? 56 : 82,
      countLabel: isHealix ? '145 pengunjung pesisir' : '410 pengunjung aktif',
      queueEstimate: isHealix ? '~20 orang' : '~60 orang antre masuk',
      statusNote: isHealix
        ? 'Kunjungan pesisir terkendali; keramaian utama terpusat di Biom Land, Labyrinth Convention Center, dan koridor instalasi.'
        : 'Kepadatan pesisir meningkat tinggi menjelang pertunjukan sore.',
      recommendedAction: 'Pertahankan alur shuttle Halte Bus 2 menuju Labyrinth & Biom Land.',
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
      name: isHealix ? 'Ash • Koridor Penunjang Barat' : `Ash • ${paviliunZone.name}`,
      areaRole: isHealix ? 'Area Transit Kubah Barat' : 'Kubah Pertunjukan • Halte Bus 3 (Zona Kapasitas)',
      xPct: 19.0,
      yPct: 57.7,
      zoneId: isHealix ? undefined : paviliunZone.id,
      densityPct: isHealix ? 54 : paviliunZonePct,
      countLabel: isHealix
        ? '135 pengunjung transit menuju Labyrinth'
        : `${paviliunZone.current.toLocaleString('id-ID')} / ${paviliunZone.max.toLocaleString('id-ID')} check-in`,
      queueEstimate: isHealix ? '~20 orang' : `~${paviliunZone.queued} orang`,
      statusNote: isHealix
        ? 'Pengunjung bergerak dari area Ash menuju sesi indoor di Labyrinth Convention Center (#13).'
        : `Arus penonton di ${paviliunZone.name} berjalan lancar.`,
      recommendedAction: 'Arahkan antrean sesi indoor tertib menuju selasar Labyrinth Convention Center (#13).',
    },
    {
      id: 'pin-12',
      landmarkNumber: '12',
      name: 'Longhouse Gallery',
      areaRole: 'Galeri Pameran Seni',
      xPct: 25.3,
      yPct: 51.3,
      densityPct: 46,
      countLabel: '105 pengunjung aktif',
      statusNote: 'Kepadatan galeri masih sangat nyaman.',
      recommendedAction: 'Dapat menerima limpahan pengunjung dari Labyrinth Convention Center (#13).',
    },
    {
      id: 'pin-13',
      landmarkNumber: '13',
      name: isHealix ? 'Labyrinth Convention Center' : 'Labyrinth Collective',
      areaRole: isHealix
        ? 'Komedi, Diskusi & Hiburan Indoor • Halte Bus 3 (Zona Kapasitas)'
        : 'Studio Kreatif & Komunitas',
      xPct: 27.6,
      yPct: 59.5,
      zoneId: isHealix ? paviliunZone.id : undefined,
      densityPct: isHealix ? paviliunZonePct : 63,
      countLabel: isHealix
        ? `${paviliunZone.current.toLocaleString('id-ID')} / ${paviliunZone.max.toLocaleString('id-ID')} indoor (antre ~${paviliunZone.queued})`
        : '175 pengunjung aktif',
      accessStatus: isHealix && paviliunZonePct >= safeThreshold ? 'Padat • Antrean Indoor' : 'Terbuka',
      queueEstimate: isHealix ? `~${paviliunZone.queued} orang` : undefined,
      statusNote: isHealix
        ? 'Pusat acara komedi, diskusi, dan hiburan indoor Festival Healix; kepadatan mendekati batas ruangan.'
        : 'Kegiatan workshop berlangsung ramai namun teratur.',
      recommendedAction: isHealix
        ? 'Atur antrean masuk sesi komedi & diskusi secara bergelombang serta jaga pintu keluar tetap bebas.'
        : 'Pastikan koridor menuju Halte Bus 3 tidak terhalang antrean.',
    },
    {
      id: 'pin-14',
      landmarkNumber: '14',
      name: 'Pacha Alpaca',
      areaRole: 'Zona Edukasi & Taman Tengah',
      xPct: 40.9,
      yPct: 51.8,
      densityPct: 49,
      countLabel: '115 pengunjung keluarga',
      statusNote: 'Arus kunjungan keluarga stabil dan lengang.',
      recommendedAction: 'Jaga jarak aman pengunjung di jalur masuk kandang.',
    },
    {
      id: 'pin-15',
      landmarkNumber: '15',
      name: isHealix ? `Magic Garden • ${kulinerZone.name}` : `Magic Garden • ${tamanZone.name}`,
      areaRole: 'Jalur Alternatif Penyangga & Halte Bus 4 (Zona Kapasitas)',
      xPct: 44.3,
      yPct: 46.8,
      zoneId: isHealix ? kulinerZone.id : tamanZone.id,
      densityPct: isHealix ? kulinerZonePct : tamanZonePct,
      countLabel: isHealix
        ? `${kulinerZone.current.toLocaleString('id-ID')} / ${kulinerZone.max.toLocaleString('id-ID')} check-in (antre ~${kulinerZone.queued})`
        : `${tamanZone.current.toLocaleString('id-ID')} / ${tamanZone.max.toLocaleString('id-ID')} check-in (antre ~${tamanZone.queued})`,
      queueEstimate: isHealix ? `~${kulinerZone.queued} orang` : `~${tamanZone.queued} orang`,
      statusNote: queueRedirected
        ? 'Aktif menerima limpahan pengunjung & rute shuttle dari titik padat.'
        : 'Kapasitas area penyangga masih longgar (aman) dan siap menerima pengalihan.',
      recommendedAction: 'Gunakan sebagai titik penyangga utama pengalihan antrean & Shuttle Rerouting.',
    },
    {
      id: 'pin-16',
      landmarkNumber: '16',
      name: 'Lumeira • Halte Bus 5',
      areaRole: 'Zona Kebugaran & Penghubung Junction Park',
      xPct: 54.4,
      yPct: 48.0,
      densityPct: 45,
      countLabel: '95 pengunjung aktif',
      statusNote: 'Area tenang dengan sirkulasi keluar-masuk yang lancar.',
      recommendedAction: 'Koordinasi kedatangan shuttle bus di Halte 5 menuju Junction Park.',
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
      name: isHealix ? 'Junction Park / Biom Land • Ujung Koridor Instalasi' : 'Nuanu Park • Koridor Tengah',
      areaRole: isHealix
        ? 'Area Junction Park / Biom Land & 9 Titik Aktivitas Pendukung'
        : 'Area Teras & Jalur Penghubung',
      xPct: 56.5,
      yPct: 62.6,
      densityPct: isHealix ? 81 : 56,
      countLabel: isHealix ? '480 pengunjung di kawasan Junction Park / Biom Land' : '140 pengunjung transit',
      statusNote: isHealix
        ? 'Titik pertemuan arus pengunjung dari 9 area instalasi Earth Sentinels menuju Bloomverse Main Stage di Biom Land.'
        : 'Arus perpindahan antar zona berjalan lancar.',
      recommendedAction: 'Pastikan rambu arah antara Bloomverse Main Stage, Magic Garden (#15), dan Pintu Keluar B (#18) terlihat jelas.',
    },
  ];

  const hotspots: MapHotspot[] = rawHotspots.map((item) => {
    const isZonePaused = item.zoneId ? pausedZoneIds.includes(item.zoneId) : false;
    return {
      ...item,
      accessStatus: isZonePaused ? 'Akses Masuk Ditahan' : item.accessStatus ?? 'Terbuka',
    };
  });

  const selectedHotspot = hotspots.find((h) => h.id === activeSelectedId) ?? hotspots[0];
  const selectedIsClosedExit = selectedHotspot.id === 'pin-18' && !exitBOpen;
  const selectedStyle = getCrowdHeatStyle(selectedHotspot.densityPct, selectedIsClosedExit);
  const selectedZonePaused = selectedHotspot.zoneId ? pausedZoneIds.includes(selectedHotspot.zoneId) : false;
  const reroutedShuttles = shuttleUnits.filter((u) => u.status === 'Rerouted');
  const isBusStopPin = ['pin-1', 'pin-2', 'pin-8', 'pin-11', 'pin-13', 'pin-15', 'pin-16', 'pin-18'].includes(
    selectedHotspot.id,
  );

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
    if (selectedHotspot.id === 'pin-5' && (loc.includes('bloomverse') || loc.includes('biom') || loc.includes('amphitheater'))) return true;
    if (selectedHotspot.id === 'pin-13' && loc.includes('labyrinth')) return true;
    if ((selectedHotspot.id === 'pin-4' || selectedHotspot.id === 'pin-20') && (loc.includes('sentinels') || loc.includes('biom') || loc.includes('koridor'))) return true;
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

                {/* Redirect Flow & Shuttle Rerouting Lines */}
                {(queueRedirected || reroutedShuttles.length > 0) && (
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    aria-hidden="true"
                  >
                    {queueRedirected && (
                      <path
                        d="M 57.9 83.8 Q 57 70 56.5 62.6 T 44.3 46.8"
                        fill="none"
                        stroke="#FACC15"
                        strokeWidth="1"
                        strokeDasharray="2 1.4"
                        strokeLinecap="round"
                      />
                    )}
                    {reroutedShuttles.map((unit) => {
                      const fromSpot = hotspots.find((h) => h.id === unit.bypassPinId);
                      const toSpot = hotspots.find((h) => h.id === unit.targetPinId);
                      if (!fromSpot || !toSpot) return null;
                      const midX = (fromSpot.xPct + toSpot.xPct) / 2;
                      const midY = Math.min(fromSpot.yPct, toSpot.yPct) - 10;
                      return (
                        <path
                          key={`sr-line-${unit.id}`}
                          d={`M ${fromSpot.xPct} ${fromSpot.yPct} Q ${midX} ${midY} ${toSpot.xPct} ${toSpot.yPct}`}
                          fill="none"
                          stroke="#2563EB"
                          strokeWidth="1.2"
                          strokeDasharray="2.2 1.2"
                          strokeLinecap="round"
                        />
                      );
                    })}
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

            {/* Shuttle Stop & Rerouting Indicator if applicable */}
            {isBusStopPin && (
              <div className="p-gutter-sm rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-between gap-2">
                <div className="flex flex-col min-w-0">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Koridor Shuttle Bus
                  </span>
                  <span className="font-body text-label-sm text-light-on-surface-variant truncate">
                    {reroutedShuttles.some(
                      (u) => u.bypassPinId === selectedHotspot.id || u.targetPinId === selectedHotspot.id,
                    )
                      ? 'Pengalihan rute shuttle sedang aktif pada titik ini'
                      : 'Terhubung dengan rute Bus Loop venue'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onOpenShuttleRerouting}
                  className="px-2.5 py-1 rounded-md border border-light-outline-variant bg-light-surface-container-low font-label text-label-sm text-light-primary hover:bg-light-surface-container whitespace-nowrap shrink-0"
                >
                  Shuttle Rerouting →
                </button>
              </div>
            )}

            <p className="font-body text-body-sm text-light-on-surface text-left">{selectedHotspot.statusNote}</p>
            <p className="font-body text-body-sm text-light-on-surface-variant text-left">
              Rekomendasi: {selectedHotspot.recommendedAction}
            </p>
          </div>

          <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-light-outline-variant">
            {isManager ? (
              <>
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
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs">
                    <button
                      type="button"
                      onClick={() => onToggleZoneAccessPause(selectedHotspot.zoneId!)}
                      className={`px-3 py-2 rounded-lg border font-label text-label-sm transition-colors ${
                        selectedZonePaused
                          ? 'border-light-primary bg-primary-soft text-light-primary'
                          : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container'
                      }`}
                    >
                      {selectedZonePaused ? 'Buka Akses Masuk Zona' : 'Tahan Akses Masuk Zona'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRerouteZoneOverflow(selectedHotspot.zoneId!)}
                      className="px-3 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm hover:bg-light-surface-container transition-colors"
                    >
                      Alihkan Arus ke Zona Longgar
                    </button>
                  </div>
                )}

                {selectedHotspot.id === 'pin-5' && (
                  <button
                    type="button"
                    onClick={onSimulateScan}
                    className="w-full px-4 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm hover:bg-light-surface-container transition-colors"
                  >
                    Catat 1 Pemindaian Masuk Panggung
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
              </>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!quickNotes.trim()) return;
                  onSubmitSituationReport?.(selectedHotspot.name, quickIssue, quickNotes.trim());
                  setQuickNotes('');
                  setQuickReportSaved(`Laporan situasi di #${selectedHotspot.landmarkNumber} terkirim ke Manager.`);
                }}
                className="flex flex-col gap-2 p-2.5 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant"
              >
                <span className="font-label text-label-sm text-light-primary">
                  Lapor Situasi Titik #{selectedHotspot.landmarkNumber}
                </span>
                <select
                  aria-label="Jenis kendala lapangan"
                  value={quickIssue}
                  onChange={(e) => setQuickIssue(e.target.value)}
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-2.5 py-1.5 font-body text-label-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                >
                  <option value="Kepadatan Pengunjung Tinggi">Kepadatan Pengunjung Tinggi</option>
                  <option value="Pintu Keluar Tertutup / Terhambat">Pintu Keluar Tertutup / Terhambat</option>
                  <option value="Antrean Pemindaian Melambat">Antrean Pemindaian Melambat</option>
                  <option value="Butuh Penambahan Staf">Butuh Penambahan Staf</option>
                </select>
                <input
                  type="text"
                  value={quickNotes}
                  onChange={(e) => setQuickNotes(e.target.value)}
                  placeholder="Tulis kondisi singkat di titik ini..."
                  required
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low px-2.5 py-1.5 font-body text-label-sm text-light-on-surface focus:border-light-primary focus:outline-none"
                />
                <button
                  type="submit"
                  className="w-full px-3.5 py-2 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container transition-colors"
                >
                  Kirim Laporan Situasi
                </button>
                {quickReportSaved && (
                  <span
                    role="status"
                    className="font-body text-[11px] text-light-on-secondary-container bg-light-secondary-container px-2.5 py-1.5 rounded"
                  >
                    {quickReportSaved}
                  </span>
                )}
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
