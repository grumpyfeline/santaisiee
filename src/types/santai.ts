export type AppRoute = 'landing' | 'auth' | 'capacity' | 'venue-diagram' | 'crowd-queue' | 'staff';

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
  linkedDeploymentId?: string;
}

export interface FieldReport {
  id: string;
  timestamp: string;
  location: string;
  issue: string;
  notes: string;
  isNew?: boolean;
  linkedDeploymentId?: string;
}

export interface DemoRequestPayload {
  nama: string;
  venue: string;
  email: string;
  kapasitas: string;
}

/* Integrated Staff Deployment Types */

export type StaffSpecialization =
  | 'Ticketing Staff'
  | 'Gate Staff'
  | 'Crowd Control'
  | 'Field Staff'
  | 'General Assistance';

export type StaffAvailabilityStatus =
  | 'Available'
  | 'Reserved'
  | 'Deployed'
  | 'On Site'
  | 'Busy'
  | 'Off Duty';

export type DeploymentPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export type AssignmentStatus =
  | 'Awaiting Response'
  | 'Accepted'
  | 'On Site'
  | 'In Progress'
  | 'Completed'
  | 'Declined';

export type DeploymentStatus =
  | 'Draft'
  | 'Awaiting Response'
  | 'Accepted'
  | 'On Site'
  | 'In Progress'
  | 'Completed'
  | 'Declined'
  | 'Cancelled';

export interface StaffMember {
  id: string;
  name: string;
  initials: string;
  specialization: StaffSpecialization;
  status: StaffAvailabilityStatus;
  activeAssignmentId?: string;
  activeLocationName?: string;
  workloadCount: number;
}

export interface DeploymentZone {
  id: string;
  locationName: string;
  mapPinId: string;
  mapPointNumber: string;
  issue: string;
  requiredSpecialization: StaffSpecialization;
  targetCount: number;
  priority: DeploymentPriority;
  draftStaffIds: string[];
  draftTitle: string;
  draftInstructions: string;
  draftNotes: string;
  linkedReportId?: string;
}

export interface StaffAssignment {
  id: string;
  deploymentId: string;
  staffId: string;
  staffName: string;
  staffInitials: string;
  specialization: StaffSpecialization;
  status: AssignmentStatus;
  declineReason?: string;
  completionNotes?: string;
  updatedAt: string;
  acceptedAt?: string;
  onSiteAt?: string;
  completedAt?: string;
}

export interface DeploymentRecord {
  id: string;
  venueId: VenueId;
  zoneId: string;
  mapPinId: string;
  mapPointNumber: string;
  title: string;
  locationName: string;
  instructions: string;
  notes?: string;
  priority: DeploymentPriority;
  requiredSpecialization: StaffSpecialization;
  targetCount: number;
  assignedBy: string;
  createdAt: string;
  status: DeploymentStatus;
  assignments: StaffAssignment[];
  linkedReportId?: string;
}

export interface StaffNotificationItem {
  id: string;
  deploymentId?: string;
  assignmentId?: string;
  staffId?: string;
  staffName?: string;
  title: string;
  destination: string;
  instructions: string;
  priority: DeploymentPriority;
  assignedBy: string;
  venueName: string;
  timestamp: string;
  read: boolean;
}

export interface DeploymentActivityEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  detail: string;
  deploymentId?: string;
  locationName?: string;
}

/* Shuttle Rerouting Types */

export type ShuttleCorridorStatus = 'Normal' | 'Rerouted' | 'Delayed';

export interface ShuttleStopOption {
  id: string;
  label: string;
  shortLabel: string;
  mapPointNumber: string;
  mapPinId: string;
  zoneId?: string;
  xPct: number;
  yPct: number;
}

export interface ShuttleRouteUnit {
  id: string;
  name: string;
  vehicleCode: string;
  capacitySeats: number;
  passengerLoad: number;
  headwayMinutes: number;
  status: ShuttleCorridorStatus;
  defaultStops: string[];
  activeStops: string[];
  bypassedStop?: string;
  reroutedToStop?: string;
  bypassPinId?: string;
  targetPinId?: string;
  rerouteReason?: string;
  waitingAtPrimaryStop: number;
  updatedAt: string;
}

export interface ShuttleRerouteLog {
  id: string;
  timestamp: string;
  unitName: string;
  fromStop: string;
  toStop: string;
  reason: string;
  movedPassengers: number;
  statusLabel: 'Dialihkan' | 'Dipulihkan';
}

