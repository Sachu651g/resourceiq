import { Router, Request, Response } from 'express';
import { Timestamp } from 'firebase-admin/firestore';
import { FirestoreService } from '../services/FirestoreService';
import { requireRole } from '../middleware/requireRole';
import { validate } from '../middleware/validate';
import { updateTaskStatusSchema, submitRatingSchema } from '../validation/taskSchemas';
import { computePerformance } from '../utils/performanceTracker';
import { TaskStatus } from '../models';

const router = Router();
const firestore = new FirestoreService();

// ─── POST /api/tasks/:taskId/status — Update Task Status ─────────────────

router.post('/:taskId/status', requireRole('coordinator'), validate(updateTaskStatusSchema), async (req: Request, res: Response) => {
  try {
    const { status, beneficiaryCount } = req.body;
    const coordinatorId = (req as any).user.uid;

    const meta: Record<string, any> = {};
    const now = Timestamp.now();

    if (status === 'In Progress') {
      meta.startedAt = now;
    } else if (status === 'Completed') {
      meta.completedAt = now;
      meta.beneficiaryCount = beneficiaryCount;

      // Compute volunteer hours
      const task = await firestore.getTask(req.params.taskId);
      if (task?.dispatchedAt) {
        const hours = (now.toMillis() - task.dispatchedAt.toMillis()) / (1000 * 60 * 60);
        meta.volunteerHours = Math.round(hours * 10) / 10;
      }
    } else if (status === 'Verified') {
      meta.verifiedAt = now;
      meta.verifiedBy = coordinatorId;
    }

    await firestore.updateTaskStatus(req.params.taskId, status as TaskStatus, meta);

    // Append activity feed entry
    const activityTypeMap: Record<string, string> = {
      'In Progress': 'task_started',
      'Completed': 'task_completed',
      'Verified': 'task_verified',
      'Declined': 'task_declined',
    };

    await firestore.appendActivityFeedEntry({
      type: activityTypeMap[status] as any || 'task_started',
      actorId: coordinatorId,
      actorName: (req as any).user.name || 'Coordinator',
      subjectId: req.params.taskId,
      subjectType: 'task',
      description: `Task ${req.params.taskId} status updated to ${status}`,
    });

    res.json({ success: true, taskId: req.params.taskId, status });
  } catch (err: any) {
    if (err.code === 'INVALID_TRANSITION') {
      return res.status(422).json({
        error: { code: 'INVALID_TRANSITION', message: err.message },
        requestId: req.headers['x-request-id'] || 'unknown',
      });
    }
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
      requestId: req.headers['x-request-id'] || 'unknown',
    });
  }
});

// ─── POST /api/tasks/:taskId/accept — Volunteer Accepts Task ─────────────

router.post('/:taskId/accept', async (req: Request, res: Response) => {
  try {
    await firestore.updateTaskStatus(req.params.taskId, 'In Progress', {
      acceptedAt: Timestamp.now(),
      startedAt: Timestamp.now(),
    });

    await firestore.appendActivityFeedEntry({
      type: 'task_accepted',
      actorId: (req as any).user.uid,
      actorName: (req as any).user.name || 'Volunteer',
      subjectId: req.params.taskId,
      subjectType: 'task',
      description: `Task ${req.params.taskId} accepted by volunteer`,
    });

    res.json({ success: true });
  } catch (err: any) {
    if (err.code === 'INVALID_TRANSITION') {
      return res.status(422).json({
        error: { code: 'INVALID_TRANSITION', message: err.message },
        requestId: req.headers['x-request-id'] || 'unknown',
      });
    }
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
      requestId: req.headers['x-request-id'] || 'unknown',
    });
  }
});

// ─── POST /api/tasks/:taskId/decline — Volunteer Declines Task ───────────

router.post('/:taskId/decline', async (req: Request, res: Response) => {
  try {
    await firestore.updateTaskStatus(req.params.taskId, 'Declined');

    await firestore.appendActivityFeedEntry({
      type: 'task_declined',
      actorId: (req as any).user.uid,
      actorName: (req as any).user.name || 'Volunteer',
      subjectId: req.params.taskId,
      subjectType: 'task',
      description: `Task ${req.params.taskId} declined by volunteer`,
    });

    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
      requestId: req.headers['x-request-id'] || 'unknown',
    });
  }
});

// ─── POST /api/tasks/:taskId/rating — Submit Volunteer Rating ────────────

router.post('/:taskId/rating', requireRole('coordinator'), validate(submitRatingSchema), async (req: Request, res: Response) => {
  try {
    const { rating, notes } = req.body;
    const task = await firestore.getTask(req.params.taskId);

    if (!task) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Task not found' },
        requestId: req.headers['x-request-id'] || 'unknown',
      });
    }

    if (task.status !== 'Completed' && task.status !== 'Verified') {
      return res.status(422).json({
        error: { code: 'INVALID_STATE', message: 'Can only rate completed or verified tasks' },
        requestId: req.headers['x-request-id'] || 'unknown',
      });
    }

    // Update task with rating fields directly (no status transition needed)
    await firestore.updateTask(req.params.taskId, {
      coordinatorRating: rating,
      coordinatorNotes: notes,
    });

    // Update volunteer performance
    const volunteer = await firestore.getVolunteer(task.volunteerId);
    if (!volunteer) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Volunteer not found' },
        requestId: req.headers['x-request-id'] || 'unknown',
      });
    }

    const newRatingSum = volunteer.ratingSum + rating;
    const newTotalRatings = volunteer.totalRatings + 1;
    const newPerformance = computePerformance(newRatingSum, newTotalRatings);

    await firestore.updateVolunteer(task.volunteerId, {
      ratingSum: newRatingSum,
      totalRatings: newTotalRatings,
      pastPerformance: newPerformance,
      totalTasksCompleted: volunteer.totalTasksCompleted + 1,
    });

    res.json({ success: true, newPerformanceScore: newPerformance });
  } catch (err: any) {
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
      requestId: req.headers['x-request-id'] || 'unknown',
    });
  }
});

export default router;
