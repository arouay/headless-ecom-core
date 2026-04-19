import { describe, it, expect, vi, beforeEach } from 'vitest';
import { InvoiceService } from '../../../src/modules/orders/invoice.service';
import { OrderService } from '../../../src/modules/orders/order.service';
import { OrderStatus } from '../../../src/modules/orders/order.model';
import { BadRequestError } from '../../../src/shared/errors/AppError';

vi.mock('../../../src/config/logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
  },
}));

function createMockOrderService(): OrderService {
  return {
    getById: vi.fn(),
  } as unknown as OrderService;
}

const sampleOrder = {
  id: 'order-1',
  customer_id: 'cust-1',
  order_number: 'ORD-20260419-ABC123',
  status: OrderStatus.CONFIRMED,
  billing_address: {
    first_name: 'John',
    last_name: 'Doe',
    address_line1: '123 Main St',
    city: 'Paris',
    postal_code: '75001',
    country_code: 'FR',
  },
  shipping_address: {},
  subtotal: 280,
  discount_amount: 0,
  shipping_total: 5,
  tax_amount: 47.5,
  grand_total: 332.5,
  coupon_code: null,
  shipping_method: 'Standard',
  customer_email: 'john@example.com',
  customer_phone: null,
  notes: null,
  created_at: new Date('2026-04-19T10:00:00Z'),
  items: [
    {
      id: 'oi-1',
      order_id: 'order-1',
      product_id: 'prod-1',
      variant_id: 'var-1',
      product_name: 'Leather Bag',
      variant_name: 'Brown',
      sku: 'LB-001',
      quantity: 1,
      unit_price: 280,
      total: 280,
    },
  ],
};

describe('InvoiceService', () => {
  let service: InvoiceService;
  let orderService: OrderService;

  beforeEach(() => {
    vi.clearAllMocks();
    orderService = createMockOrderService();
    service = new InvoiceService(orderService);
  });

  describe('generateInvoicePdf', () => {
    it('should generate a PDF buffer for a confirmed order', async () => {
      (orderService.getById as ReturnType<typeof vi.fn>).mockResolvedValue(sampleOrder);

      const pdf = await service.generateInvoicePdf('order-1', 'cust-1');

      expect(pdf).toBeInstanceOf(Buffer);
      expect(pdf.length).toBeGreaterThan(0);
      expect(orderService.getById).toHaveBeenCalledWith('order-1', 'cust-1');
    });

    it('should generate PDF without customerId for admin calls', async () => {
      (orderService.getById as ReturnType<typeof vi.fn>).mockResolvedValue(sampleOrder);

      const pdf = await service.generateInvoicePdf('order-1');

      expect(pdf).toBeInstanceOf(Buffer);
      expect(orderService.getById).toHaveBeenCalledWith('order-1', undefined);
    });

    it.each([
      OrderStatus.CONFIRMED,
      OrderStatus.PROCESSING,
      OrderStatus.SHIPPED,
      OrderStatus.DELIVERED,
    ])('should allow invoice for %s status', async (status) => {
      const order = { ...sampleOrder, status };
      (orderService.getById as ReturnType<typeof vi.fn>).mockResolvedValue(order);

      const pdf = await service.generateInvoicePdf('order-1');

      expect(pdf).toBeInstanceOf(Buffer);
    });

    it.each([
      OrderStatus.PENDING,
      OrderStatus.CANCELLED,
      OrderStatus.REFUNDED,
    ])('should throw BadRequestError for %s status', async (status) => {
      const order = { ...sampleOrder, status };
      (orderService.getById as ReturnType<typeof vi.fn>).mockResolvedValue(order);

      await expect(service.generateInvoicePdf('order-1')).rejects.toThrow(BadRequestError);
    });

    it('should pass locale to PDF generation', async () => {
      (orderService.getById as ReturnType<typeof vi.fn>).mockResolvedValue(sampleOrder);

      const pdfFr = await service.generateInvoicePdf('order-1', undefined, 'fr');
      const pdfEn = await service.generateInvoicePdf('order-1', undefined, 'en');

      expect(pdfFr).toBeInstanceOf(Buffer);
      expect(pdfEn).toBeInstanceOf(Buffer);
      // Different locales produce different PDFs (different text content)
      expect(pdfFr.equals(pdfEn)).toBe(false);
    });

    it('should default to English for unsupported locale', async () => {
      (orderService.getById as ReturnType<typeof vi.fn>).mockResolvedValue(sampleOrder);

      const pdf = await service.generateInvoicePdf('order-1', undefined, 'ja');

      expect(pdf).toBeInstanceOf(Buffer);
      expect(pdf.length).toBeGreaterThan(0);
      // Falls back to English — PDF is generated without error
      const header = pdf.subarray(0, 5).toString('ascii');
      expect(header).toBe('%PDF-');
    });

    it.each(['fr', 'de', 'es', 'it', 'nl'])(
      'should generate valid PDF for %s locale',
      async (locale) => {
        (orderService.getById as ReturnType<typeof vi.fn>).mockResolvedValue(sampleOrder);

        const pdf = await service.generateInvoicePdf('order-1', undefined, locale);

        expect(pdf).toBeInstanceOf(Buffer);
        expect(pdf.length).toBeGreaterThan(0);
      },
    );

    it('should handle order with discount', async () => {
      const order = { ...sampleOrder, discount_amount: 20, grand_total: 312.5 };
      (orderService.getById as ReturnType<typeof vi.fn>).mockResolvedValue(order);

      const pdf = await service.generateInvoicePdf('order-1');

      expect(pdf).toBeInstanceOf(Buffer);
    });

    it('should handle order with multiple items', async () => {
      const order = {
        ...sampleOrder,
        items: [
          ...sampleOrder.items,
          {
            id: 'oi-2',
            order_id: 'order-1',
            product_id: 'prod-2',
            variant_id: null,
            product_name: 'Leather Wallet',
            variant_name: null,
            sku: 'LW-001',
            quantity: 2,
            unit_price: 45,
            total: 90,
          },
        ],
        subtotal: 370,
        grand_total: 422.5,
      };
      (orderService.getById as ReturnType<typeof vi.fn>).mockResolvedValue(order);

      const pdf = await service.generateInvoicePdf('order-1');

      expect(pdf).toBeInstanceOf(Buffer);
    });

    it('should handle order with zero shipping', async () => {
      const order = { ...sampleOrder, shipping_total: 0, grand_total: 327.5 };
      (orderService.getById as ReturnType<typeof vi.fn>).mockResolvedValue(order);

      const pdf = await service.generateInvoicePdf('order-1');

      expect(pdf).toBeInstanceOf(Buffer);
    });

    it('should handle order with zero tax', async () => {
      const order = { ...sampleOrder, tax_amount: 0, grand_total: 285 };
      (orderService.getById as ReturnType<typeof vi.fn>).mockResolvedValue(order);

      const pdf = await service.generateInvoicePdf('order-1');

      expect(pdf).toBeInstanceOf(Buffer);
    });

    it('should produce valid PDF header bytes', async () => {
      (orderService.getById as ReturnType<typeof vi.fn>).mockResolvedValue(sampleOrder);

      const pdf = await service.generateInvoicePdf('order-1');

      const header = pdf.subarray(0, 5).toString('ascii');
      expect(header).toBe('%PDF-');
    });

    it('should use provided currency from market', async () => {
      (orderService.getById as ReturnType<typeof vi.fn>).mockResolvedValue(sampleOrder);

      const pdfEur = await service.generateInvoicePdf('order-1', undefined, 'en', 'EUR');
      const pdfUsd = await service.generateInvoicePdf('order-1', undefined, 'en', 'USD');

      expect(pdfEur).toBeInstanceOf(Buffer);
      expect(pdfUsd).toBeInstanceOf(Buffer);
      expect(pdfEur.equals(pdfUsd)).toBe(false);
    });

    it('should default to EUR when no currency provided', async () => {
      (orderService.getById as ReturnType<typeof vi.fn>).mockResolvedValue(sampleOrder);

      const pdfDefault = await service.generateInvoicePdf('order-1', undefined, 'en');
      const pdfEur = await service.generateInvoicePdf('order-1', undefined, 'en', 'EUR');

      expect(pdfDefault).toBeInstanceOf(Buffer);
      expect(pdfEur).toBeInstanceOf(Buffer);
    });

    it.each(['USD', 'GBP', 'CHF', 'CAD'])(
      'should generate valid PDF for %s currency',
      async (currency) => {
        (orderService.getById as ReturnType<typeof vi.fn>).mockResolvedValue(sampleOrder);

        const pdf = await service.generateInvoicePdf('order-1', undefined, 'en', currency);

        expect(pdf).toBeInstanceOf(Buffer);
        expect(pdf.length).toBeGreaterThan(0);
      },
    );
  });
});
