import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import request from 'supertest';
import {
  getTestPool, cleanDatabase, closeTestPool,
  createTestCustomer, createTestAdmin, createTestProduct,
  createTestInventory, createTestAddress, createTestShippingZone,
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

beforeAll(async () => {
  pool = getTestPool();
});

afterAll(async () => {
  await closeTestPool();
});

beforeEach(async () => {
  await cleanDatabase();
});

describe('Commerce E2E - Cart', () => {
  let customerToken: string;
  let customerId: string;

  beforeEach(async () => {
    const customer = await createTestCustomer(pool);
    customerId = customer.id;
    customerToken = generateAccessToken(customer.id, 'customer');
  });

  it('should create a cart and add items', async () => {
    const { variant } = await createTestProduct(pool, { price: 99.99 });
    await createTestInventory(pool, variant.id, 50);

    // Create cart
    const cartRes = await request(app)
      .post('/api/storefront/cart')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(201);

    const cartId = cartRes.body.data.id;
    expect(cartId).toBeDefined();

    // Add item
    const addRes = await request(app)
      .post('/api/storefront/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ variant_id: variant.id, quantity: 2 })
      .expect(201);

    expect(addRes.body.data).toHaveProperty('items');
  });

  it('should update item quantity', async () => {
    const { variant } = await createTestProduct(pool, { price: 50.00 });
    await createTestInventory(pool, variant.id, 50);

    await request(app)
      .post('/api/storefront/cart')
      .set('Authorization', `Bearer ${customerToken}`);

    const addRes = await request(app)
      .post('/api/storefront/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ variant_id: variant.id, quantity: 1 })
      .expect(201);

    const itemId = addRes.body.data.items[0].id;

    const updateRes = await request(app)
      .patch(`/api/storefront/cart/items/${itemId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ quantity: 5 })
      .expect(200);

    const updatedItem = updateRes.body.data.items.find((i: any) => i.id === itemId);
    expect(updatedItem.quantity).toBe(5);
  });

  it('should remove item from cart', async () => {
    const { variant } = await createTestProduct(pool, { price: 25.00 });
    await createTestInventory(pool, variant.id, 50);

    await request(app)
      .post('/api/storefront/cart')
      .set('Authorization', `Bearer ${customerToken}`);

    const addRes = await request(app)
      .post('/api/storefront/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ variant_id: variant.id, quantity: 1 })
      .expect(201);

    const itemId = addRes.body.data.items[0].id;

    await request(app)
      .delete(`/api/storefront/cart/items/${itemId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);
  });

  it('should work with guest cart via session ID', async () => {
    const sessionId = 'test-session-' + Date.now();
    const { variant } = await createTestProduct(pool, { price: 30.00 });
    await createTestInventory(pool, variant.id, 50);

    const cartRes = await request(app)
      .post('/api/storefront/cart')
      .set('X-Session-Id', sessionId)
      .expect(201);

    expect(cartRes.body.data.id).toBeDefined();

    await request(app)
      .post('/api/storefront/cart/items')
      .set('X-Session-Id', sessionId)
      .send({ variant_id: variant.id, quantity: 1 })
      .expect(201);
  });
});

describe('Commerce E2E - Full Checkout Flow', () => {
  let customerToken: string;
  let customerId: string;

  beforeEach(async () => {
    const customer = await createTestCustomer(pool);
    customerId = customer.id;
    customerToken = generateAccessToken(customer.id, 'customer');
  });

  it('should complete the full checkout flow: cart → checkout → order', async () => {
    // 1. Setup: product, inventory, address, shipping
    const { product, variant } = await createTestProduct(pool, { price: 150.00 });
    await createTestInventory(pool, variant.id, 100);
    const address = await createTestAddress(pool, customerId);
    const { zone, rate } = await createTestShippingZone(pool);

    // 2. Create cart & add item
    await request(app)
      .post('/api/storefront/cart')
      .set('Authorization', `Bearer ${customerToken}`);

    const addRes = await request(app)
      .post('/api/storefront/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ variant_id: variant.id, quantity: 2 })
      .expect(201);

    const cartId = addRes.body.data.id;

    // 3. Calculate shipping rates
    const shippingRes = await request(app)
      .post('/api/storefront/checkout/shipping-rates')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ country_code: 'MA', weight_grams: 1000 })
      .expect(200);

    expect(shippingRes.body.data.length).toBeGreaterThanOrEqual(1);

    // 4. Checkout
    const checkoutRes = await request(app)
      .post('/api/storefront/checkout')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        cart_id: cartId,
        shipping_address_id: address.id,
        billing_address_id: address.id,
        shipping_rate_id: rate.id,
        payment_provider: 'stripe',
        customer_email: 'customer@test.com',
      })
      .expect(201);

    expect(checkoutRes.body.data).toHaveProperty('orderId');
    expect(checkoutRes.body.data).toHaveProperty('orderNumber');
    expect(checkoutRes.body.data.orderNumber).toMatch(/^ORD-/);

    const orderId = checkoutRes.body.data.orderId;

    // 5. Verify order exists
    const orderRes = await request(app)
      .get(`/api/storefront/orders/${orderId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);

    expect(orderRes.body.data.status).toBe('pending');
    expect(orderRes.body.data.items.length).toBe(1);
    expect(orderRes.body.data.items[0].quantity).toBe(2);

    // 6. Verify inventory was reserved
    const invResult = await pool.query(
      'SELECT quantity, reserved FROM inventory_items WHERE variant_id = $1',
      [variant.id]
    );
    expect(invResult.rows[0].reserved).toBe(2);

    // 7. Verify cart was converted
    const cartResult = await pool.query('SELECT status FROM carts WHERE id = $1', [cartId]);
    expect(cartResult.rows[0].status).toBe('converted');
  });

  it('should reject checkout for empty cart', async () => {
    const address = await createTestAddress(pool, customerId);
    const { rate } = await createTestShippingZone(pool);

    // Create empty cart
    const cartRes = await request(app)
      .post('/api/storefront/cart')
      .set('Authorization', `Bearer ${customerToken}`);

    await request(app)
      .post('/api/storefront/checkout')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        cart_id: cartRes.body.data.id,
        shipping_address_id: address.id,
        billing_address_id: address.id,
        shipping_rate_id: rate.id,
        payment_provider: 'stripe',
        customer_email: 'customer@test.com',
      })
      .expect(400);
  });
});

describe('Commerce E2E - Orders', () => {
  let customerToken: string;
  let customerId: string;
  let adminToken: string;

  beforeEach(async () => {
    const customer = await createTestCustomer(pool);
    customerId = customer.id;
    customerToken = generateAccessToken(customer.id, 'customer');
    const admin = await createTestAdmin(pool);
    adminToken = generateAccessToken(admin.id, 'admin', { role: 'super_admin' });
  });

  async function createOrderForCustomer() {
    const { variant } = await createTestProduct(pool, { price: 100.00 });
    await createTestInventory(pool, variant.id, 50);
    const address = await createTestAddress(pool, customerId);
    const { rate } = await createTestShippingZone(pool);

    await request(app).post('/api/storefront/cart').set('Authorization', `Bearer ${customerToken}`);
    const addRes = await request(app)
      .post('/api/storefront/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ variant_id: variant.id, quantity: 1 });

    const checkoutRes = await request(app)
      .post('/api/storefront/checkout')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        cart_id: addRes.body.data.id,
        shipping_address_id: address.id,
        billing_address_id: address.id,
        shipping_rate_id: rate.id,
        payment_provider: 'stripe',
        customer_email: 'customer@test.com',
      });

    return checkoutRes.body.data;
  }

  it('should list customer orders', async () => {
    await createOrderForCustomer();

    const res = await request(app)
      .get('/api/storefront/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);

    expect(res.body.data.length).toBe(1);
  });

  it('should cancel a pending order', async () => {
    const order = await createOrderForCustomer();

    const res = await request(app)
      .post(`/api/storefront/orders/${order.orderId}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);

    expect(res.body.data.status).toBe('cancelled');
  });

  it('should prevent customer from seeing other customers orders', async () => {
    const order = await createOrderForCustomer();
    const otherCustomer = await createTestCustomer(pool, { email: 'other@test.com' });
    const otherToken = generateAccessToken(otherCustomer.id, 'customer');

    await request(app)
      .get(`/api/storefront/orders/${order.orderId}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);
  });

  it('admin should list all orders', async () => {
    await createOrderForCustomer();

    const res = await request(app)
      .get('/api/admin/orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('admin should update order status', async () => {
    const order = await createOrderForCustomer();

    const res = await request(app)
      .patch(`/api/admin/orders/${order.orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'confirmed', note: 'Payment verified manually' })
      .expect(200);

    expect(res.body.data.status).toBe('confirmed');
  });
});

describe('Health Check', () => {
  it('should return healthy status', async () => {
    const res = await request(app)
      .get('/health')
      .expect(200);

    expect(res.body.status).toBe('healthy');
    expect(res.body.services.database).toBe('connected');
  });
});
