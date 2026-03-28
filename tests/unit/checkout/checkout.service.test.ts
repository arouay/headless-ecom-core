import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CheckoutService } from '../../../src/modules/checkout/checkout.service';
import {
  createMockPoolWithClient,
  createMockEventBus,
  mockQuerySequence,
  mockClientQuerySequence,
} from '../../helpers/mocks';
import { NotFoundError, BadRequestError } from '../../../src/shared/errors/AppError';
import { EventTypes } from '../../../src/shared/events/eventTypes';
import { Pool, PoolClient } from 'pg';
import { EventBus } from '../../../src/shared/events/eventBus';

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

describe('CheckoutService', () => {
  let service: CheckoutService;
  let pool: Pool;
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
    const mocks = createMockPoolWithClient();
    pool = mocks.pool;
    client = mocks.client;
    eventBus = createMockEventBus();
    service = new CheckoutService(pool, eventBus);
  });

  describe('checkout', () => {
    it('should create order from cart (happy path)', async () => {
      mockClientQuerySequence(
        client,
        // BEGIN
        { rows: [] },
        // Get cart
        { rows: [{ id: 'cart-1', customer_id: 'cust-1', status: 'active', coupon_code: null }] },
        // Get cart items
        {
          rows: [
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
          ],
        },
        // Shipping address
        { rows: [{ id: 'addr-1', customer_id: 'cust-1', line1: '123 Main St', city: 'NYC' }] },
        // Billing address
        { rows: [{ id: 'addr-2', customer_id: 'cust-1', line1: '456 Elm St', city: 'NYC' }] },
        // Lock inventory
        { rows: [{ variant_id: 'var-1', quantity: 10, reserved: 0 }] },
        // Get shipping rate
        { rows: [{ id: 'rate-1', name: 'Standard', price: '5.00' }] },
        // Insert order
        { rows: [{ id: 'order-1', order_number: 'ORD-20260326-ABC123', grand_total: '55.00' }] },
        // Insert order item
        { rows: [] },
        // Reserve inventory
        { rows: [] },
        // Insert payment
        { rows: [] },
        // Mark cart converted
        { rows: [] },
        // COMMIT
        { rows: [] }
      );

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
      mockClientQuerySequence(
        client,
        // BEGIN
        { rows: [] },
        // Get cart
        { rows: [{ id: 'cart-1', customer_id: 'cust-1', status: 'active', coupon_code: null }] },
        // Get cart items - empty
        { rows: [] },
        // ROLLBACK (in catch)
        { rows: [] }
      );

      await expect(service.checkout(checkoutParams)).rejects.toThrow(BadRequestError);
      expect(client.release).toHaveBeenCalled();
    });

    it('should throw BadRequestError for insufficient stock', async () => {
      mockClientQuerySequence(
        client,
        // BEGIN
        { rows: [] },
        // Get cart
        { rows: [{ id: 'cart-1', customer_id: 'cust-1', status: 'active', coupon_code: null }] },
        // Get cart items
        {
          rows: [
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
          ],
        },
        // Shipping address
        { rows: [{ id: 'addr-1', customer_id: 'cust-1', line1: '123 Main St' }] },
        // Billing address
        { rows: [{ id: 'addr-2', customer_id: 'cust-1', line1: '456 Elm St' }] },
        // Lock inventory - only 2 available
        { rows: [{ variant_id: 'var-1', quantity: 3, reserved: 1 }] },
        // ROLLBACK (in catch)
        { rows: [] }
      );

      await expect(service.checkout(checkoutParams)).rejects.toThrow(BadRequestError);
      expect(client.release).toHaveBeenCalled();
    });

    it('should throw NotFoundError for missing active cart', async () => {
      mockClientQuerySequence(
        client,
        // BEGIN
        { rows: [] },
        // Get cart - not found
        { rows: [] },
        // ROLLBACK (in catch)
        { rows: [] }
      );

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

      mockQuerySequence(pool,
        { rows: [{ id: 'zone-1' }] },
        { rows: rates }
      );

      const result = await service.calculateShippingRates('US', 500);

      expect(result).toEqual(rates);
      expect(result).toHaveLength(2);
    });

    it('should return empty array for unknown country', async () => {
      mockQuerySequence(pool, { rows: [] });

      const result = await service.calculateShippingRates('XX', 500);

      expect(result).toEqual([]);
    });
  });
});
