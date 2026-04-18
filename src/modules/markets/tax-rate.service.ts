import { injectable, inject } from 'tsyringe';
import { TaxRateRepository } from './tax-rate.repository';
import { MarketRepository } from './market.repository';
import type { TaxRate } from './tax-rate.model';
import { NotFoundError } from '../../shared/errors/AppError';
import type { UUID } from '../../shared/types/common';
import type { PoolClient } from 'pg';

@injectable()
export class TaxRateService {
  constructor(
    @inject(TaxRateRepository) private repo: TaxRateRepository,
    @inject(MarketRepository) private marketRepo: MarketRepository,
  ) {}

  async listByMarket(marketId: UUID): Promise<TaxRate[]> {
    await this.ensureMarketExists(marketId);
    return this.repo.findByMarketId(marketId);
  }

  async getById(id: UUID): Promise<TaxRate> {
    const rate = await this.repo.findById(id);
    if (!rate) throw new NotFoundError('Tax rate', id);
    return rate;
  }

  async getDefaultForMarket(marketId: UUID, client?: PoolClient): Promise<TaxRate | null> {
    return this.repo.findDefaultByMarketId(marketId, client);
  }

  async create(data: {
    market_id: UUID;
    name: string;
    rate: number;
    is_default?: boolean;
    is_active?: boolean;
  }): Promise<TaxRate> {
    await this.ensureMarketExists(data.market_id);
    return this.repo.create(data);
  }

  async update(
    id: UUID,
    data: Partial<{ name: string; rate: number; is_default: boolean; is_active: boolean }>,
  ): Promise<TaxRate> {
    const updated = await this.repo.update(id, data);
    if (!updated) throw new NotFoundError('Tax rate', id);
    return updated;
  }

  async delete(id: UUID): Promise<boolean> {
    return this.repo.delete(id);
  }

  private async ensureMarketExists(marketId: UUID): Promise<void> {
    const market = await this.marketRepo.findById(marketId);
    if (!market) throw new NotFoundError('Market', marketId);
  }
}
