// Need types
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

export interface Need {
  id: string;
  latitude: number;
  longitude: number;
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
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

// Volunteer types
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

export interface AvailabilitySlot {
  dayOfWeek: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  startHour: number;
  endHour: number;
}

export interface Volunteer {
  id: string;
  uid: string;
  fullName: string;
  skills: Skill[];
  availabilitySchedule: AvailabilitySlot[];
  latitude: number;
  longitude: number;
  address?: string;
  languagesSpoken: string[];
  certifications: string[];
  pastPerformance: number;
  totalRatings: number;
  totalTasksCompleted: number;
  createdAt: string;
  updatedAt: string;
}

// Task types
export type TaskStatus =
  | 'Assigned'
  | 'In Progress'
  | 'Completed'
  | 'Verified'
  | 'Declined';

export interface Task {
  id: string;
  needId: string;
  volunteerId: string;
  status: TaskStatus;
  dispatchedAt: string;
  acceptedAt?: string;
  completedAt?: string;
  verifiedAt?: string;
  verifiedBy?: string;
  beneficiaryCount?: number;
  volunteerHours?: number;
  coordinatorRating?: number;
  coordinatorNotes?: string;
  notificationStatus: 'pending' | 'sent' | 'delivery_failed';
  createdAt: string;
  updatedAt: string;
}

// Matching types
export interface MatchScore {
  total: number;
  skillCompatibility: number;
  geographicProximity: number;
  availabilityOverlap: number;
  pastPerformance: number;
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

// Activity feed types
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

export interface ActivityEntry {
  id: string;
  type: ActivityType;
  actorId: string;
  actorName: string;
  subjectId: string;
  subjectType: 'need' | 'task' | 'volunteer';
  description: string;
  timestamp: string;
}

// Chat types
export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

// API response types
export interface BulkUploadResponse {
  imported: number;
  skipped: number;
  errors: Array<{ row: number; reason: string }>;
  gcsUri: string;
}

export interface MatchResponse {
  needId: string;
  matches: RankedMatchDTO[];
  noSuitableVolunteers: boolean;
}

export interface KPIData {
  totalActiveNeeds: number;
  volunteersDeployedToday: number;
  tasksCompletedThisWeek: number;
  averageResponseTimeHours: number;
}
