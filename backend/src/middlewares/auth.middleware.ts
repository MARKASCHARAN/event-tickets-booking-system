import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { getJwtSecret } from '../config/jwt';
import { ForbiddenError, UnauthorizedError } from '../shared/errors';

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

function isValidAuthPayload(payload: unknown): payload is AuthUser {
  if (!payload || typeof payload !== 'object') {
    return false;
  }
  const candidate = payload as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.email === 'string' &&
    (candidate.role === Role.USER || candidate.role === Role.ADMIN)
  );
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new UnauthorizedError('Authentication required');
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    throw new UnauthorizedError('Authentication required');
  }

  let decoded: unknown;
  try {
    decoded = jwt.verify(token, getJwtSecret());
  } catch {
    throw new UnauthorizedError('Invalid or expired token');
  }

  if (!isValidAuthPayload(decoded)) {
    throw new UnauthorizedError('Invalid token payload');
  }

  req.user = {
    id: decoded.id,
    email: decoded.email,
    role: decoded.role,
  };

  next();
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }

  if (req.user.role !== Role.ADMIN) {
    throw new ForbiddenError('Admin access required');
  }

  next();
}

