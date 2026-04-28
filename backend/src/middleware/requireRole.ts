import { Request, Response, NextFunction } from 'express';

export function requireRole(...roles: Array<'coordinator' | 'volunteer'>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        error: { code: 'UNAUTHENTICATED', message: 'Not authenticated' },
        requestId: req.requestId,
      });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: `Access denied. Required role: ${roles.join(' or ')}`,
        },
        requestId: req.requestId,
      });
      return;
    }

    next();
  };
}
