import type { Job } from 'bullmq';
import { container } from '../container';
import { CartRepository } from '../modules/cart/cart.repository';
import { logger } from '../config/logger';
import { createWorker, cartCleanupQueue } from './queue';

export async function scheduleCartCleanup(): Promise<void> {
  await cartCleanupQueue.add(
    'cleanup',
    {},
    {
      repeat: {
        pattern: '0 */6 * * *', // every 6 hours
      },
      removeOnComplete: 10,
    },
  );
  logger.info('Cart cleanup job scheduled (every 6 hours)');
}

export function startCartCleanupWorker(): void {
  const worker = createWorker(
    'cart-cleanup',
    async (_job: Job) => {
      const cartRepo = container.resolve(CartRepository);
      const deleted = await cartRepo.deleteExpiredCarts();
      logger.info({ deleted }, 'Expired carts cleaned up');
    },
    1,
  );

  logger.info('Cart cleanup worker started');
}
