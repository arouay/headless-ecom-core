import type {
  CreatePaymentIntentParams,
  PaymentIntentResult,
  CaptureResult,
  RefundResult,
  WebhookEventData,
} from '../payment.model';

export interface IPaymentProvider {
  readonly name: string;
  createPaymentIntent(params: CreatePaymentIntentParams): Promise<PaymentIntentResult>;
  capturePayment(providerPaymentId: string): Promise<CaptureResult>;
  refundPayment(providerPaymentId: string, amountCentimes?: number, currency?: string): Promise<RefundResult>;
  verifyWebhookSignature(payload: Buffer, signature: string): boolean;
  parseWebhookEvent(payload: Buffer): WebhookEventData;
}
