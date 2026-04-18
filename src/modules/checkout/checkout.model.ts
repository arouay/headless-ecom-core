import type { UUID } from '../../shared/types/common';

export interface CheckoutParams {
  cartId: UUID;
  customerId: UUID;
  shippingAddressId: UUID;
  billingAddressId: UUID;
  shippingRateId: UUID;
  paymentProvider: string;
  customerEmail: string;
  customerPhone?: string;
  currency: string;
  marketId?: UUID;
}

export interface CheckoutResult {
  orderId: UUID;
  orderNumber: string;
  grandTotal: number;
}

export interface ShippingRateRequest {
  country_code: string;
  weight_grams: number;
}

export interface ShippingRateResponse {
  id: UUID;
  zone_id: UUID;
  name: string;
  price: number;
  estimated_days_min: number | null;
  estimated_days_max: number | null;
}
