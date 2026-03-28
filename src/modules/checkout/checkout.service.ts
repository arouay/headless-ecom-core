import { injectable, inject } from 'tsyringe';
import { Pool, PoolClient } from 'pg';
import { DI_TOKENS } from '../../container';
import { EventBus } from '../../shared/events/eventBus';
import { EventTypes } from '../../shared/events/eventTypes';
import { CheckoutParams, CheckoutResult, ShippingRateResponse } from './checkout.model';
import { NotFoundError, BadRequestError, ValidationError } from '../../shared/errors/AppError';
import { generateOrderNumber } from '../../shared/utils/crypto';
import { logger } from '../../config/logger';

@injectable()
export class CheckoutService {
  constructor(
    @inject(DI_TOKENS.Pool) private pool: Pool,
    @inject(DI_TOKENS.EventBus) private eventBus: EventBus
  ) {}

  async calculateShippingRates(
    countryCode: string,
    weightGrams: number
  ): Promise<ShippingRateResponse[]> {
    // Find matching zone
    const { rows: zones } = await this.pool.query(
      `SELECT id FROM shipping_zones WHERE $1 = ANY(countries) AND is_active = true`,
      [countryCode]
    );

    if (zones.length === 0) {
      return [];
    }

    const zoneIds = zones.map((z) => z.id);

    const { rows: rates } = await this.pool.query<ShippingRateResponse>(
      `SELECT id, zone_id, name, price, estimated_days_min, estimated_days_max
       FROM shipping_rates
       WHERE zone_id = ANY($1)
         AND is_active = true
         AND min_weight_grams <= $2
         AND (max_weight_grams IS NULL OR max_weight_grams >= $2)
       ORDER BY price ASC`,
      [zoneIds, weightGrams]
    );

    return rates;
  }

  async checkout(params: CheckoutParams): Promise<CheckoutResult> {
    const client = await this.pool.connect();

    try {
      await client.query('BEGIN');

      // 1. Get cart with items
      const { rows: cartRows } = await client.query(
        `SELECT c.id, c.customer_id, c.status, c.coupon_code
         FROM carts c
         WHERE c.id = $1 AND c.status = 'active'`,
        [params.cartId]
      );

      if (cartRows.length === 0) {
        throw new NotFoundError('Active cart', params.cartId);
      }

      const cart = cartRows[0];

      // Get cart items
      const { rows: cartItems } = await client.query(
        `SELECT ci.id, ci.variant_id, ci.quantity, ci.unit_price,
                pv.sku AS variant_sku, pv.name AS variant_name, pv.product_id,
                p.name AS product_name, p.slug AS product_slug
         FROM cart_items ci
         JOIN product_variants pv ON pv.id = ci.variant_id
         JOIN products p ON p.id = pv.product_id
         WHERE ci.cart_id = $1`,
        [params.cartId]
      );

      // 2. Validate cart not empty
      if (cartItems.length === 0) {
        throw new BadRequestError('Cart is empty');
      }

      // 3. Get shipping address
      const { rows: shippingAddresses } = await client.query(
        `SELECT * FROM addresses WHERE id = $1 AND customer_id = $2`,
        [params.shippingAddressId, params.customerId]
      );

      if (shippingAddresses.length === 0) {
        throw new NotFoundError('Shipping address', params.shippingAddressId);
      }

      // Get billing address
      const { rows: billingAddresses } = await client.query(
        `SELECT * FROM addresses WHERE id = $1 AND customer_id = $2`,
        [params.billingAddressId, params.customerId]
      );

      if (billingAddresses.length === 0) {
        throw new NotFoundError('Billing address', params.billingAddressId);
      }

      const shippingAddress = shippingAddresses[0];
      const billingAddress = billingAddresses[0];

      // 4. Lock inventory rows
      const variantIds = cartItems.map((item) => item.variant_id);
      const { rows: inventoryRows } = await client.query(
        `SELECT ii.variant_id, ii.quantity, ii.reserved
         FROM inventory_items ii
         WHERE ii.variant_id = ANY($1)
         FOR UPDATE`,
        [variantIds]
      );

      const inventoryMap = new Map(
        inventoryRows.map((row) => [row.variant_id, row])
      );

      // 5. Check stock for each item
      for (const item of cartItems) {
        const inventory = inventoryMap.get(item.variant_id);
        if (!inventory) {
          throw new BadRequestError(
            `No inventory record for variant ${item.variant_sku}`
          );
        }
        const available = inventory.quantity - inventory.reserved;
        if (available < item.quantity) {
          throw new BadRequestError(
            `Insufficient stock for "${item.product_name}" (${item.variant_sku}). Available: ${available}, Requested: ${item.quantity}`
          );
        }
      }

      // 6. Calculate subtotal
      const subtotal = cartItems.reduce(
        (sum, item) => sum + Number(item.unit_price) * item.quantity,
        0
      );

      // 7. Calculate discount if coupon
      let discountAmount = 0;
      let couponId: string | null = null;

      if (cart.coupon_code) {
        const { rows: couponRows } = await client.query(
          `SELECT c.id, c.code, c.max_uses, c.current_uses,
                  p.id AS promotion_id, p.discount_type, p.discount_value, p.max_discount_amount
           FROM coupons c
           JOIN promotions p ON p.id = c.promotion_id
           WHERE c.code = $1 AND p.is_active = true
             AND (p.starts_at IS NULL OR p.starts_at <= NOW())
             AND (p.ends_at IS NULL OR p.ends_at >= NOW())`,
          [cart.coupon_code]
        );

        if (couponRows.length > 0) {
          const coupon = couponRows[0];
          couponId = coupon.id;

          if (!coupon.max_uses || coupon.current_uses < coupon.max_uses) {
            if (coupon.discount_type === 'percentage') {
              discountAmount = subtotal * (Number(coupon.discount_value) / 100);
              if (coupon.max_discount_amount) {
                discountAmount = Math.min(
                  discountAmount,
                  Number(coupon.max_discount_amount)
                );
              }
            } else {
              // fixed_amount
              discountAmount = Math.min(Number(coupon.discount_value), subtotal);
            }
          }
        }
      }

      // 8. Get shipping rate
      const { rows: shippingRateRows } = await client.query(
        `SELECT id, name, price FROM shipping_rates WHERE id = $1 AND is_active = true`,
        [params.shippingRateId]
      );

      if (shippingRateRows.length === 0) {
        throw new NotFoundError('Shipping rate', params.shippingRateId);
      }

      const shippingRate = shippingRateRows[0];
      const shippingCost = Number(shippingRate.price);

      // 9. Calculate grand total
      discountAmount = Math.round(discountAmount * 100) / 100;
      const grandTotal =
        Math.round((subtotal - discountAmount + shippingCost) * 100) / 100;

      // 10. Generate order number
      const orderNumber = generateOrderNumber();

      // 11. Insert order (snapshot addresses as JSONB)
      const { rows: orderRows } = await client.query(
        `INSERT INTO orders (
           customer_id, order_number, status, currency,
           shipping_address, billing_address,
           subtotal, discount_total, shipping_total, tax_total, grand_total,
           coupon_code, customer_email, customer_phone, notes, placed_at
         ) VALUES (
           $1, $2, 'pending', 'MAD',
           $3, $4,
           $5, $6, $7, 0, $8,
           $9, $10, $11, NULL, NOW()
         ) RETURNING id, order_number, grand_total`,
        [
          params.customerId,
          orderNumber,
          JSON.stringify(shippingAddress),
          JSON.stringify(billingAddress),
          subtotal,
          discountAmount,
          shippingCost,
          grandTotal,
          cart.coupon_code || null,
          params.customerEmail,
          params.customerPhone || null,
        ]
      );

      const order = orderRows[0];

      // 12. Insert order items (snapshot product data)
      for (const item of cartItems) {
        await client.query(
          `INSERT INTO order_items (
             order_id, product_id, variant_id,
             product_name, variant_name, sku,
             quantity, unit_price, total
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            order.id,
            item.product_id,
            item.variant_id,
            item.product_name,
            item.variant_name,
            item.variant_sku,
            item.quantity,
            item.unit_price,
            Number(item.unit_price) * item.quantity,
          ]
        );
      }

      // 13. Reserve inventory
      for (const item of cartItems) {
        await client.query(
          `UPDATE inventory_items
           SET reserved = reserved + $2, updated_at = NOW()
           WHERE variant_id = $1`,
          [item.variant_id, item.quantity]
        );
      }

      // 14. Insert payment record
      await client.query(
        `INSERT INTO payments (
           order_id, provider, status, amount, currency
         ) VALUES ($1, $2, 'pending', $3, 'MAD')`,
        [order.id, params.paymentProvider, grandTotal]
      );

      // 15. Handle coupon usage
      if (couponId && cart.coupon_code) {
        await client.query(
          `INSERT INTO coupon_usage (coupon_id, customer_id, order_id)
           VALUES ($1, $2, $3)`,
          [couponId, params.customerId, order.id]
        );

        await client.query(
          `UPDATE coupons SET current_uses = current_uses + 1, updated_at = NOW()
           WHERE id = $1`,
          [couponId]
        );
      }

      // 16. Mark cart as converted
      await client.query(
        `UPDATE carts SET status = 'converted', updated_at = NOW() WHERE id = $1`,
        [params.cartId]
      );

      // 17. Commit
      await client.query('COMMIT');

      // 18. Emit event (after commit)
      this.eventBus.emit(EventTypes.ORDER_PLACED, {
        orderId: order.id,
        orderNumber: order.order_number,
        customerId: params.customerId,
        grandTotal: Number(order.grand_total),
      });

      logger.info(
        { orderId: order.id, orderNumber: order.order_number },
        'Order placed successfully'
      );

      // 19. Return result
      return {
        orderId: order.id,
        orderNumber: order.order_number,
        grandTotal: Number(order.grand_total),
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}
