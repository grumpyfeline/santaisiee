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
} from '../types/santai';

const STORAGE_KEY = 'santai_sie_dummy_db_v1';

interface VenueOperationalState {
  safeThreshold: number;
  entryRestricted: boolean;
  gateLanes: '2' | '4' | '6';
  exitBOpen: boolean;
  queueRedirected: boolean;
  staffNotified: boolean;
  latestStaffAlert: { title: string; body: string; time: string };
  scanLogs: ScanLogEntry[];
  tasks: StaffTask[];
  fieldReports: FieldReport[];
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
    openZonesCount: 3,
    zones: [
      { id: 'amphi', name: 'Amphitheater Utama', current: 1840, max: 2000, queued: 180 },
      { id: 'paviliun', name: 'Paviliun Healix', current: 592, max: 800, queued: 65 },
      { id: 'taman', name: 'Taman Seni Nuanu', current: 624, max: 1200, queued: 35 },
      { id: 'kuliner', name: 'Area Kuliner Barat', current: 364, max: 500, queued: 30 },
    ],
    charts: {
      all: {
        id: 'all',
        label: 'Semua Zona (Maks 4.500)',
        max: 4500,
        peak: 'Puncak: 18:00 (3.420)',
        points: [
          { hour: '10:00', val: 980 },
          { hour: '12:00', val: 1750 },
          { hour: '14:00', val: 2340 },
          { hour: '16:00', val: 3120 },
          { hour: '18:00', val: 3420 },
          { hour: '20:00', val: 3910 },
        ],
      },
      amphi: {
        id: 'amphi',
        label: 'Amphitheater Utama (Maks 2.000)',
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
      taman: {
        id: 'taman',
        label: 'Taman Seni Nuanu (Maks 1.200)',
        max: 1200,
        peak: 'Puncak: 16:00 (780)',
        points: [
          { hour: '10:00', val: 210 },
          { hour: '12:00', val: 480 },
          { hour: '14:00', val: 690 },
          { hour: '16:00', val: 780 },
          { hour: '18:00', val: 624 },
          { hour: '20:00', val: 540 },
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
      gate: 'Gerbang Timur #02',
      ticketCategory: 'Day Pass Reguler',
      status: 'Masuk',
    },
    {
      id: 'scan-nuanu-2',
      time: '18:14:09',
      gate: 'Gerbang Timur #01',
      ticketCategory: 'VIP Healix',
      status: 'Masuk',
    },
    {
      id: 'scan-nuanu-3',
      time: '18:13:51',
      gate: 'Pintu Utara #01',
      ticketCategory: 'Day Pass Reguler',
      status: 'Keluar',
    },
    {
      id: 'scan-nuanu-4',
      time: '18:13:18',
      gate: 'VIP Lounge #01',
      ticketCategory: 'VIP Healix',
      status: 'Masuk',
    },
    {
      id: 'scan-nuanu-5',
      time: '18:12:44',
      gate: 'Koridor Taman #02',
      ticketCategory: 'Weekend Pass',
      status: 'Masuk',
    },
    {
      id: 'scan-nuanu-6',
      time: '18:12:05',
      gate: 'Pintu Utara #01',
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
      title: 'Buka Jalur Antrean Cadangan Gerbang Timur',
      subtitle: 'Prioritas Tinggi • Ditugaskan oleh Raka P.',
      done: false,
    },
    {
      id: 'task-nuanu-2',
      title: 'Periksa Akses Pintu Keluar B',
      subtitle: 'Pastikan jalur evakuasi bebas hambatan',
      done: false,
    },
    {
      id: 'task-nuanu-3',
      title: 'Siapkan Penunjuk Arah ke Taman Seni Nuanu',
      subtitle: 'Pengalihan limpahan pengunjung Amphitheater Utama',
      done: true,
    },
    {
      id: 'task-nuanu-4',
      title: 'Pantau Kepadatan Area Kuliner Barat',
      subtitle: 'Shift Sore • Koordinasi tim keamanan blok barat',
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
      location: 'Gerbang Timur',
      issue: 'Kepadatan Pengunjung Tinggi',
      notes: 'Rombongan bus tiba bersamaan, antrean butuh 2 jalur scan tambahan.',
    },
    {
      id: 'rep-nuanu-3',
      timestamp: '17:52 WIB',
      location: 'Koridor Tengah',
      issue: 'Butuh Penambahan Staf',
      notes: 'Perlu 1 petugas pengarah arus menuju area Taman Seni Nuanu.',
    },
  ],
  'bali-arts': [
    {
      id: 'rep-bali-1',
      timestamp: '18:08 WIB',
      location: 'Amphitheater Utama',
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
  title: 'Notifikasi Real-time: Pengalihan Arus Gerbang Timur',
  body: 'Kepadatan di Gerbang Timur mencapai 88%. Petugas gerbang diminta mengarahkan pengunjung baru ke Jalur Taman Utara (38% kapasitas) dan memeriksa Pintu Keluar B.',
  time: '18:14 WIB',
};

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
      nuanu: {
        safeThreshold: 85,
        entryRestricted: false,
        gateLanes: '2',
        exitBOpen: false,
        queueRedirected: false,
        staffNotified: false,
        latestStaffAlert: { ...DEFAULT_ALERT },
        scanLogs: DUMMY_SCAN_LOGS_BY_VENUE.nuanu.map((s) => ({ ...s })),
        tasks: DUMMY_TASKS_BY_VENUE.nuanu.map((t) => ({ ...t })),
        fieldReports: DUMMY_REPORTS_BY_VENUE.nuanu.map((r) => ({ ...r })),
      },
      'bali-arts': {
        safeThreshold: 85,
        entryRestricted: false,
        gateLanes: '2',
        exitBOpen: false,
        queueRedirected: false,
        staffNotified: false,
        latestStaffAlert: { ...DEFAULT_ALERT },
        scanLogs: DUMMY_SCAN_LOGS_BY_VENUE['bali-arts'].map((s) => ({ ...s })),
        tasks: DUMMY_TASKS_BY_VENUE['bali-arts'].map((t) => ({ ...t })),
        fieldReports: DUMMY_REPORTS_BY_VENUE['bali-arts'].map((r) => ({ ...r })),
      },
    },
    demoRequests: INITIAL_DEMO_REQUESTS.map((d) => ({ ...d })),
  };
}

function mergeVenueWithFallback(parsedVenue: VenueConfig | undefined, fallbackVenue: VenueConfig): VenueConfig {
  if (!parsedVenue) return fallbackVenue;
  return {
    ...fallbackVenue,
    ...parsedVenue,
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
      venueStates:
        parsed.venueStates?.nuanu && parsed.venueStates?.['bali-arts']
          ? parsed.venueStates
          : fallback.venueStates,
      demoRequests: Array.isArray(parsed.demoRequests) ? parsed.demoRequests : fallback.demoRequests,
    };
  } catch {
    return createInitialDb();
  }
}

function getInitialRoute(): AppRoute {
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.replace('#', '').toLowerCase();
  const target = hash || path;
  if (target.includes('auth')) return 'auth';
  if (target.includes('capacity')) return 'capacity';
  if (target.includes('crowd') || target.includes('queue')) return 'crowd-queue';
  if (target.includes('staff')) return 'staff';
  return 'landing';
}

interface SantaiSieContextValue {
  route: AppRoute;
  navigate: (next: AppRoute, sectionHash?: string) => void;
  activeVenueId: VenueId;
  setActiveVenueId: (id: VenueId) => void;
  venues: Record<VenueId, VenueConfig>;
  activeVenue: VenueConfig;
  safeThreshold: number;
  setSafeThreshold: (val: number) => void;
  updateZoneMax: (zoneId: string, newMax: number) => void;
  adjustZoneCheckIn: (zoneId: string, delta: number) => void;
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
  loginUser: (username: string, password: string) => boolean;
  registerAccount: (name: string, username: string, password: string) => { ok: boolean; message: string };
  selectRoleAndEnter: (role: UserRole) => void;
  logoutToAuth: () => void;
}

const SantaiSieContext = createContext<SantaiSieContextValue | null>(null);

export function SantaiSieProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<AppRoute>(getInitialRoute);
  const [dbState, setDbState] = useState<DummyDatabaseSnapshot>(loadDummyDb);
  const [scanSeq, setScanSeq] = useState<number>(0);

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

  const adjustZoneCheckIn = useCallback((zoneId: string, delta: number) => {
    setDbState((prev) => {
      const vid = prev.activeVenueId;
      const venue = prev.venues[vid];
      return {
        ...prev,
        venues: {
          ...prev.venues,
          [vid]: {
            ...venue,
            recentIncrement: Math.max(0, venue.recentIncrement + (delta > 0 ? delta : 0)),
            zones: venue.zones.map((z) => {
              if (z.id !== zoneId) return z;
              const nextCurrent = clampInteger(z.current + delta, 0, z.max);
              const appliedDelta = nextCurrent - z.current;
              const nextQueued = Math.max(0, z.queued - appliedDelta);
              return { ...z, current: nextCurrent, queued: nextQueued };
            }),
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
      const op = prev.venueStates[vid];
      const next = !op.entryRestricted;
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
    setDbState((prev) => {
      const vid = prev.activeVenueId;
      return {
        ...prev,
        venueStates: {
          ...prev.venueStates,
          [vid]: {
            ...prev.venueStates[vid],
            gateLanes: lanes,
          },
        },
      };
    });
  }, []);

  const toggleExitB = useCallback(() => {
    setDbState((prev) => {
      const vid = prev.activeVenueId;
      const op = prev.venueStates[vid];
      return {
        ...prev,
        venueStates: {
          ...prev.venueStates,
          [vid]: {
            ...op,
            exitBOpen: !op.exitBOpen,
          },
        },
      };
    });
  }, []);

  const toggleQueueRedirect = useCallback(() => {
    setDbState((prev) => {
      const vid = prev.activeVenueId;
      const op = prev.venueStates[vid];
      return {
        ...prev,
        venueStates: {
          ...prev.venueStates,
          [vid]: {
            ...op,
            queueRedirected: !op.queueRedirected,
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
      const firstZone = venue.zones[0];
      const delta = isExit ? -1 : 1;
      const nextCurrent = clampInteger(firstZone.current + delta, 0, firstZone.max);

      return {
        ...prev,
        venues: {
          ...prev.venues,
          [vid]: {
            ...venue,
            recentIncrement: venue.recentIncrement + (isExit ? 0 : 1),
            zones: venue.zones.map((z, idx) => (idx === 0 ? { ...z, current: nextCurrent } : z)),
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
      const op = prev.venueStates[vid];
      const shouldCloseExitB = cleanLoc === 'Pintu Keluar B' && cleanIssue.includes('Tertutup');
      return {
        ...prev,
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

  return (
    <SantaiSieContext.Provider
      value={{
        route,
        navigate,
        activeVenueId,
        setActiveVenueId,
        venues: dbState.venues,
        activeVenue,
        safeThreshold: activeOp.safeThreshold,
        setSafeThreshold,
        updateZoneMax,
        adjustZoneCheckIn,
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
        loginUser,
        registerAccount,
        selectRoleAndEnter,
        logoutToAuth,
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
