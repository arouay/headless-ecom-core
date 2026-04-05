import { injectable, inject } from 'tsyringe';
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
    const variant = await this.repo.findVariantWithInventory(variantId);

    if (!variant) {
      throw new NotFoundError('Product variant', variantId);
    }

    const availableStock = (variant.stock_quantity ?? 0) - (variant.reserved ?? 0);

    if (availableStock < quantity) {
      throw new BadRequestError(`Insufficient stock. Available: ${availableStock}`);
    }

    await this.repo.addItem(cartId, variantId, quantity, variant.price);
    return this.getCart(cartId);
  }

  async updateItem(cartId: UUID, itemId: UUID, quantity: number): Promise<CartWithItems> {
    const item = await this.repo.findCartItemWithInventory(itemId, cartId);

    if (!item) {
      throw new NotFoundError('Cart item', itemId);
    }

    const availableStock = (item.stock_quantity ?? 0) - (item.reserved ?? 0);

    if (availableStock < quantity) {
      throw new BadRequestError(`Insufficient stock. Available: ${availableStock}`);
    }

    await this.repo.updateItemQuantity(itemId, quantity);
    return this.getCart(cartId);
  }

  async removeItem(cartId: UUID, itemId: UUID): Promise<CartWithItems> {
    const item = await this.repo.findCartItemById(itemId, cartId);

    if (!item) {
      throw new NotFoundError('Cart item', itemId);
    }

    await this.repo.removeItem(itemId);
    return this.getCart(cartId);
  }

  async applyCoupon(cartId: UUID, code: string): Promise<CartWithItems> {
    const coupon = await this.repo.findCouponWithPromotion(code);

    if (!coupon) {
      throw new ValidationError('Invalid coupon code');
    }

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
      await this.repo.assignCartToCustomer(guestCart.id, customerId);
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
