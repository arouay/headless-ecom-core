import { injectable, inject } from 'tsyringe';
import { DI_TOKENS } from '../../../container';
import { CategoryRepository } from './category.repository';
import { CacheManager } from '../../../shared/cache/cacheManager';
import { CacheKeys } from '../../../shared/cache/keys';
import { NotFoundError } from '../../../shared/errors/AppError';
import { PaginationParams } from '../../../shared/types/common';
import { EventBus } from '../../../shared/events/eventBus';
import { EventTypes } from '../../../shared/events/eventTypes';
import { CreateCategoryInput, UpdateCategoryInput } from './category.validation';
import { Category, CategoryTree } from './category.model';

const CACHE_TTL = 3600; // 1 hour

@injectable()
export class CategoryService {
  constructor(
    @inject(CategoryRepository) private repository: CategoryRepository,
    @inject(DI_TOKENS.CacheManager) private cache: CacheManager,
    @inject(DI_TOKENS.EventBus) private eventBus: EventBus
  ) {}

  async getAll(params: PaginationParams & { parent_id?: string; is_active?: boolean }) {
    return this.repository.findAll(params);
  }

  async getBySlug(slug: string): Promise<Category> {
    const category = await this.cache.getOrSet<Category | null>(
      CacheKeys.category(slug),
      CACHE_TTL,
      () => this.repository.findBySlug(slug)
    );

    if (!category) {
      throw new NotFoundError('Category', slug);
    }

    return category;
  }

  async getById(id: string): Promise<Category> {
    const category = await this.repository.findById(id);
    if (!category) {
      throw new NotFoundError('Category', id);
    }
    return category;
  }

  async getTree(): Promise<CategoryTree[]> {
    return this.cache.getOrSet<CategoryTree[]>(
      CacheKeys.categoryTree(),
      CACHE_TTL,
      () => this.repository.getTree()
    );
  }

  async getProductsBySlug(slug: string, params: PaginationParams) {
    const category = await this.getBySlug(slug);
    return this.repository.findProductsByCategory(category.id, params);
  }

  async create(data: CreateCategoryInput): Promise<Category> {
    const category = await this.repository.create(data);
    await this.invalidateCategoryCache();
    return category;
  }

  async update(id: string, data: UpdateCategoryInput): Promise<Category> {
    const category = await this.repository.update(id, data);
    if (!category) {
      throw new NotFoundError('Category', id);
    }
    await this.invalidateCategoryCache();
    this.eventBus.emit(EventTypes.CATEGORY_UPDATED, { categoryId: id });
    return category;
  }

  async delete(id: string): Promise<void> {
    const deleted = await this.repository.delete(id);
    if (!deleted) {
      throw new NotFoundError('Category', id);
    }
    await this.invalidateCategoryCache();
    this.eventBus.emit(EventTypes.CATEGORY_UPDATED, { categoryId: id, action: 'deleted' });
  }

  private async invalidateCategoryCache(): Promise<void> {
    await this.cache.del(CacheKeys.categoryTree());
    await this.cache.invalidatePattern('category:*');
  }
}
