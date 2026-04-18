import { injectable, inject } from 'tsyringe';
import type { Request, Response } from 'express';
import { CheckoutService } from './checkout.service';
import { sendSuccess, sendCreated } from '../../shared/utils/response';
import { UnauthorizedError } from '../../shared/errors/AppError';

@injectable()
export class CheckoutController {
  constructor(@inject(CheckoutService) private service: CheckoutService) {}

  async getShippingRates(req: Request, res: Response): Promise<void> {
    const { country_code, weight_grams } = req.body;

    const rates = await this.service.calculateShippingRates(country_code, weight_grams);

    sendSuccess(res, rates);
  }

  async checkout(req: Request, res: Response): Promise<void> {
    if (!req.customer) {
      throw new UnauthorizedError('Authentication required');
    }

    const {
      cart_id,
      shipping_address_id,
      billing_address_id,
      shipping_rate_id,
      payment_provider,
      customer_email,
      customer_phone,
    } = req.body;

    const result = await this.service.checkout({
      cartId: cart_id,
      customerId: req.customer.id,
      shippingAddressId: shipping_address_id,
      billingAddressId: billing_address_id,
      shippingRateId: shipping_rate_id,
      paymentProvider: payment_provider,
      customerEmail: customer_email,
      customerPhone: customer_phone,
      currency: req.market?.currency_code ?? 'EUR',
      marketId: req.market?.id,
    });

    sendCreated(res, result);
  }
}
