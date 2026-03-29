import type { Request, Response, NextFunction } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors/AppError';
import type { AdminRole } from '../types/common';

export function authorize(...allowedRoles: AdminRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.admin) {
      return next(new UnauthorizedError('Admin authentication required'));
    }
    if (!allowedRoles.includes(req.admin.role)) {
      return next(new ForbiddenError(`Role '${req.admin.role}' does not have access to this resource`));
    }
    next();
  };
}
