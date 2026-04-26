import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PromotionService } from '../../../src/modules/promotions/promotion.service';
import { PromotionRepository } from '../../../src/modules/promotions/promotion.repository';
import { createMockCacheManager, createMockEventBus } from '../../helpers/mocks';
import { BadRequestError } from '../../../src/shared/errors/AppError';
import { CacheManager } from '../../../src/shared/cache/cacheManager';
import { EventBus } from '../../../src/shared/events/eventBus';
import { Promotion } from '../../../src/modules/promotions/promotion.model';

function createMockRepo(): PromotionRepository {
  return {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    findRulesByPromotionId: vi.fn(),
    createRule: vi.fn(),
    deleteRule: vi.fn(),
    findAllCoupons: vi.fn(),
    findCouponById: vi.fn(),
    findCouponByCode: vi.fn(),
    createCoupon: vi.fn(),
    updateCoupon: vi.fn(),
    deleteCoupon: vi.fn(),
    countUsageByCustomer: vi.fn(),
    findActive: vi.fn(),
  } as unknown as PromotionRepository;
}

describe('PromotionService', () => {
  let service: PromotionService;
  let repo: ReturnType<typeof createMockRepo>;
  let cache: CacheManager;
  let eventBus: EventBus;

  const now = new Date();
  const pastDate = new Date(now.getTime() - 86400000);
  const futureDate = new Date(now.getTime() + 86400000);

  const samplePromotion: Promotion = {
    id: 'promo-1',
    name: '10% Off Everything',
    description: 'Save 10%',
    discount_type: 'percentage_off',
    target: 'order',
    discount_value: 10,
    is_active: true,
    starts_at: pastDate,
    ends_at: futureDate,
    min_purchase_amount: undefined,
    max_discount_amount: 50,
    usage_limit: undefined,
    usage_count: 0,
    created_at: now,
    updated_at: now,
  };

  const sampleCoupon = {
    id: 'coup-1',
    code: 'SAVE10',
    promotion_id: 'promo-1',
    max_uses: 100,
    max_uses_per_customer: 1,
    current_uses: 5,
    is_active: true,
    expires_at: futureDate,
    created_at: now,
    updated_at: now,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    repo = createMockRepo();
    cache = createMockCacheManager();
    eventBus = createMockEventBus();
    service = new PromotionService(repo as any, cache, eventBus);
  });

  describe('validateCoupon', () => {
    it('should return discount for valid coupon', async () => {
      (repo.findCouponByCode as ReturnType<typeof vi.fn>).mockResolvedValue(sampleCoupon);
      (repo.countUsageByCustomer as ReturnType<typeof vi.fn>).mockResolvedValue(0);
      (repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(samplePromotion);

      const result = await service.validateCoupon('SAVE10', 'cust-1', 200);

      expect(result.valid).toBe(true);
      expect(result.discount_amount).toBe(20); // 10% of 200
      expect(result.free_shipping).toBe(false);
      expect(result.promotion).toEqual(samplePromotion);
      expect(result.coupon).toEqual(sampleCoupon);
    });

    it('should throw for invalid coupon code', async () => {
      (repo.findCouponByCode as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      await expect(
        service.validateCoupon('INVALID', 'cust-1', 100)
      ).rejects.toThrow(BadRequestError);
    });

    it('should throw for inactive coupon', async () => {
      const inactiveCoupon = { ...sampleCoupon, is_active: false };
      (repo.findCouponByCode as ReturnType<typeof vi.fn>).mockResolvedValue(inactiveCoupon);

      await expect(
        service.validateCoupon('SAVE10', 'cust-1', 100)
      ).rejects.toThrow(BadRequestError);
    });

    it('should throw for expired promotion', async () => {
      const expiredPromotion = { ...samplePromotion, ends_at: pastDate };
      (repo.findCouponByCode as ReturnType<typeof vi.fn>).mockResolvedValue(sampleCoupon);
      (repo.countUsageByCustomer as ReturnType<typeof vi.fn>).mockResolvedValue(0);
      (repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(expiredPromotion);

      await expect(
        service.validateCoupon('SAVE10', 'cust-1', 100)
      ).rejects.toThrow(BadRequestError);
    });

    it('should throw for max uses exceeded', async () => {
      const maxedCoupon = { ...sampleCoupon, current_uses: 100 };
      (repo.findCouponByCode as ReturnType<typeof vi.fn>).mockResolvedValue(maxedCoupon);

      await expect(
        service.validateCoupon('SAVE10', 'cust-1', 100)
      ).rejects.toThrow(BadRequestError);
    });

    it('should throw for expired coupon', async () => {
      const expiredCoupon = { ...sampleCoupon, expires_at: pastDate };
      (repo.findCouponByCode as ReturnType<typeof vi.fn>).mockResolvedValue(expiredCoupon);

      await expect(
        service.validateCoupon('SAVE10', 'cust-1', 100)
      ).rejects.toThrow(BadRequestError);
    });

    it('should throw when per-customer usage limit exceeded', async () => {
      (repo.findCouponByCode as ReturnType<typeof vi.fn>).mockResolvedValue(sampleCoupon);
      (repo.countUsageByCustomer as ReturnType<typeof vi.fn>).mockResolvedValue(1); // max_uses_per_customer is 1

      await expect(
        service.validateCoupon('SAVE10', 'cust-1', 100)
      ).rejects.toThrow(BadRequestError);
    });

    it('should throw for inactive promotion', async () => {
      const inactivePromo = { ...samplePromotion, is_active: false };
      (repo.findCouponByCode as ReturnType<typeof vi.fn>).mockResolvedValue(sampleCoupon);
      (repo.countUsageByCustomer as ReturnType<typeof vi.fn>).mockResolvedValue(0);
      (repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(inactivePromo);

      await expect(
        service.validateCoupon('SAVE10', 'cust-1', 100)
      ).rejects.toThrow(BadRequestError);
    });
  });

  describe('calculateDiscount', () => {
    it('should calculate percentage_off correctly', () => {
      const promo: Promotion = {
        ...samplePromotion,
        discount_type: 'percentage_off',
        discount_value: 15,
        max_discount_amount: undefined,
      };

      const result = service.calculateDiscount(promo, 200);

      expect(result.discountAmount).toBe(30); // 15% of 200
      expect(result.freeShipping).toBe(false);
    });

    it('should cap percentage discount at max_discount_amount', () => {
      const promo: Promotion = {
        ...samplePromotion,
        discount_type: 'percentage_off',
        discount_value: 50,
        max_discount_amount: 25,
      };

      const result = service.calculateDiscount(promo, 200);

      expect(result.discountAmount).toBe(25); // Capped at max
    });

    it('should calculate fixed_amount_off correctly', () => {
      const promo: Promotion = {
        ...samplePromotion,
        discount_type: 'fixed_amount_off',
        discount_value: 20,
      };

      const result = service.calculateDiscount(promo, 100);

      expect(result.discountAmount).toBe(20);
      expect(result.freeShipping).toBe(false);
    });

    it('should cap fixed_amount_off at subtotal', () => {
      const promo: Promotion = {
        ...samplePromotion,
        discount_type: 'fixed_amount_off',
        discount_value: 50,
      };

      const result = service.calculateDiscount(promo, 30);

      expect(result.discountAmount).toBe(30); // Capped at subtotal
    });

    it('should return free_shipping flag for free_shipping type', () => {
      const promo: Promotion = {
        ...samplePromotion,
        discount_type: 'free_shipping',
        discount_value: 0,
      };

      const result = service.calculateDiscount(promo, 100);

      expect(result.discountAmount).toBe(0);
      expect(result.freeShipping).toBe(true);
    });

    it('should handle buy_x_get_y type', () => {
      const promo: Promotion = {
        ...samplePromotion,
        discount_type: 'buy_x_get_y',
        discount_value: 25,
        max_discount_amount: undefined,
      };

      const result = service.calculateDiscount(promo, 200);

      expect(result.discountAmount).toBe(50); // 25% of 200
      expect(result.freeShipping).toBe(false);
    });

    it('should round discount to 2 decimal places', () => {
      const promo: Promotion = {
        ...samplePromotion,
        discount_type: 'percentage_off',
        discount_value: 33,
        max_discount_amount: undefined,
      };

      const result = service.calculateDiscount(promo, 100);

      expect(result.discountAmount).toBe(33); // 33% of 100 = 33.00
    });

    it('should round correctly for non-even amounts', () => {
      const promo: Promotion = {
        ...samplePromotion,
        discount_type: 'percentage_off',
        discount_value: 10,
        max_discount_amount: undefined,
      };

      const result = service.calculateDiscount(promo, 33.33);

      // 10% of 33.33 = 3.333 -> rounded to 3.33
      expect(result.discountAmount).toBe(3.33);
    });
  });
});
