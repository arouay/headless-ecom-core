/**
 * E2E test setup file.
 * Mocks Redis, BullMQ, and rate limiters so tests only need PostgreSQL.
 * This file is loaded before any e2e test via vitest config.
 */
import 'reflect-metadata';
import { vi } from 'vitest';

// Mock Redis before any imports that use it
vi.mock('../../src/config/redis', () => {
  const store = new Map<string, string>();
  const mockRedis = {
    get: vi.fn(async (key: string) => store.get(key) || null),
    setex: vi.fn(async (key: string, _ttl: number, val: string) => {
      store.set(key, val);
    }),
    set: vi.fn(async (key: string, val: string) => {
      store.set(key, val);
    }),
    del: vi.fn(async (...keys: string[]) => {
      keys.forEach((k) => store.delete(k));
      return keys.length;
    }),
    incr: vi.fn(async (key: string) => {
      const v = parseInt(store.get(key) || '0', 10) + 1;
      store.set(key, String(v));
      return v;
    }),
    scan: vi.fn(async () => ['0', []]),
    ping: vi.fn(async () => 'PONG'),
    quit: vi.fn(async () => 'OK'),
    on: vi.fn(),
    call: vi.fn(async () => 'OK'),
    status: 'ready',
  };
  return {
    redis: mockRedis,
    testRedisConnection: vi.fn(async () => {}),
    closeRedisConnection: vi.fn(async () => {}),
  };
});

// Mock BullMQ to avoid Redis connection
vi.mock('bullmq', () => ({
  Queue: vi.fn().mockImplementation(() => ({
    add: vi.fn().mockResolvedValue({ id: 'mock-job' }),
    close: vi.fn(),
  })),
  Worker: vi.fn().mockImplementation(() => ({
    on: vi.fn(),
    close: vi.fn(),
  })),
}));

// Mock rate limiters to bypass Redis store validation
vi.mock('../../src/shared/middleware/rateLimiter', () => {
  const noop = (_req: any, _res: any, next: any) => next();
  return {
    authRateLimiter: noop,
    storefrontRateLimiter: noop,
    adminRateLimiter: noop,
  };
});
