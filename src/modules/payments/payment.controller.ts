import { injectable, inject } from 'tsyringe';
import type { Request, Response } from 'express';
import { PaymentService } from './payment.service';
import { sendSuccess, sendPaginated } from '../../shared/utils/response';
import { parsePagination } from '../../shared/utils/pagination';
import type { PaymentProvider } from './payment.model';

@injectable()
export class PaymentController {
  constructor(@inject(PaymentService) private service: PaymentService) {}

  // --- Storefront ---

  async createIntent(req: Request, res: Response): Promise<void> {
    const orderId = req.params.orderId as string;
    const { provider, returnUrl, cancelUrl } = req.body;

    const metadata: Record<string, string> = {};
    if (returnUrl) metadata.returnUrl = returnUrl;
    if (cancelUrl) metadata.cancelUrl = cancelUrl;

    const result = await this.service.createPaymentIntent(
      orderId,
      req.customer!.id,
      provider as PaymentProvider | undefined,
      Object.keys(metadata).length > 0 ? metadata : undefined,
    );

    sendSuccess(res, {
      payment: result.payment,
      clientSecret: result.clientSecret,
      approvalUrl: result.approvalUrl,
    });
  }

  async capture(req: Request, res: Response): Promise<void> {
    const orderId = req.params.orderId as string;
    const payment = await this.service.capturePayment(orderId, req.customer!.id);
    sendSuccess(res, payment);
  }

  async handleStripeWebhook(req: Request, res: Response): Promise<void> {
    const signature = req.headers['stripe-signature'] as string;
    const payload = req.body as Buffer;

    await this.service.handleStripeWebhook(payload, signature);
    sendSuccess(res, { received: true });
  }

  async handlePayPalWebhook(req: Request, res: Response): Promise<void> {
    const signature = (req.headers['paypal-transmission-sig'] as string) || '';
    const payload = req.body as Buffer;

    await this.service.handlePayPalWebhook(payload, signature);
    sendSuccess(res, { received: true });
  }

  // --- Admin ---

  async listAll(req: Request, res: Response): Promise<void> {
    const pagination = parsePagination(req.query);
    const filters = {
      status: req.query.status as string | undefined,
      provider: req.query.provider as string | undefined,
      orderId: req.query.order_id as string | undefined,
      dateFrom: req.query.date_from as string | undefined,
      dateTo: req.query.date_to as string | undefined,
    };
    const result = await this.service.listAll(filters, pagination);
    sendPaginated(res, result);
  }

  async getById(req: Request, res: Response): Promise<void> {
    const id = req.params.id as string;
    const payment = await this.service.getById(id);
    sendSuccess(res, payment);
  }
}
