import { Request, Response, NextFunction } from 'express';
import { getAuth } from '../config/firebase';
import { v4 as uuidv4 } from 'uuid';

// Extend Express Request to include user info
declare global {
  namespace Express {
    interface Request {
      user?: {
        uid: string;
        email?: string;
        role: 'coordinator' | 'volunteer';
      };
      requestId: string;
    }
  }
}

export async function authMiddleware(req: Request, res: Response, next: NextFunction): Promise<void> {
  // Attach a request ID for tracing
  req.requestId = uuidv4();

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: { code: 'UNAUTHENTICATED', message: 'Missing or malformed Authorization header' },
      requestId: req.requestId,
    });
    return;
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decoded = await getAuth().verifyIdToken(token);
    const role = (decoded['role'] as 'coordinator' | 'volunteer') || 'volunteer';
    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      role,
    };
    next();
  } catch {
    res.status(401).json({
      error: { code: 'UNAUTHENTICATED', message: 'Invalid or expired token' },
      requestId: req.requestId,
    });
  }
}
