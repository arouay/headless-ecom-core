import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../../config';
import { UnauthorizedError } from '../errors/AppError';

interface JwtPayload {
  sub: string;
  email: string;
  type: 'customer' | 'admin';
  role?: string;
}

export function authenticateCustomer(req: Request, _res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token) {
    return next(new UnauthorizedError('Access token required'));
  }

  try {
    const payload = jwt.verify(token, config.jwt.accessSecret) as JwtPayload;
    if (payload.type !== 'customer') {
      return next(new UnauthorizedError('Invalid token type'));
    }
    req.customer = {
      id: payload.sub,
      email: payload.email,
      type: 'customer',
    };
    next();
  } catch {
    next(new UnauthorizedError('Invalid or expired access token'));
  }
}

export function authenticateAdmin(req: Request, _res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token) {
    return next(new UnauthorizedError('Access token required'));
  }

  try {
    const payload = jwt.verify(token, config.jwt.accessSecret) as JwtPayload;
    if (payload.type !== 'admin') {
      return next(new UnauthorizedError('Invalid token type'));
    }
    req.admin = {
      id: payload.sub,
      email: payload.email,
      role: payload.role as any,
      type: 'admin',
    };
    next();
  } catch {
    next(new UnauthorizedError('Invalid or expired access token'));
  }
}

export function optionalAuthCustomer(req: Request, _res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token) {
    return next();
  }

  try {
    const payload = jwt.verify(token, config.jwt.accessSecret) as JwtPayload;
    if (payload.type === 'customer') {
      req.customer = {
        id: payload.sub,
        email: payload.email,
        type: 'customer',
      };
    }
  } catch {
    // Token invalid — continue as unauthenticated
  }
  next();
}

function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }
  return null;
}
