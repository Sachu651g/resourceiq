import { Router, Request, Response } from 'express';
import { FirestoreService } from '../services/FirestoreService';
import { GeminiService } from '../services/GeminiService';
import { ReportGenerator } from '../services/ReportGenerator';
import { requireRole } from '../middleware/requireRole';
import { validate } from '../middleware/validate';
import { monthlyReportSchema } from '../validation/taskSchemas';

const router = Router();
const firestore = new FirestoreService();
const gemini = new GeminiService();
const reportGenerator = new ReportGenerator(firestore, gemini);

// All report routes require coordinator role
router.use(requireRole('coordinator'));

// ─── POST /api/reports/monthly — Generate Monthly Impact Report ──────────

router.post('/monthly', validate(monthlyReportSchema), async (req: Request, res: Response) => {
  try {
    const { year, month } = req.body;
    const coordinatorId = (req as any).user.uid;

    const pdfBuffer = await reportGenerator.generateMonthlyReport(coordinatorId, year, month);

    // Append activity feed entry
    await firestore.appendActivityFeedEntry({
      type: 'report_generated',
      actorId: coordinatorId,
      actorName: (req as any).user.name || 'Coordinator',
      subjectId: `${year}-${String(month).padStart(2, '0')}`,
      subjectType: 'need', // using 'need' as a placeholder
      description: `Monthly impact report generated for ${year}-${String(month).padStart(2, '0')}`,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="ResourceIQ_Impact_${year}_${String(month).padStart(2, '0')}.pdf"`);
    res.send(pdfBuffer);
  } catch (err: any) {
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
      requestId: req.headers['x-request-id'] || 'unknown',
    });
  }
});

export default router;
