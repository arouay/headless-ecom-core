import { Router } from 'express';
import { adminRateLimiter } from '../shared/middleware/rateLimiter';
import { authenticateAdmin } from '../shared/middleware/authenticate';

// Module routes
import { authAdminRoutes } from '../modules/auth/auth.admin.routes';
import { adminUserRoutes } from '../modules/admin/admin.routes';
import { productAdminRoutes } from '../modules/catalog/products/product.admin.routes';
import { categoryAdminRoutes } from '../modules/catalog/categories/category.admin.routes';
import { brandAdminRoutes } from '../modules/catalog/brands/brand.admin.routes';
import { pricingAdminRoutes } from '../modules/pricing/pricing.admin.routes';
import { inventoryAdminRoutes } from '../modules/inventory/inventory.admin.routes';
import { orderAdminRoutes } from '../modules/orders/order.admin.routes';
import { paymentAdminRoutes } from '../modules/payments/payment.admin.routes';
import { shippingAdminRoutes } from '../modules/shipping/shipping.admin.routes';
import { promotionAdminRoutes } from '../modules/promotions/promotion.admin.routes';
import { campaignAdminRoutes } from '../modules/campaigns/campaign.admin.routes';
import { customerAdminRoutes } from '../modules/customers/customer.admin.routes';
import { reviewAdminRoutes } from '../modules/reviews/review.admin.routes';
import { webhookAdminRoutes } from '../modules/webhooks/webhook.admin.routes';
import { notificationAdminRoutes } from '../modules/notifications/notification.admin.routes';
import { dashboardAdminRoutes } from '../modules/admin/dashboard.routes';
import { marketAdminRoutes } from '../modules/markets/market.admin.routes';
import { announcementAdminRoutes } from '../modules/announcements/announcement.admin.routes';

export const adminRouter = Router();

adminRouter.use(adminRateLimiter);

// Auth routes (no auth required)
adminRouter.use('/auth', authAdminRoutes);

// All other admin routes require authentication
adminRouter.use(authenticateAdmin);

adminRouter.use('/dashboard', dashboardAdminRoutes);
adminRouter.use('/users', adminUserRoutes);
adminRouter.use('/products', productAdminRoutes);
adminRouter.use('/categories', categoryAdminRoutes);
adminRouter.use('/brands', brandAdminRoutes);
adminRouter.use('/pricebooks', pricingAdminRoutes);
adminRouter.use('/inventory', inventoryAdminRoutes);
adminRouter.use('/orders', orderAdminRoutes);
adminRouter.use('/payments', paymentAdminRoutes);
adminRouter.use('/shipping', shippingAdminRoutes);
adminRouter.use('/promotions', promotionAdminRoutes);
adminRouter.use('/campaigns', campaignAdminRoutes);
adminRouter.use('/customers', customerAdminRoutes);
adminRouter.use('/reviews', reviewAdminRoutes);
adminRouter.use('/webhooks', webhookAdminRoutes);
adminRouter.use('/notifications', notificationAdminRoutes);
adminRouter.use('/markets', marketAdminRoutes);
adminRouter.use('/announcements', announcementAdminRoutes);
