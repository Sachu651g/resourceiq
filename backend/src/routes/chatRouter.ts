import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { GeminiService } from '../services/GeminiService';
import { FirestoreService } from '../services/FirestoreService';
import { validate } from '../middleware/validate';
import { chatMessageSchema } from '../validation/taskSchemas';
import { ChatMessage, ChatContext } from '../models';

const router = Router();
const gemini = new GeminiService();
const firestore = new FirestoreService();

// In-memory session store (per Cloud Run instance)
// For production, use Firestore or Redis for multi-instance support
const sessions = new Map<string, ChatMessage[]>();

// ─── POST /api/chat/message — Send Chat Message ───────────────────────────

router.post('/message', validate(chatMessageSchema), async (req: Request, res: Response) => {
  try {
    const { sessionId, message } = req.body;

    // Get or create session history
    if (!sessions.has(sessionId)) {
      sessions.set(sessionId, []);
    }
    const history = sessions.get(sessionId)!;

    // Add user message to history
    history.push({ role: 'user', content: message });

    // Build context from live data
    const context = await buildChatContext();

    // Store updated history
    sessions.set(sessionId, history);

    res.json({ sessionId, status: 'streaming', messageIndex: history.length - 1 });
  } catch (err: any) {
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: err.message },
      requestId: req.headers['x-request-id'] || 'unknown',
    });
  }
});

// ─── GET /api/chat/stream — SSE Stream ───────────────────────────────────

router.get('/stream', async (req: Request, res: Response) => {
  const { sessionId } = req.query;

  if (!sessionId || typeof sessionId !== 'string') {
    return res.status(400).json({
      error: { code: 'VALIDATION_FAILED', message: 'sessionId query parameter required' },
    });
  }

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  const history = sessions.get(sessionId);
  if (!history || history.length === 0) {
    res.write(`event: error\ndata: ${JSON.stringify({ message: 'No messages in session' })}\n\n`);
    res.end();
    return;
  }

  try {
    const context = await buildChatContext();
    let fullResponse = '';

    await gemini.streamChatResponse(history, context, (token: string) => {
      fullResponse += token;
      res.write(`event: token\ndata: ${JSON.stringify({ token })}\n\n`);
    });

    // Add assistant response to history
    history.push({ role: 'model', content: fullResponse });
    sessions.set(sessionId, history);

    res.write(`event: done\ndata: ${JSON.stringify({ fullResponse })}\n\n`);
    res.end();
  } catch (err: any) {
    res.write(`event: error\ndata: ${JSON.stringify({ message: err.message || 'Streaming failed' })}\n\n`);
    res.end();
  }
});

// ─── POST /api/chat/session — Create New Session ─────────────────────────

router.post('/session', (_req: Request, res: Response) => {
  const sessionId = uuidv4();
  sessions.set(sessionId, []);
  res.json({ sessionId });
});

// ─── DELETE /api/chat/session/:sessionId — Clear Session ─────────────────

router.delete('/session/:sessionId', (req: Request, res: Response) => {
  sessions.delete(req.params.sessionId);
  res.json({ success: true });
});

// ─── Helper: Build Chat Context ───────────────────────────────────────────

async function buildChatContext(): Promise<ChatContext> {
  const [activeNeeds, volunteers] = await Promise.all([
    firestore.listNeeds({ status: 'active' }),
    firestore.listVolunteers(),
  ]);

  const topNeeds = [...activeNeeds]
    .sort((a, b) => b.urgencyScore - a.urgencyScore)
    .slice(0, 5);

  const needsSummary = topNeeds.length > 0
    ? topNeeds.map(n =>
        `- [${n.category}] Score ${n.urgencyScore}: ${n.severityDescription.substring(0, 100)} (${n.affectedPopulation} affected)`
      ).join('\n')
    : 'No active needs currently.';

  const skillCounts: Record<string, number> = {};
  volunteers.forEach(v => v.skills.forEach(s => {
    skillCounts[s] = (skillCounts[s] || 0) + 1;
  }));

  const volunteerRosterSummary = volunteers.length > 0
    ? `Total volunteers: ${volunteers.length}. Skills available: ${Object.entries(skillCounts).map(([s, c]) => `${s}(${c})`).join(', ')}`
    : 'No volunteers registered.';

  return { needsSummary, volunteerRosterSummary };
}

export default router;
