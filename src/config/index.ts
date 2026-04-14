import dotenv from 'dotenv';
import path from 'path';

// Load .env.test for test environment, .env otherwise
const envFile = process.env.NODE_ENV === 'test' ? '.env.test' : '.env';
dotenv.config({ path: path.resolve(process.cwd(), envFile) });

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3000', 10),
  isDev: process.env.NODE_ENV === 'development',
  isProd: process.env.NODE_ENV === 'production',

  database: {
    url: process.env.DATABASE_URL || 'postgres://postgres:mysecret@localhost:5432/headless-ecom-core',
  },

  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },

  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'dev-access-secret',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret',
    accessExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
    refreshExpiryDays: parseInt(process.env.JWT_REFRESH_EXPIRY_DAYS || '30', 10),
    adminRefreshExpiryDays: parseInt(process.env.JWT_ADMIN_REFRESH_EXPIRY_DAYS || '7', 10),
  },

  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY || '',
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
  },

  paypal: {
    clientId: process.env.PAYPAL_CLIENT_ID || '',
    clientSecret: process.env.PAYPAL_CLIENT_SECRET || '',
    mode: (process.env.PAYPAL_MODE || 'sandbox') as 'sandbox' | 'live',
  },

  shipping: {
    originPostalCode: process.env.SHIPPING_ORIGIN_POSTAL_CODE || '75001',
    originCity: process.env.SHIPPING_ORIGIN_CITY || 'Paris',
    originCountry: process.env.SHIPPING_ORIGIN_COUNTRY || 'FR',
  },

  email: {
    resendApiKey: process.env.RESEND_API_KEY || '',
    fromAddress: process.env.EMAIL_FROM_ADDRESS || 'onboarding@resend.dev',
    fromName: process.env.EMAIL_FROM_NAME || 'My Store',
  },

  cors: {
    origins: (process.env.CORS_ORIGINS || 'http://localhost:3000,http://localhost:3001,http://localhost:5173').split(
      ',',
    ),
  },

  rateLimit: {
    auth: {
      max: parseInt(process.env.RATE_LIMIT_AUTH_MAX || '10', 10),
      windowMs: parseInt(process.env.RATE_LIMIT_AUTH_WINDOW_MS || '900000', 10),
    },
    storefront: {
      max: parseInt(process.env.RATE_LIMIT_STOREFRONT_MAX || '100', 10),
      windowMs: parseInt(process.env.RATE_LIMIT_STOREFRONT_WINDOW_MS || '60000', 10),
    },
    admin: {
      max: parseInt(process.env.RATE_LIMIT_ADMIN_MAX || '200', 10),
      windowMs: parseInt(process.env.RATE_LIMIT_ADMIN_WINDOW_MS || '60000', 10),
    },
  },
};
