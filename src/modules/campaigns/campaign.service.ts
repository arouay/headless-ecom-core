import { injectable, inject } from 'tsyringe';
import { DI_TOKENS } from '../../container';
import { CacheManager } from '../../shared/cache/cacheManager';
import { EventBus } from '../../shared/events/eventBus';
import { EventTypes } from '../../shared/events/eventTypes';
import { CacheKeys } from '../../shared/cache/keys';
import { NotFoundError } from '../../shared/errors/AppError';
import { PaginationParams } from '../../shared/types/common';
import { generateSlug } from '../../shared/utils/slug';
import { CampaignRepository } from './campaign.repository';
import { Campaign, CampaignWithProducts } from './campaign.model';
import { CreateCampaignInput, UpdateCampaignInput } from './campaign.validation';

@injectable()
export class CampaignService {
  constructor(
    @inject(CampaignRepository) private repo: CampaignRepository,
    @inject(DI_TOKENS.CacheManager) private cache: CacheManager,
    @inject(DI_TOKENS.EventBus) private eventBus: EventBus
  ) {}

  // ========================
  // Admin CRUD
  // ========================

  async listCampaigns(
    filters: { is_active?: boolean; q?: string },
    pagination: PaginationParams
  ) {
    return this.repo.findAll(filters, pagination);
  }

  async getCampaignById(id: string) {
    const campaign = await this.repo.findById(id);
    if (!campaign) throw new NotFoundError('Campaign', id);
    return campaign;
  }

  async createCampaign(data: CreateCampaignInput) {
    const slug = generateSlug(data.name);
    const campaign = await this.repo.create({ ...data, slug });
    await this.invalidateCache();
    this.eventBus.emit(EventTypes.CAMPAIGN_UPDATED, { campaignId: campaign.id });
    return campaign;
  }

  async updateCampaign(id: string, data: UpdateCampaignInput) {
    await this.getCampaignById(id);

    const updateData: UpdateCampaignInput & { slug?: string } = { ...data };
    if (data.name) {
      updateData.slug = generateSlug(data.name);
    }

    const updated = await this.repo.update(id, updateData);
    await this.invalidateCache();
    this.eventBus.emit(EventTypes.CAMPAIGN_UPDATED, { campaignId: id });
    return updated;
  }

  async deleteCampaign(id: string) {
    await this.getCampaignById(id);
    await this.repo.delete(id);
    await this.invalidateCache();
    this.eventBus.emit(EventTypes.CAMPAIGN_UPDATED, { campaignId: id });
  }

  // ========================
  // Products
  // ========================

  async addProduct(campaignId: string, productId: string, sortOrder?: number) {
    await this.getCampaignById(campaignId);
    const result = await this.repo.addProduct(campaignId, productId, sortOrder);
    await this.invalidateCache();
    this.eventBus.emit(EventTypes.CAMPAIGN_UPDATED, { campaignId });
    return result;
  }

  async removeProduct(campaignId: string, productId: string) {
    await this.getCampaignById(campaignId);
    const removed = await this.repo.removeProduct(campaignId, productId);
    if (!removed) throw new NotFoundError('CampaignProduct');
    await this.invalidateCache();
    this.eventBus.emit(EventTypes.CAMPAIGN_UPDATED, { campaignId });
  }

  // ========================
  // Storefront
  // ========================

  async getActiveCampaigns(): Promise<Campaign[]> {
    return this.cache.getOrSet<Campaign[]>(
      CacheKeys.activeCampaigns(),
      300,
      () => this.repo.findActive()
    );
  }

  async getCampaignBySlug(slug: string): Promise<CampaignWithProducts> {
    const cached = await this.cache.get<CampaignWithProducts>(CacheKeys.campaign(slug));
    if (cached) return cached;

    const campaign = await this.repo.findBySlug(slug);
    if (!campaign) throw new NotFoundError('Campaign', slug);

    await this.cache.set(CacheKeys.campaign(slug), campaign, 300);
    return campaign;
  }

  // ========================
  // Cache helpers
  // ========================

  private async invalidateCache(): Promise<void> {
    await this.cache.del(CacheKeys.activeCampaigns());
    await this.cache.invalidatePattern('campaign:*');
  }
}
