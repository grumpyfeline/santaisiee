import type { ShuttleRouteUnit, ShuttleStopOption, VenueId } from '../types/santai';

const NUANU_STOPS: ShuttleStopOption[] = [
  {
    id: 'stop-1',
    label: 'Halte 1 — Parking 1 / Gerbang Timur (#1)',
    shortLabel: 'Halte 1 (Parking 1)',
    mapPointNumber: '1',
    mapPinId: 'pin-1',
    zoneId: 'amphi',
    xPct: 57.9,
    yPct: 83.8,
  },
  {
    id: 'stop-2',
    label: 'Halte 2 — Luna Beach Club (#8)',
    shortLabel: 'Halte 2 (Luna)',
    mapPointNumber: '8',
    mapPinId: 'pin-8',
    xPct: 7.5,
    yPct: 81.4,
  },
  {
    id: 'stop-3',
    label: 'Halte 3 — Labyrinth Convention Center & Ash (#13)',
    shortLabel: 'Halte 3 (Labyrinth)',
    mapPointNumber: '13',
    mapPinId: 'pin-13',
    zoneId: 'paviliun',
    xPct: 27.6,
    yPct: 59.5,
  },
  {
    id: 'stop-4',
    label: 'Halte 4 — Magic Garden Penyangga (#15)',
    shortLabel: 'Halte 4 (Magic Garden)',
    mapPointNumber: '15',
    mapPinId: 'pin-15',
    zoneId: 'kuliner',
    xPct: 44.3,
    yPct: 46.8,
  },
  {
    id: 'stop-5',
    label: 'Halte 5 — Lumeira / Junction Park (#16)',
    shortLabel: 'Halte 5 (Junction Park)',
    mapPointNumber: '16',
    mapPinId: 'pin-16',
    zoneId: 'taman',
    xPct: 54.4,
    yPct: 48.0,
  },
  {
    id: 'stop-6',
    label: 'Titik Evakuasi — Parking 2 / Pintu Keluar B (#18)',
    shortLabel: 'Parking 2 (Keluar B)',
    mapPointNumber: '18',
    mapPinId: 'pin-18',
    xPct: 97.4,
    yPct: 53.0,
  },
];

const BALI_ARTS_STOPS: ShuttleStopOption[] = [
  {
    id: 'ba-stop-1',
    label: 'Halte Utama — Main Stage Garuda (#1)',
    shortLabel: 'Halte Garuda',
    mapPointNumber: '1',
    mapPinId: 'pin-1',
    zoneId: 'garuda',
    xPct: 57.9,
    yPct: 83.8,
  },
  {
    id: 'ba-stop-2',
    label: 'Halte Barat — Galeri Kriya (#11)',
    shortLabel: 'Halte Galeri Kriya',
    mapPointNumber: '11',
    mapPinId: 'pin-11',
    zoneId: 'kriya',
    xPct: 19.0,
    yPct: 57.7,
  },
  {
    id: 'ba-stop-3',
    label: 'Halte Taman — Pasar Desain (#15)',
    shortLabel: 'Halte Pasar Desain',
    mapPointNumber: '15',
    mapPinId: 'pin-15',
    zoneId: 'pasar',
    xPct: 44.3,
    yPct: 46.8,
  },
  {
    id: 'ba-stop-4',
    label: 'Halte Timur — Plaza Pesisir / Keluar B (#18)',
    shortLabel: 'Halte Plaza Pesisir',
    mapPointNumber: '18',
    mapPinId: 'pin-18',
    zoneId: 'pesisir',
    xPct: 97.4,
    yPct: 53.0,
  },
];

export function getShuttleStopsForVenue(venueId: VenueId): ShuttleStopOption[] {
  return (venueId === 'bali-arts' ? BALI_ARTS_STOPS : NUANU_STOPS).map((s) => ({ ...s }));
}

export function createInitialShuttleUnits(venueId: VenueId): ShuttleRouteUnit[] {
  if (venueId === 'bali-arts') {
    return [
      {
        id: 'shuttle-ba-a',
        name: 'Shuttle Koridor Utara–Utama',
        vehicleCode: 'BCW-01 & BCW-02',
        capacitySeats: 30,
        passengerLoad: 27,
        headwayMinutes: 7,
        status: 'Normal',
        defaultStops: ['Halte Garuda', 'Halte Galeri Kriya', 'Halte Pasar Desain'],
        activeStops: ['Halte Garuda', 'Halte Galeri Kriya', 'Halte Pasar Desain'],
        waitingAtPrimaryStop: 48,
        updatedAt: '18:10 WIB',
      },
      {
        id: 'shuttle-ba-b',
        name: 'Shuttle Pesisir & Gerbang Timur',
        vehicleCode: 'BCW-03',
        capacitySeats: 24,
        passengerLoad: 14,
        headwayMinutes: 10,
        status: 'Normal',
        defaultStops: ['Halte Pasar Desain', 'Halte Plaza Pesisir', 'Halte Garuda'],
        activeStops: ['Halte Pasar Desain', 'Halte Plaza Pesisir', 'Halte Garuda'],
        waitingAtPrimaryStop: 18,
        updatedAt: '18:05 WIB',
      },
    ];
  }

  return [
    {
      id: 'shuttle-nuanu-a',
      name: 'Bus Loop A — Biom Land & Labyrinth',
      vehicleCode: 'NN-BUS-01 & 02',
      capacitySeats: 32,
      passengerLoad: 30,
      headwayMinutes: 6,
      status: 'Normal',
      defaultStops: ['Halte 1 (Parking 1)', 'Halte 2 (Luna)', 'Halte 3 (Labyrinth)'],
      activeStops: ['Halte 1 (Parking 1)', 'Halte 2 (Luna)', 'Halte 3 (Labyrinth)'],
      waitingAtPrimaryStop: 64,
      updatedAt: '18:12 WIB',
    },
    {
      id: 'shuttle-nuanu-b',
      name: 'Bus Loop B — Labyrinth & Junction Park',
      vehicleCode: 'NN-BUS-03 & 04',
      capacitySeats: 32,
      passengerLoad: 24,
      headwayMinutes: 8,
      status: 'Normal',
      defaultStops: ['Halte 3 (Labyrinth)', 'Halte 4 (Magic Garden)', 'Halte 5 (Junction Park)'],
      activeStops: ['Halte 3 (Labyrinth)', 'Halte 4 (Magic Garden)', 'Halte 5 (Junction Park)'],
      waitingAtPrimaryStop: 28,
      updatedAt: '18:09 WIB',
    },
    {
      id: 'shuttle-nuanu-c',
      name: 'Shuttle Ekspres Sisi Timur',
      vehicleCode: 'NN-EV-05',
      capacitySeats: 20,
      passengerLoad: 12,
      headwayMinutes: 9,
      status: 'Normal',
      defaultStops: ['Halte 1 (Parking 1)', 'Halte 5 (Junction Park)', 'Halte 4 (Magic Garden)'],
      activeStops: ['Halte 1 (Parking 1)', 'Halte 5 (Junction Park)', 'Halte 4 (Magic Garden)'],
      waitingAtPrimaryStop: 16,
      updatedAt: '18:04 WIB',
    },
  ];
}
