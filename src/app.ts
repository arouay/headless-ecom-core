import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import { config } from './config';
import { requestLogger } from './shared/middleware/requestLogger';
import { errorHandler } from './shared/middleware/errorHandler';
import { storefrontRouter } from './routes/storefront.router';
import { adminRouter } from './routes/admin.router';
import { healthRoutes } from './modules/health/health.routes';

const app = express();

// Security
app.use(helmet());
app.use(
  cors({
    origin: config.cors.origins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Session-Id', 'X-Market'],
  }),
);

// Body parsing — raw body needed for Stripe webhooks
app.use('/api/storefront/payments/stripe/webhook', express.raw({ type: 'application/json' }));
app.use('/api/storefront/payments/paypal/webhook', express.raw({ type: 'application/json' }));

// Standard middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(compression());
app.use(requestLogger);

// Routes
app.use('/health', healthRoutes);
app.use('/api/storefront', storefrontRouter);
app.use('/api/admin', adminRouter);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'The requested endpoint does not exist',
    },
  });
});

// Global error handler
app.use(errorHandler);

export { app };
