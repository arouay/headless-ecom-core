import { describe, it, expect, vi, beforeEach } from 'vitest';
import { OrderService } from '../../../src/modules/orders/order.service';
import { OrderRepository } from '../../../src/modules/orders/order.repository';
import { OrderStatus } from '../../../src/modules/orders/order.model';
import {
  createMockPoolWithClient,
  createMockEventBus,
  mockClientQuerySequence,
} from '../../helpers/mocks';
import {
  NotFoundError,
  BadRequestError,
  ForbiddenError,
} from '../../../src/shared/errors/AppError';
import { EventTypes } from '../../../src/shared/events/eventTypes';
import { Pool, PoolClient } from 'pg';
import { EventBus } from '../../../src/shared/events/eventBus';

// Mock logger
vi.mock('../../../src/config/logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
  },
}));

function createMockRepo(): OrderRepository {
  return {
    findById: vi.fn(),
    findByOrderNumber: vi.fn(),
    findByCustomerId: vi.fn(),
    findAll: vi.fn(),
    updateStatus: vi.fn().mockResolvedValue(undefined),
    addStatusHistory: vi.fn().mockResolvedValue({
      id: 'hist-1',
      order_id: 'order-1',
      from_status: 'pending',
      to_status: 'confirmed',
      changed_by: null,
      note: null,
      created_at: new Date(),
    }),
    getStatusHistory: vi.fn(),
    countByStatus: vi.fn(),
  } as unknown as OrderRepository;
}

describe('OrderService', () => {
  let service: OrderService;
  let repo: ReturnType<typeof createMockRepo>;
  let pool: Pool;
  let client: PoolClient;
  let eventBus: EventBus;

  const sampleOrder = {
    id: 'order-1',
    customer_id: 'cust-1',
    order_number: 'ORD-20260326-ABC123',
    status: OrderStatus.PENDING,
    shipping_address: {},
    billing_address: {},
    subtotal: 50,
    discount_amount: 0,
    shipping_cost: 5,
    tax_amount: 0,
    grand_total: 55,
    coupon_code: null,
    shipping_method: 'Standard',
    customer_email: 'john@example.com',
    customer_phone: null,
    notes: null,
    items: [
      {
        id: 'oi-1',
        order_id: 'order-1',
        product_id: 'prod-1',
        variant_id: 'var-1',
        product_name: 'Test Product',
        variant_name: 'Default',
        sku: 'TST-001',
        quantity: 2,
        unit_price: 25,
        total_price: 50,
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    repo = createMockRepo();
    const mocks = createMockPoolWithClient();
    pool = mocks.pool;
    client = mocks.client;
    eventBus = createMockEventBus();
    service = new OrderService(repo as any, pool, eventBus);
  });

  describe('getById', () => {
    it('should return order when found', async () => {
      (repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(sampleOrder);

      const result = await service.getById('order-1');

      expect(result).toEqual(sampleOrder);
      expect(repo.findById).toHaveBeenCalledWith('order-1');
    });

    it('should throw NotFoundError when order does not exist', async () => {
      (repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      await expect(service.getById('nonexistent')).rejects.toThrow(NotFoundError);
    });

    it('should throw ForbiddenError when customer does not own order', async () => {
      (repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(sampleOrder);

      await expect(service.getById('order-1', 'other-customer')).rejects.toThrow(ForbiddenError);
    });

    it('should allow access when customerId matches', async () => {
      (repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(sampleOrder);

      const result = await service.getById('order-1', 'cust-1');

      expect(result).toEqual(sampleOrder);
    });
  });

  describe('updateStatus', () => {
    it('should transition from pending to confirmed', async () => {
      (repo.findById as ReturnType<typeof vi.fn>)
        .mockResolvedValueOnce(sampleOrder) // first call in updateStatus
        .mockResolvedValueOnce({ ...sampleOrder, status: OrderStatus.CONFIRMED }); // second call in getById

      const result = await service.updateStatus('order-1', OrderStatus.CONFIRMED, 'admin-1', 'Confirmed by admin');

      expect(repo.updateStatus).toHaveBeenCalledWith('order-1', OrderStatus.CONFIRMED);
      expect(repo.addStatusHistory).toHaveBeenCalledWith(
        'order-1',
        OrderStatus.PENDING,
        OrderStatus.CONFIRMED,
        'admin-1',
        'Confirmed by admin'
      );
      expect(eventBus.emit).toHaveBeenCalledWith(EventTypes.ORDER_CONFIRMED, expect.objectContaining({
        orderId: 'order-1',
        toStatus: OrderStatus.CONFIRMED,
      }));
      expect(result.status).toBe(OrderStatus.CONFIRMED);
    });

    it('should throw BadRequestError for invalid transition', async () => {
      const shippedOrder = { ...sampleOrder, status: OrderStatus.SHIPPED };
      (repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(shippedOrder);

      await expect(
        service.updateStatus('order-1', OrderStatus.PENDING)
      ).rejects.toThrow(BadRequestError);
    });

    it('should throw NotFoundError when order not found', async () => {
      (repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      await expect(
        service.updateStatus('nonexistent', OrderStatus.CONFIRMED)
      ).rejects.toThrow(NotFoundError);
    });

    it('should allow transition from confirmed to processing', async () => {
      const confirmedOrder = { ...sampleOrder, status: OrderStatus.CONFIRMED };
      (repo.findById as ReturnType<typeof vi.fn>)
        .mockResolvedValueOnce(confirmedOrder)
        .mockResolvedValueOnce({ ...confirmedOrder, status: OrderStatus.PROCESSING });

      const result = await service.updateStatus('order-1', OrderStatus.PROCESSING);

      expect(result.status).toBe(OrderStatus.PROCESSING);
    });

    it('should reject invalid transition from processing to cancelled', async () => {
      const processingOrder = { ...sampleOrder, status: OrderStatus.PROCESSING };
      (repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(processingOrder);

      await expect(
        service.updateStatus('order-1', OrderStatus.CANCELLED)
      ).rejects.toThrow(BadRequestError);
    });
  });

  describe('cancelOrder', () => {
    it('should cancel pending order and release inventory', async () => {
      (repo.findById as ReturnType<typeof vi.fn>)
        .mockResolvedValueOnce(sampleOrder) // first call in cancelOrder
        .mockResolvedValueOnce({ ...sampleOrder, status: OrderStatus.CANCELLED }); // getById after cancel

      mockClientQuerySequence(
        client,
        // BEGIN
        { rows: [] },
        // UPDATE orders SET status = 'cancelled'
        { rows: [] },
        // UPDATE inventory_items (release for item 1)
        { rows: [] },
        // COMMIT
        { rows: [] }
      );

      const result = await service.cancelOrder('order-1', 'cust-1');

      expect(result.status).toBe(OrderStatus.CANCELLED);
      expect(eventBus.emit).toHaveBeenCalledWith(EventTypes.ORDER_CANCELLED, expect.objectContaining({
        orderId: 'order-1',
        toStatus: OrderStatus.CANCELLED,
      }));
      expect(client.release).toHaveBeenCalled();
    });

    it('should cancel confirmed order', async () => {
      const confirmedOrder = { ...sampleOrder, status: OrderStatus.CONFIRMED };
      (repo.findById as ReturnType<typeof vi.fn>)
        .mockResolvedValueOnce(confirmedOrder)
        .mockResolvedValueOnce({ ...confirmedOrder, status: OrderStatus.CANCELLED });

      mockClientQuerySequence(
        client,
        { rows: [] }, // BEGIN
        { rows: [] }, // UPDATE orders
        { rows: [] }, // UPDATE inventory
        { rows: [] }, // COMMIT
      );

      const result = await service.cancelOrder('order-1');

      expect(result.status).toBe(OrderStatus.CANCELLED);
    });

    it('should throw BadRequestError for shipped order', async () => {
      const shippedOrder = { ...sampleOrder, status: OrderStatus.SHIPPED };
      (repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(shippedOrder);

      await expect(service.cancelOrder('order-1')).rejects.toThrow(BadRequestError);
    });

    it('should throw BadRequestError for delivered order', async () => {
      const deliveredOrder = { ...sampleOrder, status: OrderStatus.DELIVERED };
      (repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(deliveredOrder);

      await expect(service.cancelOrder('order-1')).rejects.toThrow(BadRequestError);
    });

    it('should throw NotFoundError for nonexistent order', async () => {
      (repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      await expect(service.cancelOrder('nonexistent')).rejects.toThrow(NotFoundError);
    });

    it('should throw ForbiddenError when customer does not own order', async () => {
      (repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(sampleOrder);

      await expect(service.cancelOrder('order-1', 'other-customer')).rejects.toThrow(ForbiddenError);
    });
  });
});
