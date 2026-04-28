import { Router, Request, Response } from 'express';
import multer, { FileFilterCallback } from 'multer';
import { FirestoreService } from '../services/FirestoreService';
import { NeedsClassifier } from '../services/NeedsClassifier';
import { GeminiService } from '../services/GeminiService';
import { StorageService } from '../services/StorageService';
import { CsvParser } from '../services/CsvParser';
import { MatchingEngine } from '../services/MatchingEngine';
import { requireRole } from '../middleware/requireRole';
import { validate } from '../middleware/validate';
import { createNeedSchema, updateNeedSchema } from '../validation/needsSchemas';
import { BulkUploadResult, MatchResponse, RankedMatchDTO } from '../models';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (_req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
    const allowed = ['text/csv', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
    if (allowed.includes(file.mimetype) || file.originalname.match(/\.(csv|xlsx)$/i)) {
      cb(null, true);
    } else {
      cb(new Error('UNSUPPORTED_FORMAT'));
    }
  },
});

const firestore = new FirestoreService();
const gemini = new GeminiService();
const classifier = new NeedsClassifier(gemini, firestore);
const storage = new StorageService();
const csvParser = new CsvParser();
const matchingEngine = new MatchingEngine();

// All needs routes require coordinator role
router.use(requireRole('coordinator'));

// ─── POST /api/needs/upload — Bulk CSV/Excel Upload ──────────────────────
// NOTE: Must be registered BEFORE /:needId routes to avoid Express matching
// "upload" as a needId parameter.

router.post('/upload', upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: { code: 'VALIDATION_FAILED', message: 'No file uploaded' },
        requestId: req.headers['x-request-id'] || 'unknown',
      });
    }

    const userId = (req as any).user.uid;
    const buffer = req.file.buffer;
    const filename = req.file.originalname;

    // Upload to GCS
    const gcsUri = await storage.uploadFile(buffer, `uploads/${Date.now()}_${filename}`, req.file.mimetype);

    // Parse CSV/Excel
    const parseResult = await csvParser.parse(buffer, filename);

    // Create needs in Firestore
    const needIds: string[] = [];
    for (const record of parseResult.records) {
      const needId = await firestore.createNeed({
        latitude: record.latitude,
        longitude: record.longitude,
        address: record.address,
        category: (record.category as any) || 'Food',
        severityDescription: record.severityDescription,
        affectedPopulation: record.affectedPopulation,
        createdBy: userId,
        sourceType: filename.endsWith('.csv') ? 'csv_upload' : 'excel_upload',
        sourceFileUri: gcsUri,
      });
      needIds.push(needId);
    }

    // Classify batch asynchronously
    classifier.classifyBatch(needIds).catch(err =>
      console.error('Background batch classification failed:', err)
    );

    const result: BulkUploadResult = {
      imported: parseResult.records.length,
      skipped: parseResult.errors.length,
      errors: parseResult.errors,
      gcsUri,
    };

    res.status(201).json(result);
  } catch (err: any) {
    if (err.message === 'UNSUPPORTED_FORMAT') {
      return res.status(415).json({
        error: { code: 'UNSUPPORTED_FORMAT', message: 'Only CSV and XLSX files are supported' },
        requestId: req.headers['x-request-id'] || 'unknown',
      });
    }
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        error: { code: 'FILE_TOO_LARGE', message: 'File exceeds 10 MB limit' },
        requestId: req.headers['x-request-id'] || 'unknown',
      });
    }
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
      requestId: req.headers['x-request-id'] || 'unknown',
    });
  }
});

// ─── POST /api/needs — Create Manual Need ────────────────────────────────

router.post('/', validate(createNeedSchema), async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.uid;
    const needId = await firestore.createNeed({
      ...req.body,
      createdBy: userId,
      sourceType: 'manual',
    });

    // Enqueue classification asynchronously (don't await)
    classifier.classifyNeed(needId).catch(err =>
      console.error(`Background classification failed for need ${needId}:`, err)
    );

    res.status(201).json({ needId, status: 'pending_classification' });
  } catch (err: any) {
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
      requestId: req.headers['x-request-id'] || 'unknown',
    });
  }
});

// ─── GET /api/needs — List Needs ──────────────────────────────────────────

router.get('/', async (req: Request, res: Response) => {
  try {
    const filter: any = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.category) filter.category = req.query.category;
    if (req.query.classificationStatus) filter.classificationStatus = req.query.classificationStatus;

    const needs = await firestore.listNeeds(filter);
    res.json({ needs });
  } catch (err: any) {
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
      requestId: req.headers['x-request-id'] || 'unknown',
    });
  }
});

// ─── GET /api/needs/:needId — Get Single Need ────────────────────────────

router.get('/:needId', async (req: Request, res: Response) => {
  try {
    const need = await firestore.getNeed(req.params.needId);
    if (!need) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Need not found' },
        requestId: req.headers['x-request-id'] || 'unknown',
      });
    }
    res.json({ need });
  } catch (err: any) {
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
      requestId: req.headers['x-request-id'] || 'unknown',
    });
  }
});

// ─── PATCH /api/needs/:needId — Update Need ──────────────────────────────

router.patch('/:needId', validate(updateNeedSchema), async (req: Request, res: Response) => {
  try {
    await firestore.updateNeed(req.params.needId, req.body);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
      requestId: req.headers['x-request-id'] || 'unknown',
    });
  }
});

// ─── GET /api/needs/:needId/matches — Get Volunteer Matches ──────────────

router.get('/:needId/matches', async (req: Request, res: Response) => {
  try {
    const need = await firestore.getNeed(req.params.needId);
    if (!need) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Need not found' },
        requestId: req.headers['x-request-id'] || 'unknown',
      });
    }

    const volunteers = await firestore.listVolunteers();
    const topMatches = matchingEngine.getTopMatches(volunteers, need, 3);
    const noSuitableVolunteers = matchingEngine.hasNoSuitableVolunteers(volunteers, need);

    const matches: RankedMatchDTO[] = topMatches.map(m => ({
      volunteerId: m.volunteer.id,
      volunteerName: m.volunteer.fullName,
      matchScore: m.score.total,
      skillCompatibility: m.score.skillCompatibility,
      geographicProximity: m.score.geographicProximity,
      availabilityOverlap: m.score.availabilityOverlap,
      pastPerformance: m.score.pastPerformance,
      topSkills: m.volunteer.skills.slice(0, 3),
      distanceKm: Math.round(m.distanceKm * 10) / 10,
    }));

    const response: MatchResponse = {
      needId: need.id,
      matches,
      noSuitableVolunteers,
    };

    res.json(response);
  } catch (err: any) {
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
      requestId: req.headers['x-request-id'] || 'unknown',
    });
  }
});

// ─── GET /api/needs/:needId/urgency-timeline — Get Urgency Timeline ──────

router.get('/:needId/urgency-timeline', async (req: Request, res: Response) => {
  try {
    const days = parseInt(req.query.days as string) || 30;
    const timeline = await firestore.getUrgencyTimeline(req.params.needId, days);
    res.json({ timeline });
  } catch (err: any) {
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
      requestId: req.headers['x-request-id'] || 'unknown',
    });
  }
});

export default router;
