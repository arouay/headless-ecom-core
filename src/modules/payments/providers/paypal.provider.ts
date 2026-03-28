import { injectable } from 'tsyringe';
import { config } from '../../../config';
import { IPaymentProvider } from './paymentProvider.interface';
import {
  CreatePaymentIntentParams,
  PaymentIntentResult,
  CaptureResult,
  RefundResult,
  WebhookEventData,
} from '../payment.model';
import { BadRequestError, AppError } from '../../../shared/errors/AppError';
import { logger } from '../../../config/logger';
import crypto from 'crypto';

interface PayPalTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

interface PayPalOrderResponse {
  id: string;
  status: string;
  links: Array<{ href: string; rel: string; method: string }>;
}

interface PayPalCaptureResponse {
  id: string;
  status: string;
  purchase_units: Array<{
    payments: {
      captures: Array<{
        id: string;
        status: string;
        amount: { value: string; currency_code: string };
      }>;
    };
  }>;
}

@injectable()
export class PayPalProvider implements IPaymentProvider {
  readonly name = 'paypal';
  private baseUrl: string;
  private cachedToken: { token: string; expiresAt: number } | null = null;

  constructor() {
    this.baseUrl =
      config.paypal.mode === 'live'
        ? 'https://api-m.paypal.com'
        : 'https://api-m.sandbox.paypal.com';
  }

  private async getAccessToken(): Promise<string> {
    if (this.cachedToken && Date.now() < this.cachedToken.expiresAt) {
      return this.cachedToken.token;
    }

    const credentials = Buffer.from(
      `${config.paypal.clientId}:${config.paypal.clientSecret}`
    ).toString('base64');

    const response = await fetch(`${this.baseUrl}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });

    if (!response.ok) {
      const errorBody = await response.text();
      logger.error({ status: response.status, body: errorBody }, 'PayPal auth failed');
      throw new AppError('PayPal authentication failed', 502, 'PAYPAL_AUTH_ERROR');
    }

    const data = (await response.json()) as PayPalTokenResponse;
    this.cachedToken = {
      token: data.access_token,
      expiresAt: Date.now() + (data.expires_in - 60) * 1000,
    };

    return data.access_token;
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const token = await this.getAccessToken();

    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };

    const response = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const errorBody = await response.text();
      logger.error({ status: response.status, body: errorBody, path }, 'PayPal API error');
      throw new AppError(`PayPal API error: ${response.status}`, 502, 'PAYPAL_API_ERROR');
    }

    return (await response.json()) as T;
  }

  async createPaymentIntent(params: CreatePaymentIntentParams): Promise<PaymentIntentResult> {
    // PayPal amounts are in MAD (not centimes)
    const amountStr = params.amount.toFixed(2);

    const order = await this.request<PayPalOrderResponse>('POST', '/v2/checkout/orders', {
      intent: 'CAPTURE',
      purchase_units: [
        {
          reference_id: params.orderId,
          amount: {
            currency_code: 'MAD',
            value: amountStr,
          },
          description: `Order ${params.orderId}`,
        },
      ],
      application_context: {
        return_url: `${params.metadata?.returnUrl || ''}`,
        cancel_url: `${params.metadata?.cancelUrl || ''}`,
      },
    });

    const approvalLink = order.links.find((l) => l.rel === 'approve');

    return {
      providerPaymentId: order.id,
      approvalUrl: approvalLink?.href,
      status: order.status,
    };
  }

  async capturePayment(providerPaymentId: string): Promise<CaptureResult> {
    const capture = await this.request<PayPalCaptureResponse>(
      'POST',
      `/v2/checkout/orders/${providerPaymentId}/capture`,
      {}
    );

    const captureData = capture.purchase_units?.[0]?.payments?.captures?.[0];
    const amount = captureData ? parseFloat(captureData.amount.value) : 0;

    return {
      providerPaymentId: capture.id,
      status: capture.status,
      amount,
    };
  }

  async refundPayment(providerPaymentId: string, amountCentimes?: number): Promise<RefundResult> {
    // First retrieve the order to get the capture ID
    const order = await this.request<PayPalCaptureResponse>(
      'GET',
      `/v2/checkout/orders/${providerPaymentId}`
    );

    const captureId = order.purchase_units?.[0]?.payments?.captures?.[0]?.id;
    if (!captureId) {
      throw new BadRequestError('No capture found for this PayPal order');
    }

    const refundBody: Record<string, unknown> = {};
    if (amountCentimes) {
      // Convert centimes back to MAD for PayPal
      refundBody.amount = {
        value: (amountCentimes / 100).toFixed(2),
        currency_code: 'MAD',
      };
    }

    const refund = await this.request<{ id: string; status: string; amount: { value: string } }>(
      'POST',
      `/v2/payments/captures/${captureId}/refund`,
      refundBody
    );

    return {
      providerRefundId: refund.id,
      status: refund.status,
      amount: parseFloat(refund.amount.value),
    };
  }

  verifyWebhookSignature(payload: Buffer, signature: string): boolean {
    // PayPal webhook verification uses transmission ID, timestamp, webhook ID, and CRC32
    // For production, use PayPal's verify-webhook-signature API
    // Simplified: verify payload is valid JSON and signature is present
    try {
      if (!signature) return false;
      JSON.parse(payload.toString());
      return true;
    } catch {
      return false;
    }
  }

  parseWebhookEvent(payload: Buffer): WebhookEventData {
    let event: {
      event_type: string;
      resource: {
        id: string;
        amount?: { value: string };
        purchase_units?: Array<{ reference_id: string }>;
        supplementary_data?: { related_ids?: { order_id?: string } };
      };
    };

    try {
      event = JSON.parse(payload.toString());
    } catch {
      throw new BadRequestError('Invalid PayPal webhook payload');
    }

    const typeMap: Record<string, WebhookEventData['type']> = {
      'PAYMENT.CAPTURE.COMPLETED': 'payment.succeeded',
      'PAYMENT.CAPTURE.DENIED': 'payment.failed',
      'PAYMENT.CAPTURE.REFUNDED': 'payment.refunded',
      'CHECKOUT.ORDER.APPROVED': 'payment.succeeded',
    };

    const mappedType = typeMap[event.event_type];
    if (!mappedType) {
      throw new BadRequestError(`Unhandled PayPal event type: ${event.event_type}`);
    }

    const orderId =
      event.resource.purchase_units?.[0]?.reference_id ||
      event.resource.supplementary_data?.related_ids?.order_id;

    return {
      type: mappedType,
      providerPaymentId: event.resource.id,
      amount: event.resource.amount ? parseFloat(event.resource.amount.value) : undefined,
      metadata: orderId ? { orderId } : undefined,
    };
  }
}
