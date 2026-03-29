import type { UUID, Timestamps } from '../../shared/types/common';

export interface Cart extends Timestamps {
  id: UUID;
  customer_id: UUID | null;
  session_id: string | null;
  status: CartStatus;
  coupon_code: string | null;
  expires_at: Date | null;
}

export type CartStatus = 'active' | 'converted' | 'abandoned' | 'expired';

export interface CartItem extends Timestamps {
  id: UUID;
  cart_id: UUID;
  variant_id: UUID;
  quantity: number;
  unit_price: number;
}

export interface CartItemWithProduct extends CartItem {
  product_name: string;
  product_slug: string;
  variant_sku: string;
  variant_name: string | null;
}

export interface CartWithItems extends Cart {
  items: CartItemWithProduct[];
  subtotal: number;
}
