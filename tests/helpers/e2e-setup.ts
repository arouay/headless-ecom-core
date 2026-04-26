import 'reflect-metadata';
import { Pool } from 'pg';
import jwt from 'jsonwebtoken';
import { config } from '../../src/config';
import { hashPassword } from '../../src/shared/utils/crypto';

let testPool: Pool;

export function getTestPool(): Pool {
  if (!testPool) {
    testPool = new Pool({
      connectionString: config.database.url,
      max: 5,
    });
  }
  return testPool;
}

export async function cleanDatabase(): Promise<void> {
  const pool = getTestPool();
  // Truncate all tables in reverse dependency order
  await pool.query(`
    TRUNCATE TABLE
      webhook_events, webhook_endpoints,
      notifications, notification_templates,
      coupon_usage, coupons, promotion_rules, promotions,
      campaign_products, campaigns,
      wishlist_items, wishlists,
      product_reviews,
      shipments, shipping_rates, shipping_zones,
      payments, payment_methods,
      order_status_history, order_items, orders,
      cart_items, carts,
      inventory_items, inventory_locations,
      pricebook_entries, pricebooks,
      product_categories, product_images, product_attributes, product_variants, products,
      categories, brands,
      addresses,
      password_resets, refresh_tokens,
      admin_users, customers
    CASCADE
  `);
}

export async function closeTestPool(): Promise<void> {
  if (testPool) {
    await testPool.end();
  }
}

// --- Factory helpers ---

export async function createTestCustomer(
  pool: Pool,
  overrides: Partial<{
    email: string;
    firstName: string;
    lastName: string;
    password: string;
  }> = {},
) {
  const email = overrides.email || `test-${Date.now()}@example.com`;
  const passwordHash = await hashPassword(overrides.password || 'Test@12345');
  const result = await pool.query(
    `INSERT INTO customers (email, password_hash, first_name, last_name, is_active, email_verified)
     VALUES ($1, $2, $3, $4, true, true) RETURNING *`,
    [email, passwordHash, overrides.firstName || 'Test', overrides.lastName || 'User'],
  );
  return result.rows[0];
}

export async function createTestAdmin(
  pool: Pool,
  overrides: Partial<{
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    password: string;
  }> = {},
) {
  const email = overrides.email || `admin-${Date.now()}@example.com`;
  const passwordHash = await hashPassword(overrides.password || 'Admin@12345');
  const result = await pool.query(
    `INSERT INTO admin_users (email, password_hash, first_name, last_name, role, is_active)
     VALUES ($1, $2, $3, $4, $5, true) RETURNING *`,
    [
      email,
      passwordHash,
      overrides.firstName || 'Admin',
      overrides.lastName || 'User',
      overrides.role || 'super_admin',
    ],
  );
  return result.rows[0];
}

export function generateAccessToken(
  userId: string,
  type: 'customer' | 'admin',
  extra: Record<string, string> = {},
): string {
  return jwt.sign({ sub: userId, email: `${type}@test.com`, type, ...extra }, config.jwt.accessSecret, {
    expiresIn: '15m',
  });
}

export async function createTestBrand(pool: Pool, name = 'Test Brand') {
  const slug = name.toLowerCase().replace(/\s+/g, '-') + '-' + Date.now();
  const result = await pool.query(`INSERT INTO brands (name, slug, is_active) VALUES ($1, $2, true) RETURNING *`, [
    name,
    slug,
  ]);
  return result.rows[0];
}

export async function createTestCategory(pool: Pool, name = 'Test Category', parentId?: string) {
  const slug = name.toLowerCase().replace(/\s+/g, '-') + '-' + Date.now();
  const result = await pool.query(
    `INSERT INTO categories (name, slug, parent_id, is_active) VALUES ($1, $2, $3, true) RETURNING *`,
    [name, slug, parentId || null],
  );
  return result.rows[0];
}

let productCounter = 0;
export async function createTestProduct(
  pool: Pool,
  overrides: Partial<{
    name: string;
    brandId: string;
    status: string;
    price: number;
    sku: string;
  }> = {},
) {
  productCounter++;
  const name = overrides.name || `Test Product ${Date.now()}`;
  const slug = name.toLowerCase().replace(/\s+/g, '-') + '-' + productCounter;
  const sku = overrides.sku || `SKU-${Date.now()}-${productCounter}`;

  const product = await pool.query(
    `INSERT INTO products (name, slug, sku, brand_id, status, description, short_description)
     VALUES ($1, $2, $3, $4, $5, 'Test description', 'Short desc') RETURNING *`,
    [name, slug, sku, overrides.brandId || null, overrides.status || 'active'],
  );

  const variant = await pool.query(
    `INSERT INTO product_variants (product_id, name, sku, price, is_active, weight_grams)
     VALUES ($1, 'Default', $2, $3, true, 500) RETURNING *`,
    [product.rows[0].id, `${sku}-VAR`, overrides.price || 100.0],
  );

  return { product: product.rows[0], variant: variant.rows[0] };
}

export async function createTestInventory(pool: Pool, variantId: string, quantity = 100) {
  // Ensure a location exists
  let location = await pool.query(`SELECT * FROM inventory_locations LIMIT 1`);
  if (location.rowCount === 0) {
    location = await pool.query(
      `INSERT INTO inventory_locations (name, is_active) VALUES ('Test Warehouse', true) RETURNING *`,
    );
  }
  const result = await pool.query(
    `INSERT INTO inventory_items (variant_id, location_id, quantity, reserved, low_stock_threshold)
     VALUES ($1, $2, $3, 0, 5) RETURNING *`,
    [variantId, location.rows[0].id, quantity],
  );
  return result.rows[0];
}

export async function createTestAddress(pool: Pool, customerId: string) {
  const result = await pool.query(
    `INSERT INTO addresses (customer_id, type, first_name, last_name, address_line1, city, province, postal_code, country_code, phone, is_default)
     VALUES ($1, 'shipping', 'Test', 'User', '123 Rue Mohammed V', 'Casablanca', 'Casablanca-Settat', '20000', 'MA', '+212600000000', true) RETURNING *`,
    [customerId],
  );
  return result.rows[0];
}

export async function createTestShippingZone(pool: Pool) {
  let zone = await pool.query(`SELECT * FROM shipping_zones WHERE 'MA' = ANY(countries) LIMIT 1`);
  if (zone.rowCount === 0) {
    zone = await pool.query(
      `INSERT INTO shipping_zones (name, countries, is_active) VALUES ('Morocco Domestic', '{MA}', true) RETURNING *`,
    );
  }
  let rate = await pool.query(`SELECT * FROM shipping_rates WHERE zone_id = $1 LIMIT 1`, [zone.rows[0].id]);
  if (rate.rowCount === 0) {
    rate = await pool.query(
      `INSERT INTO shipping_rates (zone_id, name, carrier, min_weight_grams, max_weight_grams, price, estimated_days_min, estimated_days_max, is_active)
       VALUES ($1, 'Standard', 'barid_al_maghrib', 0, 10000, 25.00, 2, 4, true) RETURNING *`,
      [zone.rows[0].id],
    );
  }
  return { zone: zone.rows[0], rate: rate.rows[0] };
}
