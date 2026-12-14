import type {
  VenueId,
  StaffMember,
  DeploymentZone,
  DeploymentRecord,
  StaffNotificationItem,
  DeploymentActivityEntry,
  StaffSpecialization,
  DeploymentPriority,
} from '../types/santai';

export const PRIORITY_WEIGHT: Record<DeploymentPriority, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

export function comparePriority(a: DeploymentPriority, b: DeploymentPriority): number {
  return PRIORITY_WEIGHT[a] - PRIORITY_WEIGHT[b];
}

export interface MapLocationCatalogEntry {
  pinId: string;
  pointNumber: string;
  label: string;
  defaultSpec: StaffSpecialization;
}

export const MAP_LOCATION_CATALOG: MapLocationCatalogEntry[] = [
  { pinId: 'pin-1', pointNumber: '1', label: 'Parking 1', defaultSpec: 'Field Staff' },
  { pinId: 'pin-2', pointNumber: '2', label: 'Gate Timur', defaultSpec: 'Gate Staff' },
  { pinId: 'pin-3', pointNumber: '3', label: 'Gate A • Koridor Instalasi', defaultSpec: 'Ticketing Staff' },
  { pinId: 'pin-4', pointNumber: '4', label: 'Earth Sentinels – Biom Land (9 Area)', defaultSpec: 'Crowd Control' },
  { pinId: 'pin-5', pointNumber: '5', label: 'Bloomverse Main Stage (Biom Land)', defaultSpec: 'Crowd Control' },
  { pinId: 'pin-6', pointNumber: '6', label: 'Oshom Hotel', defaultSpec: 'General Assistance' },
  { pinId: 'pin-7', pointNumber: '7', label: 'THK Tower', defaultSpec: 'Crowd Control' },
  { pinId: 'pin-8', pointNumber: '8', label: 'Luna Beach Club', defaultSpec: 'Crowd Control' },
  { pinId: 'pin-9', pointNumber: '9', label: 'Phi Camp Hotel', defaultSpec: 'General Assistance' },
  { pinId: 'pin-10', pointNumber: '10', label: 'Odyssey Office', defaultSpec: 'General Assistance' },
  { pinId: 'pin-11', pointNumber: '11', label: 'Ash', defaultSpec: 'Crowd Control' },
  { pinId: 'pin-12', pointNumber: '12', label: 'Longhouse Gallery', defaultSpec: 'General Assistance' },
  { pinId: 'pin-13', pointNumber: '13', label: 'Labyrinth Convention Center', defaultSpec: 'Crowd Control' },
  { pinId: 'pin-14', pointNumber: '14', label: 'Pacha Alpaca', defaultSpec: 'General Assistance' },
  { pinId: 'pin-15', pointNumber: '15', label: 'Magic Garden (Penyangga)', defaultSpec: 'Crowd Control' },
  { pinId: 'pin-16', pointNumber: '16', label: 'Lumeira', defaultSpec: 'General Assistance' },
  { pinId: 'pin-17', pointNumber: '17', label: 'Hearth', defaultSpec: 'Field Staff' },
  { pinId: 'pin-18', pointNumber: '18', label: 'Pintu Keluar B', defaultSpec: 'Gate Staff' },
  { pinId: 'pin-19', pointNumber: '19', label: 'ProEd Global', defaultSpec: 'Field Staff' },
  { pinId: 'pin-20', pointNumber: '20', label: 'Junction Park / Biom Land', defaultSpec: 'General Assistance' },
];

export function createInitialStaffPool(venueId: VenueId): StaffMember[] {
  const prefix = venueId === 'nuanu' ? 'STF' : 'BCW';
  return [
    {
      id: `${prefix}-01`,
      name: 'Sinta Dewi',
      initials: 'SD',
      specialization: 'Gate Staff',
      status: 'Available',
      workloadCount: 1,
    },
    {
      id: `${prefix}-02`,
      name: 'Bagus Mahendra',
      initials: 'BM',
      specialization: 'Gate Staff',
      status: 'Available',
      workloadCount: 0,
    },
    {
      id: `${prefix}-03`,
      name: 'Bima Wijaya',
      initials: 'BW',
      specialization: 'Crowd Control',
      status: 'Available',
      workloadCount: 0,
    },
    {
      id: `${prefix}-04`,
      name: 'Tari Kusuma',
      initials: 'TK',
      specialization: 'Crowd Control',
      status: 'Available',
      workloadCount: 1,
    },
    {
      id: `${prefix}-05`,
      name: 'Made Suryawan',
      initials: 'MS',
      specialization: 'Crowd Control',
      status: 'Available',
      workloadCount: 2,
    },
    {
      id: `${prefix}-06`,
      name: 'Nadia Lestari',
      initials: 'NL',
      specialization: 'Ticketing Staff',
      status: 'Available',
      workloadCount: 0,
    },
    {
      id: `${prefix}-07`,
      name: 'Putra Pratama',
      initials: 'PP',
      specialization: 'Ticketing Staff',
      status: 'Available',
      workloadCount: 1,
    },
    {
      id: `${prefix}-08`,
      name: 'Eka Saputra',
      initials: 'ES',
      specialization: 'Field Staff',
      status: 'Available',
      workloadCount: 0,
    },
    {
      id: `${prefix}-09`,
      name: 'Dian Pertiwi',
      initials: 'DP',
      specialization: 'Field Staff',
      status: 'Busy',
      activeLocationName: 'Logistik Panggung',
      workloadCount: 3,
    },
    {
      id: `${prefix}-10`,
      name: 'Rizky Ramadhan',
      initials: 'RR',
      specialization: 'General Assistance',
      status: 'Available',
      workloadCount: 0,
    },
    {
      id: `${prefix}-11`,
      name: 'Ayu Wulandari',
      initials: 'AW',
      specialization: 'General Assistance',
      status: 'Off Duty',
      workloadCount: 2,
    },
  ];
}

export function createInitialDeploymentZones(venueId: VenueId): DeploymentZone[] {
  const isNuanu = venueId === 'nuanu';
  return [
    {
      id: 'dz-amphitheatre',
      locationName: isNuanu ? 'Bloomverse Main Stage (Biom Land)' : 'Main Stage Garuda',
      mapPinId: 'pin-5',
      mapPointNumber: '5',
      issue: isNuanu
        ? 'Kepadatan panggung utama musik di kawasan Junction Park / Biom Land mendekati batas aman'
        : 'Kepadatan penonton tinggi di Main Stage Garuda / Amphitheatre',
      requiredSpecialization: 'Crowd Control',
      targetCount: 2,
      priority: 'Critical',
      draftStaffIds: [],
      draftTitle: isNuanu ? 'Kontrol Massa Bloomverse Main Stage' : 'Kontrol Massa Main Stage Garuda',
      draftInstructions: isNuanu
        ? 'Jaga jarak aman di depan Bloomverse Main Stage (Biom Land), perlambat arus masuk dari Junction Park, dan siapkan jalur keluar.'
        : 'Jaga jarak aman di depan panggung, perlambat arus masuk, dan siapkan jalur keluar.',
      draftNotes: '',
    },
    ...(isNuanu
      ? [
          {
            id: 'dz-labyrinth',
            locationName: 'Labyrinth Convention Center',
            mapPinId: 'pin-13',
            mapPointNumber: '13',
            issue: 'Kepadatan tinggi sesi komedi, diskusi, dan hiburan indoor di Labyrinth Convention Center',
            requiredSpecialization: 'Crowd Control' as StaffSpecialization,
            targetCount: 2,
            priority: 'Critical' as DeploymentPriority,
            draftStaffIds: [],
            draftTitle: 'Pengaturan Antrean Indoor Labyrinth Convention Center',
            draftInstructions:
              'Atur antrean masuk sesi komedi & diskusi indoor serta pastikan pintu keluar sisi timur tetap lancar.',
            draftNotes: '',
            linkedReportId: 'rep-nuanu-2',
          },
        ]
      : []),
    {
      id: 'dz-exit-b',
      locationName: 'Pintu Keluar B',
      mapPinId: 'pin-18',
      mapPointNumber: '18',
      issue: 'Pintu Keluar B tertutup sementara dan butuh pemeriksaan jalur evakuasi',
      requiredSpecialization: 'Gate Staff',
      targetCount: 2,
      priority: 'Critical',
      draftStaffIds: [],
      draftTitle: 'Pembukaan & Pengawasan Pintu Keluar B',
      draftInstructions: 'Periksa kunci pembatas, buka akses keluar timur, dan laporkan status jalur.',
      draftNotes: '',
      linkedReportId: isNuanu ? 'rep-nuanu-1' : undefined,
    },
    ...(isNuanu
      ? [
          {
            id: 'dz-earth-sentinels',
            locationName: 'Earth Sentinels – Koridor Instalasi',
            mapPinId: 'pin-4',
            mapPointNumber: '4',
            issue: 'Arus padat di 9 area instalasi & aktivitas kreatif membentang dari Earth Sentinels hingga Biom Land',
            requiredSpecialization: 'Crowd Control' as StaffSpecialization,
            targetCount: 2,
            priority: 'High' as DeploymentPriority,
            draftStaffIds: [],
            draftTitle: 'Pengarah Arus 9 Area Instalasi (Earth Sentinels – Biom Land)',
            draftInstructions:
              'Jaga kelancaran arus satu arah di sembilan titik aktivitas kreatif menuju Junction Park / Biom Land.',
            draftNotes: '',
            linkedReportId: 'rep-nuanu-3',
          },
        ]
      : []),
    {
      id: 'dz-gate-a',
      locationName: 'Gate A',
      mapPinId: 'pin-3',
      mapPointNumber: '3',
      issue: 'Kekurangan petugas ticketing & pemindaian masuk menuju koridor instalasi & panggung utama',
      requiredSpecialization: 'Ticketing Staff',
      targetCount: 2,
      priority: 'High',
      draftStaffIds: [],
      draftTitle: 'Perkuatan Tiket Gate A',
      draftInstructions: 'Buka loket verifikasi cepat dan percepat pemindaian QR pengunjung masuk.',
      draftNotes: '',
    },
    {
      id: 'dz-gate-timur',
      locationName: 'Gate Timur',
      mapPinId: 'pin-2',
      mapPointNumber: '2',
      issue: isNuanu
        ? 'Kepadatan antrean gerbang masuk timur akibat kedatangan shuttle bus menuju Biom Land'
        : 'Antrean masuk gerbang utama timur meningkat',
      requiredSpecialization: 'Gate Staff',
      targetCount: 2,
      priority: 'High',
      draftStaffIds: [],
      draftTitle: 'Penguraian Antrean Gate Timur',
      draftInstructions: 'Aktifkan jalur pemindaian tambahan dan arahkan pengunjung yang sudah punya tiket.',
      draftNotes: '',
    },
    {
      id: 'dz-parking-1',
      locationName: 'Parking 1',
      mapPinId: 'pin-1',
      mapPointNumber: '1',
      issue: 'Penumpukan pengunjung turun dari area parkir & halte shuttle utama',
      requiredSpecialization: 'Field Staff',
      targetCount: 2,
      priority: 'Medium',
      draftStaffIds: [],
      draftTitle: 'Pengaturan Arus Parking 1',
      draftInstructions: 'Atur baris pejalan kaki dari Parking 1 menuju koridor masuk dan halte bus.',
      draftNotes: '',
    },
    {
      id: 'dz-magic-garden',
      locationName: 'Magic Garden',
      mapPinId: 'pin-15',
      mapPointNumber: '15',
      issue: 'Area penyangga pengalihan arus pengunjung & rute shuttle dari Gerbang Timur',
      requiredSpecialization: 'Crowd Control',
      targetCount: 1,
      priority: 'Low',
      draftStaffIds: [],
      draftTitle: 'Pos Pengalihan Magic Garden',
      draftInstructions: 'Sambut limpahan pengunjung dari Jalur Utara dan arahkan ke area taman yang longgar.',
      draftNotes: '',
    },
    {
      id: 'dz-nuanu-park',
      locationName: isNuanu ? 'Junction Park / Biom Land' : 'Nuanu Park',
      mapPinId: 'pin-20',
      mapPointNumber: '20',
      issue: isNuanu
        ? 'Titik penghubung Junction Park menuju Bloomverse Main Stage & koridor instalasi'
        : 'Kebutuhan petugas informasi & arah transit di koridor tengah taman',
      requiredSpecialization: 'General Assistance',
      targetCount: 1,
      priority: 'Medium',
      draftStaffIds: [],
      draftTitle: isNuanu ? 'Asistensi Arus Junction Park / Biom Land' : 'Asistensi Pengunjung Nuanu Park',
      draftInstructions: isNuanu
        ? 'Arahkan pengunjung antara Bloomverse Main Stage, Labyrinth Convention Center, dan Pintu Keluar B.'
        : 'Berikan informasi arah menuju panggung, kuliner, dan Pintu Keluar B.',
      draftNotes: '',
    },
  ];
}

export function createInitialDeployments(_venueId: VenueId): DeploymentRecord[] {
  return [];
}

export function createInitialNotifications(_venueId: VenueId): StaffNotificationItem[] {
  return [];
}

export function createInitialActivityTimeline(venueId: VenueId): DeploymentActivityEntry[] {
  return [
    {
      id: `act-init-${venueId}`,
      timestamp: '18:00 WIB',
      actor: 'Sistem Santai Sie!',
      action: 'Siap Penugasan',
      detail: 'Papan Staff Deployment terhubung dengan peta kepadatan dan operasional lapangan.',
    },
  ];
}

/**
 * Rule-based Smart Staff Recommendation Engine.
 * Evaluates operational location, issue keywords, required specialization, availability, and workload.
 */
export function getRecommendedSpecializations(zone: DeploymentZone): StaffSpecialization[] {
  const text = `${zone.locationName} ${zone.issue}`.toLowerCase();
  const recs: StaffSpecialization[] = [zone.requiredSpecialization];

  if (text.includes('gate a') || text.includes('ticket')) {
    if (!recs.includes('Ticketing Staff')) recs.push('Ticketing Staff');
  }
  if (
    text.includes('amphitheatre') ||
    text.includes('bloomverse') ||
    text.includes('biom land') ||
    text.includes('labyrinth') ||
    text.includes('sentinels') ||
    text.includes('panggung') ||
    text.includes('kepadatan')
  ) {
    if (!recs.includes('Crowd Control')) recs.push('Crowd Control');
  }
  if (text.includes('gate timur') || text.includes('pintu keluar') || text.includes('antrean')) {
    if (!recs.includes('Gate Staff')) recs.push('Gate Staff');
  }
  if (text.includes('parking') || text.includes('parkir')) {
    if (!recs.includes('Crowd Control')) recs.push('Crowd Control');
    if (!recs.includes('Field Staff')) recs.push('Field Staff');
  }

  return recs;
}

export function isStaffRecommendedForZone(staff: StaffMember, zone: DeploymentZone | undefined): boolean {
  if (!zone || staff.status !== 'Available') return false;
  const recommendedSpecs = getRecommendedSpecializations(zone);
  if (!recommendedSpecs.includes(staff.specialization)) return false;
  return staff.workloadCount <= 2;
}
