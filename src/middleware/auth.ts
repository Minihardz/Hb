import type { Request, Response, NextFunction } from 'express';
import { verifyFirebaseIdToken } from '../lib/verifyFirebaseToken.ts';

export interface AuthRequest extends Request {
  user?: {
    uid: string;
    email?: string;
    name?: string;
    email_verified?: boolean;
  };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing token' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty token' });
    return;
  }

  const verifiedClaims = await verifyFirebaseIdToken(token);
  if (!verifiedClaims) {
    res.status(401).json({ error: 'Unauthorized: Invalid token' });
    return;
  }

  req.user = verifiedClaims;
  next();
};
