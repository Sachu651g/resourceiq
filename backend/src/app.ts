import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimiter } from './middleware/rateLimiter';
import { authMiddleware } from './middleware/auth';
import { errorHandler } from './middleware/errorHandler';
import needsRouter from './routes/needsRouter';
import volunteersRouter from './routes/volunteersRouter';
import tasksRouter from './routes/tasksRouter';
import chatRouter from './routes/chatRouter';
import dashboardRouter from './routes/dashboardRouter';
import reportsRouter from './routes/reportsRouter';

const app = express();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));

// Body parsing
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting (applied before auth to protect auth endpoint too)
app.use(rateLimiter);

// Health check (no auth required)
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'resourceiq-backend', timestamp: new Date().toISOString() });
});

// Auth middleware for all /api routes
app.use('/api', authMiddleware);

// ─── Routes ───────────────────────────────────────────────────────────────
app.use('/api/needs', needsRouter);
app.use('/api/volunteers', volunteersRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/chat', chatRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/reports', reportsRouter);

// Global error handler (must be last)
app.use(errorHandler);

export default app;
