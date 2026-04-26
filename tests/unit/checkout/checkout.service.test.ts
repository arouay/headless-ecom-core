import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CheckoutService } from '../../../src/modules/checkout/checkout.service';
import { CheckoutRepository } from '../../../src/modules/checkout/checkout.repository';
import { TaxRateRepository } from '../../../src/modules/markets/tax-rate.repository';
import { createMockEventBus } from '../../helpers/mocks';
import { NotFoundError, BadRequestError } from '../../../src/shared/errors/AppError';
import { EventTypes } from '../../../src/shared/events/eventTypes';
import { EventBus } from '../../../src/shared/events/eventBus';
import type { PoolClient } from 'pg';

// Mock crypto utilities
vi.mock('../../../src/shared/utils/crypto', () => ({
  generateOrderNumber: vi.fn().mockReturnValue('ORD-20260326-ABC123'),
}));

// Mock logger
vi.mock('../../../src/config/logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
  },
}));

function createMockClient(): PoolClient {
  return {
    query: vi.fn(),
    release: vi.fn(),
  } as unknown as PoolClient;
}

function createMockRepo(client: PoolClient): CheckoutRepository {
  return {
    getClient: vi.fn().mockResolvedValue(client),
    findShippingZoneIds: vi.fn(),
    findShippingRatesByZones: vi.fn(),
    beginTransaction: vi.fn().mockResolvedValue(undefined),
    commitTransaction: vi.fn().mockResolvedValue(undefined),
    rollbackTransaction: vi.fn().mockResolvedValue(undefined),
    findActiveCartById: vi.fn(),
    findCartItems: vi.fn(),
    findAddressByIdAndCustomer: vi.fn(),
    lockInventoryByVariantIds: vi.fn(),
    findActiveCouponWithPromotion: vi.fn(),
    findActiveShippingRateById: vi.fn(),
    insertOrder: vi.fn(),
    insertOrderItem: vi.fn().mockResolvedValue(undefined),
    reserveInventory: vi.fn().mockResolvedValue(undefined),
    insertPaymentRecord: vi.fn().mockResolvedValue(undefined),
    insertCouponUsage: vi.fn().mockResolvedValue(undefined),
    incrementCouponUses: vi.fn().mockResolvedValue(undefined),
    markCartConverted: vi.fn().mockResolvedValue(undefined),
  } as unknown as CheckoutRepository;
}

function createMockTaxRateRepo(): TaxRateRepository {
  return {
    findByMarketId: vi.fn().mockResolvedValue([]),
    findById: vi.fn().mockResolvedValue(null),
    findDefaultByMarketId: vi.fn().mockResolvedValue(null),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  } as unknown as TaxRateRepository;
}

describe('CheckoutService', () => {
  let service: CheckoutService;
  let repo: ReturnType<typeof createMockRepo>;
  let taxRateRepo: ReturnType<typeof createMockTaxRateRepo>;
  let client: PoolClient;
  let eventBus: EventBus;

  const checkoutParams = {
    cartId: 'cart-1',
    customerId: 'cust-1',
    customerEmail: 'john@example.com',
    customerPhone: '+1234567890',
    shippingAddressId: 'addr-1',
    billingAddressId: 'addr-2',
    shippingRateId: 'rate-1',
    paymentProvider: 'stripe',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    client = createMockClient();
    repo = createMockRepo(client);
    taxRateRepo = createMockTaxRateRepo();
    eventBus = createMockEventBus();
    service = new CheckoutService(repo as any, taxRateRepo as any, eventBus);
  });

  describe('checkout', () => {
    it('should create order from cart (happy path)', async () => {
      (repo.findActiveCartById as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: 'cart-1',
        customer_id: 'cust-1',
        status: 'active',
        coupon_code: null,
      });
      (repo.findCartItems as ReturnType<typeof vi.fn>).mockResolvedValue([
        {
          id: 'ci-1',
          variant_id: 'var-1',
          quantity: 2,
          unit_price: '25.00',
          variant_sku: 'TST-001',
          variant_name: 'Default',
          product_id: 'prod-1',
          product_name: 'Test Product',
          product_slug: 'test-product',
        },
      ]);
      (repo.findAddressByIdAndCustomer as ReturnType<typeof vi.fn>)
        .mockResolvedValueOnce({ id: 'addr-1', customer_id: 'cust-1', line1: '123 Main St', city: 'NYC' })
        .mockResolvedValueOnce({ id: 'addr-2', customer_id: 'cust-1', line1: '456 Elm St', city: 'NYC' });
      (repo.lockInventoryByVariantIds as ReturnType<typeof vi.fn>).mockResolvedValue([
        { variant_id: 'var-1', quantity: 10, reserved: 0 },
      ]);
      (repo.findActiveShippingRateById as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: 'rate-1',
        name: 'Standard',
        price: '5.00',
      });
      (repo.insertOrder as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: 'order-1',
        order_number: 'ORD-20260326-ABC123',
        grand_total: '55.00',
      });

      const result = await service.checkout(checkoutParams);

      expect(result).toEqual({
        orderId: 'order-1',
        orderNumber: 'ORD-20260326-ABC123',
        grandTotal: 55,
      });
      expect(eventBus.emit).toHaveBeenCalledWith(EventTypes.ORDER_PLACED, {
        orderId: 'order-1',
        orderNumber: 'ORD-20260326-ABC123',
        customerId: 'cust-1',
        grandTotal: 55,
      });
      expect(client.release).toHaveBeenCalled();
    });

    it('should throw BadRequestError for empty cart', async () => {
      (repo.findActiveCartById as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: 'cart-1',
        customer_id: 'cust-1',
        status: 'active',
        coupon_code: null,
      });
      (repo.findCartItems as ReturnType<typeof vi.fn>).mockResolvedValue([]);

      await expect(service.checkout(checkoutParams)).rejects.toThrow(BadRequestError);
      expect(client.release).toHaveBeenCalled();
    });

    it('should throw BadRequestError for insufficient stock', async () => {
      (repo.findActiveCartById as ReturnType<typeof vi.fn>).mockResolvedValue({
        id: 'cart-1',
        customer_id: 'cust-1',
        status: 'active',
        coupon_code: null,
      });
      (repo.findCartItems as ReturnType<typeof vi.fn>).mockResolvedValue([
        {
          id: 'ci-1',
          variant_id: 'var-1',
          quantity: 5,
          unit_price: '25.00',
          variant_sku: 'TST-001',
          variant_name: 'Default',
          product_id: 'prod-1',
          product_name: 'Test Product',
          product_slug: 'test-product',
        },
      ]);
      (repo.findAddressByIdAndCustomer as ReturnType<typeof vi.fn>)
        .mockResolvedValueOnce({ id: 'addr-1', customer_id: 'cust-1', line1: '123 Main St' })
        .mockResolvedValueOnce({ id: 'addr-2', customer_id: 'cust-1', line1: '456 Elm St' });
      (repo.lockInventoryByVariantIds as ReturnType<typeof vi.fn>).mockResolvedValue([
        { variant_id: 'var-1', quantity: 3, reserved: 1 },
      ]);

      await expect(service.checkout(checkoutParams)).rejects.toThrow(BadRequestError);
      expect(client.release).toHaveBeenCalled();
    });

    it('should throw NotFoundError for missing active cart', async () => {
      (repo.findActiveCartById as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      await expect(service.checkout(checkoutParams)).rejects.toThrow(NotFoundError);
      expect(client.release).toHaveBeenCalled();
    });
  });

  describe('calculateShippingRates', () => {
    it('should return rates for valid country', async () => {
      const rates = [
        { id: 'rate-1', zone_id: 'zone-1', name: 'Standard', price: 5.0, estimated_days_min: 3, estimated_days_max: 7 },
        { id: 'rate-2', zone_id: 'zone-1', name: 'Express', price: 15.0, estimated_days_min: 1, estimated_days_max: 2 },
      ];

      (repo.findShippingZoneIds as ReturnType<typeof vi.fn>).mockResolvedValue(['zone-1']);
      (repo.findShippingRatesByZones as ReturnType<typeof vi.fn>).mockResolvedValue(rates);

      const result = await service.calculateShippingRates('US', 500);

      expect(result).toEqual(rates);
      expect(result).toHaveLength(2);
    });

    it('should return empty array for unknown country', async () => {
      (repo.findShippingZoneIds as ReturnType<typeof vi.fn>).mockResolvedValue([]);

      const result = await service.calculateShippingRates('XX', 500);

      expect(result).toEqual([]);
    });
  });
});
