import { Firestore, Timestamp, Query } from 'firebase-admin/firestore';
import { getFirestoreDb } from '../config/firebase';
import { COLLECTIONS } from '../constants/collections';
import {
  Need,
  Volunteer,
  Task,
  TaskStatus,
  TaskStatusMeta,
  ActivityEntry,
  UrgencyDataPoint,
  Notification,
  CreateNeedDTO,
  CreateVolunteerDTO,
  CreateTaskDTO,
  NeedFilter,
  VolunteerFilter,
} from '../models';
import { mapUrgencyToBand } from '../utils/urgencyMapper';
import { v4 as uuidv4 } from 'uuid';

// Valid task status transitions
const VALID_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  'Assigned': ['In Progress', 'Declined'],
  'In Progress': ['Completed'],
  'Completed': ['Verified'],
  'Verified': [],
  'Declined': [],
};

export class FirestoreService {
  private db: Firestore;

  constructor() {
    this.db = getFirestoreDb();
  }

  // ─── Needs ──────────────────────────────────────────────────────────────

  async createNeed(dto: CreateNeedDTO): Promise<string> {
    const id = uuidv4();
    const now = Timestamp.now();
    const need: Need = {
      id,
      location: { latitude: dto.latitude, longitude: dto.longitude },
      address: dto.address,
      category: dto.category,
      severityDescription: dto.severityDescription,
      affectedPopulation: dto.affectedPopulation,
      urgencyScore: 0,
      urgencyBand: 'green',
      status: 'active',
      classificationStatus: 'pending',
      isDuplicate: false,
      sourceType: dto.sourceType,
      sourceFileUri: dto.sourceFileUri,
      createdAt: now,
      updatedAt: now,
      createdBy: dto.createdBy,
    };
    await this.db.collection(COLLECTIONS.NEEDS).doc(id).set(need);
    return id;
  }

  async updateNeed(id: string, patch: Partial<Need>): Promise<void> {
    const update: Record<string, unknown> = { ...patch, updatedAt: Timestamp.now() };
    // Recompute urgencyBand if urgencyScore is being updated
    if (typeof patch.urgencyScore === 'number') {
      update.urgencyBand = mapUrgencyToBand(patch.urgencyScore);
    }
    await this.db.collection(COLLECTIONS.NEEDS).doc(id).update(update);
  }

  async getNeed(id: string): Promise<Need | null> {
    const doc = await this.db.collection(COLLECTIONS.NEEDS).doc(id).get();
    if (!doc.exists) return null;
    return { id: doc.id, ...doc.data() } as Need;
  }

  async listNeeds(filter?: NeedFilter): Promise<Need[]> {
    let query: Query = this.db.collection(COLLECTIONS.NEEDS).orderBy('createdAt', 'desc');

    if (filter?.status) {
      if (Array.isArray(filter.status)) {
        query = query.where('status', 'in', filter.status);
      } else {
        query = query.where('status', '==', filter.status);
      }
    }
    if (filter?.category) {
      query = query.where('category', '==', filter.category);
    }
    if (filter?.classificationStatus) {
      query = query.where('classificationStatus', '==', filter.classificationStatus);
    }

    const snapshot = await query.get();
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Need));
  }

  // ─── Volunteers ──────────────────────────────────────────────────────────

  async createVolunteer(dto: CreateVolunteerDTO): Promise<string> {
    const id = uuidv4();
    const now = Timestamp.now();
    const volunteer: Volunteer = {
      id,
      uid: dto.uid,
      fullName: dto.fullName,
      skills: dto.skills,
      availabilitySchedule: dto.availabilitySchedule,
      location: { latitude: dto.latitude, longitude: dto.longitude },
      address: dto.address,
      languagesSpoken: dto.languagesSpoken,
      certifications: dto.certifications,
      pastPerformance: 0.5,
      totalRatings: 0,
      ratingSum: 0,
      totalTasksCompleted: 0,
      phoneNumber: dto.phoneNumber,
      email: dto.email,
      createdAt: now,
      updatedAt: now,
    };
    await this.db.collection(COLLECTIONS.VOLUNTEERS).doc(id).set(volunteer);
    return id;
  }

  async updateVolunteer(id: string, patch: Partial<Volunteer>): Promise<void> {
    await this.db.collection(COLLECTIONS.VOLUNTEERS).doc(id).update({
      ...patch,
      updatedAt: Timestamp.now(),
    });
  }

  async getVolunteer(id: string): Promise<Volunteer | null> {
    const doc = await this.db.collection(COLLECTIONS.VOLUNTEERS).doc(id).get();
    if (!doc.exists) return null;
    return { id: doc.id, ...doc.data() } as Volunteer;
  }

  async listVolunteers(filter?: VolunteerFilter): Promise<Volunteer[]> {
    let query: Query = this.db.collection(COLLECTIONS.VOLUNTEERS).orderBy('createdAt', 'desc');

    if (filter?.skills && filter.skills.length > 0) {
      query = query.where('skills', 'array-contains-any', filter.skills);
    }

    const snapshot = await query.get();
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Volunteer));
  }

  // ─── Tasks ───────────────────────────────────────────────────────────────

  async createTask(dto: CreateTaskDTO): Promise<string> {
    const id = uuidv4();
    const now = Timestamp.now();
    const task: Task = {
      id,
      needId: dto.needId,
      volunteerId: dto.volunteerId,
      status: 'Assigned',
      dispatchedAt: now,
      notificationStatus: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    await this.db.collection(COLLECTIONS.TASKS).doc(id).set(task);
    return id;
  }

  async updateTaskStatus(id: string, newStatus: TaskStatus, meta?: TaskStatusMeta): Promise<void> {
    const taskDoc = await this.db.collection(COLLECTIONS.TASKS).doc(id).get();
    if (!taskDoc.exists) {
      throw new Error(`Task ${id} not found`);
    }
    const task = taskDoc.data() as Task;
    const validNext = VALID_TRANSITIONS[task.status];

    if (!validNext.includes(newStatus)) {
      const err = new Error(`Invalid transition: ${task.status} → ${newStatus}`);
      (err as NodeJS.ErrnoException).code = 'INVALID_TRANSITION';
      throw err;
    }

    const update: Record<string, unknown> = {
      status: newStatus,
      updatedAt: Timestamp.now(),
      ...meta,
    };

    await this.db.collection(COLLECTIONS.TASKS).doc(id).update(update);
  }

  async updateTask(id: string, patch: Partial<Task>): Promise<void> {
    await this.db.collection(COLLECTIONS.TASKS).doc(id).update({
      ...patch,
      updatedAt: Timestamp.now(),
    });
  }

  async updateTaskNotificationStatus(id: string, status: 'pending' | 'sent' | 'delivery_failed'): Promise<void> {
    await this.db.collection(COLLECTIONS.TASKS).doc(id).update({
      notificationStatus: status,
      updatedAt: Timestamp.now(),
    });
  }

  async getTask(id: string): Promise<Task | null> {
    const doc = await this.db.collection(COLLECTIONS.TASKS).doc(id).get();
    if (!doc.exists) return null;
    return { id: doc.id, ...doc.data() } as Task;
  }

  async listTasksByNeed(needId: string): Promise<Task[]> {
    const snapshot = await this.db
      .collection(COLLECTIONS.TASKS)
      .where('needId', '==', needId)
      .get();
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task));
  }

  // ─── Activity Feed ───────────────────────────────────────────────────────

  async appendActivityFeedEntry(entry: Omit<ActivityEntry, 'id' | 'timestamp'>): Promise<void> {
    const id = uuidv4();
    const fullEntry: ActivityEntry = {
      ...entry,
      id,
      timestamp: Timestamp.now(),
    };
    await this.db.collection(COLLECTIONS.ACTIVITY_FEED).doc(id).set(fullEntry);
  }

  async getActivityFeed(limit: number): Promise<ActivityEntry[]> {
    const snapshot = await this.db
      .collection(COLLECTIONS.ACTIVITY_FEED)
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .get();
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ActivityEntry));
  }

  // ─── Urgency Timeline ────────────────────────────────────────────────────

  async appendUrgencyDataPoint(needId: string, urgencyScore: number): Promise<void> {
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const id = `${needId}_${today}`;
    const point: UrgencyDataPoint = {
      needId,
      urgencyScore,
      recordedAt: Timestamp.now(),
      date: today,
    };
    // Use set with merge to avoid overwriting if same day (append-only per day)
    await this.db
      .collection(COLLECTIONS.URGENCY_TIMELINE)
      .doc(needId)
      .collection('datapoints')
      .doc(id)
      .set(point);
  }

  async getUrgencyTimeline(needId: string, days: number): Promise<UrgencyDataPoint[]> {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    const cutoffDate = cutoff.toISOString().split('T')[0];

    const snapshot = await this.db
      .collection(COLLECTIONS.URGENCY_TIMELINE)
      .doc(needId)
      .collection('datapoints')
      .where('date', '>=', cutoffDate)
      .orderBy('date', 'asc')
      .get();

    return snapshot.docs.map(doc => doc.data() as UrgencyDataPoint);
  }

  // ─── Notifications ───────────────────────────────────────────────────────

  async createNotification(notification: Omit<Notification, 'id' | 'createdAt'>): Promise<string> {
    const id = uuidv4();
    const full: Notification = {
      ...notification,
      id,
      createdAt: Timestamp.now(),
    };
    await this.db.collection(COLLECTIONS.NOTIFICATIONS).doc(id).set(full);
    return id;
  }

  // ─── KPI Aggregations ────────────────────────────────────────────────────

  async getKPIs(): Promise<{
    totalActiveNeeds: number;
    volunteersDeployedToday: number;
    tasksCompletedThisWeek: number;
    averageResponseTimeHours: number;
  }> {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const [activeNeedsSnap, deployedTodaySnap, completedThisWeekSnap] = await Promise.all([
      this.db.collection(COLLECTIONS.NEEDS).where('status', '==', 'active').count().get(),
      this.db.collection(COLLECTIONS.TASKS)
        .where('dispatchedAt', '>=', Timestamp.fromDate(startOfToday))
        .count().get(),
      this.db.collection(COLLECTIONS.TASKS)
        .where('status', '==', 'Completed')
        .where('completedAt', '>=', Timestamp.fromDate(startOfWeek))
        .count().get(),
    ]);

    // Compute average response time from recent completed tasks
    const recentCompleted = await this.db.collection(COLLECTIONS.TASKS)
      .where('status', 'in', ['Completed', 'Verified'])
      .orderBy('completedAt', 'desc')
      .limit(50)
      .get();

    let totalHours = 0;
    let count = 0;
    recentCompleted.docs.forEach(doc => {
      const task = doc.data() as Task;
      if (task.completedAt && task.dispatchedAt) {
        const hours = (task.completedAt.toMillis() - task.dispatchedAt.toMillis()) / (1000 * 60 * 60);
        totalHours += hours;
        count++;
      }
    });

    return {
      totalActiveNeeds: activeNeedsSnap.data().count,
      volunteersDeployedToday: deployedTodaySnap.data().count,
      tasksCompletedThisWeek: completedThisWeekSnap.data().count,
      averageResponseTimeHours: count > 0 ? Math.round((totalHours / count) * 10) / 10 : 0,
    };
  }

  async getVolunteerUtilizationRate(): Promise<number> {
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const [totalVolunteers, deployedThisWeek] = await Promise.all([
      this.db.collection(COLLECTIONS.VOLUNTEERS).count().get(),
      this.db.collection(COLLECTIONS.TASKS)
        .where('dispatchedAt', '>=', Timestamp.fromDate(startOfWeek))
        .get(),
    ]);

    const total = totalVolunteers.data().count;
    if (total === 0) return 0;

    // Count unique volunteers deployed this week
    const uniqueVolunteers = new Set(deployedThisWeek.docs.map(d => d.data().volunteerId));
    return uniqueVolunteers.size / total;
  }
}
