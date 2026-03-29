import { injectable, inject } from 'tsyringe';
import type { EventBus } from '../eventBus';
import { EventTypes } from '../eventTypes';
import type { CacheManager } from '../../cache/cacheManager';
import { CacheKeys } from '../../cache/keys';
import { DI_TOKENS } from '../../../container';
import { logger } from '../../../config/logger';

@injectable()
export class CacheInvalidationHandler {
  constructor(
    @inject(DI_TOKENS.EventBus) private eventBus: EventBus,
    @inject(DI_TOKENS.CacheManager) private cache: CacheManager,
  ) {}

  register(): void {
    this.eventBus.onEvent(EventTypes.PRODUCT_CREATED, async () => {
      await this.cache.incrementVersion(CacheKeys.productsVersion());
    });

    this.eventBus.onEvent(EventTypes.PRODUCT_UPDATED, async (data: { slug: string }) => {
      await this.cache.del(CacheKeys.product(data.slug));
      await this.cache.incrementVersion(CacheKeys.productsVersion());
    });

    this.eventBus.onEvent(EventTypes.PRODUCT_DELETED, async (data: { slug: string }) => {
      await this.cache.del(CacheKeys.product(data.slug));
      await this.cache.incrementVersion(CacheKeys.productsVersion());
    });

    this.eventBus.onEvent(EventTypes.CATEGORY_UPDATED, async () => {
      await this.cache.del(CacheKeys.categoryTree());
      await this.cache.invalidatePattern('category:*');
    });

    this.eventBus.onEvent(EventTypes.PROMOTION_UPDATED, async () => {
      await this.cache.del(CacheKeys.activePromotions());
    });

    this.eventBus.onEvent(EventTypes.CAMPAIGN_UPDATED, async () => {
      await this.cache.del(CacheKeys.activeCampaigns());
      await this.cache.invalidatePattern('campaign:*');
    });

    logger.info('Cache invalidation handlers registered');
  }
}
