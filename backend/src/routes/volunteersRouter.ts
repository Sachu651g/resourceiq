import { Router, Request, Response } from 'express';
import { FirestoreService } from '../services/FirestoreService';
import { Dispatcher } from '../services/Dispatcher';
import { requireRole } from '../middleware/requireRole';
import { validate } from '../middleware/validate';
import { createVolunteerSchema, updateVolunteerSchema } from '../validation/volunteerSchemas';

const router = Router();
const firestore = new FirestoreService();
const dispatcher = new Dispatcher(firestore);

// ─── POST /api/volunteers — Create Volunteer ─────────────────────────────

router.post('/', validate(createVolunteerSchema), async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.uid;
    const volunteerId = await firestore.createVolunteer({
      ...req.body,
      uid: userId,
    });

    // Append activity feed entry
    await firestore.appendActivityFeedEntry({
      type: 'volunteer_registered',
      actorId: userId,
      actorName: req.body.fullName,
      subjectId: volunteerId,
      subjectType: 'volunteer',
      description: `${req.body.fullName} registered as a volunteer`,
    });

    res.status(201).json({ volunteerId });
  } catch (err: any) {
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
      requestId: req.headers['x-request-id'] || 'unknown',
    });
  }
});

// ─── GET /api/volunteers — List Volunteers ───────────────────────────────

router.get('/', requireRole('coordinator'), async (req: Request, res: Response) => {
  try {
    const filter: any = {};
    if (req.query.skills) {
      filter.skills = Array.isArray(req.query.skills) ? req.query.skills : [req.query.skills];
    }
    const volunteers = await firestore.listVolunteers(filter);
    res.json({ volunteers });
  } catch (err: any) {
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
      requestId: req.headers['x-request-id'] || 'unknown',
    });
  }
});

// ─── GET /api/volunteers/:volunteerId — Get Single Volunteer ─────────────

router.get('/:volunteerId', async (req: Request, res: Response) => {
  try {
    const volunteer = await firestore.getVolunteer(req.params.volunteerId);
    if (!volunteer) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Volunteer not found' },
        requestId: req.headers['x-request-id'] || 'unknown',
      });
    }
    res.json({ volunteer });
  } catch (err: any) {
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
      requestId: req.headers['x-request-id'] || 'unknown',
    });
  }
});

// ─── PATCH /api/volunteers/:volunteerId — Update Volunteer ───────────────

router.patch('/:volunteerId', validate(updateVolunteerSchema), async (req: Request, res: Response) => {
  try {
    await firestore.updateVolunteer(req.params.volunteerId, req.body);
    // TODO: Trigger async re-score for open needs (future enhancement)
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
      requestId: req.headers['x-request-id'] || 'unknown',
    });
  }
});

// ─── POST /api/volunteers/:volunteerId/dispatch/:needId — Dispatch ───────

router.post('/:volunteerId/dispatch/:needId', requireRole('coordinator'), async (req: Request, res: Response) => {
  try {
    // Create task
    const taskId = await firestore.createTask({
      needId: req.params.needId,
      volunteerId: req.params.volunteerId,
    });

    // Dispatch volunteer (send email/SMS)
    const dispatchResult = await dispatcher.dispatchVolunteer(req.params.volunteerId, taskId);

    // Append activity feed entry
    const volunteer = await firestore.getVolunteer(req.params.volunteerId);
    if (volunteer) {
      await firestore.appendActivityFeedEntry({
        type: 'volunteer_dispatched',
        actorId: (req as any).user.uid,
        actorName: (req as any).user.name || 'Coordinator',
        subjectId: taskId,
        subjectType: 'task',
        description: `${volunteer.fullName} dispatched to task ${taskId}`,
      });
    }

    res.status(201).json({ taskId, dispatchResult });
  } catch (err: any) {
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
      requestId: req.headers['x-request-id'] || 'unknown',
    });
  }
});

export default router;
