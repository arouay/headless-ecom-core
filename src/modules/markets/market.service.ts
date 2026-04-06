import { injectable, inject } from 'tsyringe';
import { MarketRepository } from './market.repository';
import type { Market, MarketWithLanguages, ResolvedMarket } from './market.model';
import { NotFoundError } from '../../shared/errors/AppError';
import type { UUID } from '../../shared/types/common';

@injectable()
export class MarketService {
  constructor(@inject(MarketRepository) private repo: MarketRepository) {}

  async listAll(onlyActive = false): Promise<MarketWithLanguages[]> {
    return this.repo.findAll(onlyActive);
  }

  async getByCode(code: string): Promise<MarketWithLanguages> {
    const market = await this.repo.findByCode(code);
    if (!market) throw new NotFoundError('Market', code);
    return market;
  }

  async getById(id: UUID): Promise<MarketWithLanguages> {
    const market = await this.repo.findById(id);
    if (!market) throw new NotFoundError('Market', id);
    return market;
  }

  async resolve(marketCode?: string): Promise<ResolvedMarket> {
    const market = marketCode
      ? await this.repo.findByCode(marketCode)
      : await this.repo.findDefault();

    if (!market) {
      const fallback = await this.repo.findDefault();
      if (!fallback) throw new NotFoundError('Default market', 'none');
      return {
        id: fallback.id,
        code: fallback.code,
        country_code: fallback.country_code,
        currency_code: fallback.currency_code,
      };
    }

    return {
      id: market.id,
      code: market.code,
      country_code: market.country_code,
      currency_code: market.currency_code,
    };
  }

  async create(data: {
    code: string;
    name: string;
    country_code: string;
    currency_code: string;
    is_default?: boolean;
    is_active?: boolean;
    languages?: { language_code: string; is_default: boolean }[];
  }): Promise<MarketWithLanguages> {
    const market = await this.repo.create(data);

    if (data.languages && data.languages.length > 0) {
      await this.repo.setLanguages(market.id, data.languages);
    }

    return (await this.repo.findById(market.id))!;
  }

  async update(
    id: UUID,
    data: Partial<{
      code: string;
      name: string;
      country_code: string;
      currency_code: string;
      is_default: boolean;
      is_active: boolean;
      languages: { language_code: string; is_default: boolean }[];
    }>,
  ): Promise<MarketWithLanguages> {
    const { languages, ...marketData } = data;
    const updated = await this.repo.update(id, marketData);
    if (!updated) throw new NotFoundError('Market', id);

    if (languages !== undefined) {
      await this.repo.setLanguages(id, languages);
    }

    return (await this.repo.findById(id))!;
  }

  async delete(id: UUID): Promise<boolean> {
    return this.repo.delete(id);
  }
}
