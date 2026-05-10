import { Router } from 'express';
import { storefrontRateLimiter } from '../shared/middleware/rateLimiter';
import { resolveMarket } from '../shared/middleware/resolveMarket';

// Module routes — imported as they are built
import { authStorefrontRoutes } from '../modules/auth/auth.routes';
import { productStorefrontRoutes } from '../modules/catalog/products/product.routes';
import { categoryStorefrontRoutes } from '../modules/catalog/categories/category.routes';
import { brandStorefrontRoutes } from '../modules/catalog/brands/brand.routes';
import { cartRoutes } from '../modules/cart/cart.routes';
import { checkoutRoutes } from '../modules/checkout/checkout.routes';
import { orderStorefrontRoutes } from '../modules/orders/order.routes';
import { paymentWebhookRoutes } from '../modules/payments/payment.routes';
import { shippingStorefrontRoutes } from '../modules/shipping/shipping.routes';
import { customerStorefrontRoutes } from '../modules/customers/customer.routes';
import { addressRoutes } from '../modules/addresses/address.routes';
import { wishlistRoutes } from '../modules/wishlists/wishlist.routes';
import { reviewStorefrontRoutes } from '../modules/reviews/review.routes';
import { campaignStorefrontRoutes } from '../modules/campaigns/campaign.routes';
import { promotionStorefrontRoutes } from '../modules/promotions/promotion.routes';
import { marketStorefrontRoutes } from '../modules/markets/market.routes';
import { announcementStorefrontRoutes } from '../modules/announcements/announcement.routes';

export const storefrontRouter = Router();

storefrontRouter.use(storefrontRateLimiter);
storefrontRouter.use(resolveMarket);

storefrontRouter.use('/auth', authStorefrontRoutes);
storefrontRouter.use('/products', productStorefrontRoutes);
storefrontRouter.use('/categories', categoryStorefrontRoutes);
storefrontRouter.use('/brands', brandStorefrontRoutes);
storefrontRouter.use('/cart', cartRoutes);
storefrontRouter.use('/checkout', checkoutRoutes);
storefrontRouter.use('/orders', orderStorefrontRoutes);
storefrontRouter.use('/payments', paymentWebhookRoutes);
storefrontRouter.use('/shipping', shippingStorefrontRoutes);
storefrontRouter.use('/me', customerStorefrontRoutes);
storefrontRouter.use('/addresses', addressRoutes);
storefrontRouter.use('/wishlists', wishlistRoutes);
storefrontRouter.use('/reviews', reviewStorefrontRoutes);
storefrontRouter.use('/campaigns', campaignStorefrontRoutes);
storefrontRouter.use('/promotions', promotionStorefrontRoutes);
storefrontRouter.use('/markets', marketStorefrontRoutes);
storefrontRouter.use('/announcements', announcementStorefrontRoutes);
