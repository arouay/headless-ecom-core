-- Add missing columns to match the application code
ALTER TABLE notification_templates ADD COLUMN IF NOT EXISTS body TEXT;
ALTER TABLE notification_templates ADD COLUMN IF NOT EXISTS channel VARCHAR(20) DEFAULT 'email';
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS variables JSONB DEFAULT '{}';
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Migrate existing body_html data to body if needed
UPDATE notification_templates SET body = body_html WHERE body IS NULL AND body_html IS NOT NULL;

-- Drop NOT NULL on legacy body_html column (app code uses body now)
ALTER TABLE notification_templates ALTER COLUMN body_html DROP NOT NULL;

-- Seed default email templates

INSERT INTO notification_templates (name, subject, body, channel) VALUES

-- Welcome email
('welcome',
 'Welcome to our store, {{firstName}}!',
 '<!DOCTYPE html>
<html>
<body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;">
  <h1 style="color:#1a1a1a;">Welcome, {{firstName}}!</h1>
  <p>Thank you for creating your account. We''re excited to have you on board.</p>
  <p>You can now browse our catalog, save items to your wishlist, and enjoy a seamless shopping experience.</p>
  <p>If you have any questions, don''t hesitate to reach out to our support team.</p>
  <p style="margin-top:30px;">Happy shopping!<br>The Team</p>
</body>
</html>',
 'email'),

-- Order confirmation
('order_confirmation',
 'Order #{{orderNumber}} confirmed',
 '<!DOCTYPE html>
<html>
<body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;">
  <h1 style="color:#1a1a1a;">Thank you for your order, {{firstName}}!</h1>
  <p>We''ve received your order <strong>#{{orderNumber}}</strong> and it''s being processed.</p>

  <h2 style="margin-top:24px;">Order Summary</h2>
  {{itemsHtml}}

  <table style="width:100%;margin-top:16px;">
    <tr><td style="padding:4px 0;">Subtotal</td><td style="text-align:right;">{{subtotal}}</td></tr>
    <tr><td style="padding:4px 0;">Shipping</td><td style="text-align:right;">{{shippingTotal}}</td></tr>
    <tr><td style="padding:4px 0;">Tax</td><td style="text-align:right;">{{taxAmount}}</td></tr>
    <tr><td style="padding:4px 0;">Discount</td><td style="text-align:right;">-{{discountAmount}}</td></tr>
    <tr style="font-weight:bold;font-size:1.1em;">
      <td style="padding:8px 0;border-top:2px solid #333;">Total</td>
      <td style="text-align:right;padding:8px 0;border-top:2px solid #333;">{{grandTotal}}</td>
    </tr>
  </table>

  <h2 style="margin-top:24px;">Shipping Address</h2>
  <p>{{shippingAddress}}</p>

  <p style="margin-top:30px;">We''ll send you another email when your order ships.</p>
</body>
</html>',
 'email'),

-- Payment confirmed
('payment_confirmed',
 'Payment confirmed for order #{{orderNumber}}',
 '<!DOCTYPE html>
<html>
<body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;">
  <h1 style="color:#1a1a1a;">Payment Confirmed</h1>
  <p>Hi {{firstName}},</p>
  <p>Your payment of <strong>{{grandTotal}}</strong> for order <strong>#{{orderNumber}}</strong> has been successfully processed.</p>
  <p>Your order is now being prepared for shipment. We''ll notify you as soon as it ships.</p>
</body>
</html>',
 'email'),

-- Payment failed
('payment_failed',
 'Payment failed for order #{{orderNumber}}',
 '<!DOCTYPE html>
<html>
<body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;">
  <h1 style="color:#c0392b;">Payment Failed</h1>
  <p>Hi {{firstName}},</p>
  <p>Unfortunately, the payment of <strong>{{grandTotal}}</strong> for order <strong>#{{orderNumber}}</strong> could not be processed.</p>
  <p>Please try again with a different payment method or contact your bank for more information.</p>
  <p>If you need assistance, our support team is here to help.</p>
</body>
</html>',
 'email'),

-- Order shipped
('order_shipped',
 'Your order #{{orderNumber}} has shipped!',
 '<!DOCTYPE html>
<html>
<body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;">
  <h1 style="color:#1a1a1a;">Your Order Is On Its Way!</h1>
  <p>Hi {{firstName}},</p>
  <p>Great news! Your order <strong>#{{orderNumber}}</strong> has been shipped.</p>

  <div style="background:#f5f5f5;padding:16px;border-radius:8px;margin:20px 0;">
    <p style="margin:4px 0;"><strong>Carrier:</strong> {{carrier}}</p>
    <p style="margin:4px 0;"><strong>Tracking Number:</strong> {{trackingNumber}}</p>
  </div>

  <p>You can track your package using the tracking number above.</p>
</body>
</html>',
 'email'),

-- Shipment created
('shipment_created',
 'Tracking info for order #{{orderNumber}}',
 '<!DOCTYPE html>
<html>
<body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;">
  <h1 style="color:#1a1a1a;">Shipment Created</h1>
  <p>Hi {{firstName}},</p>
  <p>A shipment has been created for your order <strong>#{{orderNumber}}</strong>.</p>

  <div style="background:#f5f5f5;padding:16px;border-radius:8px;margin:20px 0;">
    <p style="margin:4px 0;"><strong>Carrier:</strong> {{carrier}}</p>
    <p style="margin:4px 0;"><strong>Tracking Number:</strong> {{trackingNumber}}</p>
  </div>

  <p>We''ll send you another update when your order is picked up by the carrier.</p>
</body>
</html>',
 'email'),

-- Order delivered
('order_delivered',
 'Your order #{{orderNumber}} has been delivered!',
 '<!DOCTYPE html>
<html>
<body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;">
  <h1 style="color:#27ae60;">Order Delivered</h1>
  <p>Hi {{firstName}},</p>
  <p>Your order <strong>#{{orderNumber}}</strong> has been delivered.</p>
  <p>We hope you enjoy your purchase! If you have a moment, we''d love to hear your feedback — consider leaving a review for the products you ordered.</p>
  <p>If anything isn''t right, please contact our support team and we''ll make it right.</p>
</body>
</html>',
 'email'),

-- Order cancelled
('order_cancelled',
 'Order #{{orderNumber}} has been cancelled',
 '<!DOCTYPE html>
<html>
<body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;">
  <h1 style="color:#c0392b;">Order Cancelled</h1>
  <p>Hi {{firstName}},</p>
  <p>Your order <strong>#{{orderNumber}}</strong> totalling <strong>{{grandTotal}}</strong> has been cancelled.</p>
  <p>If a payment was already processed, a refund will be issued to your original payment method.</p>
  <p>If you didn''t request this cancellation, please contact our support team immediately.</p>
</body>
</html>',
 'email'),

-- Refund confirmation
('refund_confirmation',
 'Refund processed for order #{{orderNumber}}',
 '<!DOCTYPE html>
<html>
<body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;">
  <h1 style="color:#1a1a1a;">Refund Processed</h1>
  <p>Hi {{firstName}},</p>
  <p>A refund of <strong>{{refundAmount}}</strong> has been processed for your order <strong>#{{orderNumber}}</strong>.</p>
  <p>Please allow 5-10 business days for the refund to appear on your statement, depending on your payment provider.</p>
  <p>If you have any questions about this refund, please contact our support team.</p>
</body>
</html>',
 'email')

ON CONFLICT (name) DO UPDATE SET
  subject = EXCLUDED.subject,
  body = EXCLUDED.body,
  channel = EXCLUDED.channel,
  updated_at = NOW();
