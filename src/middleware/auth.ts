import type { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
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

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (decoded.email_verified === false) {
      res.status(401).json({ error: 'Unauthorized: Email not verified' });
      return;
    }
    req.user = {
      uid: decoded.uid,
      email: typeof decoded.email === 'string' ? decoded.email : undefined,
      name: typeof decoded.name === 'string' ? decoded.name : undefined,
      email_verified: decoded.email_verified,
    };
    next();
    return;
  } catch (adminErr) {
    const fallbackClaims = await verifyFirebaseIdToken(token);
    if (fallbackClaims) {
      req.user = fallbackClaims;
      next();
      return;
    }
    console.error('Error verifying Firebase ID token:', adminErr);
    res.status(401).json({ error: 'Unauthorized: Invalid token' });
    return;
  }
};
