import type { Job } from 'bullmq';
import { pool } from '../config/database';
import { logger } from '../config/logger';
import { createWorker, campaignSchedulerQueue } from './queue';

export async function scheduleCampaignScheduler(): Promise<void> {
  await campaignSchedulerQueue.add(
    'check',
    {},
    {
      repeat: {
        pattern: '*/15 * * * *', // every 15 minutes
      },
      removeOnComplete: 10,
    },
  );
  logger.info('Campaign scheduler job scheduled (every 15 minutes)');
}

export function startCampaignSchedulerWorker(): void {
  const worker = createWorker(
    'campaign-scheduler',
    async (_job: Job) => {
      // Deactivate expired campaigns
      const deactivated = await pool.query(
        `UPDATE campaigns SET is_active = false
       WHERE is_active = true AND ends_at IS NOT NULL AND ends_at < NOW()
       RETURNING id, name`,
      );
      if (deactivated.rowCount && deactivated.rowCount > 0) {
        logger.info({ count: deactivated.rowCount }, 'Deactivated expired campaigns');
      }

      // Deactivate expired promotions
      const deactivatedPromos = await pool.query(
        `UPDATE promotions SET is_active = false
       WHERE is_active = true AND ends_at IS NOT NULL AND ends_at < NOW()
       RETURNING id, name`,
      );
      if (deactivatedPromos.rowCount && deactivatedPromos.rowCount > 0) {
        logger.info({ count: deactivatedPromos.rowCount }, 'Deactivated expired promotions');
      }

      // Cancel stale pending orders (older than 1 hour with no payment)
      const staleOrders = await pool.query(
        `UPDATE orders SET status = 'cancelled', cancelled_at = NOW()
       WHERE status = 'pending'
       AND created_at < NOW() - INTERVAL '1 hour'
       AND id NOT IN (
         SELECT order_id FROM payments WHERE status IN ('succeeded', 'processing')
       )
       RETURNING id`,
      );
      if (staleOrders.rowCount && staleOrders.rowCount > 0) {
        // Release reserved inventory for cancelled orders
        for (const row of staleOrders.rows) {
          await pool.query(
            `UPDATE inventory_items ii
           SET reserved = GREATEST(0, ii.reserved - oi.quantity)
           FROM order_items oi
           WHERE oi.order_id = $1 AND ii.variant_id = oi.variant_id`,
            [row.id],
          );
        }
        logger.info({ count: staleOrders.rowCount }, 'Cancelled stale pending orders and released inventory');
      }
    },
    1,
  );

  logger.info('Campaign scheduler worker started');
}
