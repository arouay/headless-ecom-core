-- Up Migration: align orders DB columns with the application model and ship
-- a redesigned, brand-consistent set of email templates.

-- 1. Rename orders.discount_total -> orders.discount_amount
--    Rename orders.tax_total       -> orders.tax_amount
ALTER TABLE orders RENAME COLUMN discount_total TO discount_amount;
ALTER TABLE orders RENAME COLUMN tax_total      TO tax_amount;

-- 2. Refresh all email templates with the new "ZOWEVI — Timeless Elegance" design.
INSERT INTO notification_templates (name, subject, body, channel) VALUES

('welcome',
 'Welcome to ZOWEVI, {{firstName}}',
 '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Welcome to ZOWEVI</title></head>
<body style="margin:0;padding:0;background:#faf9f7;font-family:Helvetica,Arial,sans-serif;color:#2a2a2a;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#faf9f7;">
    <tr><td align="center" style="padding:32px 16px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #ececec;">
        <tr><td align="center" style="padding:32px 32px 16px;border-bottom:1px solid #ececec;">
          <div style="font-size:24px;font-weight:bold;letter-spacing:6px;color:#1a1a1a;">ZOWEVI</div>
          <div style="font-size:9px;letter-spacing:4px;color:#a08050;margin-top:6px;">TIMELESS ELEGANCE</div>
        </td></tr>
        <tr><td style="padding:40px 32px 24px;">
          <h1 style="margin:0 0 16px;font-size:24px;font-weight:normal;color:#1a1a1a;">Welcome, {{firstName}}.</h1>
          <p style="margin:0 0 16px;font-size:15px;line-height:1.7;">Thank you for joining ZOWEVI. Each of our pieces is hand-crafted by master artisans — we are delighted to have you discover them.</p>
          <p style="margin:0 0 24px;font-size:15px;line-height:1.7;">Your account is ready. Browse the catalogue, save pieces you love to your wishlist, and we will be in touch when something special arrives.</p>
        </td></tr>
        <tr><td align="center" style="padding:24px 32px 40px;border-top:1px solid #ececec;font-size:12px;color:#888;">
          <div style="margin-bottom:8px;letter-spacing:2px;">ZOWEVI</div>
          <div>hello@zowevi.com</div>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>',
 'email'),

('order_confirmation',
 'Order #{{orderNumber}} confirmed — ZOWEVI',
 '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Order confirmed</title></head>
<body style="margin:0;padding:0;background:#faf9f7;font-family:Helvetica,Arial,sans-serif;color:#2a2a2a;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#faf9f7;">
    <tr><td align="center" style="padding:32px 16px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #ececec;">
        <tr><td align="center" style="padding:32px 32px 16px;border-bottom:1px solid #ececec;">
          <div style="font-size:24px;font-weight:bold;letter-spacing:6px;color:#1a1a1a;">ZOWEVI</div>
          <div style="font-size:9px;letter-spacing:4px;color:#a08050;margin-top:6px;">TIMELESS ELEGANCE</div>
        </td></tr>
        <tr><td style="padding:40px 32px 16px;">
          <h1 style="margin:0 0 8px;font-size:22px;font-weight:normal;color:#1a1a1a;">Thank you, {{firstName}}.</h1>
          <p style="margin:0 0 24px;font-size:15px;line-height:1.7;">Your order is received. We will let you know the moment it ships.</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:24px;">
            <tr>
              <td style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#888;padding-bottom:4px;">Order number</td>
              <td align="right" style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#888;padding-bottom:4px;">Status</td>
            </tr>
            <tr>
              <td style="font-size:15px;color:#1a1a1a;font-weight:bold;">#{{orderNumber}}</td>
              <td align="right" style="font-size:12px;color:#a08050;letter-spacing:1px;text-transform:uppercase;">Confirmed</td>
            </tr>
          </table>
        </td></tr>

        <tr><td style="padding:0 32px 8px;">
          <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#888;padding-bottom:12px;border-bottom:1px solid #ececec;">Your order</div>
        </td></tr>
        <tr><td style="padding:0 32px;">
          {{itemsHtml}}
        </td></tr>

        <tr><td style="padding:8px 32px 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size:14px;">
            <tr><td style="padding:6px 0;color:#555;">Subtotal</td><td align="right" style="padding:6px 0;">{{subtotal}}</td></tr>
            <tr><td style="padding:6px 0;color:#555;">Shipping</td><td align="right" style="padding:6px 0;">{{shippingTotal}}</td></tr>
            <tr><td style="padding:6px 0;color:#555;">VAT</td><td align="right" style="padding:6px 0;">{{taxAmount}}</td></tr>
            <tr><td style="padding:6px 0;color:#555;">Discount</td><td align="right" style="padding:6px 0;color:#16a34a;">-{{discountAmount}}</td></tr>
            <tr>
              <td style="padding:14px 0 0;border-top:2px solid #1a1a1a;font-weight:bold;font-size:16px;color:#1a1a1a;">Total</td>
              <td align="right" style="padding:14px 0 0;border-top:2px solid #1a1a1a;font-weight:bold;font-size:16px;color:#1a1a1a;">{{grandTotal}}</td>
            </tr>
          </table>
        </td></tr>

        <tr><td style="padding:32px 32px 8px;">
          <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#888;padding-bottom:12px;border-bottom:1px solid #ececec;">Shipping to</div>
          <div style="padding-top:12px;font-size:14px;line-height:1.6;color:#2a2a2a;">{{shippingAddress}}</div>
        </td></tr>

        <tr><td align="center" style="padding:32px 32px 40px;border-top:1px solid #ececec;font-size:12px;color:#888;">
          <div style="margin-bottom:8px;letter-spacing:2px;">ZOWEVI — TIMELESS ELEGANCE</div>
          <div>hello@zowevi.com</div>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>',
 'email'),

('payment_confirmed',
 'Payment received for order #{{orderNumber}}',
 '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Payment confirmed</title></head>
<body style="margin:0;padding:0;background:#faf9f7;font-family:Helvetica,Arial,sans-serif;color:#2a2a2a;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#faf9f7;">
    <tr><td align="center" style="padding:32px 16px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #ececec;">
        <tr><td align="center" style="padding:32px 32px 16px;border-bottom:1px solid #ececec;">
          <div style="font-size:24px;font-weight:bold;letter-spacing:6px;color:#1a1a1a;">ZOWEVI</div>
          <div style="font-size:9px;letter-spacing:4px;color:#a08050;margin-top:6px;">TIMELESS ELEGANCE</div>
        </td></tr>
        <tr><td style="padding:40px 32px 24px;">
          <div style="display:inline-block;background:#f0f8f0;color:#16a34a;font-size:11px;letter-spacing:2px;text-transform:uppercase;padding:6px 12px;margin-bottom:16px;">Payment received</div>
          <h1 style="margin:0 0 12px;font-size:22px;font-weight:normal;color:#1a1a1a;">Thank you, {{firstName}}.</h1>
          <p style="margin:0 0 24px;font-size:15px;line-height:1.7;">Your payment of <strong>{{grandTotal}}</strong> for order <strong>#{{orderNumber}}</strong> has been successfully processed.</p>
          <p style="margin:0 0 24px;font-size:15px;line-height:1.7;">Your pieces are being prepared with care. We will let you know the moment they ship.</p>
        </td></tr>
        <tr><td align="center" style="padding:24px 32px 40px;border-top:1px solid #ececec;font-size:12px;color:#888;">
          <div style="margin-bottom:8px;letter-spacing:2px;">ZOWEVI — TIMELESS ELEGANCE</div>
          <div>hello@zowevi.com</div>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>',
 'email'),

('payment_failed',
 'Payment issue for order #{{orderNumber}}',
 '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Payment failed</title></head>
<body style="margin:0;padding:0;background:#faf9f7;font-family:Helvetica,Arial,sans-serif;color:#2a2a2a;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#faf9f7;">
    <tr><td align="center" style="padding:32px 16px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #ececec;">
        <tr><td align="center" style="padding:32px 32px 16px;border-bottom:1px solid #ececec;">
          <div style="font-size:24px;font-weight:bold;letter-spacing:6px;color:#1a1a1a;">ZOWEVI</div>
          <div style="font-size:9px;letter-spacing:4px;color:#a08050;margin-top:6px;">TIMELESS ELEGANCE</div>
        </td></tr>
        <tr><td style="padding:40px 32px 24px;">
          <div style="display:inline-block;background:#fdf2f2;color:#c0392b;font-size:11px;letter-spacing:2px;text-transform:uppercase;padding:6px 12px;margin-bottom:16px;">Payment issue</div>
          <h1 style="margin:0 0 12px;font-size:22px;font-weight:normal;color:#1a1a1a;">Hi {{firstName}},</h1>
          <p style="margin:0 0 16px;font-size:15px;line-height:1.7;">Unfortunately, the payment of <strong>{{grandTotal}}</strong> for order <strong>#{{orderNumber}}</strong> could not be processed.</p>
          <p style="margin:0 0 16px;font-size:15px;line-height:1.7;">Please try again with a different payment method, or contact your bank for more information.</p>
          <p style="margin:0;font-size:15px;line-height:1.7;">If you need help, our team is one email away.</p>
        </td></tr>
        <tr><td align="center" style="padding:24px 32px 40px;border-top:1px solid #ececec;font-size:12px;color:#888;">
          <div style="margin-bottom:8px;letter-spacing:2px;">ZOWEVI — TIMELESS ELEGANCE</div>
          <div>hello@zowevi.com</div>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>',
 'email'),

('order_shipped',
 'Your order #{{orderNumber}} is on its way',
 '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Order shipped</title></head>
<body style="margin:0;padding:0;background:#faf9f7;font-family:Helvetica,Arial,sans-serif;color:#2a2a2a;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#faf9f7;">
    <tr><td align="center" style="padding:32px 16px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #ececec;">
        <tr><td align="center" style="padding:32px 32px 16px;border-bottom:1px solid #ececec;">
          <div style="font-size:24px;font-weight:bold;letter-spacing:6px;color:#1a1a1a;">ZOWEVI</div>
          <div style="font-size:9px;letter-spacing:4px;color:#a08050;margin-top:6px;">TIMELESS ELEGANCE</div>
        </td></tr>
        <tr><td style="padding:40px 32px 24px;">
          <h1 style="margin:0 0 12px;font-size:22px;font-weight:normal;color:#1a1a1a;">Your order is on its way.</h1>
          <p style="margin:0 0 24px;font-size:15px;line-height:1.7;">Hi {{firstName}}, your order <strong>#{{orderNumber}}</strong> has just shipped.</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #ececec;background:#faf9f7;">
            <tr><td style="padding:16px 20px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#888;border-bottom:1px solid #ececec;">Tracking</td></tr>
            <tr><td style="padding:14px 20px;font-size:14px;"><strong style="color:#1a1a1a;">Carrier:</strong> {{carrier}}</td></tr>
            <tr><td style="padding:0 20px 16px;font-size:14px;"><strong style="color:#1a1a1a;">Tracking number:</strong> {{trackingNumber}}</td></tr>
          </table>
        </td></tr>
        <tr><td align="center" style="padding:24px 32px 40px;border-top:1px solid #ececec;font-size:12px;color:#888;">
          <div style="margin-bottom:8px;letter-spacing:2px;">ZOWEVI — TIMELESS ELEGANCE</div>
          <div>hello@zowevi.com</div>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>',
 'email'),

('shipment_created',
 'Tracking info for order #{{orderNumber}}',
 '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Shipment created</title></head>
<body style="margin:0;padding:0;background:#faf9f7;font-family:Helvetica,Arial,sans-serif;color:#2a2a2a;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#faf9f7;">
    <tr><td align="center" style="padding:32px 16px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #ececec;">
        <tr><td align="center" style="padding:32px 32px 16px;border-bottom:1px solid #ececec;">
          <div style="font-size:24px;font-weight:bold;letter-spacing:6px;color:#1a1a1a;">ZOWEVI</div>
          <div style="font-size:9px;letter-spacing:4px;color:#a08050;margin-top:6px;">TIMELESS ELEGANCE</div>
        </td></tr>
        <tr><td style="padding:40px 32px 24px;">
          <h1 style="margin:0 0 12px;font-size:22px;font-weight:normal;color:#1a1a1a;">Hi {{firstName}},</h1>
          <p style="margin:0 0 20px;font-size:15px;line-height:1.7;">A shipment has been prepared for your order <strong>#{{orderNumber}}</strong>. You will receive an update when the carrier picks it up.</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #ececec;background:#faf9f7;">
            <tr><td style="padding:16px 20px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#888;border-bottom:1px solid #ececec;">Tracking</td></tr>
            <tr><td style="padding:14px 20px;font-size:14px;"><strong style="color:#1a1a1a;">Carrier:</strong> {{carrier}}</td></tr>
            <tr><td style="padding:0 20px 16px;font-size:14px;"><strong style="color:#1a1a1a;">Tracking number:</strong> {{trackingNumber}}</td></tr>
          </table>
        </td></tr>
        <tr><td align="center" style="padding:24px 32px 40px;border-top:1px solid #ececec;font-size:12px;color:#888;">
          <div style="margin-bottom:8px;letter-spacing:2px;">ZOWEVI — TIMELESS ELEGANCE</div>
          <div>hello@zowevi.com</div>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>',
 'email'),

('order_delivered',
 'Your order #{{orderNumber}} has been delivered',
 '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Order delivered</title></head>
<body style="margin:0;padding:0;background:#faf9f7;font-family:Helvetica,Arial,sans-serif;color:#2a2a2a;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#faf9f7;">
    <tr><td align="center" style="padding:32px 16px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #ececec;">
        <tr><td align="center" style="padding:32px 32px 16px;border-bottom:1px solid #ececec;">
          <div style="font-size:24px;font-weight:bold;letter-spacing:6px;color:#1a1a1a;">ZOWEVI</div>
          <div style="font-size:9px;letter-spacing:4px;color:#a08050;margin-top:6px;">TIMELESS ELEGANCE</div>
        </td></tr>
        <tr><td style="padding:40px 32px 24px;">
          <div style="display:inline-block;background:#f0f8f0;color:#16a34a;font-size:11px;letter-spacing:2px;text-transform:uppercase;padding:6px 12px;margin-bottom:16px;">Delivered</div>
          <h1 style="margin:0 0 12px;font-size:22px;font-weight:normal;color:#1a1a1a;">Your order has arrived.</h1>
          <p style="margin:0 0 16px;font-size:15px;line-height:1.7;">Hi {{firstName}}, your order <strong>#{{orderNumber}}</strong> has been delivered.</p>
          <p style="margin:0 0 16px;font-size:15px;line-height:1.7;">We hope you enjoy your pieces. If you have a moment, we would love to hear what you think.</p>
          <p style="margin:0;font-size:15px;line-height:1.7;">If anything is not quite right, just reply to this email and our team will make it right.</p>
        </td></tr>
        <tr><td align="center" style="padding:24px 32px 40px;border-top:1px solid #ececec;font-size:12px;color:#888;">
          <div style="margin-bottom:8px;letter-spacing:2px;">ZOWEVI — TIMELESS ELEGANCE</div>
          <div>hello@zowevi.com</div>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>',
 'email'),

('order_cancelled',
 'Order #{{orderNumber}} has been cancelled',
 '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Order cancelled</title></head>
<body style="margin:0;padding:0;background:#faf9f7;font-family:Helvetica,Arial,sans-serif;color:#2a2a2a;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#faf9f7;">
    <tr><td align="center" style="padding:32px 16px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #ececec;">
        <tr><td align="center" style="padding:32px 32px 16px;border-bottom:1px solid #ececec;">
          <div style="font-size:24px;font-weight:bold;letter-spacing:6px;color:#1a1a1a;">ZOWEVI</div>
          <div style="font-size:9px;letter-spacing:4px;color:#a08050;margin-top:6px;">TIMELESS ELEGANCE</div>
        </td></tr>
        <tr><td style="padding:40px 32px 24px;">
          <div style="display:inline-block;background:#fdf2f2;color:#c0392b;font-size:11px;letter-spacing:2px;text-transform:uppercase;padding:6px 12px;margin-bottom:16px;">Cancelled</div>
          <h1 style="margin:0 0 12px;font-size:22px;font-weight:normal;color:#1a1a1a;">Hi {{firstName}},</h1>
          <p style="margin:0 0 16px;font-size:15px;line-height:1.7;">Your order <strong>#{{orderNumber}}</strong> totalling <strong>{{grandTotal}}</strong> has been cancelled.</p>
          <p style="margin:0 0 16px;font-size:15px;line-height:1.7;">If a payment was already taken, the refund will be issued to your original payment method within a few business days.</p>
          <p style="margin:0;font-size:15px;line-height:1.7;">If you did not request this cancellation, please reach out to our team right away.</p>
        </td></tr>
        <tr><td align="center" style="padding:24px 32px 40px;border-top:1px solid #ececec;font-size:12px;color:#888;">
          <div style="margin-bottom:8px;letter-spacing:2px;">ZOWEVI — TIMELESS ELEGANCE</div>
          <div>hello@zowevi.com</div>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>',
 'email'),

('refund_confirmation',
 'Refund processed for order #{{orderNumber}}',
 '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Refund processed</title></head>
<body style="margin:0;padding:0;background:#faf9f7;font-family:Helvetica,Arial,sans-serif;color:#2a2a2a;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#faf9f7;">
    <tr><td align="center" style="padding:32px 16px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #ececec;">
        <tr><td align="center" style="padding:32px 32px 16px;border-bottom:1px solid #ececec;">
          <div style="font-size:24px;font-weight:bold;letter-spacing:6px;color:#1a1a1a;">ZOWEVI</div>
          <div style="font-size:9px;letter-spacing:4px;color:#a08050;margin-top:6px;">TIMELESS ELEGANCE</div>
        </td></tr>
        <tr><td style="padding:40px 32px 24px;">
          <div style="display:inline-block;background:#f0f8f0;color:#16a34a;font-size:11px;letter-spacing:2px;text-transform:uppercase;padding:6px 12px;margin-bottom:16px;">Refund processed</div>
          <h1 style="margin:0 0 12px;font-size:22px;font-weight:normal;color:#1a1a1a;">Hi {{firstName}},</h1>
          <p style="margin:0 0 16px;font-size:15px;line-height:1.7;">A refund of <strong>{{refundAmount}}</strong> has been processed for your order <strong>#{{orderNumber}}</strong>.</p>
          <p style="margin:0 0 16px;font-size:15px;line-height:1.7;">Please allow 5 to 10 business days for the refund to appear on your statement, depending on your payment provider.</p>
          <p style="margin:0;font-size:15px;line-height:1.7;">Any questions? Just reply to this email and we will help.</p>
        </td></tr>
        <tr><td align="center" style="padding:24px 32px 40px;border-top:1px solid #ececec;font-size:12px;color:#888;">
          <div style="margin-bottom:8px;letter-spacing:2px;">ZOWEVI — TIMELESS ELEGANCE</div>
          <div>hello@zowevi.com</div>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>',
 'email')

ON CONFLICT (name) DO UPDATE SET
  subject = EXCLUDED.subject,
  body = EXCLUDED.body,
  channel = EXCLUDED.channel,
  updated_at = NOW();

-- Down Migration
-- Note: the templates are content; we cannot meaningfully reverse a content
-- update without snapshotting the previous version. Reverting only the schema.
ALTER TABLE orders RENAME COLUMN discount_amount TO discount_total;
ALTER TABLE orders RENAME COLUMN tax_amount      TO tax_total;
