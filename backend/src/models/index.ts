import { Timestamp } from 'firebase-admin/firestore';

// ─── Enums / Union Types ───────────────────────────────────────────────────

export type NeedCategory =
  | 'Food'
  | 'Medical'
  | 'Education'
  | 'Shelter'
  | 'Mental Health'
  | 'Infrastructure'
  | 'Employment';

export type NeedStatus =
  | 'active'
  | 'assigned'
  | 'in_progress'
  | 'completed'
  | 'verified'
  | 'merged';

export type UrgencyBand = 'green' | 'amber' | 'red';

export type Skill =
  | 'Medical'
  | 'Teaching'
  | 'Construction'
  | 'Counseling'
  | 'Logistics'
  | 'IT'
  | 'Cooking'
  | 'Driving'
  | 'Translation'
  | 'Administration';

export type TaskStatus =
  | 'Assigned'
  | 'In Progress'
  | 'Completed'
  | 'Verified'
  | 'Declined';

export type ActivityType =
  | 'need_created'
  | 'need_classified'
  | 'need_merged'
  | 'volunteer_registered'
  | 'volunteer_dispatched'
  | 'task_accepted'
  | 'task_started'
  | 'task_completed'
  | 'task_verified'
  | 'task_declined'
  | 'report_generated';

// ─── Core Data Models ──────────────────────────────────────────────────────

export interface GeoLocation {
  latitude: number;
  longitude: number;
}

export interface AvailabilitySlot {
  dayOfWeek: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  startHour: number; // 0–23
  endHour: number;   // 0–23
}

export interface Need {
  id: string;
  location: GeoLocation;
  address?: string;
  category: NeedCategory;
  severityDescription: string;
  affectedPopulation: number;
  urgencyScore: number;
  urgencyBand: UrgencyBand;
  status: NeedStatus;
  classificationStatus: 'pending' | 'classified' | 'classification_failed';
  classificationReasoning?: string;
  isDuplicate: boolean;
  mergedIntoId?: string;
  sourceType: 'manual' | 'csv_upload' | 'excel_upload';
  sourceFileUri?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  createdBy: string;
}

export interface Volunteer {
  id: string;
  uid: string;
  fullName: string;
  skills: Skill[];
  availabilitySchedule: AvailabilitySlot[];
  location: GeoLocation;
  address?: string;
  languagesSpoken: string[];
  certifications: string[];
  pastPerformance: number;
  totalRatings: number;
  ratingSum: number;
  totalTasksCompleted: number;
  phoneNumber?: string;
  email: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Task {
  id: string;
  needId: string;
  volunteerId: string;
  status: TaskStatus;
  dispatchedAt: Timestamp;
  acceptedAt?: Timestamp;
  startedAt?: Timestamp;
  completedAt?: Timestamp;
  verifiedAt?: Timestamp;
  verifiedBy?: string;
  beneficiaryCount?: number;
  volunteerHours?: number;
  coordinatorRating?: number;
  coordinatorNotes?: string;
  notificationStatus: 'pending' | 'sent' | 'delivery_failed';
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface UrgencyDataPoint {
  needId: string;
  urgencyScore: number;
  recordedAt: Timestamp;
  date: string; // YYYY-MM-DD
}

export interface ActivityEntry {
  id: string;
  type: ActivityType;
  actorId: string;
  actorName: string;
  subjectId: string;
  subjectType: 'need' | 'task' | 'volunteer';
  description: string;
  timestamp: Timestamp;
}

export interface Notification {
  id: string;
  recipientId: string;
  type: 'classification_failed' | 'dispatch_failed' | 'no_volunteers' | 'report_partial';
  message: string;
  read: boolean;
  createdAt: Timestamp;
}

// ─── AI / Service Models ───────────────────────────────────────────────────

export interface RawNeed {
  latitude: number;
  longitude: number;
  address?: string;
  category?: string;
  severityDescription: string;
  affectedPopulation: number;
}

export interface ClassificationResult {
  category: NeedCategory;
  urgencyScore: number;
  reasoning: string;
  isDuplicate: boolean;
  mergeWith?: string;
}

export interface MatchScore {
  total: number;
  skillCompatibility: number;
  geographicProximity: number;
  availabilityOverlap: number;
  pastPerformance: number;
}

export interface RankedMatch {
  volunteer: Volunteer;
  score: MatchScore;
  rank: number;
  distanceKm: number;
}

export interface DispatchResult {
  emailSent: boolean;
  smsSent: boolean;
  emailAttempts: number;
  smsAttempts: number;
}

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
}

export interface ChatContext {
  needsSummary: string;
  volunteerRosterSummary: string;
}

export interface ImpactMetrics {
  year: number;
  month: number;
  totalBeneficiaries: number;
  totalTasksCompleted: number;
  totalVolunteerHours: number;
  categoryBreakdown: Record<NeedCategory, number>;
}

// ─── DTOs ──────────────────────────────────────────────────────────────────

export interface CreateNeedDTO {
  latitude: number;
  longitude: number;
  address?: string;
  category: NeedCategory;
  severityDescription: string;
  affectedPopulation: number;
  createdBy: string;
  sourceType: 'manual' | 'csv_upload' | 'excel_upload';
  sourceFileUri?: string;
}

export interface CreateVolunteerDTO {
  uid: string;
  fullName: string;
  skills: Skill[];
  availabilitySchedule: AvailabilitySlot[];
  latitude: number;
  longitude: number;
  address?: string;
  languagesSpoken: string[];
  certifications: string[];
  phoneNumber?: string;
  email: string;
}

export interface CreateTaskDTO {
  needId: string;
  volunteerId: string;
}

export interface TaskStatusMeta {
  beneficiaryCount?: number;
  verifiedBy?: string;
  acceptedAt?: Timestamp;
  startedAt?: Timestamp;
  completedAt?: Timestamp;
  verifiedAt?: Timestamp;
}

export interface NeedFilter {
  status?: NeedStatus | NeedStatus[];
  category?: NeedCategory;
  classificationStatus?: string;
}

export interface VolunteerFilter {
  skills?: Skill[];
  available?: boolean;
}

// ─── API Response Types ────────────────────────────────────────────────────

export interface RowError {
  row: number;
  reason: string;
}

export interface BulkUploadResult {
  imported: number;
  skipped: number;
  errors: RowError[];
  gcsUri: string;
}

export interface BatchClassificationResult {
  succeeded: string[];
  failed: string[];
  duplicatesMerged: number;
}

export interface RankedMatchDTO {
  volunteerId: string;
  volunteerName: string;
  matchScore: number;
  skillCompatibility: number;
  geographicProximity: number;
  availabilityOverlap: number;
  pastPerformance: number;
  topSkills: Skill[];
  distanceKm: number;
}

export interface MatchResponse {
  needId: string;
  matches: RankedMatchDTO[];
  noSuitableVolunteers: boolean;
}

export interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  requestId: string;
}
