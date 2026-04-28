import { Router, Request, Response } from 'express';
import { FirestoreService } from '../services/FirestoreService';
import { GeminiService } from '../services/GeminiService';
import { requireRole } from '../middleware/requireRole';

const router = Router();
const firestore = new FirestoreService();
const gemini = new GeminiService();

// All dashboard routes require coordinator role
router.use(requireRole('coordinator'));

// ─── GET /api/dashboard/kpis — Get KPI Metrics ───────────────────────────

router.get('/kpis', async (_req: Request, res: Response) => {
  try {
    const [kpis, utilizationRate] = await Promise.all([
      firestore.getKPIs(),
      firestore.getVolunteerUtilizationRate(),
    ]);

    res.json({ ...kpis, volunteerUtilizationRate: utilizationRate });
  } catch (err: any) {
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
      requestId: 'unknown',
    });
  }
});

// ─── GET /api/dashboard/activity — Get Activity Feed ─────────────────────

router.get('/activity', async (_req: Request, res: Response) => {
  try {
    const feed = await firestore.getActivityFeed(20);
    res.json({ feed });
  } catch (err: any) {
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
      requestId: 'unknown',
    });
  }
});

// ─── GET /api/dashboard/situation-brief — Get AI Situation Brief ─────────

router.get('/situation-brief', async (_req: Request, res: Response) => {
  try {
    const activeNeeds = await firestore.listNeeds({ status: 'active' });

    if (activeNeeds.length === 0) {
      return res.json({ brief: null, message: 'No active needs at this time.' });
    }

    const brief = await gemini.generateSituationBrief(activeNeeds);
    res.json({ brief });
  } catch (err: any) {
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
      requestId: 'unknown',
    });
  }
});

// ─── GET /api/dashboard/needs-by-category — Chart Data ───────────────────

router.get('/needs-by-category', async (_req: Request, res: Response) => {
  try {
    const activeNeeds = await firestore.listNeeds({ status: 'active' });
    const counts: Record<string, number> = {};
    activeNeeds.forEach(n => {
      counts[n.category] = (counts[n.category] || 0) + 1;
    });
    const data = Object.entries(counts).map(([category, count]) => ({ category, count }));
    res.json({ data });
  } catch (err: any) {
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
      requestId: 'unknown',
    });
  }
});

// ─── GET /api/dashboard/needs-by-urgency — Chart Data ────────────────────

router.get('/needs-by-urgency', async (_req: Request, res: Response) => {
  try {
    const activeNeeds = await firestore.listNeeds({ status: 'active' });
    const bands = { green: 0, amber: 0, red: 0 };
    activeNeeds.forEach(n => {
      bands[n.urgencyBand] = (bands[n.urgencyBand] || 0) + 1;
    });
    res.json({
      data: [
        { band: 'Low (0-33)', count: bands.green, color: '#057A55' },
        { band: 'Medium (34-66)', count: bands.amber, color: '#FF5A1F' },
        { band: 'High (67-100)', count: bands.red, color: '#E02424' },
      ],
    });
  } catch (err: any) {
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
      requestId: 'unknown',
    });
  }
});

export default router;
