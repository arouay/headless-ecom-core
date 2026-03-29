import type { UUID, Timestamps } from '../../shared/types/common';

export enum OrderStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  PROCESSING = 'processing',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded',
}

export interface Order extends Timestamps {
  id: UUID;
  customer_id: UUID;
  order_number: string;
  status: OrderStatus;
  shipping_address: Record<string, unknown>;
  billing_address: Record<string, unknown>;
  subtotal: number;
  discount_amount: number;
  shipping_cost: number;
  tax_amount: number;
  grand_total: number;
  coupon_code: string | null;
  shipping_method: string | null;
  customer_email: string;
  customer_phone: string | null;
  notes: string | null;
}

export interface OrderItem extends Timestamps {
  id: UUID;
  order_id: UUID;
  product_id: UUID;
  variant_id: UUID;
  product_name: string;
  variant_name: string | null;
  sku: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

export interface OrderStatusHistory {
  id: UUID;
  order_id: UUID;
  from_status: OrderStatus | null;
  to_status: OrderStatus;
  changed_by: UUID | null;
  note: string | null;
  created_at: Date;
}

export interface OrderWithItems extends Order {
  items: OrderItem[];
}
