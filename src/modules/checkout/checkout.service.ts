import { injectable, inject } from 'tsyringe';
import { DI_TOKENS } from '../../container';
import type { EventBus } from '../../shared/events/eventBus';
import { EventTypes } from '../../shared/events/eventTypes';
import { CheckoutRepository } from './checkout.repository';
import { TaxRateRepository } from '../markets/tax-rate.repository';
import type { CheckoutParams, CheckoutResult, ShippingRateResponse } from './checkout.model';
import { NotFoundError, BadRequestError } from '../../shared/errors/AppError';
import { generateOrderNumber } from '../../shared/utils/crypto';
import { logger } from '../../config/logger';

@injectable()
export class CheckoutService {
  constructor(
    @inject(CheckoutRepository) private repo: CheckoutRepository,
    @inject(TaxRateRepository) private taxRateRepo: TaxRateRepository,
    @inject(DI_TOKENS.EventBus) private eventBus: EventBus,
  ) {}

  async calculateShippingRates(countryCode: string, weightGrams: number): Promise<ShippingRateResponse[]> {
    const zoneIds = await this.repo.findShippingZoneIds(countryCode);
    if (zoneIds.length === 0) return [];
    return this.repo.findShippingRatesByZones(zoneIds, weightGrams);
  }

  async checkout(params: CheckoutParams): Promise<CheckoutResult> {
    const client = await this.repo.getClient();

    try {
      await this.repo.beginTransaction(client);

      // 1. Get active cart
      const cart = await this.repo.findActiveCartById(client, params.cartId);
      if (!cart) {
        throw new NotFoundError('Active cart', params.cartId);
      }

      // 2. Get cart items
      const cartItems = await this.repo.findCartItems(client, params.cartId);
      if (cartItems.length === 0) {
        throw new BadRequestError('Cart is empty');
      }

      // 3. Validate addresses
      const shippingAddress = await this.repo.findAddressByIdAndCustomer(
        client,
        params.shippingAddressId,
        params.customerId,
      );
      if (!shippingAddress) {
        throw new NotFoundError('Shipping address', params.shippingAddressId);
      }

      const billingAddress = await this.repo.findAddressByIdAndCustomer(
        client,
        params.billingAddressId,
        params.customerId,
      );
      if (!billingAddress) {
        throw new NotFoundError('Billing address', params.billingAddressId);
      }

      // 4. Lock and check inventory
      const variantIds = cartItems.map((item) => item.variant_id);
      const inventoryRows = await this.repo.lockInventoryByVariantIds(client, variantIds);
      const inventoryMap = new Map(inventoryRows.map((row) => [row.variant_id, row]));

      for (const item of cartItems) {
        const inventory = inventoryMap.get(item.variant_id);
        if (!inventory) {
          throw new BadRequestError(`No inventory record for variant ${item.variant_sku}`);
        }
        const available = inventory.quantity - inventory.reserved;
        if (available < item.quantity) {
          throw new BadRequestError(
            `Insufficient stock for "${item.product_name}" (${item.variant_sku}). Available: ${available}, Requested: ${item.quantity}`,
          );
        }
      }

      // 5. Calculate subtotal
      const subtotal = cartItems.reduce((sum, item) => sum + Number(item.unit_price) * item.quantity, 0);

      // 6. Calculate discount if coupon
      let discountAmount = 0;
      let couponId: string | null = null;

      if (cart.coupon_code) {
        const coupon = await this.repo.findActiveCouponWithPromotion(client, cart.coupon_code);

        if (coupon) {
          couponId = coupon.id;

          if (!coupon.max_uses || coupon.current_uses < coupon.max_uses) {
            if (coupon.discount_type === 'percentage') {
              discountAmount = subtotal * (Number(coupon.discount_value) / 100);
              if (coupon.max_discount_amount) {
                discountAmount = Math.min(discountAmount, Number(coupon.max_discount_amount));
              }
            } else {
              discountAmount = Math.min(Number(coupon.discount_value), subtotal);
            }
          }
        }
      }

      // 7. Get shipping rate
      const shippingRate = await this.repo.findActiveShippingRateById(client, params.shippingRateId);
      if (!shippingRate) {
        throw new NotFoundError('Shipping rate', params.shippingRateId);
      }

      const shippingCost = Number(shippingRate.price);

      // 8. Calculate VAT
      discountAmount = Math.round(discountAmount * 100) / 100;
      const taxableAmount = subtotal - discountAmount + shippingCost;
      let taxAmount = 0;

      if (params.marketId) {
        const taxRate = await this.taxRateRepo.findDefaultByMarketId(params.marketId, client);
        if (taxRate) {
          taxAmount = Math.round(taxableAmount * (Number(taxRate.rate) / 100) * 100) / 100;
        }
      }

      // 9. Calculate grand total
      const grandTotal = Math.round((taxableAmount + taxAmount) * 100) / 100;

      // 10. Create order
      const orderNumber = generateOrderNumber();
      const order = await this.repo.insertOrder(client, {
        customerId: params.customerId,
        orderNumber,
        currency: params.currency,
        shippingAddress: JSON.stringify(shippingAddress),
        billingAddress: JSON.stringify(billingAddress),
        subtotal,
        discountAmount,
        shippingCost,
        taxAmount,
        grandTotal,
        couponCode: cart.coupon_code || null,
        customerEmail: params.customerEmail,
        customerPhone: params.customerPhone || null,
      });

      // 10. Insert order items
      for (const item of cartItems) {
        await this.repo.insertOrderItem(client, {
          orderId: order.id,
          productId: item.product_id,
          variantId: item.variant_id,
          productName: item.product_name,
          variantName: item.variant_name,
          sku: item.variant_sku,
          quantity: item.quantity,
          unitPrice: item.unit_price,
          total: Number(item.unit_price) * item.quantity,
        });
      }

      // 11. Reserve inventory
      for (const item of cartItems) {
        await this.repo.reserveInventory(client, item.variant_id, item.quantity);
      }

      // 12. Insert payment record
      await this.repo.insertPaymentRecord(client, order.id, params.paymentProvider, grandTotal, params.currency);

      // 13. Handle coupon usage
      if (couponId && cart.coupon_code) {
        await this.repo.insertCouponUsage(client, couponId, params.customerId, order.id);
        await this.repo.incrementCouponUses(client, couponId);
      }

      // 14. Mark cart as converted
      await this.repo.markCartConverted(client, params.cartId);

      // 15. Commit
      await this.repo.commitTransaction(client);

      // 16. Emit event (after commit)
      this.eventBus.emit(EventTypes.ORDER_PLACED, {
        orderId: order.id,
        orderNumber: order.order_number,
        customerId: params.customerId,
        grandTotal: Number(order.grand_total),
      });

      logger.info({ orderId: order.id, orderNumber: order.order_number }, 'Order placed successfully');

      return {
        orderId: order.id,
        orderNumber: order.order_number,
        grandTotal: Number(order.grand_total),
      };
    } catch (err) {
      await this.repo.rollbackTransaction(client);
      throw err;
    } finally {
      client.release();
    }
  }
}
