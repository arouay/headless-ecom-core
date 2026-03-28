import { Request } from 'express';

declare global {
  namespace Express {
    interface Request {
      customer?: {
        id: string;
        email: string;
        type: 'customer';
      };
      admin?: {
        id: string;
        email: string;
        role: 'super_admin' | 'admin' | 'editor' | 'viewer';
        type: 'admin';
      };
      sessionId?: string;
    }
  }
}
