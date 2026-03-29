import type { UUID, Timestamps } from '../../shared/types/common';

export type PaymentStatus =
  | 'pending'
  | 'requires_action'
  | 'processing'
  | 'succeeded'
  | 'failed'
  | 'refunded'
  | 'partially_refunded'
  | 'cancelled';

export type PaymentProvider = 'stripe' | 'paypal';

export interface Payment extends Timestamps {
  id: UUID;
  order_id: UUID;
  provider: PaymentProvider;
  provider_payment_id: string | null;
  status: PaymentStatus;
  amount: number;
  currency: string;
  provider_response: Record<string, unknown> | null;
  refunded_amount: number;
}

export interface PaymentMethod {
  id: UUID;
  customer_id: UUID;
  provider: PaymentProvider;
  provider_method_id: string;
  type: string;
  last_four: string | null;
  brand: string | null;
  is_default: boolean;
  created_at: Date;
}

export interface CreatePaymentIntentParams {
  orderId: UUID;
  amount: number;
  currency: string;
  metadata?: Record<string, string>;
}

export interface PaymentIntentResult {
  providerPaymentId: string;
  clientSecret?: string;
  approvalUrl?: string;
  status: string;
}

export interface CaptureResult {
  providerPaymentId: string;
  status: string;
  amount: number;
}

export interface RefundResult {
  providerRefundId: string;
  status: string;
  amount: number;
}

export interface WebhookEventData {
  type: 'payment.succeeded' | 'payment.failed' | 'payment.refunded' | 'payment.cancelled';
  providerPaymentId: string;
  amount?: number;
  metadata?: Record<string, string>;
}
