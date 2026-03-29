import type { Request, Response } from 'express';
import { Router } from 'express';
import { pool } from '../../config/database';
import { redis } from '../../config/redis';

export const healthRoutes = Router();

healthRoutes.get('/', async (_req: Request, res: Response) => {
  const startTime = process.uptime();
  const checks: Record<string, string> = {};

  try {
    await pool.query('SELECT 1');
    checks.database = 'connected';
  } catch {
    checks.database = 'disconnected';
  }

  try {
    await redis.ping();
    checks.redis = 'connected';
  } catch {
    checks.redis = 'disconnected';
  }

  const allHealthy = Object.values(checks).every((s) => s === 'connected');

  res.status(allHealthy ? 200 : 503).json({
    status: allHealthy ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    uptime: Math.floor(startTime),
    services: checks,
  });
});
