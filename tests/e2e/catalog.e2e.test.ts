import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import request from 'supertest';
import {
  getTestPool, cleanDatabase, closeTestPool,
  createTestAdmin, createTestBrand, createTestCategory, createTestProduct,
  generateAccessToken,
} from '../helpers/e2e-setup';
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
let adminToken: string;

beforeAll(async () => {
  pool = getTestPool();
});

afterAll(async () => {
  await closeTestPool();
});

beforeEach(async () => {
  await cleanDatabase();
  const admin = await createTestAdmin(pool);
  adminToken = generateAccessToken(admin.id, 'admin', { role: 'super_admin' });
});

describe('Catalog E2E - Brands', () => {
  describe('Admin CRUD', () => {
    it('should create a brand', async () => {
      const res = await request(app)
        .post('/api/admin/brands')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Nike', description: 'Just Do It' })
        .expect(201);

      expect(res.body.data).toHaveProperty('id');
      expect(res.body.data.name).toBe('Nike');
      expect(res.body.data.slug).toBe('nike');
    });

    it('should list brands', async () => {
      await createTestBrand(pool, 'Adidas');
      await createTestBrand(pool, 'Puma');

      const res = await request(app)
        .get('/api/admin/brands')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.data.length).toBeGreaterThanOrEqual(2);
    });

    it('should update a brand', async () => {
      const brand = await createTestBrand(pool, 'OldName');

      const res = await request(app)
        .patch(`/api/admin/brands/${brand.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'NewName' })
        .expect(200);

      expect(res.body.data.name).toBe('NewName');
    });

    it('should delete a brand', async () => {
      const brand = await createTestBrand(pool, 'ToDelete');

      await request(app)
        .delete(`/api/admin/brands/${brand.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(204);
    });
  });

  describe('Storefront read', () => {
    it('should list active brands', async () => {
      await createTestBrand(pool, 'ActiveBrand');

      const res = await request(app)
        .get('/api/storefront/brands')
        .expect(200);

      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    });

    it('should get brand by slug', async () => {
      const brand = await createTestBrand(pool, 'TestBrand');

      const res = await request(app)
        .get(`/api/storefront/brands/${brand.slug}`)
        .expect(200);

      expect(res.body.data.id).toBe(brand.id);
    });
  });
});

describe('Catalog E2E - Categories', () => {
  describe('Admin CRUD', () => {
    it('should create a category', async () => {
      const res = await request(app)
        .post('/api/admin/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Electronics', description: 'Electronic gadgets' })
        .expect(201);

      expect(res.body.data).toHaveProperty('id');
      expect(res.body.data.slug).toBe('electronics');
    });

    it('should create nested category', async () => {
      const parent = await createTestCategory(pool, 'Electronics');

      const res = await request(app)
        .post('/api/admin/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Smartphones', parent_id: parent.id })
        .expect(201);

      expect(res.body.data.parent_id).toBe(parent.id);
    });
  });

  describe('Storefront read', () => {
    it('should list categories', async () => {
      await createTestCategory(pool, 'Cat1');
      await createTestCategory(pool, 'Cat2');

      const res = await request(app)
        .get('/api/storefront/categories')
        .expect(200);

      expect(res.body.data.length).toBeGreaterThanOrEqual(2);
    });

    it('should get category by slug', async () => {
      const cat = await createTestCategory(pool, 'TestCat');

      const res = await request(app)
        .get(`/api/storefront/categories/${cat.slug}`)
        .expect(200);

      expect(res.body.data.id).toBe(cat.id);
    });
  });
});

describe('Catalog E2E - Products', () => {
  describe('Admin CRUD', () => {
    it('should create a product with variant', async () => {
      const brand = await createTestBrand(pool, 'TestBrand');

      const res = await request(app)
        .post('/api/admin/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Test Product',
          description: 'A great product',
          short_description: 'Great',
          sku: 'PROD-001',
          brand_id: brand.id,
          status: 'active',
        })
        .expect(201);

      expect(res.body.data).toHaveProperty('id');
      expect(res.body.data.name).toBe('Test Product');
      expect(res.body.data.slug).toBe('test-product');
    });

    it('should add a variant to a product', async () => {
      const { product } = await createTestProduct(pool);

      const res = await request(app)
        .post(`/api/admin/products/${product.id}/variants`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Large / Red',
          sku: `VAR-${Date.now()}`,
          price: 199.99,
          weight_grams: 800,
        })
        .expect(201);

      expect(res.body.data.name).toBe('Large / Red');
      expect(parseFloat(res.body.data.price)).toBe(199.99);
    });

    it('should update a product', async () => {
      const { product } = await createTestProduct(pool);

      const res = await request(app)
        .patch(`/api/admin/products/${product.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated Product', is_featured: true })
        .expect(200);

      expect(res.body.data.name).toBe('Updated Product');
    });

    it('should delete a product', async () => {
      const { product } = await createTestProduct(pool);

      await request(app)
        .delete(`/api/admin/products/${product.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(204);
    });
  });

  describe('Storefront read', () => {
    it('should list active products', async () => {
      await createTestProduct(pool, { status: 'active', name: 'Active1' });
      await createTestProduct(pool, { status: 'active', name: 'Active2' });
      await createTestProduct(pool, { status: 'draft', name: 'Draft1' });

      const res = await request(app)
        .get('/api/storefront/products')
        .expect(200);

      // Only active products
      const names = res.body.data.map((p: any) => p.status);
      expect(names.every((s: string) => s === 'active')).toBe(true);
    });

    it('should get product by slug', async () => {
      const { product } = await createTestProduct(pool, { name: 'SlugTest Product' });

      const res = await request(app)
        .get(`/api/storefront/products/${product.slug}`)
        .expect(200);

      expect(res.body.data.id).toBe(product.id);
      expect(res.body.data).toHaveProperty('variants');
    });

    it('should search products by text', async () => {
      await createTestProduct(pool, { name: 'Wireless Headphones', status: 'active' });
      await createTestProduct(pool, { name: 'USB Cable', status: 'active' });

      const res = await request(app)
        .get('/api/storefront/products?q=headphones')
        .expect(200);

      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data[0].name).toContain('Headphones');
    });

    it('should return 404 for non-existent slug', async () => {
      await request(app)
        .get('/api/storefront/products/non-existent-slug')
        .expect(404);
    });
  });

  describe('RBAC', () => {
    it('should reject editor-level create for viewer role', async () => {
      const viewer = await createTestAdmin(pool, { email: 'viewer@test.com', role: 'viewer' });
      const viewerToken = generateAccessToken(viewer.id, 'admin', { role: 'viewer' });

      await request(app)
        .post('/api/admin/products')
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({ name: 'Test', sku: 'T-1' })
        .expect(403);
    });

    it('should reject admin routes without auth', async () => {
      await request(app)
        .get('/api/admin/products')
        .expect(401);
    });
  });
});
