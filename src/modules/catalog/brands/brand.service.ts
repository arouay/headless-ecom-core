import { injectable, inject } from 'tsyringe';
import { DI_TOKENS } from '../../../container';
import { BrandRepository } from './brand.repository';
import type { CacheManager } from '../../../shared/cache/cacheManager';
import { CacheKeys } from '../../../shared/cache/keys';
import { NotFoundError } from '../../../shared/errors/AppError';
import type { PaginationParams } from '../../../shared/types/common';
import type { CreateBrandInput, UpdateBrandInput } from './brand.validation';
import type { Brand } from './brand.model';

const CACHE_TTL = 3600;

@injectable()
export class BrandService {
  constructor(
    @inject(BrandRepository) private repository: BrandRepository,
    @inject(DI_TOKENS.CacheManager) private cache: CacheManager,
  ) {}

  async getAll(params: PaginationParams & { is_active?: boolean }) {
    return this.repository.findAll(params);
  }

  async getBySlug(slug: string): Promise<Brand> {
    const brand = await this.cache.getOrSet<Brand | null>(CacheKeys.brand(slug), CACHE_TTL, () =>
      this.repository.findBySlug(slug),
    );

    if (!brand) {
      throw new NotFoundError('Brand', slug);
    }

    return brand;
  }

  async getById(id: string): Promise<Brand> {
    const brand = await this.repository.findById(id);
    if (!brand) {
      throw new NotFoundError('Brand', id);
    }
    return brand;
  }

  async create(data: CreateBrandInput): Promise<Brand> {
    const brand = await this.repository.create(data);
    await this.invalidateBrandCache();
    return brand;
  }

  async update(id: string, data: UpdateBrandInput): Promise<Brand> {
    const brand = await this.repository.update(id, data);
    if (!brand) {
      throw new NotFoundError('Brand', id);
    }
    await this.invalidateBrandCache();
    return brand;
  }

  async delete(id: string): Promise<void> {
    const deleted = await this.repository.delete(id);
    if (!deleted) {
      throw new NotFoundError('Brand', id);
    }
    await this.invalidateBrandCache();
  }

  private async invalidateBrandCache(): Promise<void> {
    await this.cache.del(CacheKeys.brandsList());
    await this.cache.invalidatePattern('brand:*');
  }
}
