import { injectable, inject } from 'tsyringe';
import type { Pool } from 'pg';
import { DI_TOKENS } from '../../container';
import { CartRepository } from './cart.repository';
import type { CartWithItems } from './cart.model';
import type { EventBus } from '../../shared/events/eventBus';
import { NotFoundError, BadRequestError, ValidationError } from '../../shared/errors/AppError';
import type { UUID } from '../../shared/types/common';

@injectable()
export class CartService {
  constructor(
    @inject(CartRepository) private repo: CartRepository,
    @inject(DI_TOKENS.Pool) private pool: Pool,
    @inject(DI_TOKENS.EventBus) private eventBus: EventBus,
  ) {}

  async getOrCreateCart(customerId?: UUID, sessionId?: string): Promise<CartWithItems> {
    let cart = customerId ? await this.repo.findActiveByCustomerId(customerId) : null;

    if (!cart && sessionId) {
      cart = await this.repo.findActiveBySessionId(sessionId);
    }

    if (!cart) {
      cart = await this.repo.create(customerId, sessionId);
    }

    const cartWithItems = await this.repo.findByIdWithItems(cart.id);
    if (!cartWithItems) {
      throw new NotFoundError('Cart');
    }
    return cartWithItems;
  }

  async getCart(cartId: UUID): Promise<CartWithItems> {
    const cart = await this.repo.findByIdWithItems(cartId);
    if (!cart) {
      throw new NotFoundError('Cart', cartId);
    }
    return cart;
  }

  async addItem(cartId: UUID, variantId: UUID, quantity: number): Promise<CartWithItems> {
    // Validate variant exists and get its price
    const { rows: variants } = await this.pool.query(
      `SELECT pv.id, pv.price, pv.sku, ii.quantity AS stock_quantity, ii.reserved
       FROM product_variants pv
       LEFT JOIN inventory_items ii ON ii.variant_id = pv.id
       WHERE pv.id = $1`,
      [variantId],
    );

    if (variants.length === 0) {
      throw new NotFoundError('Product variant', variantId);
    }

    const variant = variants[0];
    const availableStock = (variant.stock_quantity ?? 0) - (variant.reserved ?? 0);

    if (availableStock < quantity) {
      throw new BadRequestError(`Insufficient stock. Available: ${availableStock}`);
    }

    await this.repo.addItem(cartId, variantId, quantity, variant.price);
    return this.getCart(cartId);
  }

  async updateItem(cartId: UUID, itemId: UUID, quantity: number): Promise<CartWithItems> {
    // Validate the item belongs to this cart
    const { rows } = await this.pool.query(
      `SELECT ci.*, ii.quantity AS stock_quantity, ii.reserved
       FROM cart_items ci
       LEFT JOIN inventory_items ii ON ii.variant_id = ci.variant_id
       WHERE ci.id = $1 AND ci.cart_id = $2`,
      [itemId, cartId],
    );

    if (rows.length === 0) {
      throw new NotFoundError('Cart item', itemId);
    }

    const item = rows[0];
    const availableStock = (item.stock_quantity ?? 0) - (item.reserved ?? 0);

    if (availableStock < quantity) {
      throw new BadRequestError(`Insufficient stock. Available: ${availableStock}`);
    }

    await this.repo.updateItemQuantity(itemId, quantity);
    return this.getCart(cartId);
  }

  async removeItem(cartId: UUID, itemId: UUID): Promise<CartWithItems> {
    // Validate the item belongs to this cart
    const { rows } = await this.pool.query(`SELECT id FROM cart_items WHERE id = $1 AND cart_id = $2`, [
      itemId,
      cartId,
    ]);

    if (rows.length === 0) {
      throw new NotFoundError('Cart item', itemId);
    }

    await this.repo.removeItem(itemId);
    return this.getCart(cartId);
  }

  async applyCoupon(cartId: UUID, code: string): Promise<CartWithItems> {
    // Validate the coupon exists and is active
    const { rows: coupons } = await this.pool.query(
      `SELECT c.id, c.code, c.max_uses, c.current_uses, p.is_active, p.starts_at, p.ends_at
       FROM coupons c
       JOIN promotions p ON p.id = c.promotion_id
       WHERE c.code = $1`,
      [code],
    );

    if (coupons.length === 0) {
      throw new ValidationError('Invalid coupon code');
    }

    const coupon = coupons[0];

    if (!coupon.is_active) {
      throw new ValidationError('This coupon is no longer active');
    }

    const now = new Date();
    if (coupon.starts_at && new Date(coupon.starts_at) > now) {
      throw new ValidationError('This coupon is not yet active');
    }
    if (coupon.ends_at && new Date(coupon.ends_at) < now) {
      throw new ValidationError('This coupon has expired');
    }

    if (coupon.max_uses && coupon.current_uses >= coupon.max_uses) {
      throw new ValidationError('This coupon has reached its maximum uses');
    }

    await this.repo.applyCoupon(cartId, code);
    return this.getCart(cartId);
  }

  async removeCoupon(cartId: UUID): Promise<CartWithItems> {
    await this.repo.removeCoupon(cartId);
    return this.getCart(cartId);
  }

  async mergeOnLogin(customerId: UUID, sessionId: string): Promise<CartWithItems | null> {
    const guestCart = await this.repo.findActiveBySessionId(sessionId);
    const customerCart = await this.repo.findActiveByCustomerId(customerId);

    if (!guestCart && !customerCart) {
      return null;
    }

    if (guestCart && !customerCart) {
      // Assign guest cart to customer
      await this.pool.query(`UPDATE carts SET customer_id = $1, updated_at = NOW() WHERE id = $2`, [
        customerId,
        guestCart.id,
      ]);
      return this.getCart(guestCart.id);
    }

    if (!guestCart && customerCart) {
      return this.getCart(customerCart.id);
    }

    // Both exist — merge guest into customer
    await this.repo.mergeGuestCart(guestCart!.id, customerCart!.id);
    return this.getCart(customerCart!.id);
  }
}
