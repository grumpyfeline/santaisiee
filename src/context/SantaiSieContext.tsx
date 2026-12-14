import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { sanitizeBoundedString, clampInteger, LIMITS, EMAIL_REGEX } from '../utils/validation';
import type {
  AppRoute,
  UserRole,
  VenueId,
  UserAccount,
  VenueConfig,
  ScanLogEntry,
  StaffTask,
  FieldReport,
  DemoRequestPayload,
  StaffMember,
  DeploymentZone,
  DeploymentRecord,
  StaffNotificationItem,
  DeploymentActivityEntry,
  DeploymentPriority,
  StaffSpecialization,
  DeploymentStatus,
  StaffAssignment,
  ShuttleStopOption,
  ShuttleRouteUnit,
  ShuttleRerouteLog,
} from '../types/santai';
import {
  createInitialStaffPool,
  createInitialDeploymentZones,
  createInitialDeployments,
  createInitialNotifications,
  createInitialActivityTimeline,
} from '../data/deploymentDefaults';
import { createInitialShuttleUnits, getShuttleStopsForVenue } from '../data/shuttleDefaults';

const STORAGE_KEY = 'santai_sie_dummy_db_v1';

interface VenueOperationalState {
  safeThreshold: number;
  entryRestricted: boolean;
  pausedZoneIds: string[];
  gateLanes: '2' | '4' | '6';
  exitBOpen: boolean;
  queueRedirected: boolean;
  staffNotified: boolean;
  latestStaffAlert: { title: string; body: string; time: string };
  scanLogs: ScanLogEntry[];
  tasks: StaffTask[];
  fieldReports: FieldReport[];
  staffPool: StaffMember[];
  deploymentZones: DeploymentZone[];
  deployments: DeploymentRecord[];
  staffNotifications: StaffNotificationItem[];
  deploymentActivity: DeploymentActivityEntry[];
  shuttleUnits: ShuttleRouteUnit[];
  shuttleRerouteLogs: ShuttleRerouteLog[];
}

interface StoredDemoRequest {
  id: string;
  nama: string;
  venue: string;
  email: string;
  kapasitas: number;
  createdAt: string;
}

interface DummyDatabaseSnapshot {
  activeVenueId: VenueId;
  activeRole: UserRole;
  currentUser: UserAccount | null;
  accounts: UserAccount[];
  venues: Record<VenueId, VenueConfig>;
  venueStates: Record<VenueId, VenueOperationalState>;
  demoRequests: StoredDemoRequest[];
}

const INITIAL_VENUES: Record<VenueId, VenueConfig> = {
  nuanu: {
    id: 'nuanu',
    name: 'Festival Healix • Nuanu',
    eventSubtitle: 'Hari ke-1 • Festival Healix',
    ticketAllocation: 5000,
    ticketsSold: 4500,
    recentIncrement: 142,
    openZonesCount: 4,
    zones: [
      {
        id: 'amphi',
        name: 'Bloomverse Main Stage (Biom Land / Junction Park)',
        current: 1840,
        max: 2000,
        queued: 180,
      },
      {
        id: 'paviliun',
        name: 'Labyrinth Convention Center (Indoor)',
        current: 696,
        max: 800,
        queued: 95,
      },
      {
        id: 'taman',
        name: 'Koridor Instalasi: Earth Sentinels – Biom Land (9 Area)',
        current: 936,
        max: 1200,
        queued: 75,
      },
      {
        id: 'kuliner',
        name: 'Area Penyangga: Magic Garden & Kuliner',
        current: 220,
        max: 500,
        queued: 15,
      },
    ],
    charts: {
      all: {
        id: 'all',
        label: 'Semua Zona Healix (Maks 4.500)',
        max: 4500,
        peak: 'Puncak: 18:00 (3.692)',
        points: [
          { hour: '10:00', val: 1020 },
          { hour: '12:00', val: 1840 },
          { hour: '14:00', val: 2490 },
          { hour: '16:00', val: 3260 },
          { hour: '18:00', val: 3692 },
          { hour: '20:00', val: 3910 },
        ],
      },
      amphi: {
        id: 'amphi',
        label: 'Bloomverse Main Stage • Biom Land (Maks 2.000)',
        max: 2000,
        peak: 'Puncak: 20:00 (1.840)',
        points: [
          { hour: '10:00', val: 320 },
          { hour: '12:00', val: 640 },
          { hour: '14:00', val: 950 },
          { hour: '16:00', val: 1410 },
          { hour: '18:00', val: 1740 },
          { hour: '20:00', val: 1840 },
        ],
      },
      kriya: {
        id: 'kriya',
        label: 'Labyrinth Convention Center (Maks 800)',
        max: 800,
        peak: 'Puncak: 18:00 (696)',
        points: [
          { hour: '10:00', val: 210 },
          { hour: '12:00', val: 390 },
          { hour: '14:00', val: 540 },
          { hour: '16:00', val: 620 },
          { hour: '18:00', val: 696 },
          { hour: '20:00', val: 680 },
        ],
      },
      taman: {
        id: 'taman',
        label: 'Koridor Instalasi Earth Sentinels–Biom Land (Maks 1.200)',
        max: 1200,
        peak: 'Puncak: 18:00 (936)',
        points: [
          { hour: '10:00', val: 280 },
          { hour: '12:00', val: 520 },
          { hour: '14:00', val: 740 },
          { hour: '16:00', val: 860 },
          { hour: '18:00', val: 936 },
          { hour: '20:00', val: 890 },
        ],
      },
    },
  },
  'bali-arts': {
    id: 'bali-arts',
    name: 'Bali Creative Week',
    eventSubtitle: 'Hari ke-2 • Bali Creative Week',
    ticketAllocation: 3800,
    ticketsSold: 3200,
    recentIncrement: 96,
    openZonesCount: 4,
    zones: [
      { id: 'garuda', name: 'Main Stage Garuda', current: 1080, max: 1200, queued: 125 },
      { id: 'kriya', name: 'Galeri Kriya', current: 420, max: 700, queued: 45 },
      { id: 'pasar', name: 'Pasar Desain', current: 440, max: 800, queued: 30 },
      { id: 'pesisir', name: 'Plaza Pesisir', current: 240, max: 500, queued: 20 },
    ],
    charts: {
      all: {
        id: 'all',
        label: 'Semua Zona (Maks 3.200)',
        max: 3200,
        peak: 'Puncak: 18:00 (2.180)',
        points: [
          { hour: '10:00', val: 640 },
          { hour: '12:00', val: 1120 },
          { hour: '14:00', val: 1560 },
          { hour: '16:00', val: 1890 },
          { hour: '18:00', val: 2180 },
          { hour: '20:00', val: 2040 },
        ],
      },
      garuda: {
        id: 'garuda',
        label: 'Main Stage Garuda (Maks 1.200)',
        max: 1200,
        peak: 'Puncak: 18:00 (1.080)',
        points: [
          { hour: '10:00', val: 240 },
          { hour: '12:00', val: 490 },
          { hour: '14:00', val: 720 },
          { hour: '16:00', val: 910 },
          { hour: '18:00', val: 1080 },
          { hour: '20:00', val: 1020 },
        ],
      },
      kriya: {
        id: 'kriya',
        label: 'Galeri Kriya (Maks 700)',
        max: 700,
        peak: 'Puncak: 14:00 (510)',
        points: [
          { hour: '10:00', val: 180 },
          { hour: '12:00', val: 340 },
          { hour: '14:00', val: 510 },
          { hour: '16:00', val: 460 },
          { hour: '18:00', val: 420 },
          { hour: '20:00', val: 310 },
        ],
      },
    },
  },
};

const DUMMY_SCAN_LOGS_BY_VENUE: Record<VenueId, ScanLogEntry[]> = {
  nuanu: [
    {
      id: 'scan-nuanu-1',
      time: '18:14:22',
      gate: 'Junction Park → Biom Land #02',
      ticketCategory: 'Day Pass Reguler',
      status: 'Masuk',
    },
    {
      id: 'scan-nuanu-2',
      time: '18:14:09',
      gate: 'Labyrinth Convention Center #01',
      ticketCategory: 'VIP Healix',
      status: 'Masuk',
    },
    {
      id: 'scan-nuanu-3',
      time: '18:13:51',
      gate: 'Pintu Utara / Magic Garden #01',
      ticketCategory: 'Day Pass Reguler',
      status: 'Keluar',
    },
    {
      id: 'scan-nuanu-4',
      time: '18:13:18',
      gate: 'Bloomverse Main Stage VIP #01',
      ticketCategory: 'VIP Healix',
      status: 'Masuk',
    },
    {
      id: 'scan-nuanu-5',
      time: '18:12:44',
      gate: 'Koridor Earth Sentinels #02',
      ticketCategory: 'Weekend Pass',
      status: 'Masuk',
    },
    {
      id: 'scan-nuanu-6',
      time: '18:12:05',
      gate: 'Gerbang Timur #01',
      ticketCategory: 'Day Pass Reguler',
      status: 'Masuk',
    },
  ],
  'bali-arts': [
    {
      id: 'scan-bali-1',
      time: '18:15:10',
      gate: 'Gerbang Utama Garuda #01',
      ticketCategory: 'Creative Pass',
      status: 'Masuk',
    },
    {
      id: 'scan-bali-2',
      time: '18:14:48',
      gate: 'Galeri Kriya #01',
      ticketCategory: 'VIP Kurator',
      status: 'Masuk',
    },
    {
      id: 'scan-bali-3',
      time: '18:14:12',
      gate: 'Plaza Pesisir #01',
      ticketCategory: 'Day Pass',
      status: 'Keluar',
    },
    {
      id: 'scan-bali-4',
      time: '18:13:37',
      gate: 'Gerbang Utama Garuda #02',
      ticketCategory: 'Creative Pass',
      status: 'Masuk',
    },
    {
      id: 'scan-bali-5',
      time: '18:12:59',
      gate: 'Pasar Desain #01',
      ticketCategory: 'Day Pass',
      status: 'Masuk',
    },
  ],
};

const DUMMY_TASKS_BY_VENUE: Record<VenueId, StaffTask[]> = {
  nuanu: [
    {
      id: 'task-nuanu-1',
      title: 'Atur Arus Masuk Bloomverse Main Stage (Biom Land / Junction Park)',
      subtitle: 'Prioritas Tinggi • Kepadatan 92% • Ditugaskan oleh Raka P.',
      done: false,
    },
    {
      id: 'task-nuanu-2',
      title: 'Buka Jalur Antrean Indoor Labyrinth Convention Center',
      subtitle: 'Sesi komedi & diskusi indoor mencapai 87% kapasitas',
      done: false,
    },
    {
      id: 'task-nuanu-3',
      title: 'Siapkan Penunjuk Arah 9 Area Instalasi (Earth Sentinels – Biom Land)',
      subtitle: 'Pengaturan arus satu arah dan pengalihan menuju Magic Garden',
      done: true,
    },
    {
      id: 'task-nuanu-4',
      title: 'Periksa Akses Pintu Keluar B',
      subtitle: 'Pastikan jalur evakuasi sisi timur bebas hambatan',
      done: false,
    },
  ],
  'bali-arts': [
    {
      id: 'task-bali-1',
      title: 'Pantau Antrean Main Stage Garuda',
      subtitle: 'Prioritas Tinggi • Koordinasi Pintu Utama',
      done: false,
    },
    {
      id: 'task-bali-2',
      title: 'Buka Jalur Cepat Pengunjung Galeri Kriya',
      subtitle: 'Kurangi antrean tiket VIP Kurator & rombongan',
      done: true,
    },
    {
      id: 'task-bali-3',
      title: 'Cek Penerangan Jalur Keluar Plaza Pesisir',
      subtitle: 'Persiapan arus keluar sesi malam pukul 19:00',
      done: false,
    },
  ],
};

const DUMMY_REPORTS_BY_VENUE: Record<VenueId, FieldReport[]> = {
  nuanu: [
    {
      id: 'rep-nuanu-1',
      timestamp: '18:10 WIB',
      location: 'Pintu Keluar B',
      issue: 'Pintu Keluar Tertutup / Terhambat',
      notes: 'Terkunci sementara karena perbaikan pagar pembatas.',
    },
    {
      id: 'rep-nuanu-2',
      timestamp: '18:04 WIB',
      location: 'Labyrinth Convention Center',
      issue: 'Kepadatan Pengunjung Tinggi',
      notes: 'Penonton sesi komedi & diskusi indoor memadati selasar masuk Labyrinth Convention Center.',
    },
    {
      id: 'rep-nuanu-3',
      timestamp: '17:52 WIB',
      location: 'Earth Sentinels – Biom Land',
      issue: 'Butuh Penambahan Staf',
      notes: 'Arus padat di 9 area instalasi kreatif dari Earth Sentinels hingga Junction Park / Biom Land.',
    },
  ],
  'bali-arts': [
    {
      id: 'rep-bali-1',
      timestamp: '18:08 WIB',
      location: 'Main Stage Garuda',
      issue: 'Kepadatan Pengunjung Tinggi',
      notes: 'Area Main Stage Garuda terisi 90%, arus masuk diperlambat bertahap.',
    },
    {
      id: 'rep-bali-2',
      timestamp: '17:45 WIB',
      location: 'Gerbang Timur',
      issue: 'Antrean Pemindaian Melambat',
      notes: 'Satu pemindai QR cadangan sudah diaktifkan oleh tim gerbang.',
    },
  ],
};

const INITIAL_ACCOUNTS: UserAccount[] = [
  { name: 'Raka Pratama', username: 'raka_nuanu', password: 'password123' },
  { name: 'Sinta Dewi', username: 'crew_gerbang', password: 'password123' },
];

const INITIAL_DEMO_REQUESTS: StoredDemoRequest[] = [
  {
    id: 'demo-1',
    nama: 'Nadia Kusuma',
    venue: 'Nusa Dua Cultural Park',
    email: 'nadia@nusaduapark.id',
    kapasitas: 6500,
    createdAt: '2026-12-14T09:30:00Z',
  },
  {
    id: 'demo-2',
    nama: 'Dimas Mahendra',
    venue: 'Ubud Jazz Pavilion',
    email: 'dimas@ubudjazz.co.id',
    kapasitas: 3200,
    createdAt: '2026-12-14T10:15:00Z',
  },
  {
    id: 'demo-3',
    nama: 'Tari Wijaya',
    venue: 'Surya Art & Music Space',
    email: 'tari@suryaartspace.id',
    kapasitas: 4800,
    createdAt: '2026-12-14T11:00:00Z',
  },
];

const DEFAULT_ALERT = {
  title: 'Notifikasi Real-time: Kepadatan Biom Land & Labyrinth Convention Center',
  body: 'Kepadatan tinggi terpantau di Bloomverse Main Stage (Biom Land 92%), Labyrinth Convention Center (87%), serta 9 titik instalasi Earth Sentinels–Biom Land. Arahkan limpahan ke Magic Garden (#15) dan periksa Pintu Keluar B.',
  time: '18:14 WIB',
};

function createInitialVenueOp(venueId: VenueId): VenueOperationalState {
  return {
    safeThreshold: 85,
    entryRestricted: false,
    pausedZoneIds: [],
    gateLanes: '2',
    exitBOpen: false,
    queueRedirected: false,
    staffNotified: false,
    latestStaffAlert: { ...DEFAULT_ALERT },
    scanLogs: DUMMY_SCAN_LOGS_BY_VENUE[venueId].map((s) => ({ ...s })),
    tasks: DUMMY_TASKS_BY_VENUE[venueId].map((t) => ({ ...t })),
    fieldReports: DUMMY_REPORTS_BY_VENUE[venueId].map((r) => ({ ...r })),
    staffPool: createInitialStaffPool(venueId),
    deploymentZones: createInitialDeploymentZones(venueId),
    deployments: createInitialDeployments(venueId),
    staffNotifications: createInitialNotifications(venueId),
    deploymentActivity: createInitialActivityTimeline(venueId),
    shuttleUnits: createInitialShuttleUnits(venueId),
    shuttleRerouteLogs: [],
  };
}

function createInitialDb(): DummyDatabaseSnapshot {
  return {
    activeVenueId: 'nuanu',
    activeRole: 'admin',
    currentUser: INITIAL_ACCOUNTS[0],
    accounts: INITIAL_ACCOUNTS.map((a) => ({ ...a })),
    venues: {
      nuanu: {
        ...INITIAL_VENUES.nuanu,
        zones: INITIAL_VENUES.nuanu.zones.map((z) => ({ ...z })),
      },
      'bali-arts': {
        ...INITIAL_VENUES['bali-arts'],
        zones: INITIAL_VENUES['bali-arts'].zones.map((z) => ({ ...z })),
      },
    },
    venueStates: {
      nuanu: createInitialVenueOp('nuanu'),
      'bali-arts': createInitialVenueOp('bali-arts'),
    },
    demoRequests: INITIAL_DEMO_REQUESTS.map((d) => ({ ...d })),
  };
}

function mergeVenueWithFallback(parsedVenue: VenueConfig | undefined, fallbackVenue: VenueConfig): VenueConfig {
  if (!parsedVenue) return fallbackVenue;
  // Upgrade legacy Healix placeholder zone names automatically if cached in localStorage
  const hasLegacyHealixZones =
    fallbackVenue.id === 'nuanu' &&
    Array.isArray(parsedVenue.zones) &&
    parsedVenue.zones.some((z) => z.name === 'Amphitheater Utama' || z.name === 'Paviliun Healix');

  if (hasLegacyHealixZones) {
    return {
      ...fallbackVenue,
      zones: fallbackVenue.zones.map((z) => ({ ...z })),
      charts: fallbackVenue.charts,
    };
  }

  return {
    ...fallbackVenue,
    ...parsedVenue,
    charts: fallbackVenue.charts,
    ticketAllocation:
      typeof parsedVenue.ticketAllocation === 'number'
        ? parsedVenue.ticketAllocation
        : fallbackVenue.ticketAllocation,
    zones: (Array.isArray(parsedVenue.zones) ? parsedVenue.zones : fallbackVenue.zones).map((z, idx) => {
      const fbZone = fallbackVenue.zones.find((fz) => fz.id === z.id) ?? fallbackVenue.zones[idx];
      return {
        ...z,
        queued: typeof z.queued === 'number' ? z.queued : (fbZone?.queued ?? 25),
      };
    }),
  };
}

function mergeVenueStateWithFallback(
  parsedOp: Partial<VenueOperationalState> | undefined,
  fallbackOp: VenueOperationalState,
): VenueOperationalState {
  if (!parsedOp) return fallbackOp;
  const hasLegacyDeploymentZones =
    Array.isArray(parsedOp.deploymentZones) &&
    parsedOp.deploymentZones.some((dz) => dz.locationName === 'Amphitheatre' && dz.issue.includes('Amphitheater Utama'));

  return {
    ...fallbackOp,
    ...parsedOp,
    latestStaffAlert: parsedOp.latestStaffAlert ?? fallbackOp.latestStaffAlert,
    scanLogs: Array.isArray(parsedOp.scanLogs) ? parsedOp.scanLogs : fallbackOp.scanLogs,
    tasks: Array.isArray(parsedOp.tasks) ? parsedOp.tasks : fallbackOp.tasks,
    fieldReports: Array.isArray(parsedOp.fieldReports) ? parsedOp.fieldReports : fallbackOp.fieldReports,
    staffPool:
      Array.isArray(parsedOp.staffPool) && parsedOp.staffPool.length > 0 ? parsedOp.staffPool : fallbackOp.staffPool,
    deploymentZones:
      !hasLegacyDeploymentZones && Array.isArray(parsedOp.deploymentZones) && parsedOp.deploymentZones.length > 0
        ? parsedOp.deploymentZones.map((dz, idx) => ({
            ...fallbackOp.deploymentZones[idx],
            ...dz,
            draftStaffIds: Array.isArray(dz.draftStaffIds) ? dz.draftStaffIds : [],
            draftTitle: typeof dz.draftTitle === 'string' ? dz.draftTitle : `Penugasan ${dz.locationName}`,
            draftInstructions: typeof dz.draftInstructions === 'string' ? dz.draftInstructions : '',
            draftNotes: typeof dz.draftNotes === 'string' ? dz.draftNotes : '',
          }))
        : fallbackOp.deploymentZones,
    deployments: Array.isArray(parsedOp.deployments) ? parsedOp.deployments : fallbackOp.deployments,
    staffNotifications: Array.isArray(parsedOp.staffNotifications)
      ? parsedOp.staffNotifications
      : fallbackOp.staffNotifications,
    deploymentActivity:
      Array.isArray(parsedOp.deploymentActivity) && parsedOp.deploymentActivity.length > 0
        ? parsedOp.deploymentActivity
        : fallbackOp.deploymentActivity,
    pausedZoneIds: Array.isArray(parsedOp.pausedZoneIds) ? parsedOp.pausedZoneIds : fallbackOp.pausedZoneIds,
    shuttleUnits:
      !hasLegacyDeploymentZones && Array.isArray(parsedOp.shuttleUnits) && parsedOp.shuttleUnits.length > 0
        ? parsedOp.shuttleUnits
        : fallbackOp.shuttleUnits,
    shuttleRerouteLogs: Array.isArray(parsedOp.shuttleRerouteLogs)
      ? parsedOp.shuttleRerouteLogs
      : fallbackOp.shuttleRerouteLogs,
  };
}

function loadDummyDb(): DummyDatabaseSnapshot {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialDb();
    const parsed = JSON.parse(raw) as Partial<DummyDatabaseSnapshot>;
    const fallback = createInitialDb();
    return {
      activeVenueId: parsed.activeVenueId === 'bali-arts' ? 'bali-arts' : 'nuanu',
      activeRole: parsed.activeRole === 'staff' ? 'staff' : 'admin',
      currentUser: parsed.currentUser ?? fallback.currentUser,
      accounts: Array.isArray(parsed.accounts) && parsed.accounts.length > 0 ? parsed.accounts : fallback.accounts,
      venues: {
        nuanu: mergeVenueWithFallback(parsed.venues?.nuanu, fallback.venues.nuanu),
        'bali-arts': mergeVenueWithFallback(parsed.venues?.['bali-arts'], fallback.venues['bali-arts']),
      },
      venueStates: {
        nuanu: mergeVenueStateWithFallback(parsed.venueStates?.nuanu, fallback.venueStates.nuanu),
        'bali-arts': mergeVenueStateWithFallback(parsed.venueStates?.['bali-arts'], fallback.venueStates['bali-arts']),
      },
      demoRequests: Array.isArray(parsed.demoRequests) ? parsed.demoRequests : fallback.demoRequests,
    };
  } catch {
    return createInitialDb();
  }
}

function formatWibTime(): string {
  return new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':') + ' WIB';
}

function deriveDeploymentStatus(assignments: StaffAssignment[], currentStatus: DeploymentStatus): DeploymentStatus {
  if (currentStatus === 'Cancelled') return 'Cancelled';
  if (assignments.length === 0) return 'Awaiting Response';
  if (assignments.every((a) => a.status === 'Declined')) return 'Declined';
  if (assignments.every((a) => a.status === 'Completed' || a.status === 'Declined')) {
    return assignments.some((a) => a.status === 'Completed') ? 'Completed' : 'Declined';
  }
  if (assignments.some((a) => a.status === 'In Progress')) return 'In Progress';
  if (assignments.some((a) => a.status === 'On Site')) return 'On Site';
  if (assignments.some((a) => a.status === 'Accepted')) return 'Accepted';
  return 'Awaiting Response';
}

function getInitialRoute(): AppRoute {
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.replace('#', '').toLowerCase();
  const target = hash || path;
  if (target.includes('auth')) return 'auth';
  if (target.includes('capacity')) return 'capacity';
  if (target.includes('diagram') || target.includes('venue-diagram')) return 'venue-diagram';
  if (target.includes('crowd') || target.includes('queue')) return 'crowd-queue';
  if (target.includes('staff')) return 'staff';
  return 'landing';
}

interface SantaiSieContextValue {
  route: AppRoute;
  navigate: (next: AppRoute, sectionHash?: string) => void;
  selectedMapPinId: string;
  setSelectedMapPinId: (pinId: string) => void;
  activeVenueId: VenueId;
  setActiveVenueId: (id: VenueId) => void;
  venues: Record<VenueId, VenueConfig>;
  activeVenue: VenueConfig;
  safeThreshold: number;
  setSafeThreshold: (val: number) => void;
  updateZoneMax: (zoneId: string, newMax: number) => void;
  pausedZoneIds: string[];
  toggleZoneAccessPause: (zoneId: string) => void;
  rerouteZoneOverflow: (fromZoneId: string, toZoneId?: string) => { ok: boolean; message: string };
  recordGateScan: (payload: {
    gate: string;
    ticketCategory: string;
    status: 'Masuk' | 'Keluar';
    batchCount?: number;
    zoneId?: string;
  }) => void;
  processQueueBatchAtGate: (zoneId?: string, count?: number) => void;
  entryRestricted: boolean;
  toggleEntryRestriction: () => void;
  gateLanes: '2' | '4' | '6';
  setGateLanes: (lanes: '2' | '4' | '6') => void;
  waitMinutesText: string;
  exitBOpen: boolean;
  toggleExitB: () => void;
  queueRedirected: boolean;
  toggleQueueRedirect: () => void;
  staffNotified: boolean;
  sendStaffNotification: (custom?: { title: string; body: string }) => void;
  latestStaffAlert: { title: string; body: string; time: string };
  scanLogs: ScanLogEntry[];
  simulateScan: () => void;
  tasks: StaffTask[];
  toggleTask: (taskId: string) => void;
  fieldReports: FieldReport[];
  submitFieldReport: (location: string, issue: string, notes: string) => void;
  submitDemoRequest: (payload: DemoRequestPayload) => { ok: boolean; message: string };
  seedDummyDatabase: () => { ok: boolean; message: string };
  currentUser: UserAccount | null;
  activeRole: UserRole;
  isManager: boolean;
  setActiveRole: (role: UserRole) => void;
  loginUser: (username: string, password: string) => boolean;
  registerAccount: (name: string, username: string, password: string) => { ok: boolean; message: string };
  selectRoleAndEnter: (role: UserRole) => void;
  logoutToAuth: () => void;
  /* Staff Deployment Integrated State & Actions */
  staffPool: StaffMember[];
  deploymentZones: DeploymentZone[];
  deployments: DeploymentRecord[];
  staffNotifications: StaffNotificationItem[];
  deploymentActivity: DeploymentActivityEntry[];
  assignStaffToZoneDraft: (staffId: string, zoneId: string) => { ok: boolean; message?: string };
  moveStaffBetweenZoneDrafts: (staffId: string, fromZoneId: string, toZoneId: string) => void;
  removeStaffFromZoneDraft: (staffId: string, zoneId: string) => void;
  saveDeploymentDraft: (
    zoneId: string,
    patch: {
      draftTitle: string;
      draftInstructions: string;
      draftNotes: string;
      priority: DeploymentPriority;
      requiredSpecialization: StaffSpecialization;
      targetCount: number;
      issue?: string;
      linkedReportId?: string;
    },
  ) => void;
  cancelZoneDraft: (zoneId: string) => void;
  createDeploymentZone: (payload: {
    mapPinId: string;
    mapPointNumber: string;
    locationName: string;
    issue?: string;
    requiredSpecialization?: StaffSpecialization;
    targetCount?: number;
    priority?: DeploymentPriority;
    linkedReportId?: string;
  }) => string;
  confirmDeployStaff: (
    zoneId: string,
    config: {
      title: string;
      instructions: string;
      notes: string;
      priority: DeploymentPriority;
      requiredSpecialization: StaffSpecialization;
      targetCount: number;
      linkedReportId?: string;
    },
  ) => { ok: boolean; message: string; deploymentId?: string };
  respondToAssignment: (
    deploymentId: string,
    assignmentId: string,
    response: 'accept' | 'decline',
    reason?: string,
  ) => void;
  updateAssignmentProgress: (
    deploymentId: string,
    assignmentId: string,
    stage: 'onsite' | 'in_progress' | 'completed',
    completionNotes?: string,
  ) => void;
  cancelDeployment: (deploymentId: string) => void;
  reassignDeploymentStaff: (
    deploymentId: string,
    newStaffId: string,
    replaceAssignmentId?: string,
  ) => { ok: boolean; message: string };
  markNotificationRead: (notificationId: string) => void;
  /* Shuttle Rerouting State & Actions */
  shuttleStops: ShuttleStopOption[];
  shuttleUnits: ShuttleRouteUnit[];
  shuttleRerouteLogs: ShuttleRerouteLog[];
  applyShuttleReroute: (payload: {
    unitId: string;
    bypassStopId: string;
    targetStopId: string;
    reason: string;
    notifyStaff?: boolean;
  }) => { ok: boolean; message: string };
  restoreShuttleRoute: (unitId: string) => void;
}

const SantaiSieContext = createContext<SantaiSieContextValue | null>(null);

export function SantaiSieProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<AppRoute>(getInitialRoute);
  const [dbState, setDbState] = useState<DummyDatabaseSnapshot>(loadDummyDb);
  const [scanSeq, setScanSeq] = useState<number>(0);
  const [selectedMapPinId, setSelectedMapPinId] = useState<string>('pin-5');

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(dbState));
    } catch {
      // Ignore storage quota errors
    }
  }, [dbState]);

  const navigate = useCallback((next: AppRoute, sectionHash?: string) => {
    setRoute(next);
    const routePath =
      next === 'landing'
        ? '/'
        : next === 'auth'
          ? '/auth'
          : next === 'capacity'
            ? '/capacity'
            : next === 'venue-diagram'
              ? '/venue-diagram'
              : next === 'crowd-queue'
                ? '/crowd-queue'
                : '/staff';
    window.history.pushState({ route: next }, '', routePath + (sectionHash ? `#${sectionHash}` : ''));

    if (sectionHash) {
      requestAnimationFrame(() => {
        const el = document.getElementById(sectionHash);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(getInitialRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const activeVenueId = dbState.activeVenueId;
  const activeVenue = dbState.venues[activeVenueId];
  const activeOp = dbState.venueStates[activeVenueId];
  const waitMinutesText = activeOp.gateLanes === '2' ? '14 menit' : activeOp.gateLanes === '4' ? '7 menit' : '4 menit';

  const setActiveVenueId = useCallback((id: VenueId) => {
    setDbState((prev) => ({
      ...prev,
      activeVenueId: id,
    }));
  }, []);

  const setSafeThreshold = useCallback((val: number) => {
    const bounded = clampInteger(val, 50, 100);
    setDbState((prev) => ({
      ...prev,
      venueStates: {
        ...prev.venueStates,
        [prev.activeVenueId]: {
          ...prev.venueStates[prev.activeVenueId],
          safeThreshold: bounded,
        },
      },
    }));
  }, []);

  const updateZoneMax = useCallback((zoneId: string, newMax: number) => {
    const bounded = clampInteger(newMax, 50, 1000000);
    setDbState((prev) => {
      const vid = prev.activeVenueId;
      const venue = prev.venues[vid];
      return {
        ...prev,
        venues: {
          ...prev.venues,
          [vid]: {
            ...venue,
            zones: venue.zones.map((z) => (z.id === zoneId ? { ...z, max: bounded } : z)),
          },
        },
      };
    });
  }, []);

  const toggleZoneAccessPause = useCallback((zoneId: string) => {
    const timeStr = formatWibTime();
    setDbState((prev) => {
      const vid = prev.activeVenueId;
      const venue = prev.venues[vid];
      const op = prev.venueStates[vid];
      const targetZone = venue.zones.find((z) => z.id === zoneId);
      if (!targetZone) return prev;

      const isCurrentlyPaused = op.pausedZoneIds.includes(zoneId);
      const nextPaused = isCurrentlyPaused
        ? op.pausedZoneIds.filter((id) => id !== zoneId)
        : [...op.pausedZoneIds, zoneId];

      const nextAlert = isCurrentlyPaused
        ? {
            title: `Akses Zona Dibuka: ${targetZone.name}`,
            body: `Pembatasan check-in sementara di ${targetZone.name} telah dicabut. Pemindaian masuk berjalan normal.`,
            time: timeStr,
          }
        : {
            title: `Pembatasan Masuk Aktif: ${targetZone.name}`,
            body: `Check-in baru ke ${targetZone.name} ditahan sementara untuk menurunkan kepadatan zona.`,
            time: timeStr,
          };

      const actEntry: DeploymentActivityEntry = {
        id: `act-zone-${Date.now()}`,
        timestamp: timeStr,
        actor: prev.currentUser?.name ?? 'Event Organizer',
        action: isCurrentlyPaused ? 'Akses Zona Dibuka' : 'Akses Zona Ditahan',
        detail: `${targetZone.name}: ${isCurrentlyPaused ? 'Pemindaian masuk dilanjutkan kembali.' : 'Check-in baru ditahan sementara.'}`,
        locationName: targetZone.name,
      };

      return {
        ...prev,
        venueStates: {
          ...prev.venueStates,
          [vid]: {
            ...op,
            pausedZoneIds: nextPaused,
            latestStaffAlert: nextAlert,
            deploymentActivity: [actEntry, ...op.deploymentActivity].slice(0, 20),
          },
        },
      };
    });
  }, []);

  const rerouteZoneOverflow = useCallback(
    (fromZoneId: string, toZoneId?: string): { ok: boolean; message: string } => {
      const vid = dbState.activeVenueId;
      const venue = dbState.venues[vid];
      const fromZone = venue.zones.find((z) => z.id === fromZoneId);
      if (!fromZone) {
        return { ok: false, message: 'Zona asal tidak ditemukan.' };
      }

      const candidateTarget =
        (toZoneId ? venue.zones.find((z) => z.id === toZoneId) : undefined) ??
        [...venue.zones]
          .filter((z) => z.id !== fromZoneId)
          .sort((a, b) => a.current / Math.max(1, a.max) - b.current / Math.max(1, b.max))[0];

      if (!candidateTarget) {
        return { ok: false, message: 'Tidak ada zona alternatif yang tersedia.' };
      }

      const availableRoom = Math.max(0, candidateTarget.max - candidateTarget.current);
      const queueMove = Math.min(35, Math.max(10, Math.round(fromZone.queued * 0.45)));
      const crowdMove = Math.min(25, fromZone.current, availableRoom);

      if (fromZone.queued === 0 && crowdMove === 0) {
        return { ok: false, message: `Tidak ada antrean atau ruang tujuan yang perlu dialihkan dari ${fromZone.name}.` };
      }

      const timeStr = formatWibTime();
      const scanTime = new Date().toTimeString().slice(0, 8);
      const actor = dbState.currentUser?.name ?? 'Event Organizer';

      const scanEntry: ScanLogEntry = {
        id: `scan-reroute-${Date.now()}`,
        time: scanTime,
        gate: `Pengalihan ke ${candidateTarget.name}`,
        ticketCategory: `Arus Dialihkan (${queueMove + crowdMove} org)`,
        status: 'Masuk',
      };

      const actEntry: DeploymentActivityEntry = {
        id: `act-reroute-${Date.now()}`,
        timestamp: timeStr,
        actor,
        action: 'Pengalihan Arus Zona',
        detail: `Mengalihkan ~${queueMove} antrean & ${crowdMove} pengunjung dari ${fromZone.name} ke ${candidateTarget.name}.`,
        locationName: candidateTarget.name,
      };

      setDbState((prev) => {
        const currentVenue = prev.venues[vid];
        const currentOp = prev.venueStates[vid];
        return {
          ...prev,
          venues: {
            ...prev.venues,
            [vid]: {
              ...currentVenue,
              zones: currentVenue.zones.map((z) => {
                if (z.id === fromZone.id) {
                  return {
                    ...z,
                    current: Math.max(0, z.current - crowdMove),
                    queued: Math.max(0, z.queued - queueMove),
                  };
                }
                if (z.id === candidateTarget.id) {
                  const checkInBoost = Math.min(queueMove, Math.max(0, z.max - z.current - crowdMove));
                  return {
                    ...z,
                    current: Math.min(z.max, z.current + crowdMove + checkInBoost),
                    queued: z.queued + Math.max(0, queueMove - checkInBoost),
                  };
                }
                return z;
              }),
            },
          },
          venueStates: {
            ...prev.venueStates,
            [vid]: {
              ...currentOp,
              queueRedirected: true,
              staffNotified: true,
              latestStaffAlert: {
                title: `Pengalihan Arus: ${fromZone.name} → ${candidateTarget.name}`,
                body: `Sebagian antrean dan pengunjung (${queueMove + crowdMove} orang) diarahkan ke ${candidateTarget.name} yang kapasitasnya lebih longgar.`,
                time: timeStr,
              },
              scanLogs: [scanEntry, ...currentOp.scanLogs].slice(0, 8),
              deploymentActivity: [actEntry, ...currentOp.deploymentActivity].slice(0, 20),
            },
          },
        };
      });

      return {
        ok: true,
        message: `Berhasil mengalihkan arus dari ${fromZone.name} menuju ${candidateTarget.name}.`,
      };
    },
    [dbState.activeVenueId, dbState.currentUser?.name, dbState.venues],
  );

  const recordGateScan = useCallback(
    (payload: {
      gate: string;
      ticketCategory: string;
      status: 'Masuk' | 'Keluar';
      batchCount?: number;
      zoneId?: string;
    }) => {
      const scanTime = new Date().toTimeString().slice(0, 8);
      const count = clampInteger(payload.batchCount ?? 1, 1, 50);

      const entry: ScanLogEntry = {
        id: `scan-manual-${Date.now()}`,
        time: scanTime,
        gate: payload.gate,
        ticketCategory: count > 1 ? `${payload.ticketCategory} (${count} org)` : payload.ticketCategory,
        status: payload.status,
      };

      setDbState((prev) => {
        const vid = prev.activeVenueId;
        const venue = prev.venues[vid];
        const op = prev.venueStates[vid];
        const gateLower = payload.gate.toLowerCase();
        const targetZoneIdx = payload.zoneId
          ? Math.max(0, venue.zones.findIndex((z) => z.id === payload.zoneId))
          : gateLower.includes('magic') || gateLower.includes('pesisir') || gateLower.includes('kuliner')
            ? 3
            : gateLower.includes('sentinels') ||
                gateLower.includes('koridor') ||
                gateLower.includes('utara') ||
                gateLower.includes('taman') ||
                gateLower.includes('pasar')
              ? 2
              : gateLower.includes('labyrinth') || gateLower.includes('kriya') || gateLower.includes('ash')
                ? 1
                : 0;

        return {
          ...prev,
          venues: {
            ...prev.venues,
            [vid]: {
              ...venue,
              recentIncrement: venue.recentIncrement + (payload.status === 'Masuk' ? count : 0),
              zones: venue.zones.map((z, idx) => {
                if (idx !== targetZoneIdx) return z;
                if (payload.status === 'Masuk') {
                  const nextCurrent = clampInteger(z.current + count, 0, z.max);
                  const moved = nextCurrent - z.current;
                  return {
                    ...z,
                    current: nextCurrent,
                    queued: Math.max(0, z.queued - moved),
                  };
                }
                return {
                  ...z,
                  current: Math.max(0, z.current - count),
                };
              }),
            },
          },
          venueStates: {
            ...prev.venueStates,
            [vid]: {
              ...op,
              scanLogs: [entry, ...op.scanLogs].slice(0, 8),
            },
          },
        };
      });
    },
    [],
  );

  const processQueueBatchAtGate = useCallback((zoneId?: string, count = 25) => {
    const scanTime = new Date().toTimeString().slice(0, 8);
    setDbState((prev) => {
      const vid = prev.activeVenueId;
      const venue = prev.venues[vid];
      const op = prev.venueStates[vid];
      const targetIdx = zoneId ? Math.max(0, venue.zones.findIndex((z) => z.id === zoneId)) : 0;
      const targetZone = venue.zones[targetIdx];
      if (!targetZone) return prev;

      const room = Math.max(0, targetZone.max - targetZone.current);
      const moved = Math.min(count, targetZone.queued, room);
      if (moved <= 0) return prev;

      const entry: ScanLogEntry = {
        id: `scan-batch-${Date.now()}`,
        time: scanTime,
        gate: `Pemindaian Cepat (${targetZone.name})`,
        ticketCategory: `Gelombang Antrean (${moved} org)`,
        status: 'Masuk',
      };

      return {
        ...prev,
        venues: {
          ...prev.venues,
          [vid]: {
            ...venue,
            recentIncrement: venue.recentIncrement + moved,
            zones: venue.zones.map((z, idx) =>
              idx === targetIdx
                ? { ...z, current: z.current + moved, queued: Math.max(0, z.queued - moved) }
                : z,
            ),
          },
        },
        venueStates: {
          ...prev.venueStates,
          [vid]: {
            ...op,
            scanLogs: [entry, ...op.scanLogs].slice(0, 8),
          },
        },
      };
    });
  }, []);

  const toggleEntryRestriction = useCallback(() => {
    const now = new Date();
    const timeStr =
      now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':') + ' WIB';

    setDbState((prev) => {
      const vid = prev.activeVenueId;
      const venue = prev.venues[vid];
      const op = prev.venueStates[vid];
      const next = !op.entryRestricted;
      const firstZone = venue.zones[0];

      // Restricting Gerbang A holds ~60 visitors in queue; lifting restriction checks them back in
      const shiftAmount = next
        ? Math.min(60, firstZone.current)
        : Math.min(60, firstZone.queued, Math.max(0, firstZone.max - firstZone.current));

      const updatedZones = venue.zones.map((z, idx) => {
        if (idx !== 0 || shiftAmount === 0) return z;
        return next
          ? { ...z, current: z.current - shiftAmount, queued: z.queued + shiftAmount }
          : { ...z, current: z.current + shiftAmount, queued: Math.max(0, z.queued - shiftAmount) };
      });

      const nextAlert = next
        ? {
            title: 'Peringatan Kapasitas: Pembatasan Gerbang A Aktif',
            body: 'Zona prioritas melewati batas aman. Petugas diminta memperlambat pemindaian Gerbang A dan mengarahkan pengunjung ke zona dengan kuota longgar.',
            time: timeStr,
          }
        : {
            title: 'Pembaruan Kapasitas: Gerbang A Dibuka Kembali',
            body: 'Pembatasan masuk di Gerbang A telah dicabut oleh Event Organizer. Pantau antrean secara berkala.',
            time: timeStr,
          };

      return {
        ...prev,
        venues: {
          ...prev.venues,
          [vid]: {
            ...venue,
            recentIncrement: !next ? venue.recentIncrement + shiftAmount : venue.recentIncrement,
            zones: updatedZones,
          },
        },
        venueStates: {
          ...prev.venueStates,
          [vid]: {
            ...op,
            entryRestricted: next,
            latestStaffAlert: nextAlert,
          },
        },
      };
    });
  }, []);

  const setGateLanes = useCallback((lanes: '2' | '4' | '6') => {
    const laneStep = (val: '2' | '4' | '6') => (val === '2' ? 0 : val === '4' ? 1 : 2);

    setDbState((prev) => {
      const vid = prev.activeVenueId;
      const venue = prev.venues[vid];
      const op = prev.venueStates[vid];
      const diff = laneStep(lanes) - laneStep(op.gateLanes);
      if (diff === 0) return prev;

      let processedIntoVenue = 0;
      const updatedZones = venue.zones.map((z) => {
        if (diff > 0) {
          // Opening more scan lanes processes queued attendees into checked-in
          const rate = diff === 2 ? 0.55 : 0.32;
          const wantCheckIn = Math.round(z.queued * rate);
          const room = Math.max(0, z.max - z.current);
          const moved = Math.min(wantCheckIn, room, z.queued);
          processedIntoVenue += moved;
          return {
            ...z,
            current: z.current + moved,
            queued: Math.max(0, z.queued - moved),
          };
        }
        // Reducing lanes backs up queue from incoming check-ins
        const backToQueue = Math.min(z.current, Math.abs(diff) * 20);
        return {
          ...z,
          current: z.current - backToQueue,
          queued: z.queued + backToQueue,
        };
      });

      return {
        ...prev,
        venues: {
          ...prev.venues,
          [vid]: {
            ...venue,
            recentIncrement: Math.max(0, venue.recentIncrement + processedIntoVenue),
            zones: updatedZones,
          },
        },
        venueStates: {
          ...prev.venueStates,
          [vid]: {
            ...op,
            gateLanes: lanes,
          },
        },
      };
    });
  }, []);

  const toggleExitB = useCallback(() => {
    setDbState((prev) => {
      const vid = prev.activeVenueId;
      const venue = prev.venues[vid];
      const op = prev.venueStates[vid];
      const nextOpen = !op.exitBOpen;

      const updatedZones = venue.zones.map((z, idx) => {
        if (idx === 0) {
          if (nextOpen) {
            return {
              ...z,
              current: Math.max(0, z.current - 50),
              queued: Math.max(0, z.queued - 25),
            };
          }
          return {
            ...z,
            current: Math.min(z.max, z.current + 50),
            queued: z.queued + 25,
          };
        }
        if (idx === 3) {
          return {
            ...z,
            current: nextOpen ? Math.max(0, z.current - 25) : Math.min(z.max, z.current + 25),
          };
        }
        return z;
      });

      return {
        ...prev,
        venues: {
          ...prev.venues,
          [vid]: {
            ...venue,
            zones: updatedZones,
          },
        },
        venueStates: {
          ...prev.venueStates,
          [vid]: {
            ...op,
            exitBOpen: nextOpen,
          },
        },
      };
    });
  }, []);

  const toggleQueueRedirect = useCallback(() => {
    setDbState((prev) => {
      const vid = prev.activeVenueId;
      const venue = prev.venues[vid];
      const op = prev.venueStates[vid];
      const nextRedirected = !op.queueRedirected;
      const z0 = venue.zones[0];
      const z2 = venue.zones[2];

      let updatedZones = venue.zones;
      let addedToAlternate = 0;

      if (z0 && z2) {
        if (nextRedirected) {
          // Redirect queue & overflow from primary zone (Gerbang Timur / Amphi) to alternate park zone (zone 2)
          const queueShift = Math.min(80, Math.round(z0.queued * 0.5));
          const crowdShift = Math.min(60, Math.max(0, z2.max - z2.current), z0.current);
          const checkInAlternate = Math.min(Math.round(queueShift * 0.6), Math.max(0, z2.max - z2.current - crowdShift));
          addedToAlternate = checkInAlternate;

          updatedZones = venue.zones.map((z, idx) => {
            if (idx === 0) {
              return {
                ...z,
                current: Math.max(0, z.current - crowdShift),
                queued: Math.max(0, z.queued - queueShift),
              };
            }
            if (idx === 2) {
              return {
                ...z,
                current: Math.min(z.max, z.current + crowdShift + checkInAlternate),
                queued: z.queued + Math.max(0, queueShift - checkInAlternate),
              };
            }
            return z;
          });
        } else {
          // Restore baseline distribution back to primary zone
          const restoreCrowd = Math.min(60, z2.current, Math.max(0, z0.max - z0.current));
          const restoreQueue = Math.min(80, z2.queued + 40);
          updatedZones = venue.zones.map((z, idx) => {
            if (idx === 0) {
              return {
                ...z,
                current: Math.min(z.max, z.current + restoreCrowd),
                queued: z.queued + restoreQueue,
              };
            }
            if (idx === 2) {
              return {
                ...z,
                current: Math.max(0, z.current - restoreCrowd - Math.min(40, z.current)),
                queued: Math.max(0, z.queued - 32),
              };
            }
            return z;
          });
        }
      }

      return {
        ...prev,
        venues: {
          ...prev.venues,
          [vid]: {
            ...venue,
            recentIncrement: venue.recentIncrement + addedToAlternate,
            zones: updatedZones,
          },
        },
        venueStates: {
          ...prev.venueStates,
          [vid]: {
            ...op,
            queueRedirected: nextRedirected,
          },
        },
      };
    });
  }, []);

  const sendStaffNotification = useCallback((custom?: { title: string; body: string }) => {
    const now = new Date();
    const timeStr =
      now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':') + ' WIB';
    const hasCustom = Boolean(custom && typeof custom.title === 'string' && typeof custom.body === 'string');
    const nextAlert = hasCustom && custom
      ? {
          title: custom.title,
          body: custom.body,
          time: timeStr,
        }
      : {
          title: 'Notifikasi Real-time: Pengalihan Antrean & Cek Pintu Keluar B',
          body: 'Notifikasi pengalihan antrean Gerbang Timur ke Jalur Taman Utara dan pemeriksaan Pintu Keluar B telah dikirim ke seluruh staf lapangan.',
          time: timeStr,
        };

    setDbState((prev) => {
      const vid = prev.activeVenueId;
      return {
        ...prev,
        venueStates: {
          ...prev.venueStates,
          [vid]: {
            ...prev.venueStates[vid],
            staffNotified: true,
            latestStaffAlert: nextAlert,
          },
        },
      };
    });
  }, []);

  const simulateScan = useCallback(() => {
    const nextSeq = scanSeq + 1;
    setScanSeq(nextSeq);
    const sec = (45 + nextSeq * 7) % 60;
    const min = 14 + Math.floor((45 + nextSeq * 7) / 60);
    const timeStr = `18:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    const gates = ['Gerbang Timur #01', 'Gerbang Timur #02', 'Pintu Utara #01'];
    const cats = ['Day Pass Reguler', 'VIP Healix', 'Weekend Pass'];
    const isExit = nextSeq % 4 === 0;
    const status: 'Masuk' | 'Keluar' = isExit ? 'Keluar' : 'Masuk';
    const gate = gates[nextSeq % gates.length];
    const ticketCategory = cats[nextSeq % cats.length];
    const targetZoneIdx = gate.includes('Utara') ? 2 : 0;

    const entry: ScanLogEntry = {
      id: `scan-sim-${Date.now()}-${nextSeq}`,
      time: timeStr,
      gate,
      ticketCategory,
      status,
    };

    setDbState((prev) => {
      const vid = prev.activeVenueId;
      const venue = prev.venues[vid];
      const op = prev.venueStates[vid];
      const delta = isExit ? -1 : 1;

      return {
        ...prev,
        venues: {
          ...prev.venues,
          [vid]: {
            ...venue,
            recentIncrement: venue.recentIncrement + (isExit ? 0 : 1),
            zones: venue.zones.map((z, idx) => {
              if (idx !== targetZoneIdx) return z;
              const nextCurrent = clampInteger(z.current + delta, 0, z.max);
              const nextQueued = !isExit && z.queued > 0 ? z.queued - 1 : z.queued;
              return { ...z, current: nextCurrent, queued: nextQueued };
            }),
          },
        },
        venueStates: {
          ...prev.venueStates,
          [vid]: {
            ...op,
            scanLogs: [entry, ...op.scanLogs].slice(0, 6),
          },
        },
      };
    });
  }, [scanSeq]);

  const toggleTask = useCallback((taskId: string) => {
    setDbState((prev) => {
      const vid = prev.activeVenueId;
      const op = prev.venueStates[vid];
      return {
        ...prev,
        venueStates: {
          ...prev.venueStates,
          [vid]: {
            ...op,
            tasks: op.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)),
          },
        },
      };
    });
  }, []);

  const submitFieldReport = useCallback((location: string, issue: string, notes: string) => {
    const cleanLoc = sanitizeBoundedString(location, LIMITS.locationMax) || 'Gerbang Timur';
    const cleanIssue = sanitizeBoundedString(issue, LIMITS.issueMax) || 'Kepadatan Pengunjung Tinggi';
    const cleanNotes =
      sanitizeBoundedString(notes, LIMITS.notesMax) || 'Dilaporkan oleh petugas lapangan.';
    const now = new Date();
    const timeStr =
      now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':') + ' WIB';

    const item: FieldReport = {
      id: `rep-${Date.now()}`,
      timestamp: timeStr,
      location: cleanLoc,
      issue: cleanIssue,
      notes: cleanNotes,
      isNew: true,
    };

    setDbState((prev) => {
      const vid = prev.activeVenueId;
      const venue = prev.venues[vid];
      const op = prev.venueStates[vid];
      const shouldCloseExitB = cleanLoc === 'Pintu Keluar B' && cleanIssue.includes('Tertutup');
      const isHighCrowdAtEastGate = cleanLoc === 'Gerbang Timur' && cleanIssue.includes('Kepadatan');

      return {
        ...prev,
        venues: {
          ...prev.venues,
          [vid]: {
            ...venue,
            zones: isHighCrowdAtEastGate
              ? venue.zones.map((z, idx) => (idx === 0 ? { ...z, queued: z.queued + 25 } : z))
              : venue.zones,
          },
        },
        venueStates: {
          ...prev.venueStates,
          [vid]: {
            ...op,
            exitBOpen: shouldCloseExitB ? false : op.exitBOpen,
            fieldReports: [...op.fieldReports, item],
          },
        },
      };
    });
  }, []);

  const submitDemoRequest = useCallback((payload: DemoRequestPayload): { ok: boolean; message: string } => {
    const cleanNama = sanitizeBoundedString(payload.nama, LIMITS.namaMax);
    const cleanVenue = sanitizeBoundedString(payload.venue, LIMITS.venueMax);
    const cleanEmail = sanitizeBoundedString(payload.email, LIMITS.emailMax);
    const cleanKapasitas = clampInteger(Number(payload.kapasitas), 1, 1000000);

    if (!cleanNama || !cleanVenue || !EMAIL_REGEX.test(cleanEmail)) {
      return {
        ok: false,
        message: 'Mohon periksa kembali nama, venue, email bisnis, dan kapasitas.',
      };
    }

    const entry: StoredDemoRequest = {
      id: `demo-${Date.now()}`,
      nama: cleanNama,
      venue: cleanVenue,
      email: cleanEmail,
      kapasitas: cleanKapasitas,
      createdAt: new Date().toISOString(),
    };

    setDbState((prev) => ({
      ...prev,
      demoRequests: [entry, ...prev.demoRequests],
    }));

    return {
      ok: true,
      message: 'Permintaan demo tersimpan di database lokal. Tim Santai Sie! akan menghubungi Anda.',
    };
  }, []);

  const seedDummyDatabase = useCallback((): { ok: boolean; message: string } => {
    const fresh = createInitialDb();
    setDbState((prev) => ({
      ...fresh,
      activeVenueId: prev.activeVenueId,
      activeRole: prev.activeRole,
      currentUser: prev.currentUser,
    }));
    return {
      ok: true,
      message: 'Data dummy database (2 venue, kapasitas zona, log pemindaian, tugas staf, laporan, & demo) berhasil dimuat ulang.',
    };
  }, []);

  const loginUser = useCallback(
    (username: string, password: string): boolean => {
      const cleanUser = username.trim().toLowerCase();
      const cleanPass = password.trim();
      if (!cleanUser || !cleanPass) return false;

      const matched = dbState.accounts.find((a) => a.username.toLowerCase() === cleanUser);
      if (matched) {
        if (matched.password && matched.password !== cleanPass && cleanPass.length < 4) {
          return false;
        }
        setDbState((prev) => ({
          ...prev,
          currentUser: matched,
        }));
        return true;
      }

      const fallbackAccount: UserAccount = {
        name: username.trim(),
        username: cleanUser,
      };
      setDbState((prev) => ({
        ...prev,
        currentUser: fallbackAccount,
        accounts: [...prev.accounts, { ...fallbackAccount, password: cleanPass }],
      }));
      return true;
    },
    [dbState.accounts],
  );

  const registerAccount = useCallback(
    (name: string, username: string, password: string): { ok: boolean; message: string } => {
      const cleanName = sanitizeBoundedString(name, LIMITS.displayNameMax);
      const cleanUser = username.trim().toLowerCase();
      const cleanPass = password.trim();

      if (!cleanName || !cleanUser || cleanPass.length < 8) {
        return {
          ok: false,
          message: 'Mohon isi nama lengkap, username, dan password minimal 8 karakter.',
        };
      }

      if (dbState.accounts.some((a) => a.username.toLowerCase() === cleanUser)) {
        return {
          ok: false,
          message: 'Username sudah terdaftar. Silakan masuk melalui tab Masuk.',
        };
      }

      const nextAccount: UserAccount = {
        name: cleanName,
        username: cleanUser,
        password: cleanPass,
      };
      setDbState((prev) => ({
        ...prev,
        accounts: [...prev.accounts, nextAccount],
      }));
      return {
        ok: true,
        message: 'Akun berhasil didaftarkan ke database lokal. Silakan masuk melalui tab Masuk.',
      };
    },
    [dbState.accounts],
  );

  const setActiveRole = useCallback((role: UserRole) => {
    setDbState((prev) => ({
      ...prev,
      activeRole: role,
    }));
  }, []);

  const selectRoleAndEnter = useCallback(
    (role: UserRole) => {
      setDbState((prev) => ({
        ...prev,
        activeRole: role,
      }));
      if (role === 'admin') {
        navigate('capacity');
      } else {
        navigate('staff');
      }
    },
    [navigate],
  );

  const logoutToAuth = useCallback(() => {
    navigate('auth');
  }, [navigate]);

  const assignStaffToZoneDraft = useCallback(
    (staffId: string, zoneId: string): { ok: boolean; message?: string } => {
      if (dbState.activeRole !== 'admin') {
        return {
          ok: false,
          message: 'Akses terbatas: hanya Manager / Event Organizer yang dapat menyeret atau menugaskan staf.',
        };
      }
      let result: { ok: boolean; message?: string } = { ok: true };
      setDbState((prev) => {
        if (prev.activeRole !== 'admin') return prev;
        const vid = prev.activeVenueId;
        const op = prev.venueStates[vid];
        const staff = op.staffPool.find((s) => s.id === staffId);
        const zone = op.deploymentZones.find((z) => z.id === zoneId);
        if (!staff || !zone) {
          result = { ok: false, message: 'Staf atau zona penugasan tidak ditemukan.' };
          return prev;
        }
        const hasConflictingActive = op.deployments.some(
          (d) =>
            d.status !== 'Cancelled' &&
            d.status !== 'Completed' &&
            d.status !== 'Declined' &&
            d.assignments.some((a) => a.staffId === staffId && a.status !== 'Declined' && a.status !== 'Completed'),
        );
        if (staff.status !== 'Available' || hasConflictingActive) {
          result = {
            ok: false,
            message: `${staff.name} sedang tidak tersedia (${staff.status}) atau memiliki penugasan aktif.`,
          };
          return prev;
        }
        if (zone.draftStaffIds.includes(staffId)) {
          return prev;
        }
        return {
          ...prev,
          venueStates: {
            ...prev.venueStates,
            [vid]: {
              ...op,
              staffPool: op.staffPool.map((s) =>
                s.id === staffId ? { ...s, status: 'Reserved', activeLocationName: zone.locationName } : s,
              ),
              deploymentZones: op.deploymentZones.map((z) =>
                z.id === zoneId ? { ...z, draftStaffIds: [...z.draftStaffIds, staffId] } : z,
              ),
            },
          },
        };
      });
      return result;
    },
    [dbState.activeRole],
  );

  const moveStaffBetweenZoneDrafts = useCallback((staffId: string, fromZoneId: string, toZoneId: string) => {
    if (fromZoneId === toZoneId) return;
    setDbState((prev) => {
      if (prev.activeRole !== 'admin') return prev;
      const vid = prev.activeVenueId;
      const op = prev.venueStates[vid];
      const toZone = op.deploymentZones.find((z) => z.id === toZoneId);
      if (!toZone) return prev;

      return {
        ...prev,
        venueStates: {
          ...prev.venueStates,
          [vid]: {
            ...op,
            staffPool: op.staffPool.map((s) =>
              s.id === staffId ? { ...s, status: 'Reserved', activeLocationName: toZone.locationName } : s,
            ),
            deploymentZones: op.deploymentZones.map((z) => {
              if (z.id === fromZoneId) {
                return { ...z, draftStaffIds: z.draftStaffIds.filter((id) => id !== staffId) };
              }
              if (z.id === toZoneId && !z.draftStaffIds.includes(staffId)) {
                return { ...z, draftStaffIds: [...z.draftStaffIds, staffId] };
              }
              return z;
            }),
          },
        },
      };
    });
  }, []);

  const removeStaffFromZoneDraft = useCallback((staffId: string, zoneId: string) => {
    setDbState((prev) => {
      if (prev.activeRole !== 'admin') return prev;
      const vid = prev.activeVenueId;
      const op = prev.venueStates[vid];
      return {
        ...prev,
        venueStates: {
          ...prev.venueStates,
          [vid]: {
            ...op,
            staffPool: op.staffPool.map((s) =>
              s.id === staffId && s.status === 'Reserved'
                ? { ...s, status: 'Available', activeLocationName: undefined }
                : s,
            ),
            deploymentZones: op.deploymentZones.map((z) =>
              z.id === zoneId ? { ...z, draftStaffIds: z.draftStaffIds.filter((id) => id !== staffId) } : z,
            ),
          },
        },
      };
    });
  }, []);

  const saveDeploymentDraft = useCallback(
    (
      zoneId: string,
      patch: {
        draftTitle: string;
        draftInstructions: string;
        draftNotes: string;
        priority: DeploymentPriority;
        requiredSpecialization: StaffSpecialization;
        targetCount: number;
        issue?: string;
        linkedReportId?: string;
      },
    ) => {
      setDbState((prev) => {
        if (prev.activeRole !== 'admin') return prev;
        const vid = prev.activeVenueId;
        const op = prev.venueStates[vid];
        return {
          ...prev,
          venueStates: {
            ...prev.venueStates,
            [vid]: {
              ...op,
              deploymentZones: op.deploymentZones.map((z) =>
                z.id === zoneId
                  ? {
                      ...z,
                      draftTitle: sanitizeBoundedString(patch.draftTitle, 120) || z.draftTitle,
                      draftInstructions: sanitizeBoundedString(patch.draftInstructions, 400),
                      draftNotes: sanitizeBoundedString(patch.draftNotes, 400),
                      priority: patch.priority,
                      requiredSpecialization: patch.requiredSpecialization,
                      targetCount: clampInteger(patch.targetCount, 1, 20),
                      issue: patch.issue ? sanitizeBoundedString(patch.issue, 160) : z.issue,
                      linkedReportId: patch.linkedReportId ?? z.linkedReportId,
                    }
                  : z,
              ),
            },
          },
        };
      });
    },
    [],
  );

  const cancelZoneDraft = useCallback((zoneId: string) => {
    setDbState((prev) => {
      if (prev.activeRole !== 'admin') return prev;
      const vid = prev.activeVenueId;
      const op = prev.venueStates[vid];
      const zone = op.deploymentZones.find((z) => z.id === zoneId);
      if (!zone) return prev;
      const releasedIds = new Set(zone.draftStaffIds);

      return {
        ...prev,
        venueStates: {
          ...prev.venueStates,
          [vid]: {
            ...op,
            staffPool: op.staffPool.map((s) =>
              releasedIds.has(s.id) && s.status === 'Reserved'
                ? { ...s, status: 'Available', activeLocationName: undefined }
                : s,
            ),
            deploymentZones: op.deploymentZones.map((z) => (z.id === zoneId ? { ...z, draftStaffIds: [] } : z)),
          },
        },
      };
    });
  }, []);

  const createDeploymentZone = useCallback(
    (payload: {
      mapPinId: string;
      mapPointNumber: string;
      locationName: string;
      issue?: string;
      requiredSpecialization?: StaffSpecialization;
      targetCount?: number;
      priority?: DeploymentPriority;
      linkedReportId?: string;
    }): string => {
      const existing = dbState.venueStates[dbState.activeVenueId].deploymentZones.find(
        (z) => z.mapPinId === payload.mapPinId,
      );
      if (dbState.activeRole !== 'admin') {
        return existing?.id ?? '';
      }
      if (existing) {
        if (payload.linkedReportId || payload.issue) {
          setDbState((prev) => {
            if (prev.activeRole !== 'admin') return prev;
            const vid = prev.activeVenueId;
            const op = prev.venueStates[vid];
            return {
              ...prev,
              venueStates: {
                ...prev.venueStates,
                [vid]: {
                  ...op,
                  deploymentZones: op.deploymentZones.map((z) =>
                    z.id === existing.id
                      ? {
                          ...z,
                          issue: payload.issue ? sanitizeBoundedString(payload.issue, 160) : z.issue,
                          linkedReportId: payload.linkedReportId ?? z.linkedReportId,
                        }
                      : z,
                  ),
                },
              },
            };
          });
        }
        return existing.id;
      }

      const newId = `dz-${payload.mapPinId}-${Date.now()}`;
      const newZone: DeploymentZone = {
        id: newId,
        locationName: sanitizeBoundedString(payload.locationName, 80) || `Titik #${payload.mapPointNumber}`,
        mapPinId: payload.mapPinId,
        mapPointNumber: payload.mapPointNumber,
        issue:
          sanitizeBoundedString(payload.issue ?? '', 160) ||
          `Kebutuhan dukungan operasional di ${payload.locationName}`,
        requiredSpecialization: payload.requiredSpecialization ?? 'Crowd Control',
        targetCount: clampInteger(payload.targetCount ?? 2, 1, 20),
        priority: payload.priority ?? 'Medium',
        draftStaffIds: [],
        draftTitle: `Penugasan ${payload.locationName}`,
        draftInstructions: `Pantau arus pengunjung dan pastikan akses di ${payload.locationName} berjalan aman.`,
        draftNotes: '',
        linkedReportId: payload.linkedReportId,
      };

      setDbState((prev) => {
        const vid = prev.activeVenueId;
        const op = prev.venueStates[vid];
        if (op.deploymentZones.some((z) => z.mapPinId === payload.mapPinId)) {
          return prev;
        }
        return {
          ...prev,
          venueStates: {
            ...prev.venueStates,
            [vid]: {
              ...op,
              deploymentZones: [...op.deploymentZones, newZone],
            },
          },
        };
      });

      return newId;
    },
    [dbState.activeRole, dbState.activeVenueId, dbState.venueStates],
  );

  const confirmDeployStaff = useCallback(
    (
      zoneId: string,
      config: {
        title: string;
        instructions: string;
        notes: string;
        priority: DeploymentPriority;
        requiredSpecialization: StaffSpecialization;
        targetCount: number;
        linkedReportId?: string;
      },
    ): { ok: boolean; message: string; deploymentId?: string } => {
      if (dbState.activeRole !== 'admin') {
        return {
          ok: false,
          message: 'Akses terbatas: hanya Manager / Event Organizer yang dapat mengerahkan staf.',
        };
      }
      const vid = dbState.activeVenueId;
      const venue = dbState.venues[vid];
      const op = dbState.venueStates[vid];
      const zone = op.deploymentZones.find((z) => z.id === zoneId);

      if (!zone) {
        return { ok: false, message: 'Zona deployment tidak ditemukan.' };
      }
      if (zone.draftStaffIds.length === 0) {
        return { ok: false, message: 'Pilih atau seret minimal 1 staf ke dalam zona sebelum melakukan deployment.' };
      }

      const conflicting = zone.draftStaffIds.find((sid) =>
        op.deployments.some(
          (d) =>
            d.status !== 'Cancelled' &&
            d.status !== 'Completed' &&
            d.status !== 'Declined' &&
            d.assignments.some((a) => a.staffId === sid && a.status !== 'Declined' && a.status !== 'Completed'),
        ),
      );
      if (conflicting) {
        const sName = op.staffPool.find((s) => s.id === conflicting)?.name ?? conflicting;
        return { ok: false, message: `${sName} masih terdaftar dalam deployment aktif lain.` };
      }

      const timeStr = formatWibTime();
      const deploymentId = `dep-${Date.now()}`;
      const assignedByName = dbState.currentUser?.name ?? 'Raka Pratama';
      const cleanTitle = sanitizeBoundedString(config.title, 120) || `Penugasan ${zone.locationName}`;
      const cleanInstructions =
        sanitizeBoundedString(config.instructions, 400) || `Segera menuju ${zone.locationName} dan amankan area.`;
      const cleanNotes = sanitizeBoundedString(config.notes, 400);
      const linkedRep = config.linkedReportId ?? zone.linkedReportId;

      const assignments: StaffAssignment[] = zone.draftStaffIds
        .map((sid): StaffAssignment | null => {
          const staff = op.staffPool.find((s) => s.id === sid);
          if (!staff) return null;
          return {
            id: `asg-${deploymentId}-${sid}`,
            deploymentId,
            staffId: staff.id,
            staffName: staff.name,
            staffInitials: staff.initials,
            specialization: staff.specialization,
            status: 'Awaiting Response',
            updatedAt: timeStr,
          };
        })
        .filter((a): a is StaffAssignment => a !== null);

      const newRecord: DeploymentRecord = {
        id: deploymentId,
        venueId: vid,
        zoneId: zone.id,
        mapPinId: zone.mapPinId,
        mapPointNumber: zone.mapPointNumber,
        title: cleanTitle,
        locationName: zone.locationName,
        instructions: cleanInstructions,
        notes: cleanNotes || undefined,
        priority: config.priority,
        requiredSpecialization: config.requiredSpecialization,
        targetCount: clampInteger(config.targetCount, 1, 20),
        assignedBy: assignedByName,
        createdAt: timeStr,
        status: 'Awaiting Response',
        assignments,
        linkedReportId: linkedRep,
      };

      const newNotifications: StaffNotificationItem[] = assignments.map((asg) => ({
        id: `notif-${asg.id}`,
        deploymentId,
        assignmentId: asg.id,
        staffId: asg.staffId,
        staffName: asg.staffName,
        title: cleanTitle,
        destination: `${zone.locationName} (#${zone.mapPointNumber})`,
        instructions: cleanInstructions,
        priority: config.priority,
        assignedBy: assignedByName,
        venueName: venue.name,
        timestamp: timeStr,
        read: false,
      }));

      const newActivity: DeploymentActivityEntry = {
        id: `act-${deploymentId}`,
        timestamp: timeStr,
        actor: assignedByName,
        action: 'Deployment Dikirim',
        detail: `${cleanTitle} ke ${zone.locationName} (#${zone.mapPointNumber}) • ${assignments.length} staf (${assignments.map((a) => a.staffName).join(', ')})`,
        deploymentId,
        locationName: zone.locationName,
      };

      const deployedSet = new Set(assignments.map((a) => a.staffId));
      const asgByStaff = new Map(assignments.map((a) => [a.staffId, a.id]));

      setDbState((prev) => {
        const currentOp = prev.venueStates[vid];
        return {
          ...prev,
          venueStates: {
            ...prev.venueStates,
            [vid]: {
              ...currentOp,
              staffNotified: true,
              latestStaffAlert: {
                title: `Penugasan Baru (${config.priority}): ${cleanTitle}`,
                body: `Tujuan: ${zone.locationName} (#${zone.mapPointNumber}) • Staf: ${assignments.map((a) => a.staffName).join(', ')}. ${cleanInstructions}`,
                time: timeStr,
              },
              staffPool: currentOp.staffPool.map((s) =>
                deployedSet.has(s.id)
                  ? {
                      ...s,
                      status: 'Deployed',
                      activeAssignmentId: asgByStaff.get(s.id),
                      activeLocationName: zone.locationName,
                      workloadCount: s.workloadCount + 1,
                    }
                  : s,
              ),
              deploymentZones: currentOp.deploymentZones.map((z) =>
                z.id === zoneId
                  ? {
                      ...z,
                      draftStaffIds: [],
                      draftTitle: cleanTitle,
                      draftInstructions: cleanInstructions,
                      draftNotes: cleanNotes,
                      priority: config.priority,
                      requiredSpecialization: config.requiredSpecialization,
                      targetCount: clampInteger(config.targetCount, 1, 20),
                    }
                  : z,
              ),
              deployments: [newRecord, ...currentOp.deployments],
              staffNotifications: [...newNotifications, ...currentOp.staffNotifications],
              deploymentActivity: [newActivity, ...currentOp.deploymentActivity],
              fieldReports: linkedRep
                ? currentOp.fieldReports.map((rep) =>
                    rep.id === linkedRep ? { ...rep, linkedDeploymentId: deploymentId } : rep,
                  )
                : currentOp.fieldReports,
            },
          },
        };
      });

      return {
        ok: true,
        message: `${assignments.length} staf berhasil dikerahkan ke ${zone.locationName} (#${zone.mapPointNumber}). Notifikasi telah dikirim ke dashboard staf.`,
        deploymentId,
      };
    },
    [dbState.activeRole, dbState.activeVenueId, dbState.currentUser?.name, dbState.venueStates, dbState.venues],
  );

  const respondToAssignment = useCallback(
    (deploymentId: string, assignmentId: string, response: 'accept' | 'decline', reason?: string) => {
      const timeStr = formatWibTime();
      const cleanReason = sanitizeBoundedString(reason ?? '', 240);

      setDbState((prev) => {
        const vid = prev.activeVenueId;
        const op = prev.venueStates[vid];
        const dep = op.deployments.find((d) => d.id === deploymentId);
        const targetAsg = dep?.assignments.find((a) => a.id === assignmentId);
        if (!dep || !targetAsg) return prev;

        const nextAsgStatus = response === 'accept' ? 'Accepted' : 'Declined';
        const nextAssignments = dep.assignments.map((a) =>
          a.id === assignmentId
            ? {
                ...a,
                status: nextAsgStatus as StaffAssignment['status'],
                acceptedAt: response === 'accept' ? timeStr : a.acceptedAt,
                declineReason: response === 'decline' ? cleanReason || 'Tidak ada alasan tambahan.' : undefined,
                updatedAt: timeStr,
              }
            : a,
        );

        const nextDepStatus = deriveDeploymentStatus(nextAssignments, dep.status);
        const activityEntry: DeploymentActivityEntry = {
          id: `act-${Date.now()}-${targetAsg.staffId}`,
          timestamp: timeStr,
          actor: targetAsg.staffName,
          action: response === 'accept' ? 'Tugas Diterima' : 'Tugas Ditolak',
          detail:
            response === 'accept'
              ? `${targetAsg.staffName} menerima penugasan ke ${dep.locationName} (#${dep.mapPointNumber}).`
              : `${targetAsg.staffName} menolak penugasan ke ${dep.locationName}${cleanReason ? ` — Alasan: ${cleanReason}` : '.'}`,
          deploymentId: dep.id,
          locationName: dep.locationName,
        };

        return {
          ...prev,
          venueStates: {
            ...prev.venueStates,
            [vid]: {
              ...op,
              staffPool: op.staffPool.map((s) => {
                if (s.id !== targetAsg.staffId) return s;
                if (response === 'decline') {
                  return {
                    ...s,
                    status: 'Available',
                    activeAssignmentId: undefined,
                    activeLocationName: undefined,
                    workloadCount: Math.max(0, s.workloadCount - 1),
                  };
                }
                return { ...s, status: 'Deployed', activeLocationName: dep.locationName };
              }),
              deployments: op.deployments.map((d) =>
                d.id === deploymentId ? { ...d, assignments: nextAssignments, status: nextDepStatus } : d,
              ),
              staffNotifications: op.staffNotifications.map((n) =>
                n.assignmentId === assignmentId ? { ...n, read: true } : n,
              ),
              deploymentActivity: [activityEntry, ...op.deploymentActivity],
            },
          },
        };
      });
    },
    [],
  );

  const updateAssignmentProgress = useCallback(
    (
      deploymentId: string,
      assignmentId: string,
      stage: 'onsite' | 'in_progress' | 'completed',
      completionNotes?: string,
    ) => {
      const timeStr = formatWibTime();
      const cleanNotes = sanitizeBoundedString(completionNotes ?? '', 300);

      setDbState((prev) => {
        const vid = prev.activeVenueId;
        const op = prev.venueStates[vid];
        const dep = op.deployments.find((d) => d.id === deploymentId);
        const targetAsg = dep?.assignments.find((a) => a.id === assignmentId);
        if (!dep || !targetAsg) return prev;

        const nextAsgStatus: StaffAssignment['status'] =
          stage === 'onsite' ? 'On Site' : stage === 'in_progress' ? 'In Progress' : 'Completed';

        const nextAssignments = dep.assignments.map((a) =>
          a.id === assignmentId
            ? {
                ...a,
                status: nextAsgStatus,
                onSiteAt: stage === 'onsite' ? timeStr : a.onSiteAt,
                completedAt: stage === 'completed' ? timeStr : a.completedAt,
                completionNotes: stage === 'completed' ? cleanNotes || 'Penanganan lokasi selesai.' : a.completionNotes,
                updatedAt: timeStr,
              }
            : a,
        );

        const nextDepStatus = deriveDeploymentStatus(nextAssignments, dep.status);
        const actionLabel =
          stage === 'onsite'
            ? 'Tiba di Lokasi (On Site)'
            : stage === 'in_progress'
              ? 'Sedang Dikerjakan'
              : 'Tugas Selesai';

        const activityEntry: DeploymentActivityEntry = {
          id: `act-${Date.now()}-${targetAsg.staffId}`,
          timestamp: timeStr,
          actor: targetAsg.staffName,
          action: actionLabel,
          detail:
            stage === 'completed'
              ? `${targetAsg.staffName} menyelesaikan penugasan di ${dep.locationName}${cleanNotes ? ` — Catatan: ${cleanNotes}` : '.'}`
              : `${targetAsg.staffName} menandai status "${nextAsgStatus}" di ${dep.locationName}.`,
          deploymentId: dep.id,
          locationName: dep.locationName,
        };

        return {
          ...prev,
          venueStates: {
            ...prev.venueStates,
            [vid]: {
              ...op,
              staffPool: op.staffPool.map((s) => {
                if (s.id !== targetAsg.staffId) return s;
                if (stage === 'completed') {
                  return {
                    ...s,
                    status: 'Available',
                    activeAssignmentId: undefined,
                    activeLocationName: undefined,
                  };
                }
                return { ...s, status: 'On Site', activeLocationName: dep.locationName };
              }),
              deployments: op.deployments.map((d) =>
                d.id === deploymentId ? { ...d, assignments: nextAssignments, status: nextDepStatus } : d,
              ),
              deploymentActivity: [activityEntry, ...op.deploymentActivity],
            },
          },
        };
      });
    },
    [],
  );

  const cancelDeployment = useCallback((deploymentId: string) => {
    const timeStr = formatWibTime();

    setDbState((prev) => {
      if (prev.activeRole !== 'admin') return prev;
      const vid = prev.activeVenueId;
      const op = prev.venueStates[vid];
      const dep = op.deployments.find((d) => d.id === deploymentId);
      if (!dep || dep.status === 'Cancelled' || dep.status === 'Completed') return prev;

      const actorName = prev.currentUser?.name ?? 'Event Organizer';
      const activeAssignedStaffIds = new Set(
        dep.assignments.filter((a) => a.status !== 'Completed' && a.status !== 'Declined').map((a) => a.staffId),
      );

      const activityEntry: DeploymentActivityEntry = {
        id: `act-cancel-${Date.now()}`,
        timestamp: timeStr,
        actor: actorName,
        action: 'Deployment Dibatalkan',
        detail: `Penugasan "${dep.title}" di ${dep.locationName} dibatalkan oleh admin.`,
        deploymentId: dep.id,
        locationName: dep.locationName,
      };

      return {
        ...prev,
        venueStates: {
          ...prev.venueStates,
          [vid]: {
            ...op,
            staffPool: op.staffPool.map((s) =>
              activeAssignedStaffIds.has(s.id)
                ? {
                    ...s,
                    status: 'Available',
                    activeAssignmentId: undefined,
                    activeLocationName: undefined,
                  }
                : s,
            ),
            deployments: op.deployments.map((d) =>
              d.id === deploymentId ? { ...d, status: 'Cancelled' } : d,
            ),
            deploymentActivity: [activityEntry, ...op.deploymentActivity],
          },
        },
      };
    });
  }, []);

  const reassignDeploymentStaff = useCallback(
    (deploymentId: string, newStaffId: string, replaceAssignmentId?: string): { ok: boolean; message: string } => {
      if (dbState.activeRole !== 'admin') {
        return {
          ok: false,
          message: 'Akses terbatas: hanya Manager / Event Organizer yang dapat menugaskan ulang staf.',
        };
      }
      const vid = dbState.activeVenueId;
      const venue = dbState.venues[vid];
      const op = dbState.venueStates[vid];
      const dep = op.deployments.find((d) => d.id === deploymentId);
      const newStaff = op.staffPool.find((s) => s.id === newStaffId);

      if (!dep || !newStaff) {
        return { ok: false, message: 'Data deployment atau staf pengganti tidak ditemukan.' };
      }

      const hasConflict = op.deployments.some(
        (d) =>
          d.status !== 'Cancelled' &&
          d.status !== 'Completed' &&
          d.status !== 'Declined' &&
          d.assignments.some((a) => a.staffId === newStaffId && a.status !== 'Declined' && a.status !== 'Completed'),
      );
      if (newStaff.status !== 'Available' || hasConflict) {
        return { ok: false, message: `${newStaff.name} sedang tidak tersedia untuk penugasan ulang.` };
      }

      const timeStr = formatWibTime();
      const actorName = dbState.currentUser?.name ?? 'Raka Pratama';
      const replacedAsg = replaceAssignmentId
        ? dep.assignments.find((a) => a.id === replaceAssignmentId)
        : undefined;

      const newAssignment: StaffAssignment = {
        id: `asg-re-${Date.now()}-${newStaff.id}`,
        deploymentId: dep.id,
        staffId: newStaff.id,
        staffName: newStaff.name,
        staffInitials: newStaff.initials,
        specialization: newStaff.specialization,
        status: 'Awaiting Response',
        updatedAt: timeStr,
      };

      const nextAssignments = replacedAsg
        ? dep.assignments.map((a) => (a.id === replacedAsg.id ? newAssignment : a))
        : [...dep.assignments, newAssignment];
      const nextDepStatus = deriveDeploymentStatus(nextAssignments, dep.status === 'Cancelled' ? 'Awaiting Response' : dep.status);

      const newNotif: StaffNotificationItem = {
        id: `notif-${newAssignment.id}`,
        deploymentId: dep.id,
        assignmentId: newAssignment.id,
        staffId: newStaff.id,
        staffName: newStaff.name,
        title: `${dep.title} (Penugasan Ulang)`,
        destination: `${dep.locationName} (#${dep.mapPointNumber})`,
        instructions: dep.instructions,
        priority: dep.priority,
        assignedBy: actorName,
        venueName: venue.name,
        timestamp: timeStr,
        read: false,
      };

      const activityEntry: DeploymentActivityEntry = {
        id: `act-re-${Date.now()}`,
        timestamp: timeStr,
        actor: actorName,
        action: 'Penugasan Ulang Staf',
        detail: replacedAsg
          ? `Mengganti ${replacedAsg.staffName} dengan ${newStaff.name} pada "${dep.title}" di ${dep.locationName}.`
          : `Menambahkan ${newStaff.name} pada "${dep.title}" di ${dep.locationName}.`,
        deploymentId: dep.id,
        locationName: dep.locationName,
      };

      setDbState((prev) => {
        const currentOp = prev.venueStates[vid];
        return {
          ...prev,
          venueStates: {
            ...prev.venueStates,
            [vid]: {
              ...currentOp,
              staffNotified: true,
              latestStaffAlert: {
                title: `Penugasan Ulang: ${dep.title}`,
                body: `${newStaff.name} ditugaskan ke ${dep.locationName} (#${dep.mapPointNumber}). ${dep.instructions}`,
                time: timeStr,
              },
              staffPool: currentOp.staffPool.map((s) => {
                if (replacedAsg && s.id === replacedAsg.staffId && replacedAsg.status !== 'Completed') {
                  return {
                    ...s,
                    status: 'Available',
                    activeAssignmentId: undefined,
                    activeLocationName: undefined,
                  };
                }
                if (s.id === newStaff.id) {
                  return {
                    ...s,
                    status: 'Deployed',
                    activeAssignmentId: newAssignment.id,
                    activeLocationName: dep.locationName,
                    workloadCount: s.workloadCount + 1,
                  };
                }
                return s;
              }),
              deployments: currentOp.deployments.map((d) =>
                d.id === deploymentId ? { ...d, assignments: nextAssignments, status: nextDepStatus } : d,
              ),
              staffNotifications: [newNotif, ...currentOp.staffNotifications],
              deploymentActivity: [activityEntry, ...currentOp.deploymentActivity],
            },
          },
        };
      });

      return { ok: true, message: `${newStaff.name} berhasil ditugaskan ke ${dep.locationName}.` };
    },
    [dbState.activeRole, dbState.activeVenueId, dbState.currentUser?.name, dbState.venueStates, dbState.venues],
  );

  const markNotificationRead = useCallback((notificationId: string) => {
    setDbState((prev) => {
      const vid = prev.activeVenueId;
      const op = prev.venueStates[vid];
      return {
        ...prev,
        venueStates: {
          ...prev.venueStates,
          [vid]: {
            ...op,
            staffNotifications: op.staffNotifications.map((n) =>
              n.id === notificationId ? { ...n, read: true } : n,
            ),
          },
        },
      };
    });
  }, []);

  const applyShuttleReroute = useCallback(
    (payload: {
      unitId: string;
      bypassStopId: string;
      targetStopId: string;
      reason: string;
      notifyStaff?: boolean;
    }): { ok: boolean; message: string } => {
      const vid = dbState.activeVenueId;
      const venue = dbState.venues[vid];
      const op = dbState.venueStates[vid];
      const stops = getShuttleStopsForVenue(vid);
      const unit = op.shuttleUnits.find((u) => u.id === payload.unitId);
      const bypassStop = stops.find((s) => s.id === payload.bypassStopId);
      const targetStop = stops.find((s) => s.id === payload.targetStopId);

      if (!unit || !bypassStop || !targetStop) {
        return { ok: false, message: 'Data unit shuttle atau halte tujuan tidak ditemukan.' };
      }
      if (bypassStop.id === targetStop.id) {
        return { ok: false, message: 'Halte asal yang dilewati dan halte tujuan pengalihan harus berbeda.' };
      }

      const timeStr = formatWibTime();
      const actor = dbState.currentUser?.name ?? 'Raka Pratama';
      const cleanReason = sanitizeBoundedString(payload.reason, 200) || 'Pengalihan kepadatan halte';
      const movedPassengers = Math.max(12, Math.min(45, Math.round(unit.waitingAtPrimaryStop * 0.55)));

      // Build updated stop sequence: replace bypassed stop or append target stop cleanly
      const filteredStops = unit.defaultStops.filter((lbl) => lbl !== bypassStop.shortLabel);
      const nextActiveStops = filteredStops.includes(targetStop.shortLabel)
        ? filteredStops
        : [...filteredStops, targetStop.shortLabel];

      const logEntry: ShuttleRerouteLog = {
        id: `sr-${Date.now()}`,
        timestamp: timeStr,
        unitName: unit.name,
        fromStop: bypassStop.shortLabel,
        toStop: targetStop.shortLabel,
        reason: cleanReason,
        movedPassengers,
        statusLabel: 'Dialihkan',
      };

      const actEntry: DeploymentActivityEntry = {
        id: `act-sr-${Date.now()}`,
        timestamp: timeStr,
        actor,
        action: 'Shuttle Rerouting Aktif',
        detail: `${unit.name} melewati ${bypassStop.shortLabel} dan dialihkan ke ${targetStop.shortLabel} (${cleanReason}).`,
        locationName: targetStop.shortLabel,
      };

      const newNotif: StaffNotificationItem | null = payload.notifyStaff
        ? {
            id: `notif-sr-${Date.now()}`,
            title: `Reroute Shuttle: ${unit.vehicleCode}`,
            destination: `${targetStop.shortLabel} (Bypass ${bypassStop.shortLabel})`,
            instructions: `Arahkan antrean halte ke ${targetStop.shortLabel}. Alasan: ${cleanReason}.`,
            priority: 'High',
            assignedBy: actor,
            venueName: venue.name,
            timestamp: timeStr,
            read: false,
          }
        : null;

      setDbState((prev) => {
        const curVenue = prev.venues[vid];
        const curOp = prev.venueStates[vid];

        // Sync queue shifts when bypassStop/targetStop link to venue zones
        const updatedZones = curVenue.zones.map((z) => {
          if (bypassStop.zoneId && z.id === bypassStop.zoneId) {
            return { ...z, queued: Math.max(0, z.queued - movedPassengers) };
          }
          if (targetStop.zoneId && z.id === targetStop.zoneId) {
            const canCheckIn = Math.min(Math.round(movedPassengers * 0.4), Math.max(0, z.max - z.current));
            return {
              ...z,
              current: Math.min(z.max, z.current + canCheckIn),
              queued: z.queued + Math.max(0, movedPassengers - canCheckIn),
            };
          }
          return z;
        });

        return {
          ...prev,
          venues: {
            ...prev.venues,
            [vid]: {
              ...curVenue,
              zones: updatedZones,
            },
          },
          venueStates: {
            ...prev.venueStates,
            [vid]: {
              ...curOp,
              queueRedirected: true,
              staffNotified: payload.notifyStaff ? true : curOp.staffNotified,
              latestStaffAlert: payload.notifyStaff
                ? {
                    title: `Shuttle Rerouting: ${unit.name}`,
                    body: `${unit.vehicleCode} dialihkan dari ${bypassStop.shortLabel} menuju ${targetStop.shortLabel}. (${cleanReason})`,
                    time: timeStr,
                  }
                : curOp.latestStaffAlert,
              shuttleUnits: curOp.shuttleUnits.map((u) =>
                u.id === unit.id
                  ? {
                      ...u,
                      status: 'Rerouted',
                      activeStops: nextActiveStops,
                      bypassedStop: bypassStop.shortLabel,
                      reroutedToStop: targetStop.shortLabel,
                      bypassPinId: bypassStop.mapPinId,
                      targetPinId: targetStop.mapPinId,
                      rerouteReason: cleanReason,
                      waitingAtPrimaryStop: Math.max(8, u.waitingAtPrimaryStop - movedPassengers),
                      headwayMinutes: Math.max(4, u.headwayMinutes - 1),
                      updatedAt: timeStr,
                    }
                  : u,
              ),
              shuttleRerouteLogs: [logEntry, ...curOp.shuttleRerouteLogs].slice(0, 12),
              staffNotifications: newNotif ? [newNotif, ...curOp.staffNotifications] : curOp.staffNotifications,
              deploymentActivity: [actEntry, ...curOp.deploymentActivity].slice(0, 20),
            },
          },
        };
      });

      return {
        ok: true,
        message: `${unit.name} dialihkan dari ${bypassStop.shortLabel} ke ${targetStop.shortLabel}.`,
      };
    },
    [dbState.activeVenueId, dbState.currentUser?.name, dbState.venueStates, dbState.venues],
  );

  const restoreShuttleRoute = useCallback((unitId: string) => {
    const timeStr = formatWibTime();
    setDbState((prev) => {
      const vid = prev.activeVenueId;
      const op = prev.venueStates[vid];
      const unit = op.shuttleUnits.find((u) => u.id === unitId);
      if (!unit) return prev;

      const logEntry: ShuttleRerouteLog = {
        id: `sr-res-${Date.now()}`,
        timestamp: timeStr,
        unitName: unit.name,
        fromStop: unit.reroutedToStop ?? unit.activeStops[unit.activeStops.length - 1] ?? '-',
        toStop: unit.defaultStops[0] ?? 'Rute Standar',
        reason: 'Kepadatan halte sudah terkendali',
        movedPassengers: 0,
        statusLabel: 'Dipulihkan',
      };

      const actEntry: DeploymentActivityEntry = {
        id: `act-sr-res-${Date.now()}`,
        timestamp: timeStr,
        actor: prev.currentUser?.name ?? 'Event Organizer',
        action: 'Rute Shuttle Dipulihkan',
        detail: `${unit.name} kembali ke rute standar (${unit.defaultStops.join(' → ')}).`,
      };

      return {
        ...prev,
        venueStates: {
          ...prev.venueStates,
          [vid]: {
            ...op,
            shuttleUnits: op.shuttleUnits.map((u) =>
              u.id === unitId
                ? {
                    ...u,
                    status: 'Normal',
                    activeStops: [...u.defaultStops],
                    bypassedStop: undefined,
                    reroutedToStop: undefined,
                    bypassPinId: undefined,
                    targetPinId: undefined,
                    rerouteReason: undefined,
                    updatedAt: timeStr,
                  }
                : u,
            ),
            shuttleRerouteLogs: [logEntry, ...op.shuttleRerouteLogs].slice(0, 12),
            deploymentActivity: [actEntry, ...op.deploymentActivity].slice(0, 20),
          },
        },
      };
    });
  }, []);

  const shuttleStops = getShuttleStopsForVenue(activeVenueId);

  return (
    <SantaiSieContext.Provider
      value={{
        route,
        navigate,
        selectedMapPinId,
        setSelectedMapPinId,
        activeVenueId,
        setActiveVenueId,
        venues: dbState.venues,
        activeVenue,
        safeThreshold: activeOp.safeThreshold,
        setSafeThreshold,
        updateZoneMax,
        pausedZoneIds: activeOp.pausedZoneIds,
        toggleZoneAccessPause,
        rerouteZoneOverflow,
        recordGateScan,
        processQueueBatchAtGate,
        entryRestricted: activeOp.entryRestricted,
        toggleEntryRestriction,
        gateLanes: activeOp.gateLanes,
        setGateLanes,
        waitMinutesText,
        exitBOpen: activeOp.exitBOpen,
        toggleExitB,
        queueRedirected: activeOp.queueRedirected,
        toggleQueueRedirect,
        staffNotified: activeOp.staffNotified,
        sendStaffNotification,
        latestStaffAlert: activeOp.latestStaffAlert,
        scanLogs: activeOp.scanLogs,
        simulateScan,
        tasks: activeOp.tasks,
        toggleTask,
        fieldReports: activeOp.fieldReports,
        submitFieldReport,
        submitDemoRequest,
        seedDummyDatabase,
        currentUser: dbState.currentUser,
        activeRole: dbState.activeRole,
        isManager: dbState.activeRole === 'admin',
        setActiveRole,
        loginUser,
        registerAccount,
        selectRoleAndEnter,
        logoutToAuth,
        staffPool: activeOp.staffPool,
        deploymentZones: activeOp.deploymentZones,
        deployments: activeOp.deployments,
        staffNotifications: activeOp.staffNotifications,
        deploymentActivity: activeOp.deploymentActivity,
        assignStaffToZoneDraft,
        moveStaffBetweenZoneDrafts,
        removeStaffFromZoneDraft,
        saveDeploymentDraft,
        cancelZoneDraft,
        createDeploymentZone,
        confirmDeployStaff,
        respondToAssignment,
        updateAssignmentProgress,
        cancelDeployment,
        reassignDeploymentStaff,
        markNotificationRead,
        shuttleStops,
        shuttleUnits: activeOp.shuttleUnits,
        shuttleRerouteLogs: activeOp.shuttleRerouteLogs,
        applyShuttleReroute,
        restoreShuttleRoute,
      }}
    >
      {children}
    </SantaiSieContext.Provider>
  );
}

export function useSantaiSie() {
  const ctx = useContext(SantaiSieContext);
  if (!ctx) {
    throw new Error('useSantaiSie must be used within SantaiSieProvider');
  }
  return ctx;
}
