export type AppRoute = 'landing' | 'auth' | 'capacity' | 'crowd-queue' | 'staff';

export type UserRole = 'admin' | 'staff';

export type VenueId = 'nuanu' | 'bali-arts';

export interface UserAccount {
  name: string;
  username: string;
  password?: string;
}

export interface ZoneCapacity {
  id: string;
  name: string;
  current: number;
  max: number;
  queued: number;
}

export interface HourlyPoint {
  hour: string;
  val: number;
}

export interface ChartDataset {
  id: string;
  label: string;
  max: number;
  peak: string;
  points: HourlyPoint[];
}

export interface VenueConfig {
  id: VenueId;
  name: string;
  eventSubtitle: string;
  ticketAllocation: number;
  ticketsSold: number;
  recentIncrement: number;
  openZonesCount: number;
  zones: ZoneCapacity[];
  charts: Record<string, ChartDataset>;
}

export interface ScanLogEntry {
  id: string;
  time: string;
  gate: string;
  ticketCategory: string;
  status: 'Masuk' | 'Keluar';
}

export interface StaffTask {
  id: string;
  title: string;
  subtitle: string;
  done: boolean;
}

export interface FieldReport {
  id: string;
  timestamp: string;
  location: string;
  issue: string;
  notes: string;
  isNew?: boolean;
}

export interface DemoRequestPayload {
  nama: string;
  venue: string;
  email: string;
  kapasitas: string;
}
