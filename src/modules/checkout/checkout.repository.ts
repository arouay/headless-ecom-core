import { injectable, inject } from 'tsyringe';
import type { Pool, PoolClient } from 'pg';
import { DI_TOKENS } from '../../container';
import type { ShippingRateResponse } from './checkout.model';
import type { UUID } from '../../shared/types/common';

export interface CartRow {
  id: UUID;
  customer_id: UUID;
  status: string;
  coupon_code: string | null;
}

export interface CartItemRow {
  id: UUID;
  variant_id: UUID;
  quantity: number;
  unit_price: string;
  variant_sku: string;
  variant_name: string | null;
  product_id: UUID;
  product_name: string;
  product_slug: string;
}

export interface InventoryRow {
  variant_id: UUID;
  quantity: number;
  reserved: number;
}

export interface CouponRow {
  id: UUID;
  code: string;
  max_uses: number | null;
  current_uses: number;
  promotion_id: UUID;
  discount_type: 'percentage' | 'fixed_amount';
  discount_value: string;
  max_discount_amount: string | null;
}

export interface ShippingRateRow {
  id: UUID;
  name: string;
  price: string;
}

export interface CreatedOrderRow {
  id: UUID;
  order_number: string;
  grand_total: string;
}

export interface InsertOrderParams {
  customerId: UUID;
  orderNumber: string;
  currency: string;
  shippingAddress: string;
  billingAddress: string;
  subtotal: number;
  discountAmount: number;
  shippingCost: number;
  taxAmount: number;
  grandTotal: number;
  couponCode: string | null;
  customerEmail: string;
  customerPhone: string | null;
}

export interface InsertOrderItemParams {
  orderId: UUID;
  productId: UUID;
  variantId: UUID;
  productName: string;
  variantName: string | null;
  sku: string;
  quantity: number;
  unitPrice: string;
  total: number;
}

@injectable()
export class CheckoutRepository {
  constructor(@inject(DI_TOKENS.Pool) private pool: Pool) {}

  async getClient(): Promise<PoolClient> {
    return this.pool.connect();
  }

  // --- Shipping rate queries (no transaction) ---

  async findShippingZoneIds(countryCode: string): Promise<UUID[]> {
    const { rows } = await this.pool.query<{ id: UUID }>(
      `SELECT id FROM shipping_zones WHERE $1 = ANY(countries) AND is_active = true`,
      [countryCode],
    );
    return rows.map((z) => z.id);
  }

  async findShippingRatesByZones(zoneIds: UUID[], weightGrams: number): Promise<ShippingRateResponse[]> {
    const { rows } = await this.pool.query<ShippingRateResponse>(
      `SELECT id, zone_id, name, price, estimated_days_min, estimated_days_max
       FROM shipping_rates
       WHERE zone_id = ANY($1)
         AND is_active = true
         AND min_weight_grams <= $2
         AND (max_weight_grams IS NULL OR max_weight_grams >= $2)
       ORDER BY price ASC`,
      [zoneIds, weightGrams],
    );
    return rows;
  }

  // --- Transactional queries (accept PoolClient) ---

  async beginTransaction(client: PoolClient): Promise<void> {
    await client.query('BEGIN');
  }

  async commitTransaction(client: PoolClient): Promise<void> {
    await client.query('COMMIT');
  }

  async rollbackTransaction(client: PoolClient): Promise<void> {
    await client.query('ROLLBACK');
  }

  async findActiveCartById(client: PoolClient, cartId: UUID): Promise<CartRow | null> {
    const { rows } = await client.query<CartRow>(
      `SELECT c.id, c.customer_id, c.status, c.coupon_code
       FROM carts c
       WHERE c.id = $1 AND c.status = 'active'`,
      [cartId],
    );
    return rows[0] || null;
  }

  async findCartItems(client: PoolClient, cartId: UUID): Promise<CartItemRow[]> {
    const { rows } = await client.query<CartItemRow>(
      `SELECT ci.id, ci.variant_id, ci.quantity, ci.unit_price,
              pv.sku AS variant_sku, pv.name AS variant_name, pv.product_id,
              p.name AS product_name, p.slug AS product_slug
       FROM cart_items ci
       JOIN product_variants pv ON pv.id = ci.variant_id
       JOIN products p ON p.id = pv.product_id
       WHERE ci.cart_id = $1`,
      [cartId],
    );
    return rows;
  }

  async findAddressByIdAndCustomer(
    client: PoolClient,
    addressId: UUID,
    customerId: UUID,
  ): Promise<Record<string, unknown> | null> {
    const { rows } = await client.query(`SELECT * FROM addresses WHERE id = $1 AND customer_id = $2`, [
      addressId,
      customerId,
    ]);
    return rows[0] || null;
  }

  async lockInventoryByVariantIds(client: PoolClient, variantIds: UUID[]): Promise<InventoryRow[]> {
    const { rows } = await client.query<InventoryRow>(
      `SELECT ii.variant_id, ii.quantity, ii.reserved
       FROM inventory_items ii
       WHERE ii.variant_id = ANY($1)
       FOR UPDATE`,
      [variantIds],
    );
    return rows;
  }

  async findActiveCouponWithPromotion(client: PoolClient, couponCode: string): Promise<CouponRow | null> {
    const { rows } = await client.query<CouponRow>(
      `SELECT c.id, c.code, c.max_uses, c.current_uses,
              p.id AS promotion_id, p.discount_type, p.discount_value, p.max_discount_amount
       FROM coupons c
       JOIN promotions p ON p.id = c.promotion_id
       WHERE c.code = $1 AND p.is_active = true
         AND (p.starts_at IS NULL OR p.starts_at <= NOW())
         AND (p.ends_at IS NULL OR p.ends_at >= NOW())`,
      [couponCode],
    );
    return rows[0] || null;
  }

  async findActiveShippingRateById(client: PoolClient, rateId: UUID): Promise<ShippingRateRow | null> {
    const { rows } = await client.query<ShippingRateRow>(
      `SELECT id, name, price FROM shipping_rates WHERE id = $1 AND is_active = true`,
      [rateId],
    );
    return rows[0] || null;
  }

  async insertOrder(client: PoolClient, params: InsertOrderParams): Promise<CreatedOrderRow> {
    const { rows } = await client.query<CreatedOrderRow>(
      `INSERT INTO orders (
         customer_id, order_number, status, currency,
         shipping_address, billing_address,
         subtotal, discount_amount, shipping_total, tax_amount, grand_total,
         coupon_code, customer_email, customer_phone, notes, placed_at
       ) VALUES (
         $1, $2, 'pending', $3,
         $4, $5,
         $6, $7, $8, $9, $10,
         $11, $12, $13, NULL, NOW()
       ) RETURNING id, order_number, grand_total`,
      [
        params.customerId,
        params.orderNumber,
        params.currency,
        params.shippingAddress,
        params.billingAddress,
        params.subtotal,
        params.discountAmount,
        params.shippingCost,
        params.taxAmount,
        params.grandTotal,
        params.couponCode,
        params.customerEmail,
        params.customerPhone,
      ],
    );
    return rows[0];
  }

  async insertOrderItem(client: PoolClient, params: InsertOrderItemParams): Promise<void> {
    await client.query(
      `INSERT INTO order_items (
         order_id, product_id, variant_id,
         product_name, variant_name, sku,
         quantity, unit_price, total
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        params.orderId,
        params.productId,
        params.variantId,
        params.productName,
        params.variantName,
        params.sku,
        params.quantity,
        params.unitPrice,
        params.total,
      ],
    );
  }

  async reserveInventory(client: PoolClient, variantId: UUID, quantity: number): Promise<void> {
    await client.query(
      `UPDATE inventory_items
       SET reserved = reserved + $2, updated_at = NOW()
       WHERE variant_id = $1`,
      [variantId, quantity],
    );
  }

  async insertPaymentRecord(
    client: PoolClient,
    orderId: UUID,
    provider: string,
    amount: number,
    currency: string,
  ): Promise<void> {
    await client.query(
      `INSERT INTO payments (
         order_id, provider, status, amount, currency
       ) VALUES ($1, $2, 'pending', $3, $4)`,
      [orderId, provider, amount, currency],
    );
  }

  async insertCouponUsage(client: PoolClient, couponId: UUID, customerId: UUID, orderId: UUID): Promise<void> {
    await client.query(
      `INSERT INTO coupon_usage (coupon_id, customer_id, order_id)
       VALUES ($1, $2, $3)`,
      [couponId, customerId, orderId],
    );
  }

  async incrementCouponUses(client: PoolClient, couponId: UUID): Promise<void> {
    await client.query(
      `UPDATE coupons SET current_uses = current_uses + 1, updated_at = NOW()
       WHERE id = $1`,
      [couponId],
    );
  }

  async markCartConverted(client: PoolClient, cartId: UUID): Promise<void> {
    await client.query(`UPDATE carts SET status = 'converted', updated_at = NOW() WHERE id = $1`, [cartId]);
  }
}
