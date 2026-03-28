export type OrderStatus = 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';

export interface Order {
  id: string;
  customer_id: string;
  order_number: string;
  status: OrderStatus;
  currency: string;
  subtotal: number;
  discount_total: number;
  shipping_total: number;
  tax_total: number;
  grand_total: number;
  coupon_code?: string;
  customer_email: string;
  customer_phone?: string;
  shipping_address: Record<string, unknown>;
  billing_address: Record<string, unknown>;
  notes?: string;
  placed_at: string;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
  status_history?: OrderStatusHistory[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  variant_id: string;
  product_name: string;
  variant_name: string;
  sku: string;
  quantity: number;
  unit_price: number;
  total: number;
}

export interface OrderStatusHistory {
  id: string;
  order_id: string;
  from_status: string;
  to_status: string;
  note?: string;
  changed_by?: string;
  created_at: string;
}

export interface UpdateOrderStatusInput {
  status: OrderStatus;
  note?: string;
}

export interface RefundOrderInput {
  amount: number;
  reason?: string;
}

export interface OrderSearchParams {
  page?: number;
  limit?: number;
  status?: string;
  q?: string;
}
