import { injectable, inject } from 'tsyringe';
import type { Pool } from 'pg';
import { DI_TOKENS } from '../../container';
import type { Cart, CartItem, CartWithItems, CartItemWithProduct } from './cart.model';
import type { UUID } from '../../shared/types/common';

@injectable()
export class CartRepository {
  constructor(@inject(DI_TOKENS.Pool) private pool: Pool) {}

  async findActiveByCustomerId(customerId: UUID): Promise<Cart | null> {
    const { rows } = await this.pool.query<Cart>(
      `SELECT * FROM carts WHERE customer_id = $1 AND status = 'active' ORDER BY created_at DESC LIMIT 1`,
      [customerId],
    );
    return rows[0] || null;
  }

  async findActiveBySessionId(sessionId: string): Promise<Cart | null> {
    const { rows } = await this.pool.query<Cart>(
      `SELECT * FROM carts WHERE session_id = $1 AND status = 'active' ORDER BY created_at DESC LIMIT 1`,
      [sessionId],
    );
    return rows[0] || null;
  }

  async create(customerId?: UUID, sessionId?: string): Promise<Cart> {
    const { rows } = await this.pool.query<Cart>(
      `INSERT INTO carts (customer_id, session_id, status)
       VALUES ($1, $2, 'active')
       RETURNING *`,
      [customerId || null, sessionId || null],
    );
    return rows[0];
  }

  async findByIdWithItems(id: UUID): Promise<CartWithItems | null> {
    const cartResult = await this.pool.query<Cart>(`SELECT * FROM carts WHERE id = $1`, [id]);
    const cart = cartResult.rows[0];
    if (!cart) return null;

    const itemsResult = await this.pool.query<CartItemWithProduct>(
      `SELECT ci.*,
              p.name AS product_name,
              p.slug AS product_slug,
              pv.sku AS variant_sku,
              pv.name AS variant_name
       FROM cart_items ci
       JOIN product_variants pv ON pv.id = ci.variant_id
       JOIN products p ON p.id = pv.product_id
       WHERE ci.cart_id = $1
       ORDER BY ci.created_at ASC`,
      [id],
    );

    const items = itemsResult.rows;
    const subtotal = items.reduce((sum, item) => sum + Number(item.unit_price) * item.quantity, 0);

    return { ...cart, items, subtotal };
  }

  async addItem(cartId: UUID, variantId: UUID, quantity: number, unitPrice: number): Promise<CartItem> {
    const { rows } = await this.pool.query<CartItem>(
      `INSERT INTO cart_items (cart_id, variant_id, quantity, unit_price)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (cart_id, variant_id)
       DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity,
                     unit_price = EXCLUDED.unit_price,
                     updated_at = NOW()
       RETURNING *`,
      [cartId, variantId, quantity, unitPrice],
    );
    return rows[0];
  }

  async updateItemQuantity(itemId: UUID, quantity: number): Promise<CartItem> {
    const { rows } = await this.pool.query<CartItem>(
      `UPDATE cart_items SET quantity = $2, updated_at = NOW() WHERE id = $1 RETURNING *`,
      [itemId, quantity],
    );
    return rows[0];
  }

  async removeItem(itemId: UUID): Promise<void> {
    await this.pool.query(`DELETE FROM cart_items WHERE id = $1`, [itemId]);
  }

  async applyCoupon(cartId: UUID, code: string): Promise<void> {
    await this.pool.query(`UPDATE carts SET coupon_code = $2, updated_at = NOW() WHERE id = $1`, [cartId, code]);
  }

  async removeCoupon(cartId: UUID): Promise<void> {
    await this.pool.query(`UPDATE carts SET coupon_code = NULL, updated_at = NOW() WHERE id = $1`, [cartId]);
  }

  async updateStatus(cartId: UUID, status: string): Promise<void> {
    await this.pool.query(`UPDATE carts SET status = $2, updated_at = NOW() WHERE id = $1`, [cartId, status]);
  }

  async mergeGuestCart(guestCartId: UUID, customerCartId: UUID): Promise<void> {
    // Move items from guest cart to customer cart, handling conflicts
    await this.pool.query(
      `INSERT INTO cart_items (cart_id, variant_id, quantity, unit_price)
       SELECT $2, variant_id, quantity, unit_price
       FROM cart_items
       WHERE cart_id = $1
       ON CONFLICT (cart_id, variant_id)
       DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity,
                     unit_price = EXCLUDED.unit_price,
                     updated_at = NOW()`,
      [guestCartId, customerCartId],
    );

    // Mark guest cart as abandoned
    await this.pool.query(`UPDATE carts SET status = 'abandoned', updated_at = NOW() WHERE id = $1`, [guestCartId]);
  }

  async findVariantWithInventory(variantId: UUID): Promise<{
    id: UUID;
    price: number;
    sku: string;
    stock_quantity: number | null;
    reserved: number | null;
  } | null> {
    const { rows } = await this.pool.query(
      `SELECT pv.id, pv.price, pv.sku, ii.quantity AS stock_quantity, ii.reserved
       FROM product_variants pv
       LEFT JOIN inventory_items ii ON ii.variant_id = pv.id
       WHERE pv.id = $1`,
      [variantId],
    );
    return rows[0] || null;
  }

  async findCartItemWithInventory(itemId: UUID, cartId: UUID): Promise<{
    id: UUID;
    variant_id: UUID;
    quantity: number;
    unit_price: number;
    stock_quantity: number | null;
    reserved: number | null;
  } | null> {
    const { rows } = await this.pool.query(
      `SELECT ci.*, ii.quantity AS stock_quantity, ii.reserved
       FROM cart_items ci
       LEFT JOIN inventory_items ii ON ii.variant_id = ci.variant_id
       WHERE ci.id = $1 AND ci.cart_id = $2`,
      [itemId, cartId],
    );
    return rows[0] || null;
  }

  async findCartItemById(itemId: UUID, cartId: UUID): Promise<{ id: UUID } | null> {
    const { rows } = await this.pool.query(
      `SELECT id FROM cart_items WHERE id = $1 AND cart_id = $2`,
      [itemId, cartId],
    );
    return rows[0] || null;
  }

  async findCouponWithPromotion(code: string): Promise<{
    id: UUID;
    code: string;
    max_uses: number | null;
    current_uses: number;
    is_active: boolean;
    starts_at: string | null;
    ends_at: string | null;
  } | null> {
    const { rows } = await this.pool.query(
      `SELECT c.id, c.code, c.max_uses, c.current_uses, p.is_active, p.starts_at, p.ends_at
       FROM coupons c
       JOIN promotions p ON p.id = c.promotion_id
       WHERE c.code = $1`,
      [code],
    );
    return rows[0] || null;
  }

  async assignCartToCustomer(cartId: UUID, customerId: UUID): Promise<void> {
    await this.pool.query(
      `UPDATE carts SET customer_id = $1, updated_at = NOW() WHERE id = $2`,
      [customerId, cartId],
    );
  }

  async deleteExpiredCarts(): Promise<number> {
    const result = await this.pool.query(
      `DELETE FROM carts WHERE status = 'active' AND expires_at IS NOT NULL AND expires_at < NOW()`,
    );
    return result.rowCount ?? 0;
  }
}
