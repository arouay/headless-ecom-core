import { injectable, inject } from 'tsyringe';
import { DI_TOKENS } from '../../container';
import type { CacheManager } from '../../shared/cache/cacheManager';
import type { EventBus } from '../../shared/events/eventBus';
import { EventTypes } from '../../shared/events/eventTypes';
import { CacheKeys } from '../../shared/cache/keys';
import { NotFoundError, BadRequestError } from '../../shared/errors/AppError';
import type { PaginationParams } from '../../shared/types/common';
import { PromotionRepository } from './promotion.repository';
import type { Promotion, CouponValidationResult } from './promotion.model';
import type {
  CreatePromotionInput,
  UpdatePromotionInput,
  CreateRuleInput,
  CreateCouponInput,
  UpdateCouponInput,
} from './promotion.validation';

@injectable()
export class PromotionService {
  constructor(
    @inject(PromotionRepository) private repo: PromotionRepository,
    @inject(DI_TOKENS.CacheManager) private cache: CacheManager,
    @inject(DI_TOKENS.EventBus) private eventBus: EventBus,
  ) {}

  // ========================
  // Promotions
  // ========================

  async listPromotions(
    filters: { is_active?: boolean; discount_type?: string; q?: string },
    pagination: PaginationParams,
  ) {
    return this.repo.findAll(filters, pagination);
  }

  async getPromotionById(id: string) {
    const promotion = await this.repo.findById(id);
    if (!promotion) throw new NotFoundError('Promotion', id);
    return promotion;
  }

  async createPromotion(data: CreatePromotionInput) {
    const promotion = await this.repo.create(data);
    await this.invalidateCache();
    this.eventBus.emit(EventTypes.PROMOTION_UPDATED, { promotionId: promotion.id });
    return promotion;
  }

  async updatePromotion(id: string, data: UpdatePromotionInput) {
    await this.getPromotionById(id);
    const updated = await this.repo.update(id, data);
    await this.invalidateCache();
    this.eventBus.emit(EventTypes.PROMOTION_UPDATED, { promotionId: id });
    return updated;
  }

  async deletePromotion(id: string) {
    await this.getPromotionById(id);
    await this.repo.delete(id);
    await this.invalidateCache();
    this.eventBus.emit(EventTypes.PROMOTION_UPDATED, { promotionId: id });
  }

  // ========================
  // Rules
  // ========================

  async getRules(promotionId: string) {
    await this.getPromotionById(promotionId);
    return this.repo.findRulesByPromotionId(promotionId);
  }

  async createRule(promotionId: string, data: CreateRuleInput) {
    await this.getPromotionById(promotionId);
    const rule = await this.repo.createRule(promotionId, data);
    this.eventBus.emit(EventTypes.PROMOTION_UPDATED, { promotionId });
    return rule;
  }

  async deleteRule(promotionId: string, ruleId: string) {
    await this.getPromotionById(promotionId);
    const deleted = await this.repo.deleteRule(ruleId);
    if (!deleted) throw new NotFoundError('PromotionRule', ruleId);
    this.eventBus.emit(EventTypes.PROMOTION_UPDATED, { promotionId });
  }

  // ========================
  // Coupons
  // ========================

  async listCoupons(pagination: PaginationParams) {
    return this.repo.findAllCoupons(pagination);
  }

  async createCoupon(data: CreateCouponInput) {
    // Verify promotion exists
    await this.getPromotionById(data.promotion_id);

    // Check code uniqueness
    const existing = await this.repo.findCouponByCode(data.code);
    if (existing) throw new BadRequestError(`Coupon code '${data.code}' already exists`);

    return this.repo.createCoupon(data);
  }

  async updateCoupon(id: string, data: UpdateCouponInput) {
    const coupon = await this.repo.findCouponById(id);
    if (!coupon) throw new NotFoundError('Coupon', id);

    if (data.promotion_id) {
      await this.getPromotionById(data.promotion_id);
    }

    if (data.code) {
      const existing = await this.repo.findCouponByCode(data.code);
      if (existing && existing.id !== id) {
        throw new BadRequestError(`Coupon code '${data.code}' already exists`);
      }
    }

    return this.repo.updateCoupon(id, data);
  }

  async deleteCoupon(id: string) {
    const coupon = await this.repo.findCouponById(id);
    if (!coupon) throw new NotFoundError('Coupon', id);
    await this.repo.deleteCoupon(id);
  }

  // ========================
  // Validate Coupon
  // ========================

  async validateCoupon(
    code: string,
    customerId: string | undefined,
    cartSubtotal: number,
  ): Promise<CouponValidationResult> {
    // 1. Find coupon
    const coupon = await this.repo.findCouponByCode(code);
    if (!coupon) throw new BadRequestError('Invalid coupon code');
    if (!coupon.is_active) throw new BadRequestError('Coupon is not active');
    if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
      throw new BadRequestError('Coupon has expired');
    }

    // 2. Check max uses
    if (coupon.max_uses && coupon.current_uses >= coupon.max_uses) {
      throw new BadRequestError('Coupon usage limit has been reached');
    }

    // 3. Check per-customer usage
    if (customerId && coupon.max_uses_per_customer) {
      const customerUsageCount = await this.repo.countUsageByCustomer(customerId, coupon.id);
      if (customerUsageCount >= coupon.max_uses_per_customer) {
        throw new BadRequestError('You have already used this coupon the maximum number of times');
      }
    }

    // 4. Find and validate promotion
    const promotion = await this.repo.findById(coupon.promotion_id);
    if (!promotion) throw new BadRequestError('Promotion associated with this coupon no longer exists');
    if (!promotion.is_active) throw new BadRequestError('Promotion is not currently active');

    const now = new Date();
    if (new Date(promotion.starts_at) > now) {
      throw new BadRequestError('Promotion has not started yet');
    }
    if (promotion.ends_at && new Date(promotion.ends_at) < now) {
      throw new BadRequestError('Promotion has expired');
    }

    // 5. Check min purchase
    if (promotion.min_purchase_amount && cartSubtotal < promotion.min_purchase_amount) {
      throw new BadRequestError(`Minimum purchase amount of ${promotion.min_purchase_amount} is required`);
    }

    // 6. Calculate discount
    const { discountAmount, freeShipping } = this.calculateDiscount(promotion, cartSubtotal);

    return {
      valid: true,
      promotion,
      coupon,
      discount_amount: discountAmount,
      free_shipping: freeShipping,
    };
  }

  // ========================
  // Calculate Discount
  // ========================

  calculateDiscount(
    promotion: Promotion,
    subtotal: number,
    _items?: { product_id: string; quantity: number; price: number }[],
  ): { discountAmount: number; freeShipping: boolean } {
    let discountAmount = 0;
    let freeShipping = false;

    switch (promotion.discount_type) {
      case 'percentage_off': {
        discountAmount = (subtotal * promotion.discount_value) / 100;
        if (promotion.max_discount_amount && discountAmount > promotion.max_discount_amount) {
          discountAmount = promotion.max_discount_amount;
        }
        break;
      }
      case 'fixed_amount_off': {
        discountAmount = Math.min(promotion.discount_value, subtotal);
        break;
      }
      case 'free_shipping': {
        freeShipping = true;
        break;
      }
      case 'buy_x_get_y': {
        // For buy_x_get_y, the discount_value represents the discount percentage on the Y item
        // Simplified: apply discount_value as percentage of subtotal
        discountAmount = (subtotal * promotion.discount_value) / 100;
        if (promotion.max_discount_amount && discountAmount > promotion.max_discount_amount) {
          discountAmount = promotion.max_discount_amount;
        }
        break;
      }
    }

    return {
      discountAmount: Math.round(discountAmount * 100) / 100,
      freeShipping,
    };
  }

  // ========================
  // Active Promotions (storefront)
  // ========================

  async getActivePromotions(): Promise<Promotion[]> {
    return this.cache.getOrSet<Promotion[]>(CacheKeys.activePromotions(), 300, () => this.repo.findActive());
  }

  // ========================
  // Cache helpers
  // ========================

  private async invalidateCache(): Promise<void> {
    await this.cache.del(CacheKeys.activePromotions());
  }
}
