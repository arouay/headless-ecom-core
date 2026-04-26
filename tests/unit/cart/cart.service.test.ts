import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CartService } from '../../../src/modules/cart/cart.service';
import { CartRepository } from '../../../src/modules/cart/cart.repository';
import { createMockEventBus } from '../../helpers/mocks';
import { NotFoundError, BadRequestError, ValidationError } from '../../../src/shared/errors/AppError';
import { EventBus } from '../../../src/shared/events/eventBus';

function createMockRepo(): CartRepository {
  return {
    findActiveByCustomerId: vi.fn(),
    findActiveBySessionId: vi.fn(),
    create: vi.fn(),
    findByIdWithItems: vi.fn(),
    addItem: vi.fn(),
    updateItemQuantity: vi.fn(),
    removeItem: vi.fn(),
    applyCoupon: vi.fn(),
    removeCoupon: vi.fn(),
    updateStatus: vi.fn(),
    mergeGuestCart: vi.fn(),
    deleteExpiredCarts: vi.fn(),
    findVariantWithInventory: vi.fn(),
    findCartItemWithInventory: vi.fn(),
    findCartItemById: vi.fn(),
    findCouponWithPromotion: vi.fn(),
    assignCartToCustomer: vi.fn(),
  } as unknown as CartRepository;
}

describe('CartService', () => {
  let service: CartService;
  let repo: ReturnType<typeof createMockRepo>;
  let eventBus: EventBus;

  const sampleCart = {
    id: 'cart-1',
    customer_id: 'cust-1',
    session_id: null,
    status: 'active',
    coupon_code: null,
  };

  const sampleCartWithItems = {
    ...sampleCart,
    items: [
      {
        id: 'ci-1',
        cart_id: 'cart-1',
        variant_id: 'var-1',
        quantity: 2,
        unit_price: 29.99,
        product_name: 'Test Product',
        product_slug: 'test-product',
        variant_sku: 'TST-001',
        variant_name: 'Default',
      },
    ],
    subtotal: 59.98,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    repo = createMockRepo();
    eventBus = createMockEventBus();
    service = new CartService(repo as any, eventBus);
  });

  describe('getOrCreateCart', () => {
    it('should return existing cart for customer', async () => {
      (repo.findActiveByCustomerId as ReturnType<typeof vi.fn>).mockResolvedValue(sampleCart);
      (repo.findByIdWithItems as ReturnType<typeof vi.fn>).mockResolvedValue(sampleCartWithItems);

      const result = await service.getOrCreateCart('cust-1');

      expect(result).toEqual(sampleCartWithItems);
      expect(repo.findActiveByCustomerId).toHaveBeenCalledWith('cust-1');
      expect(repo.create).not.toHaveBeenCalled();
    });

    it('should create new cart when none exists', async () => {
      (repo.findActiveByCustomerId as ReturnType<typeof vi.fn>).mockResolvedValue(null);
      (repo.findActiveBySessionId as ReturnType<typeof vi.fn>).mockResolvedValue(null);
      (repo.create as ReturnType<typeof vi.fn>).mockResolvedValue(sampleCart);
      (repo.findByIdWithItems as ReturnType<typeof vi.fn>).mockResolvedValue(sampleCartWithItems);

      const result = await service.getOrCreateCart('cust-1', 'sess-1');

      expect(result).toEqual(sampleCartWithItems);
      expect(repo.create).toHaveBeenCalledWith('cust-1', 'sess-1');
    });

    it('should find guest cart by session when no customer cart', async () => {
      const guestCart = { ...sampleCart, customer_id: null, session_id: 'sess-1' };
      (repo.findActiveBySessionId as ReturnType<typeof vi.fn>).mockResolvedValue(guestCart);
      (repo.findByIdWithItems as ReturnType<typeof vi.fn>).mockResolvedValue({
        ...sampleCartWithItems,
        customer_id: null,
        session_id: 'sess-1',
      });

      const result = await service.getOrCreateCart(undefined, 'sess-1');

      expect(result).toBeDefined();
      expect(repo.findActiveBySessionId).toHaveBeenCalledWith('sess-1');
    });
  });

  describe('addItem', () => {
    it('should validate variant exists and add to cart', async () => {
      (repo.findVariantWithInventory as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: 'var-1',
        price: 29.99,
        sku: 'TST-001',
        stock_quantity: 10,
        reserved: 0,
      });
      (repo.addItem as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: 'ci-1',
        cart_id: 'cart-1',
        variant_id: 'var-1',
        quantity: 2,
        unit_price: 29.99,
      });
      (repo.findByIdWithItems as ReturnType<typeof vi.fn>).mockResolvedValue(sampleCartWithItems);

      const result = await service.addItem('cart-1', 'var-1', 2);

      expect(result).toEqual(sampleCartWithItems);
      expect(repo.addItem).toHaveBeenCalledWith('cart-1', 'var-1', 2, 29.99);
    });

    it('should throw NotFoundError for invalid variant', async () => {
      (repo.findVariantWithInventory as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      await expect(service.addItem('cart-1', 'nonexistent', 1)).rejects.toThrow(NotFoundError);
    });

    it('should throw BadRequestError for insufficient stock', async () => {
      (repo.findVariantWithInventory as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: 'var-1',
        price: 29.99,
        sku: 'TST-001',
        stock_quantity: 2,
        reserved: 1,
      });

      await expect(service.addItem('cart-1', 'var-1', 5)).rejects.toThrow(BadRequestError);
    });
  });

  describe('updateItem', () => {
    it('should update quantity', async () => {
      (repo.findCartItemWithInventory as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: 'ci-1',
        cart_id: 'cart-1',
        variant_id: 'var-1',
        quantity: 2,
        unit_price: 29.99,
        stock_quantity: 10,
        reserved: 0,
      });
      (repo.updateItemQuantity as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: 'ci-1',
        cart_id: 'cart-1',
        variant_id: 'var-1',
        quantity: 5,
        unit_price: 29.99,
      });
      (repo.findByIdWithItems as ReturnType<typeof vi.fn>).mockResolvedValue(sampleCartWithItems);

      const result = await service.updateItem('cart-1', 'ci-1', 5);

      expect(result).toEqual(sampleCartWithItems);
      expect(repo.updateItemQuantity).toHaveBeenCalledWith('ci-1', 5);
    });

    it('should throw NotFoundError when item not in cart', async () => {
      (repo.findCartItemWithInventory as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      await expect(service.updateItem('cart-1', 'nonexistent', 3)).rejects.toThrow(NotFoundError);
    });
  });

  describe('removeItem', () => {
    it('should remove item from cart', async () => {
      (repo.findCartItemById as ReturnType<typeof vi.fn>).mockResolvedValue({ id: 'ci-1' });
      (repo.removeItem as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);
      (repo.findByIdWithItems as ReturnType<typeof vi.fn>).mockResolvedValue({
        ...sampleCartWithItems,
        items: [],
        subtotal: 0,
      });

      const result = await service.removeItem('cart-1', 'ci-1');

      expect(result.items).toHaveLength(0);
      expect(repo.removeItem).toHaveBeenCalledWith('ci-1');
    });

    it('should throw NotFoundError when item not found in cart', async () => {
      (repo.findCartItemById as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      await expect(service.removeItem('cart-1', 'nonexistent')).rejects.toThrow(NotFoundError);
    });
  });

  describe('applyCoupon', () => {
    it('should apply valid coupon', async () => {
      const now = new Date();
      const future = new Date(now.getTime() + 86400000);
      const past = new Date(now.getTime() - 86400000);

      (repo.findCouponWithPromotion as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: 'coup-1',
        code: 'SAVE10',
        max_uses: 100,
        current_uses: 5,
        is_active: true,
        starts_at: past.toISOString(),
        ends_at: future.toISOString(),
      });
      (repo.applyCoupon as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);
      (repo.findByIdWithItems as ReturnType<typeof vi.fn>).mockResolvedValue({
        ...sampleCartWithItems,
        coupon_code: 'SAVE10',
      });

      const result = await service.applyCoupon('cart-1', 'SAVE10');

      expect(result.coupon_code).toBe('SAVE10');
      expect(repo.applyCoupon).toHaveBeenCalledWith('cart-1', 'SAVE10');
    });

    it('should throw ValidationError for invalid coupon code', async () => {
      (repo.findCouponWithPromotion as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      await expect(service.applyCoupon('cart-1', 'INVALID')).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError for inactive coupon', async () => {
      (repo.findCouponWithPromotion as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: 'coup-1',
        code: 'EXPIRED',
        max_uses: null,
        current_uses: 0,
        is_active: false,
        starts_at: null,
        ends_at: null,
      });

      await expect(service.applyCoupon('cart-1', 'EXPIRED')).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError for max uses exceeded', async () => {
      (repo.findCouponWithPromotion as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: 'coup-1',
        code: 'MAXED',
        max_uses: 10,
        current_uses: 10,
        is_active: true,
        starts_at: null,
        ends_at: null,
      });

      await expect(service.applyCoupon('cart-1', 'MAXED')).rejects.toThrow(ValidationError);
    });
  });

  describe('mergeOnLogin', () => {
    it('should merge guest cart into customer cart', async () => {
      const guestCart = { id: 'cart-guest', customer_id: null, session_id: 'sess-1', status: 'active' };
      const customerCart = { id: 'cart-cust', customer_id: 'cust-1', session_id: null, status: 'active' };

      (repo.findActiveBySessionId as ReturnType<typeof vi.fn>).mockResolvedValue(guestCart);
      (repo.findActiveByCustomerId as ReturnType<typeof vi.fn>).mockResolvedValue(customerCart);
      (repo.mergeGuestCart as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);
      (repo.findByIdWithItems as ReturnType<typeof vi.fn>).mockResolvedValue({
        ...sampleCartWithItems,
        id: 'cart-cust',
      });

      const result = await service.mergeOnLogin('cust-1', 'sess-1');

      expect(result).toBeDefined();
      expect(repo.mergeGuestCart).toHaveBeenCalledWith('cart-guest', 'cart-cust');
    });

    it('should return null when no carts exist', async () => {
      (repo.findActiveBySessionId as ReturnType<typeof vi.fn>).mockResolvedValue(null);
      (repo.findActiveByCustomerId as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      const result = await service.mergeOnLogin('cust-1', 'sess-1');

      expect(result).toBeNull();
    });

    it('should assign guest cart to customer when no customer cart exists', async () => {
      const guestCart = { id: 'cart-guest', customer_id: null, session_id: 'sess-1', status: 'active' };
      (repo.findActiveBySessionId as ReturnType<typeof vi.fn>).mockResolvedValue(guestCart);
      (repo.findActiveByCustomerId as ReturnType<typeof vi.fn>).mockResolvedValue(null);
      (repo.assignCartToCustomer as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);
      (repo.findByIdWithItems as ReturnType<typeof vi.fn>).mockResolvedValue({
        ...sampleCartWithItems,
        id: 'cart-guest',
        customer_id: 'cust-1',
      });

      const result = await service.mergeOnLogin('cust-1', 'sess-1');

      expect(result).toBeDefined();
      expect(repo.assignCartToCustomer).toHaveBeenCalledWith('cart-guest', 'cust-1');
    });

    it('should return customer cart when no guest cart exists', async () => {
      const customerCart = { id: 'cart-cust', customer_id: 'cust-1', session_id: null, status: 'active' };
      (repo.findActiveBySessionId as ReturnType<typeof vi.fn>).mockResolvedValue(null);
      (repo.findActiveByCustomerId as ReturnType<typeof vi.fn>).mockResolvedValue(customerCart);
      (repo.findByIdWithItems as ReturnType<typeof vi.fn>).mockResolvedValue({
        ...sampleCartWithItems,
        id: 'cart-cust',
      });

      const result = await service.mergeOnLogin('cust-1', 'sess-1');

      expect(result).toBeDefined();
      expect(result!.id).toBe('cart-cust');
    });
  });
});
