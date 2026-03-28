import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { getTestPool, cleanDatabase, closeTestPool } from '../helpers/e2e-setup';
import { Pool } from 'pg';

// Mock Redis
vi.mock('../../src/config/redis', () => {
  const store = new Map<string, string>();
  const mockRedis = {
    get: vi.fn(async (key: string) => store.get(key) || null),
    setex: vi.fn(async (key: string, _ttl: number, val: string) => { store.set(key, val); }),
    set: vi.fn(async (key: string, val: string) => { store.set(key, val); }),
    del: vi.fn(async (...keys: string[]) => { keys.forEach(k => store.delete(k)); return keys.length; }),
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

vi.mock('../../src/shared/middleware/rateLimiter', () => {
  const noop = (_req: any, _res: any, next: any) => next();
  return { authRateLimiter: noop, storefrontRateLimiter: noop, adminRateLimiter: noop };
});

import { app } from './app';

let pool: Pool;

beforeAll(async () => {
  pool = getTestPool();
});

afterAll(async () => {
  await closeTestPool();
});

beforeEach(async () => {
  await cleanDatabase();
});

describe('Auth E2E - Customer', () => {
  const customerData = {
    email: 'customer@test.com',
    password: 'Test@12345',
    first_name: 'John',
    last_name: 'Doe',
  };

  describe('POST /api/storefront/auth/register', () => {
    it('should register a new customer', async () => {
      const res = await request(app)
        .post('/api/storefront/auth/register')
        .send(customerData)
        .expect(201);

      expect(res.body.data).toHaveProperty('tokens');
      expect(res.body.data.tokens).toHaveProperty('accessToken');
      expect(res.body.data.tokens).toHaveProperty('refreshToken');
      expect(res.body.data).toHaveProperty('customer');
      expect(res.body.data.customer.email).toBe(customerData.email);
      expect(res.body.data.customer).not.toHaveProperty('password_hash');
    });

    it('should reject duplicate email', async () => {
      await request(app)
        .post('/api/storefront/auth/register')
        .send(customerData)
        .expect(201);

      const res = await request(app)
        .post('/api/storefront/auth/register')
        .send(customerData)
        .expect(409);

      expect(res.body.error.code).toBe('CONFLICT');
    });

    it('should reject invalid email', async () => {
      const res = await request(app)
        .post('/api/storefront/auth/register')
        .send({ ...customerData, email: 'not-an-email' })
        .expect(400);

      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should reject short password', async () => {
      const res = await request(app)
        .post('/api/storefront/auth/register')
        .send({ ...customerData, password: '123' })
        .expect(400);

      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/storefront/auth/login', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/storefront/auth/register')
        .send(customerData);
    });

    it('should login with valid credentials', async () => {
      const res = await request(app)
        .post('/api/storefront/auth/login')
        .send({ email: customerData.email, password: customerData.password })
        .expect(200);

      expect(res.body.data.tokens).toHaveProperty('accessToken');
      expect(res.body.data.tokens).toHaveProperty('refreshToken');
    });

    it('should reject wrong password', async () => {
      const res = await request(app)
        .post('/api/storefront/auth/login')
        .send({ email: customerData.email, password: 'WrongPassword1!' })
        .expect(401);

      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('should reject non-existent email', async () => {
      const res = await request(app)
        .post('/api/storefront/auth/login')
        .send({ email: 'nobody@test.com', password: customerData.password })
        .expect(401);

      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });
  });

  describe('POST /api/storefront/auth/refresh', () => {
    it('should refresh tokens', async () => {
      const registerRes = await request(app)
        .post('/api/storefront/auth/register')
        .send(customerData)
        .expect(201);

      const refreshToken = registerRes.body.data.tokens.refreshToken;

      const res = await request(app)
        .post('/api/storefront/auth/refresh')
        .send({ refresh_token: refreshToken })
        .expect(200);

      expect(res.body.data).toHaveProperty('accessToken');
      expect(res.body.data).toHaveProperty('refreshToken');
      // New refresh token should be different (rotation)
      expect(res.body.data.refreshToken).not.toBe(refreshToken);
    });

    it('should reject used refresh token (rotation)', async () => {
      const registerRes = await request(app)
        .post('/api/storefront/auth/register')
        .send(customerData)
        .expect(201);

      const refreshToken = registerRes.body.data.tokens.refreshToken;

      // Use it once
      await request(app)
        .post('/api/storefront/auth/refresh')
        .send({ refresh_token: refreshToken })
        .expect(200);

      // Try to use the same token again (should be revoked)
      const res = await request(app)
        .post('/api/storefront/auth/refresh')
        .send({ refresh_token: refreshToken })
        .expect(401);

      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });
  });

  describe('POST /api/storefront/auth/logout', () => {
    it('should logout and invalidate refresh token', async () => {
      const registerRes = await request(app)
        .post('/api/storefront/auth/register')
        .send(customerData)
        .expect(201);

      const accessToken = registerRes.body.data.tokens.accessToken;
      const refreshToken = registerRes.body.data.tokens.refreshToken;

      await request(app)
        .post('/api/storefront/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ refresh_token: refreshToken })
        .expect(204);

      // Refresh token should no longer work
      await request(app)
        .post('/api/storefront/auth/refresh')
        .send({ refresh_token: refreshToken })
        .expect(401);
    });
  });

  describe('Protected routes', () => {
    it('should reject requests without token', async () => {
      await request(app)
        .get('/api/storefront/me')
        .expect(401);
    });

    it('should reject invalid token', async () => {
      await request(app)
        .get('/api/storefront/me')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });
  });
});

describe('Auth E2E - Admin', () => {
  beforeEach(async () => {
    // Create admin user directly in DB for login test
    const { hashPassword } = await import('../../src/shared/utils/crypto');
    const hash = await hashPassword('Admin@12345');
    await pool.query(
      `INSERT INTO admin_users (email, password_hash, first_name, last_name, role, is_active)
       VALUES ('admin@test.com', $1, 'Admin', 'User', 'super_admin', true)`,
      [hash]
    );
  });

  describe('POST /api/admin/auth/login', () => {
    it('should login admin with valid credentials', async () => {
      const res = await request(app)
        .post('/api/admin/auth/login')
        .send({ email: 'admin@test.com', password: 'Admin@12345' })
        .expect(200);

      expect(res.body.data.tokens).toHaveProperty('accessToken');
      expect(res.body.data.tokens).toHaveProperty('refreshToken');
    });

    it('should reject wrong admin password', async () => {
      await request(app)
        .post('/api/admin/auth/login')
        .send({ email: 'admin@test.com', password: 'WrongPass1!' })
        .expect(401);
    });
  });
});
